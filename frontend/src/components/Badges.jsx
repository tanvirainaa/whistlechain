/**
 * WhistleChain — Shared display badge and card components
 */

import { STATUS_CONFIG, CATEGORY_COLORS } from "../constants/index.js";

// ─── StatCard ─────────────────────────────────────────────────────────────────

/**
 * Dashboard summary metric card.
 * @param {{ label: string, value: string|number, accent: string, icon: string }} props
 */
export function StatCard({ label, value, accent, icon }) {
  return (
    <div
      style={{
        background: "linear-gradient(135deg,rgba(255,255,255,0.03) 0%,rgba(255,255,255,0.01) 100%)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 12,
        padding: "20px 24px",
        position: "relative",
        overflow: "hidden",
        transition: "border-color 0.3s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = accent + "60")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)")}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 2,
          background: `linear-gradient(90deg,transparent,${accent},transparent)`,
        }}
      />
      <div style={{ fontSize: 24, marginBottom: 8 }}>{icon}</div>
      <div
        style={{
          fontSize: 28,
          fontFamily: "'Space Mono',monospace",
          fontWeight: 700,
          color: accent,
          letterSpacing: -1,
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.4)",
          textTransform: "uppercase",
          letterSpacing: 2,
          marginTop: 4,
        }}
      >
        {label}
      </div>
    </div>
  );
}

// ─── StatusBadge ──────────────────────────────────────────────────────────────

/**
 * Coloured pill badge showing a complaint's status.
 * @param {{ status: string }} props
 */
export function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.Pending;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "3px 10px",
        borderRadius: 20,
        background: cfg.bg,
        border: `1px solid ${cfg.border}`,
        color: cfg.color,
        fontSize: 11,
        fontFamily: "'Space Mono',monospace",
        fontWeight: 600,
        letterSpacing: 0.5,
      }}
    >
      {cfg.icon} {status}
    </span>
  );
}

// ─── CategoryTag ──────────────────────────────────────────────────────────────

/**
 * Small uppercase category label.
 * @param {{ category: string }} props
 */
export function CategoryTag({ category }) {
  const color = CATEGORY_COLORS[category] || "#6B7280";
  return (
    <span
      style={{
        padding: "2px 8px",
        borderRadius: 4,
        background: color + "15",
        border: `1px solid ${color}30`,
        color,
        fontSize: 10,
        fontFamily: "'Space Mono',monospace",
        textTransform: "uppercase",
        letterSpacing: 1,
      }}
    >
      {category}
    </span>
  );
}

// ─── IntegrityBadge ───────────────────────────────────────────────────────────

/**
 * Clickable integrity verification badge.
 * @param {{ status: string, loading: boolean, onClick: Function }} props
 */
export function IntegrityBadge({ status, loading, onClick }) {
  const base = {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    padding: "2px 8px",
    borderRadius: 20,
    fontSize: 10,
    fontFamily: "'Space Mono',monospace",
    cursor: "pointer",
  };

  if (loading)
    return (
      <span
        onClick={onClick}
        style={{
          ...base,
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.1)",
          color: "rgba(255,255,255,0.4)",
          animation: "pulse 1.5s ease-in-out infinite",
        }}
      >
        ◌ CHECKING...
      </span>
    );

  if (status === "verified")
    return (
      <span
        onClick={onClick}
        style={{
          ...base,
          background: "rgba(0,255,136,0.08)",
          border: "1px solid rgba(0,255,136,0.25)",
          color: "#00FF88",
        }}
      >
        🔒 VERIFIED
      </span>
    );

  if (status === "tampered")
    return (
      <span
        onClick={onClick}
        style={{
          ...base,
          background: "rgba(239,68,68,0.1)",
          border: "1px solid rgba(239,68,68,0.3)",
          color: "#EF4444",
          animation: "pulse 2s ease-in-out infinite",
        }}
      >
        ⚠ TAMPERED
      </span>
    );

  return (
    <span
      onClick={onClick}
      style={{
        ...base,
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.1)",
        color: "rgba(255,255,255,0.35)",
      }}
    >
      ◎ CHECK
    </span>
  );
}
