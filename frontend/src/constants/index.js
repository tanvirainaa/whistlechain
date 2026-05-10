// ─── Category & Status Constants ──────────────────────────────────────────────

export const CATEGORIES_ALL  = ["All", "Financial Fraud", "Harassment", "Data Breach", "Bribery", "Safety Violation", "Other"];
export const CATEGORIES_FORM = CATEGORIES_ALL.slice(1);
export const STATUSES        = ["Pending", "Investigating", "Resolved", "Rejected"];
export const STATUS_ENUM     = { Pending: 0, Investigating: 1, Resolved: 2, Rejected: 3 };

export const STATUS_CONFIG = {
  Pending:       { color: "#F59E0B", bg: "rgba(245,158,11,0.1)",  border: "rgba(245,158,11,0.3)",  icon: "⏳" },
  Investigating: { color: "#3B82F6", bg: "rgba(59,130,246,0.1)",  border: "rgba(59,130,246,0.3)",  icon: "🔍" },
  Resolved:      { color: "#10B981", bg: "rgba(16,185,129,0.1)",  border: "rgba(16,185,129,0.3)",  icon: "✅" },
  Rejected:      { color: "#EF4444", bg: "rgba(239,68,68,0.1)",   border: "rgba(239,68,68,0.3)",   icon: "❌" },
};

export const CATEGORY_COLORS = {
  "Financial Fraud":  "#F59E0B",
  Harassment:         "#EC4899",
  "Data Breach":      "#8B5CF6",
  Bribery:            "#F97316",
  "Safety Violation": "#EF4444",
  Other:              "#6B7280",
};

// ─── Mock Data ────────────────────────────────────────────────────────────────

export const MOCK_REPORTS = [
  {
    id: 1,
    author: "0xA1B2C3D4E5F6a1b2c3d4e5f6A1B2C3D4E5F6a1b2",
    title: "Financial Fraud in Q3 Procurement",
    description: "Invoices totalling $240,000 were approved without corresponding POs. Vendor Apex Solutions appears to be a shell company linked to CFO associate.",
    category: "Financial Fraud",
    ipfsHash: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
    sha256Hash: null,
    status: "Investigating",
    timestamp: 1718000000,
    integrityStatus: "verified",
  },
  {
    id: 2,
    author: "0xB2C3D4E5F6A7b2c3d4e5f6a7B2C3D4E5F6A7b2c3",
    title: "Workplace Harassment — Engineering Dept",
    description: "Multiple team members subjected to verbal abuse by department head. Three witnesses willing to testify. Incidents occurred during sprint reviews.",
    category: "Harassment",
    ipfsHash: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
    sha256Hash: null,
    status: "Pending",
    timestamp: 1718200000,
    integrityStatus: "unverified",
  },
  {
    id: 3,
    author: "0xC3D4E5F6A7B8c3d4e5f6a7b8C3D4E5F6A7B8c3d4",
    title: "Data Privacy Breach — Customer Records",
    description: "Unauthorized export of 15,000 customer records detected. Access logs show extraction from internal CRM at 02:00 AM on June 12.",
    category: "Data Breach",
    ipfsHash: "QmZ4tDuvesekSs4qM5ZBmgtzsXbDaVqBbCrMZ1YhCiDexn",
    sha256Hash: null,
    status: "Resolved",
    timestamp: 1717800000,
    integrityStatus: "tampered",
  },
  {
    id: 4,
    author: "0xD4E5F6A7B8C9d4e5f6a7b8c9D4E5F6A7B8C9d4e5",
    title: "Bribery — Contract Awarding Process",
    description: "Contract for $1.2M infrastructure project awarded after key decision maker received luxury gifts from vendor. Supporting documents attached.",
    category: "Bribery",
    ipfsHash: "QmRkM2h1WuvV9YPdNVYbKRdAtXsQkBdpS1bQCp4e2dQYUb",
    sha256Hash: null,
    status: "Rejected",
    timestamp: 1717500000,
    integrityStatus: "unverified",
  },
  {
    id: 5,
    author: "0xA1B2C3D4E5F6a1b2c3d4e5f6A1B2C3D4E5F6a1b2",
    title: "Insider Trading — Pre-Merger Leak",
    description: "Stock options purchased by C-suite 3 weeks before merger announcement. Trade volume 40x above baseline. SEC filing discrepancies noted.",
    category: "Financial Fraud",
    ipfsHash: "QmPZ9gcCEpqKTo9ikXEShnTrue14GaXSsMeQmMM8TBXHBG",
    sha256Hash: null,
    status: "Investigating",
    timestamp: 1718400000,
    integrityStatus: "verified",
  },
];

// ─── Shared Style Tokens (referenced by multiple components) ──────────────────

export const inputStyle = {
  width: "100%",
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 8,
  padding: "10px 12px",
  color: "#fff",
  fontSize: 13,
  outline: "none",
  fontFamily: "inherit",
  boxSizing: "border-box",
  transition: "border-color 0.2s",
};

export const labelStyle = {
  display: "block",
  fontSize: 10,
  color: "rgba(255,255,255,0.4)",
  textTransform: "uppercase",
  letterSpacing: 1.5,
  marginBottom: 6,
};

export const primaryBtnStyle = {
  width: "100%",
  padding: "12px",
  background: "linear-gradient(135deg,#00FF88,#00CC6E)",
  border: "none",
  borderRadius: 8,
  color: "#0A0A0A",
  fontWeight: 700,
  fontFamily: "'Space Mono',monospace",
  fontSize: 12,
  cursor: "pointer",
  letterSpacing: 1,
};
