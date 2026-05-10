/**
 * WhistleChain — Global Context
 *
 * Single source of truth for:
 *   - Contract instance (read-only → signer upgrade on wallet connect)
 *   - Deployment info
 *   - Wallet state
 *   - Demo role toggle (Auditor / User)
 *   - Derived report lists (displayReports, liveReports)
 *
 * RBAC rules (enforced here, not in components):
 *   Auditor → sees all on-chain reports; MOCK_REPORTS when chain is empty
 *   User    → sees ONLY their own on-chain reports (case-insensitive address match)
 *             NEVER sees mock data — empty list is the correct state for a new user
 */

import { createContext, useContext, useState, useEffect, useRef } from "react";
import { ethers }        from "ethers";
import { useWallet }     from "../hooks/usewallet.js";
import { useComplaints } from "../hooks/usecomplaints.js";
import { loadDeployment } from "../utils/helpers.js";
import { MOCK_REPORTS }  from "../constants/index.js";

const WhistleChainContext = createContext(null);

export function WhistleChainProvider({ children }) {
  const [contractInstance, setContractInstance] = useState(null);
  const [deployInfo,       setDeployInfo]       = useState(null);
  const [demoRole,         setDemoRole]         = useState("auditor");

  // Once we've loaded real on-chain data, never flash back to mock data
  // even if complaints temporarily empties during a contract re-init.
  const hasOnChainData = useRef(false);

  // ── 1. Load deployment config ─────────────────────────────────────────────
  useEffect(() => {
    try {
      const cached = localStorage.getItem("wc_deployment");
      if (cached) setDeployInfo(JSON.parse(cached));
    } catch { /* ignore */ }

    loadDeployment().then((info) => {
      if (!info) return;
      setDeployInfo(info);
      try { localStorage.setItem("wc_deployment", JSON.stringify(info)); } catch { /* ignore */ }
    });
  }, []);

  // ── 2. Init read-only contract as soon as deployInfo is available ─────────
  useEffect(() => {
    if (!deployInfo || !window.ethereum) return;
    const provider = new ethers.BrowserProvider(window.ethereum);
    setContractInstance(
      new ethers.Contract(deployInfo.contractAddress, deployInfo.abi, provider)
    );
  }, [deployInfo]);

  // ── 3. Hooks ──────────────────────────────────────────────────────────────
  const wallet     = useWallet(contractInstance);
  const complaints = useComplaints(contractInstance);

  // ── 4. Upgrade to signer-backed contract once wallet is connected ─────────
  // Separate from effect #2 to break the circular dep:
  //   contractInstance → useWallet → wallet.connected → setContractInstance
  useEffect(() => {
    if (!deployInfo || !window.ethereum || !wallet.connected || !wallet.account) return;
    (async () => {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer   = await provider.getSigner();
        setContractInstance(
          new ethers.Contract(deployInfo.contractAddress, deployInfo.abi, signer)
        );
      } catch (err) {
        console.error("[WhistleChain] Signer upgrade failed:", err);
      }
    })();
  }, [deployInfo, wallet.connected, wallet.account]); // eslint-disable-line react-hooks/exhaustive-deps

  // Track when real on-chain data has been loaded
  if (complaints.reports.length > 0) {
    hasOnChainData.current = true;
  }

  // ── 5. RBAC — report visibility ───────────────────────────────────────────
  const isAuditor = demoRole === "auditor";

  // Auditor source: real data if available, mock only if chain is truly empty
  const liveReports = hasOnChainData.current
    ? complaints.reports
    : complaints.reports.length > 0
      ? complaints.reports
      : MOCK_REPORTS;

  // User source: ONLY real on-chain reports owned by this wallet
  const userReports = complaints.reports.filter((r) =>
    wallet.account &&
    r.author.toLowerCase() === wallet.account.toLowerCase()
  );

  const displayReports = isAuditor ? liveReports : userReports;

  // ── Context value ─────────────────────────────────────────────────────────
  const value = {
    contractInstance,
    deployInfo,
    wallet,
    demoRole,
    setDemoRole,
    isAuditor,
    complaints,
    liveReports,   // full list — used by TamperLab, verify handlers
    displayReports, // role-filtered — used by Dashboard grid
  };

  return (
    <WhistleChainContext.Provider value={value}>
      {children}
    </WhistleChainContext.Provider>
  );
}

export function useWhistleChain() {
  const ctx = useContext(WhistleChainContext);
  if (!ctx) throw new Error("useWhistleChain must be used inside <WhistleChainProvider>");
  return ctx;
}
