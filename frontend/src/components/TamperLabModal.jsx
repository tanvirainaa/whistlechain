/**
 * WhistleChain — TamperLabModal
 * Interactive hacker UI for simulating an IPFS database breach.
 * Allows editing an encrypted payload in-place and comparing
 * the live hash against the immutable on-chain fingerprint.
 */

import { useState, useEffect } from "react";
import { Modal }               from "./Modal.jsx";
import { hashComplaintPayload } from "../utils/crypto.js";
import { inputStyle }           from "../constants/index.js";

/**
 * @param {{
 *   reports: object[],
 *   complaints: object,  — complaints hook reference (for updateIntegrityStatus)
 *   onClose: Function,
 * }} props
 */
export function TamperLabModal({ reports, onClose, complaints }) {
  const validReports = reports.filter((r) => r.encryptedPayload && r.sha256Hash);

  const [selectedId,       setSelectedId]       = useState(validReports[0]?.id || "");
  const [modifiedPayload,  setModifiedPayload]  = useState("");
  const [liveHash,         setLiveHash]         = useState("");
  const [isCalculating,    setIsCalculating]    = useState(false);

  const report = validReports.find((r) => r.id === Number(selectedId));

  const formatPayload = (payload) =>
    typeof payload === "object" ? JSON.stringify(payload, null, 2) : payload;

  // Sync textarea when selected report changes
  useEffect(() => {
    if (report) setModifiedPayload(formatPayload(report.encryptedPayload));
  }, [report]);

  // Live hash comparison — re-compute whenever the textarea changes
  useEffect(() => {
    let isMounted = true;
    if (!modifiedPayload) return;

    setIsCalculating(true);

    // Parse JSON so whitespace/formatting doesn't affect the hash comparison
    let payloadToHash = modifiedPayload;
    try {
      payloadToHash = JSON.parse(modifiedPayload);
    } catch {
      // Broken JSON — hash the raw string so user can see mismatch
    }

    hashComplaintPayload(payloadToHash).then((hash) => {
      if (isMounted) {
        setLiveHash(hash);
        setIsCalculating(false);
      }
    });

    return () => { isMounted = false; };
  }, [modifiedPayload]);

  // ── Inject malicious payload ──
  const handleInject = () => {
    if (!report) return;

    // Cache the original before overwriting so we can restore later
    if (!report.originalPayload) {
      report.originalPayload = JSON.parse(JSON.stringify(report.encryptedPayload));
    }

    try {
      report.encryptedPayload = JSON.parse(modifiedPayload);
    } catch {
      report.encryptedPayload = modifiedPayload;
    }

    complaints?.updateIntegrityStatus?.(report.id, "unverified");

    alert(
      "☠️ DATABASE BREACH SUCCESSFUL!\n\nThe payload has been maliciously overwritten.\nGo to the Auditor view and click 'RUN CHECK' to detect the tamper."
    );
  };

  // ── Restore original payload ──
  const handleRestoreDatabase = () => {
    if (!report?.originalPayload) return;
    report.encryptedPayload = report.originalPayload;
    setModifiedPayload(formatPayload(report.originalPayload));
    complaints?.updateIntegrityStatus?.(report.id, "unverified");
    alert("✅ DATABASE RESTORED!\n\nThe original safe payload has been recovered. The hash will now match the blockchain.");
  };

  const isTextTampered  = !!(report && liveHash && liveHash !== report.sha256Hash);
  const isDatabaseHacked = !!report?.originalPayload;

  // ── Empty state ──
  if (validReports.length === 0) {
    return (
      <Modal onClose={onClose}>
        <div style={{ textAlign: "center", padding: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>📭</div>
          <h2 style={{ color: "#fff", fontFamily: "'Space Mono',monospace" }}>
            No Valid Reports
          </h2>
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 12 }}>
            Submit at least one real report to use the Tamper Lab.
          </p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose}>
      {/* ── Header ── */}
      <div
        style={{
          marginBottom: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <div
            style={{
              fontSize: 10,
              color: "#EF4444",
              fontFamily: "'Space Mono',monospace",
              letterSpacing: 2,
              marginBottom: 4,
            }}
          >
            🧪 DEMO ENVIRONMENT
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: "#fff", margin: 0 }}>
            Integrity Tamper Lab
          </h2>
        </div>

        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          style={{
            ...inputStyle,
            width: "auto",
            maxWidth: "250px",
            padding: "6px 12px",
            fontSize: 11,
            background: "rgba(239,68,68,0.1)",
            borderColor: "rgba(239,68,68,0.3)",
            color: "#EF4444",
          }}
        >
          {validReports.map((r) => (
            <option key={r.id} value={r.id}>
              #{r.id} — {r.title.slice(0, 20)}...
            </option>
          ))}
        </select>
      </div>

      {report && (
        <>
          {/* ── Hash comparison display ── */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
              marginBottom: 20,
              padding: "16px",
              background: "rgba(0,0,0,0.4)",
              borderRadius: 12,
              border: `1px solid ${
                isTextTampered ? "rgba(239,68,68,0.3)" : "rgba(0,255,136,0.3)"
              }`,
              transition: "all 0.3s",
            }}
          >
            <div style={{ textAlign: "right", flex: 1, overflow: "hidden" }}>
              <div
                style={{
                  fontSize: 9,
                  color: "rgba(255,255,255,0.4)",
                  letterSpacing: 1.5,
                  textTransform: "uppercase",
                  marginBottom: 4,
                }}
              >
                Blockchain Hash
              </div>
              <div
                style={{
                  fontFamily: "'Space Mono',monospace",
                  fontSize: 10,
                  color: "#00FF88",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                  overflow: "hidden",
                }}
              >
                {report.sha256Hash}
              </div>
            </div>

            <div
              style={{
                fontSize: 20,
                animation: isCalculating ? "pulse 0.5s infinite" : "none",
              }}
            >
              {isCalculating ? "⏳" : isTextTampered ? "❌" : "✅"}
            </div>

            <div style={{ textAlign: "left", flex: 1, overflow: "hidden" }}>
              <div
                style={{
                  fontSize: 9,
                  color: "rgba(255,255,255,0.4)",
                  letterSpacing: 1.5,
                  textTransform: "uppercase",
                  marginBottom: 4,
                }}
              >
                Live Payload Hash
              </div>
              <div
                style={{
                  fontFamily: "'Space Mono',monospace",
                  fontSize: 10,
                  color: isTextTampered ? "#EF4444" : "#00FF88",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                  overflow: "hidden",
                  transition: "color 0.3s",
                }}
              >
                {liveHash || "Calculating..."}
              </div>
            </div>
          </div>

          {/* ── Editable payload textarea ── */}
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                marginBottom: 8,
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  color: "rgba(255,255,255,0.6)",
                  textTransform: "uppercase",
                  letterSpacing: 1.5,
                }}
              >
                IPFS Storage Data (Editable)
              </div>

              {isDatabaseHacked && (
                <button
                  onClick={handleRestoreDatabase}
                  style={{
                    background: "rgba(0,255,136,0.1)",
                    border: "1px solid rgba(0,255,136,0.3)",
                    color: "#00FF88",
                    borderRadius: 4,
                    padding: "4px 10px",
                    fontSize: 9,
                    cursor: "pointer",
                    fontFamily: "'Space Mono',monospace",
                    fontWeight: 700,
                  }}
                >
                  ⟲ RESTORE SAFE DATABASE
                </button>
              )}
            </div>

            <textarea
              value={modifiedPayload}
              onChange={(e) => setModifiedPayload(e.target.value)}
              spellCheck="false"
              style={{
                ...inputStyle,
                minHeight: 180,
                fontFamily: "'Space Mono',monospace",
                fontSize: 11,
                lineHeight: 1.5,
                whiteSpace: "pre-wrap",
                background: "rgba(0,0,0,0.6)",
                borderColor: isTextTampered
                  ? "rgba(239,68,68,0.5)"
                  : "rgba(255,255,255,0.1)",
                color: isTextTampered ? "#EF4444" : "rgba(255,255,255,0.8)",
                transition: "all 0.3s",
              }}
            />
          </div>

          {/* ── Inject button ── */}
          <button
            onClick={handleInject}
            disabled={!isTextTampered}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: 8,
              fontWeight: 700,
              fontFamily: "'Space Mono',monospace",
              fontSize: 12,
              cursor: isTextTampered ? "pointer" : "not-allowed",
              letterSpacing: 1,
              transition: "all 0.3s",
              background: isTextTampered
                ? "rgba(239,68,68,0.15)"
                : "rgba(255,255,255,0.05)",
              border: isTextTampered
                ? "1px solid rgba(239,68,68,0.5)"
                : "1px solid rgba(255,255,255,0.1)",
              color: isTextTampered ? "#EF4444" : "rgba(255,255,255,0.3)",
            }}
          >
            {isTextTampered
              ? "💾 OVERWRITE DATABASE PAYLOAD"
              : "EDIT PAYLOAD TO ENABLE INJECTION"}
          </button>
        </>
      )}
    </Modal>
  );
}
