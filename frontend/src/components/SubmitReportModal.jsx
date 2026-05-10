/**
 * WhistleChain — SubmitReportModal
 * Multi-step modal: form → encrypt → pin → hash → sign → done
 */

import { useState } from "react";
import { Modal, KeyDisplay } from "./Modal.jsx";
import { pinJSONToIPFS }     from "../utils/ipfs.js";
import {
  generateKey,
  exportKey,
  encryptComplaint,
  hashComplaintPayload,
} from "../utils/crypto.js";
import {
  CATEGORIES_FORM,
  inputStyle,
  labelStyle,
  primaryBtnStyle,
} from "../constants/index.js";

// ─── Step metadata ────────────────────────────────────────────────────────────

const STEP_META = {
  encrypting: { icon: "🔐", label: "Encrypting with AES-256-GCM...",  sub: "Generating key → encrypting in browser" },
  pinning:    { icon: "📌", label: "Pinning to IPFS via Pinata...",    sub: "Storing encrypted payload on IPFS" },
  hashing:    { icon: "🔗", label: "Computing SHA-256 fingerprint...", sub: "Preparing bytes32 for on-chain storage" },
  signing:    { icon: "🦊", label: "Confirm in MetaMask...",           sub: "Awaiting signature to write on Ethereum" },
};

const PROCESSING_STEPS = ["encrypting", "pinning", "hashing", "signing"];

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * @param {{
 *   onClose: Function,
 *   onSubmit: Function,
 *   contract: object|null,
 *   walletAddress: string|null,
 * }} props
 */
