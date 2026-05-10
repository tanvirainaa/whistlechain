/**
 * WhistleChain — Modal base component and KeyDisplay sub-component
 */

import { useState } from "react";
import { primaryBtnStyle } from "../constants/index.js";

// ─── Modal ────────────────────────────────────────────────────────────────────

/**
 * Backdrop + container wrapper for all modal dialogs.
 * Closes on backdrop click.
 * @param {{ children: React.ReactNode, onClose: Function }} props
 */
export function Modal({ children, onClose }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.8)",
        backdropFilter: "blur(8px)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        style={{
          background: "#0D0D0D",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 16,
          padding: 28,
          maxWidth: 580,
          width: "100%",
          position: "relative",
          maxHeight: "85vh",
          overflowY: "auto",
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
            color: "rgba(255,255,255,0.6)",
            width: 28,
            height: 28,
            borderRadius: 6,
            cursor: "pointer",
            fontSize: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}

// ─── KeyDisplay ───────────────────────────────────────────────────────────────

/**
 * Shows the AES-256 decryption key after a successful submission.
 * Includes a copy button and a mandatory acknowledgement checkbox.
 * @param {{ exportedKey: string }} props
 */
export function KeyDisplay({ exportedKey }) {
  const [copied,       setCopied]       = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(exportedKey).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div
      style={{
        background: "rgba(0,255,136,0.04)",
        border: "1px solid rgba(0,255,136,0.2)",
        borderRadius: 10,
        padding: 16,
        marginTop: 16,
      }}
    >
      <div
        style={{
          fontSize: 10,
          color: "#00FF88",
          fontFamily: "'Space Mono',monospace",
          letterSpacing: 2,
          marginBottom: 8,
        }}
      >
        🔑 YOUR DECRYPTION KEY — SAVE THIS NOW
      </div>

      <div
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.5)",
          marginBottom: 10,
          lineHeight: 1.5,
        }}
      >
        This key is the{" "}
        <strong style={{ color: "rgba(255,255,255,0.8)" }}>ONLY</strong> way to
        decrypt your complaint. It is never stored on-chain or on IPFS. If you
        lose it, your complaint cannot be decrypted.
      </div>

      {/* Key value */}
      <div
        style={{
          background: "rgba(0,0,0,0.4)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 6,
          padding: "10px 12px",
          fontFamily: "'Space Mono',monospace",
          fontSize: 10,
          color: "rgba(0,255,136,0.8)",
          wordBreak: "break-all",
          marginBottom: 10,
          userSelect: "all",
        }}
      >
        {exportedKey}
      </div>

      {/* Copy button */}
      <button
        onClick={handleCopy}
        style={{
          width: "100%",
          padding: "8px",
          background: copied ? "rgba(16,185,129,0.15)" : "rgba(0,255,136,0.08)",
          border: `1px solid ${copied ? "rgba(16,185,129,0.3)" : "rgba(0,255,136,0.2)"}`,
          borderRadius: 6,
          color: copied ? "#10B981" : "#00FF88",
          fontFamily: "'Space Mono',monospace",
          fontSize: 11,
          cursor: "pointer",
          marginBottom: 10,
        }}
      >
        {copied ? "✅ COPIED TO CLIPBOARD" : "📋 COPY KEY"}
      </button>

      {/* Acknowledgement checkbox */}
      <label
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 10,
          cursor: "pointer",
          padding: "10px 12px",
          background: "rgba(245,158,11,0.05)",
          border: "1px solid rgba(245,158,11,0.15)",
          borderRadius: 8,
        }}
      >
        <input
          type="checkbox"
          checked={acknowledged}
          onChange={(e) => setAcknowledged(e.target.checked)}
          style={{
            marginTop: 2,
            accentColor: "#F59E0B",
            width: 14,
            height: 14,
            cursor: "pointer",
          }}
        />
        <span
          style={{
            fontSize: 11,
            color: "rgba(245,158,11,0.8)",
            lineHeight: 1.5,
          }}
        >
          I have securely saved my decryption key. I understand that without it,
          my complaint data cannot be decrypted or recovered.
        </span>
      </label>
    </div>
  );
}
