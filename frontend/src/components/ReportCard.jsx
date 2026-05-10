/**
 * WhistleChain — ReportCard
 * Grid card representing a single complaint in the dashboard list.
 */

import { StatusBadge, CategoryTag, IntegrityBadge } from "./Badges.jsx";
import { truncateAddr, fmtDate } from "../utils/helpers.js";

/**
 * @param {{
 *   report: object,
 *   isAuditor: boolean,
 *   onViewDetails: Function,
 *   onUpdateStatus: Function,
 *   onVerify: Function,
 *   verifyingId: number|null,
 * }} props
 */
export function ReportCard({
  report,
  isAuditor,
  onViewDetails,
  onUpdateStatus,
  onVerify,
  verifyingId,
}) {
  const isVerifying = verifyingId === report.id;

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.06)",
        borderRadius: 12,
        padding: 20,
        transition: "all 0.2s",
        cursor: "pointer",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "rgba(255,255,255,0.04)";
        e.currentTarget.style.borderColor = "rgba(0,255,136,0.2)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "rgba(255,255,255,0.02)";
        e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)";
      }}
      onClick={() => onViewDetails(report)}
    >
      {/* ── Top Row ── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 12,
        }}
      >
        <div style={{ flex: 1 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 6,
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontFamily: "'Space Mono',monospace",
                fontSize: 10,
                color: "rgba(0,255,136,0.6)",
              }}
            >
              #{String(report.id).padStart(4, "0")}
            </span>
            <CategoryTag category={report.category} />
            <IntegrityBadge
              status={report.integrityStatus || "unverified"}
              loading={isVerifying}
              onClick={(e) => {
                e.stopPropagation();
                onVerify(report.id);
              }}
            />
          </div>
          <h3
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "rgba(255,255,255,0.9)",
              margin: 0,
              lineHeight: 1.4,
            }}
          >
            {report.title}
          </h3>
        </div>
        <StatusBadge status={report.status} />
      </div>

      {/* ── Description Preview ── */}
      <p
        style={{
          fontSize: 12,
          color: "rgba(255,255,255,0.4)",
          margin: "0 0 14px",
          lineHeight: 1.6,
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {report.description}
      </p>

      {/* ── Footer Meta ── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", gap: 16 }}>
          {isAuditor && (
            <span
              style={{
                fontSize: 10,
                color: "rgba(255,255,255,0.3)",
                fontFamily: "'Space Mono',monospace",
              }}
            >
              👤 {truncateAddr(report.author)}
            </span>
          )}
          <span
            style={{
              fontSize: 10,
              color: "rgba(255,255,255,0.3)",
              fontFamily: "'Space Mono',monospace",
            }}
          >
            🕐 {fmtDate(report.timestamp)}
          </span>
          {report.ipfsHash && (
            <span
              style={{
                fontSize: 10,
                color: "rgba(0,255,136,0.4)",
                fontFamily: "'Space Mono',monospace",
              }}
            >
              📎 IPFS
            </span>
          )}
        </div>

        {isAuditor && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onUpdateStatus(report);
            }}
            style={{
              background: "rgba(0,255,136,0.08)",
              border: "1px solid rgba(0,255,136,0.2)",
              color: "#00FF88",
              borderRadius: 6,
              padding: "4px 10px",
              fontSize: 10,
              cursor: "pointer",
              fontFamily: "'Space Mono',monospace",
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = "rgba(0,255,136,0.15)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "rgba(0,255,136,0.08)")
            }
          >
            UPDATE STATUS →
          </button>
        )}
      </div>
    </div>
  );
}