export function SubmitReportModal({ onClose, onSubmit, contract, walletAddress }) {
  const [form,    setForm]    = useState({ title: "", category: "Financial Fraud", description: "" });
  const [step,    setStep]    = useState("form");
  const [result,  setResult]  = useState(null);
  const [txError, setTxError] = useState(null);

  const canClose = step === "done" || step === "form";

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.description.trim()) return;
    setTxError(null);

    try {
      // Step 1: Encrypt in browser
      setStep("encrypting");
      const key         = await generateKey();
      const plaintext   = JSON.stringify({
        title:       form.title,
        description: form.description,
        category:    form.category,
        submittedAt: new Date().toISOString(),
      });
      const payload     = await encryptComplaint(plaintext, key);
      const exportedKey = await exportKey(key);

      // Step 2: Pin to IPFS
      setStep("pinning");
      const cid = await pinJSONToIPFS(payload);

      // Step 3: Hash payload
      setStep("hashing");
      const rawHash = await hashComplaintPayload(payload);

      // hashComplaintPayload returns a hex string like "0xabc123...".
      // The Solidity contract expects bytes32, so we must pass it as a
      // 0x-prefixed 32-byte hex string — ethers handles the conversion
      // automatically as long as the string is exactly 66 chars (0x + 64 hex).
      // If the hash is already bytes32-shaped, this is a no-op.
      const onChainHash = rawHash.startsWith("0x") ? rawHash : "0x" + rawHash;

      // Step 4: Write on-chain
      setStep("signing");
      if (!contract) {
        throw new Error(
          "Contract not connected. Connect MetaMask and ensure the contract is deployed."
        );
      }

      const tx      = await contract.submitComplaint(cid, onChainHash, form.category);
      const receipt = await tx.wait();
      const event   = receipt.logs
        .map((log) => { try { return contract.interface.parseLog(log); } catch { return null; } })
        .find((e) => e && e.name === "ComplaintSubmitted");
      const complaintId = event ? Number(event.args.id) : Date.now();

      // Cache title locally — survives IPFS fetch failures on reload
      try { localStorage.setItem(`wc_title_${complaintId}`, form.title); } catch { /* ignore */ }

      setResult({ exportedKey, hash: onChainHash, cid, txHash: tx.hash, complaintId });
      setStep("done");

      // Notify parent
      onSubmit({
        id:               complaintId,
        author:           walletAddress || "0x0000000000000000000000000000000000000000",
        title:            form.title,
        description:      form.description,
        category:         form.category,
        ipfsHash:         cid,
        sha256Hash:       onChainHash,
        status:           "Pending",
        timestamp:        Math.floor(Date.now() / 1000),
        integrityStatus:  "verified",
        encryptedPayload: payload,
      });
    } catch (err) {
      setTxError(err.message || "Transaction failed");
      setStep("form");
    }
  };

  return (
    <Modal onClose={canClose ? onClose : () => {}}>
      {/* ── Header ── */}
      <div style={{ marginBottom: 20 }}>
        <div
          style={{
            fontSize: 10,
            color: "#00FF88",
            fontFamily: "'Space Mono',monospace",
            letterSpacing: 2,
            marginBottom: 4,
          }}
        >
          NEW COMPLAINT
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: "#fff", margin: 0 }}>
          File a Report
        </h2>
      </div>

      {/* ── Form step ── */}
      {step === "form" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {txError && (
            <div
              style={{
                padding: "10px 14px",
                background: "rgba(239,68,68,0.05)",
                border: "1px solid rgba(239,68,68,0.2)",
                borderRadius: 8,
                fontSize: 11,
                color: "rgba(239,68,68,0.8)",
              }}
            >
              ❌ {txError}
            </div>
          )}

          <div>
            <label style={labelStyle}>Report Title</label>
            <input
              style={inputStyle}
              placeholder="Brief, factual title..."
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <label style={labelStyle}>Category</label>
            <select
              style={inputStyle}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {CATEGORIES_FORM.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Description</label>
            <textarea
              style={{ ...inputStyle, minHeight: 100, resize: "vertical" }}
              placeholder="Detailed account of the misconduct..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div
            style={{
              padding: "10px 14px",
              background: "rgba(0,255,136,0.03)",
              border: "1px solid rgba(0,255,136,0.1)",
              borderRadius: 8,
              fontSize: 11,
              color: "rgba(0,255,136,0.6)",
              lineHeight: 1.6,
            }}
          >
            🔐 AES-256 encrypted in browser → IPFS → SHA-256 bytes32 on Ethereum. Your key never leaves your device.
          </div>

          <div
            style={{
              padding: "10px 14px",
              background: "rgba(245,158,11,0.05)",
              border: "1px solid rgba(245,158,11,0.15)",
              borderRadius: 8,
              fontSize: 11,
              color: "rgba(245,158,11,0.7)",
            }}
          >
            ⚠️ Your wallet address will be recorded on-chain as a pseudonymous identifier.
          </div>

          <button
            onClick={handleSubmit}
            disabled={!form.title.trim() || !form.description.trim()}
            style={{
              ...primaryBtnStyle,
              opacity: !form.title.trim() || !form.description.trim() ? 0.5 : 1,
            }}
          >
            {!contract
              ? "🔐 ENCRYPT & SUBMIT (DEMO MODE) →"
              : "🔐 ENCRYPT & SUBMIT →"}
          </button>
        </div>
      )}

      {/* ── Processing steps ── */}
      {PROCESSING_STEPS.includes(step) && (() => {
        const m = STEP_META[step];
        return (
          <div style={{ textAlign: "center", padding: "30px 0" }}>
            <div style={{ fontSize: 40, marginBottom: 16 }}>{m.icon}</div>
            <div
              style={{
                fontFamily: "'Space Mono',monospace",
                fontSize: 13,
                color: "#00FF88",
                marginBottom: 8,
              }}
            >
              {m.label}
            </div>
            <div
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.3)",
                marginBottom: 20,
              }}
            >
              {m.sub}
            </div>
            <div
              style={{
                height: 2,
                background: "rgba(255,255,255,0.05)",
                borderRadius: 2,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  background: "#00FF88",
                  borderRadius: 2,
                  animation: "progress 1.5s ease-in-out infinite",
                }}
              />
            </div>
          </div>
        );
      })()}

      {/* ── Done step ── */}
      {step === "done" && result && (
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
          <div
            style={{
              fontFamily: "'Space Mono',monospace",
              fontSize: 13,
              color: "#00FF88",
              marginBottom: 4,
            }}
          >
            Report #{result.complaintId} submitted{contract ? " on-chain!" : " (demo mode)"}
          </div>
          <div
            style={{
              fontSize: 11,
              color: "rgba(255,255,255,0.3)",
              marginBottom: 16,
            }}
          >
            {contract
              ? "Immutably recorded on Ethereum"
              : "Mock submission — deploy contract for real on-chain storage"}
          </div>

          {[
            ["IPFS CID", result.cid],
            result.txHash ? ["Transaction Hash", result.txHash] : null,
          ]
            .filter(Boolean)
            .map(([k, v]) => (
              <div
                key={k}
                style={{
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  borderRadius: 8,
                  padding: "10px 12px",
                  marginBottom: 8,
                  textAlign: "left",
                }}
              >
                <div
                  style={{
                    fontSize: 9,
                    color: "rgba(255,255,255,0.3)",
                    textTransform: "uppercase",
                    letterSpacing: 1.5,
                    marginBottom: 4,
                  }}
                >
                  {k}
                </div>
                <div
                  style={{
                    fontFamily: "'Space Mono',monospace",
                    fontSize: 9,
                    color: "rgba(0,255,136,0.6)",
                    wordBreak: "break-all",
                  }}
                >
                  {v}
                </div>
              </div>
            ))}

          <KeyDisplay exportedKey={result.exportedKey} />
          <button onClick={onClose} style={{ ...primaryBtnStyle, marginTop: 16 }}>
            DONE — I'VE SAVED MY KEY
          </button>
        </div>
      )}
    </Modal>
  );
}
