/**
 * WhistleChain — useWallet
 *
 * Manages MetaMask connection, network validation, and on-chain role derivation.
 * Persists "remember connection" state across page loads via localStorage.
 *
 * @returns {WalletState}
 */

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";

const TARGET_CHAIN_ID = parseInt(import.meta.env.VITE_CHAIN_ID || "31337");
const LS_KEY          = "wc_wallet_connected";

/**
 * @typedef {Object} WalletState
 * @property {string|null}  account
 * @property {"user"|"auditor"} role
 * @property {boolean}      connected
 * @property {boolean}      wrongNetwork
 * @property {boolean}      notInstalled
 * @property {boolean}      loading
 * @property {number|null}  chainId
 * @property {string|null}  error
 * @property {string|null}  shortAddress   — "0x1234...abcd"
 * @property {boolean}      isAuditor
 * @property {Function}     connect
 * @property {Function}     disconnect
 * @property {Function}     switchNetwork
 */

/**
 * @param {import("ethers").Contract|null} contract
 * @returns {WalletState}
 */
export function useWallet(contract = null) {
  const [account,      setAccount]      = useState(null);
  const [role,         setRole]         = useState("user");
  const [connected,    setConnected]    = useState(false);
  const [wrongNetwork, setWrongNetwork] = useState(false);
  const [notInstalled, setNotInstalled] = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [chainId,      setChainId]      = useState(null);
  const [error,        setError]        = useState(null);

  // ── Role derivation: query contract for auditor status ──
  const deriveRole = useCallback(async (addr, contractInstance) => {
    if (!contractInstance || !addr) { setRole("user"); return; }
    try {
      const isAud = await contractInstance.isAuditor(addr);
      setRole(isAud ? "auditor" : "user");
    } catch {
      setRole("user");
    }
  }, []);

  // ── React to MetaMask account switch ──
  const handleAccountsChanged = useCallback(async (accounts) => {
    if (!accounts?.length) {
      setAccount(null);
      setConnected(false);
      setRole("user");
      localStorage.removeItem(LS_KEY);
      return;
    }
    const addr = accounts[0];
    setAccount(addr);
    setConnected(true);
    await deriveRole(addr, contract);
  }, [contract, deriveRole]);

  // ── React to MetaMask network switch ──
  const handleChainChanged = useCallback((hexChainId) => {
    const id = parseInt(hexChainId, 16);
    setChainId(id);
    setWrongNetwork(id !== TARGET_CHAIN_ID);
    window.location.reload();
  }, []);

  // ── Connect wallet ──
  const connect = useCallback(async () => {
    setError(null);
    if (!window.ethereum) {
      setNotInstalled(true);
      setError("MetaMask is not installed. Visit metamask.io to install it.");
      return;
    }
    setLoading(true);
    try {
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const network  = await provider.getNetwork();
      const id       = Number(network.chainId);
      setChainId(id);
      setWrongNetwork(id !== TARGET_CHAIN_ID);
      if (accounts.length > 0) {
        const addr = accounts[0];
        setAccount(addr);
        setConnected(true);
        localStorage.setItem(LS_KEY, "true");
        await deriveRole(addr, contract);
      }
    } catch (err) {
      setError(
        err.code === 4001
          ? "Connection rejected. Please approve MetaMask."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }, [contract, deriveRole]);

  // ── Disconnect wallet ──
  const disconnect = useCallback(() => {
    setAccount(null);
    setConnected(false);
    setRole("user");
    localStorage.removeItem(LS_KEY);
  }, []);

  // ── Switch to target network ──
  const switchNetwork = useCallback(async () => {
    if (!window.ethereum) return;
    const hexChainId = "0x" + TARGET_CHAIN_ID.toString(16);
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: hexChainId }],
      });
    } catch (err) {
      // 4902 = chain not added yet
      if (err.code === 4902) {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [{
              chainId:       hexChainId,
              chainName:     "Hardhat Localhost",
              nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
              rpcUrls:       ["http://127.0.0.1:8545"],
            }],
          });
        } catch {
          setError("Could not add network to MetaMask.");
        }
      }
    }
  }, []);

  // ── Bootstrap: auto-reconnect + register MetaMask listeners ──
  useEffect(() => {
    if (!window.ethereum) { setNotInstalled(true); return; }

    // Auto-reconnect if user previously connected
    if (localStorage.getItem(LS_KEY) === "true") {
      window.ethereum
        .request({ method: "eth_accounts" })
        .then(handleAccountsChanged);
    }

    // Sync current chain
    window.ethereum
      .request({ method: "eth_chainId" })
      .then((hexId) => {
        const id = parseInt(hexId, 16);
        setChainId(id);
        setWrongNetwork(id !== TARGET_CHAIN_ID);
      });

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged",    handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged",    handleChainChanged);
    };
  }, [handleAccountsChanged, handleChainChanged]);

  // ── Re-derive role when contract instance is newly available ──
  useEffect(() => {
    if (account && contract) deriveRole(account, contract);
  }, [account, contract, deriveRole]);

  return {
    account,
    role,
    connected,
    wrongNetwork,
    notInstalled,
    loading,
    chainId,
    error,
    connect,
    disconnect,
    switchNetwork,
    isAuditor:    role === "auditor",
    shortAddress: account
      ? `${account.slice(0, 6)}...${account.slice(-4)}`
      : null,
  };
}
