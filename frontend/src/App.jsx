/**
 * WhistleChain — App.jsx
 * Pure orchestration. No Web3 logic here — everything lives in context/hooks.
 */

import { useState, useMemo, useCallback } from "react";
import { DashboardLayout }   from "./layouts/DashboardLayout.jsx";
import { ReportCard }        from "./components/ReportCard.jsx";
import { StatCard }          from "./components/Badges.jsx";
import { SubmitReportModal } from "./components/SubmitReportModal.jsx";
import { DetailModal }       from "./components/DetailModal.jsx";
import { TamperLabModal }    from "./components/TamperLabModal.jsx";
import { useWhistleChain }   from "./context/WhistleChainContext.jsx";
import { verifyHash }        from "./utils/crypto.js";
import { inputStyle, STATUSES, CATEGORIES_ALL } from "./constants/index.js";
import { exportReportsToCSV } from "./utils/helpers.js";

function Dashboard() {
  const {
    wallet, contractInstance, complaints,
    isAuditor, displayReports, liveReports,
  } = useWhistleChain();

  const [filterStatus,    setFilterStatus]    = useState("All");
  const [filterCategory,  setFilterCategory]  = useState("All");
  const [searchQuery,     setSearchQuery]     = useState("");
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [detailReport,    setDetailReport]    = useState(null);
  const [showTamperLab,   setShowTamperLab]   = useState(false);
  const [verifyingId,     setVerifyingId]     = useState(null);

  const filtered = useMemo(() => displayReports.filter((r) => {
    const ms = filterStatus   === "All" || r.status   === filterStatus;
    const mc = filterCategory === "All" || r.category === filterCategory;
    const mq = !searchQuery
      || r.title.toLowerCase().includes(searchQuery.toLowerCase())
      || r.description.toLowerCase().includes(searchQuery.toLowerCase());
    return ms && mc && mq;
  }), [displayReports, filterStatus, filterCategory, searchQuery]);

  const stats = useMemo(() => ({
    total:         displayReports.length,
    pending:       displayReports.filter((r) => r.status === "Pending").length,
    investigating: displayReports.filter((r) => r.status === "Investigating").length,
    resolved:      displayReports.filter((r) => r.status === "Resolved").length,
  }), [displayReports]);

  const handleVerifyCard = useCallback(async (reportId) => {
    setVerifyingId(reportId);
    const report = liveReports.find((r) => r.id === reportId);
    let intact = true;
    if (report?.encryptedPayload && report?.sha256Hash) {
      intact = await verifyHash(report.encryptedPayload, report.sha256Hash);
    } else if (contractInstance) {
      try {
        const c = await contractInstance.getComplaint(reportId);
        intact = c.sha256Hash !== "0x" + "0".repeat(64);
      } catch { intact = true; }
    } else {
      intact = report?.integrityStatus !== "tampered";
    }
    complaints.updateIntegrityStatus(reportId, intact ? "verified" : "tampered");
    setVerifyingId(null);
  }, [liveReports, contractInstance, complaints]);

  const handleNewReport    = useCallback((r) => complaints.addLocalReport(r),           [complaints]);
  const handleUpdateStatus = useCallback((id, s) => complaints.updateLocalStatus(id, s), [complaints]);

  return (
    <>
      {/* ── Page heading ── */}
      <div style={{ marginBottom:24, display:"flex", justifyContent:"space-between", alignItems:"flex-end" }}>
        <div>
          <div style={{ fontSize:10, color:"rgba(0,255,136,0.6)", fontFamily:"'Space Mono',monospace", letterSpacing:2, marginBottom:4 }}>
            {isAuditor ? "AUDITOR PANEL" : "WHISTLEBLOWER PORTAL"}
          </div>
          <h1 style={{ fontSize:28, fontWeight:800, letterSpacing:-0.5 }}>
            {isAuditor ? "All Complaints" : "My Reports"}
          </h1>
        </div>
        <div style={{ display:"flex", gap:12 }}>
          <button onClick={() => setShowTamperLab(true)} style={{ display:"flex", alignItems:"center", gap:8, background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.3)", borderRadius:10, padding:"10px 18px", color:"#EF4444", fontWeight:700, fontFamily:"'Space Mono',monospace", fontSize:11, cursor:"pointer", letterSpacing:1, transition:"all 0.2s" }} onMouseEnter={(e) => e.currentTarget.style.background="rgba(239,68,68,0.2)"} onMouseLeave={(e) => e.currentTarget.style.background="rgba(239,68,68,0.1)"}>
            🧪 TAMPER LAB
          </button>
          <button onClick={() => setShowSubmitModal(true)} style={{ display:"flex", alignItems:"center", gap:8, background:"linear-gradient(135deg,#00FF88,#00CC6E)", border:"none", borderRadius:10, padding:"10px 18px", color:"#0A0A0A", fontWeight:700, fontFamily:"'Space Mono',monospace", fontSize:11, cursor:"pointer", letterSpacing:1 }}>
            + FILE REPORT
          </button>
        </div>
      </div>

      {/* ── Stats ── */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:24 }}>
        <StatCard label="Total Reports" value={complaints.loading ? "…" : stats.total}         accent="#00FF88" icon="📋" />
        <StatCard label="Pending"       value={complaints.loading ? "…" : stats.pending}       accent="#F59E0B" icon="⏳" />
        <StatCard label="Investigating" value={complaints.loading ? "…" : stats.investigating} accent="#3B82F6" icon="🔍" />
        <StatCard label="Resolved"      value={complaints.loading ? "…" : stats.resolved}      accent="#10B981" icon="✅" />
      </div>

      {/* ── Filters ── */}
      <div style={{ display:"flex", gap:10, marginBottom:20, flexWrap:"wrap", background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.06)", borderRadius:12, padding:12 }}>
        <input placeholder="🔍  Search reports..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ ...inputStyle, width:"auto", flex:1, minWidth:180, fontSize:12, padding:"8px 12px" }} />
        
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ ...inputStyle, width:"auto", fontSize:11, padding:"8px 12px" }}>
          <option value="All">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} style={{ ...inputStyle, width:"auto", fontSize:11, padding:"8px 12px" }}>
          {CATEGORIES_ALL.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        {/* The export button must go OUTSIDE the select tags! */}
        {isAuditor && (
          <button
            onClick={() => exportReportsToCSV(filtered)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "rgba(59,130,246,0.1)",
              border: "1px solid rgba(59,130,246,0.3)",
              color: "#3B82F6",
              padding: "8px 12px",
              borderRadius: 8,
              fontSize: 11,
              fontFamily: "'Space Mono',monospace",
              cursor: "pointer",
              marginLeft: "auto" // Pushes it to the right side of the filter bar
            }}
          >
            📥 EXPORT CSV
          </button>
        )}

        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
          {complaints.loading && <span style={{ fontSize:10, color:"rgba(0,255,136,0.5)", fontFamily:"'Space Mono',monospace" }}>⟳ syncing chain...</span>}
          <span style={{ fontSize:10, color:"rgba(255,255,255,0.3)", fontFamily:"'Space Mono',monospace" }}>
            {filtered.length} result{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* ── Error ── */}
      {complaints.error && (
        <div style={{ padding:"16px 20px", background:"rgba(239,68,68,0.05)", border:"1px solid rgba(239,68,68,0.15)", borderRadius:10, marginBottom:16, fontSize:12, color:"rgba(239,68,68,0.7)", fontFamily:"'Space Mono',monospace" }}>
          ❌ {complaints.error}
        </div>
      )}

      {/* ── Report grid or empty state ── */}
      {filtered.length > 0 ? (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(400px,1fr))", gap:12 }}>
          {filtered.map((r) => (
            <ReportCard key={r.id} report={r} isAuditor={isAuditor}
              onViewDetails={setDetailReport} onUpdateStatus={setDetailReport}
              onVerify={handleVerifyCard} verifyingId={verifyingId} />
          ))}
        </div>
      ) : (
        <div style={{ textAlign:"center", padding:"60px 20px" }}>
          <div style={{ fontSize:40, marginBottom:12 }}>{complaints.loading ? "⟳" : isAuditor ? "🔎" : "📭"}</div>
          <div style={{ fontFamily:"'Space Mono',monospace", fontSize:13, color:"rgba(255,255,255,0.3)" }}>
            {complaints.loading
              ? "Loading from chain..."
              : isAuditor
              ? "No reports match your filters."
              : "You have not filed any reports yet."}
          </div>
        </div>
      )}

      {/* ── Modals ── */}
      {showSubmitModal && (
        <SubmitReportModal onClose={() => setShowSubmitModal(false)} onSubmit={handleNewReport} contract={contractInstance} walletAddress={wallet.account} />
      )}
      {detailReport && (
        <DetailModal report={detailReport} onClose={() => setDetailReport(null)} isAuditor={isAuditor} onUpdateStatus={handleUpdateStatus} contract={contractInstance} />
      )}
      {showTamperLab && (
        <TamperLabModal reports={liveReports} complaints={complaints} onClose={() => setShowTamperLab(false)} />
      )}
    </>
  );
}

export default function App() {
  return (
    <DashboardLayout>
      <Dashboard />
    </DashboardLayout>
  );
}
