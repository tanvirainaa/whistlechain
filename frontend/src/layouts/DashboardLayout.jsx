/**
 * WhistleChain — DashboardLayout
 * Owns all persistent chrome: global CSS, sticky header, grid bg, blockchain footer.
 */

import { GlitchText }     from "../components/Primitives.jsx";
import { useWhistleChain } from "../context/WhistleChainContext.jsx";

// ─── Global CSS ───────────────────────────────────────────────────────────────

const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;700;800&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #080808; color: #fff; }
  ::-webkit-scrollbar          { width: 4px; }
  ::-webkit-scrollbar-track    { background: rgba(255,255,255,0.02); }
  ::-webkit-scrollbar-thumb    { background: rgba(0,255,136,0.2); border-radius: 2px; }
  .glitch-text                 { animation: glitch 4s infinite; }
  input:focus, select:focus, textarea:focus { border-color: rgba(0,255,136,0.4) !important; }
  option                       { background: #0D0D0D; color: #fff; }

  @keyframes glitch {
    0%, 90%, 100% { clip-path: none; transform: none; }
    92%  { clip-path: polygon(0 10%,100% 10%,100% 25%,0 25%);  transform: translateX(-2px); }
    94%  { clip-path: polygon(0 50%,100% 50%,100% 65%,0 65%);  transform: translateX(2px); }
    96%  { clip-path: polygon(0 30%,100% 30%,100% 45%,0 45%);  transform: translateX(-1px); }
    98%  { clip-path: none; transform: none; }
  }
  @keyframes progress {
    0%   { width: 0%; }
    60%  { width: 85%; }
    100% { width: 100%; }
  }
  @keyframes pulse-ring {
    0%   { transform: scale(0.9); opacity: 1; }
    100% { transform: scale(1.4); opacity: 0; }
  }
  @keyframes blink {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0; }
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.5; }
  }
`;

// ─── Header ───────────────────────────────────────────────────────────────────

function Header() {
  const { wallet, demoRole, setDemoRole, deployInfo } = useWhistleChain();

  return (
    <header style={{ position:"sticky", top:0, zIndex:100, background:"rgba(8,8,8,0.9)", backdropFilter:"blur(20px)", borderBottom:"1px solid rgba(255,255,255,0.05)", padding:"0 24px" }}>
      <div style={{ maxWidth:1200, margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"space-between", height:60 }}>

        {/* Logo */}
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:32, height:32, borderRadius:8, background:"linear-gradient(135deg,#00FF88,#00CC6E)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, position:"relative" }}>
            🛡
            <div style={{ position:"absolute", inset:-2, borderRadius:10, border:"1px solid rgba(0,255,136,0.3)", animation:"pulse-ring 2s ease-out infinite" }} />
          </div>
          <div>
            <div style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:15, letterSpacing:1 }}>
              <GlitchText text="WHISTLECHAIN" />
            </div>
            <div style={{ fontSize:9, color:"rgba(0,255,136,0.5)", letterSpacing:2, textTransform:"uppercase" }}>
              Blockchain Whistleblower System
            </div>
          </div>
        </div>

        {/* Right controls */}
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>

          {!deployInfo && (
            <div style={{ fontSize:10, color:"#F59E0B", fontFamily:"'Space Mono',monospace", padding:"4px 10px", background:"rgba(245,158,11,0.08)", border:"1px solid rgba(245,158,11,0.2)", borderRadius:6 }}>
              ⚠ Contract not deployed — demo mode
            </div>
          )}

          {wallet.wrongNetwork && (
            <button onClick={wallet.switchNetwork} style={{ fontSize:10, color:"#EF4444", fontFamily:"'Space Mono',monospace", padding:"4px 10px", background:"rgba(239,68,68,0.08)", border:"1px solid rgba(239,68,68,0.2)", borderRadius:6, cursor:"pointer" }}>
              ⚠ Wrong network — click to switch
            </button>
          )}

          {/* Role toggle */}
          <div style={{ display:"flex", background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:8, padding:3, gap:3 }}>
            {["user","auditor"].map((r) => (
              <button key={r} onClick={() => setDemoRole(r)} style={{ padding:"5px 12px", borderRadius:6, border:"none", cursor:"pointer", background: demoRole===r ? (r==="auditor" ? "rgba(0,255,136,0.15)" : "rgba(59,130,246,0.15)") : "transparent", color: demoRole===r ? (r==="auditor" ? "#00FF88" : "#3B82F6") : "rgba(255,255,255,0.3)", fontSize:10, fontFamily:"'Space Mono',monospace", textTransform:"uppercase", letterSpacing:1, transition:"all 0.2s" }}>
                {r === "auditor" ? "🔐 Auditor" : "👤 User"}
              </button>
            ))}
          </div>

          {/* Wallet */}
          {wallet.connected ? (
            <div style={{ display:"flex", alignItems:"center", gap:8, background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:8, padding:"6px 12px" }}>
              <div style={{ width:6, height:6, borderRadius:"50%", background:"#00FF88", boxShadow:"0 0 6px #00FF88" }} />
              <span style={{ fontSize:11, fontFamily:"'Space Mono',monospace", color:"rgba(255,255,255,0.6)" }}>{wallet.shortAddress}</span>
              <button onClick={wallet.disconnect} style={{ fontSize:9, color:"rgba(255,255,255,0.3)", background:"none", border:"none", cursor:"pointer", fontFamily:"'Space Mono',monospace" }}>✕</button>
            </div>
          ) : (
            <button onClick={wallet.connect} disabled={wallet.loading} style={{ display:"flex", alignItems:"center", gap:6, background:"rgba(0,255,136,0.08)", border:"1px solid rgba(0,255,136,0.2)", borderRadius:8, padding:"6px 14px", color:"#00FF88", fontSize:10, fontFamily:"'Space Mono',monospace", cursor: wallet.loading ? "not-allowed" : "pointer", opacity: wallet.loading ? 0.6 : 1, transition:"all 0.2s" }}>
              {wallet.loading ? "CONNECTING..." : "🦊 CONNECT WALLET"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────

function BlockchainFooter() {
  const { wallet, deployInfo, complaints } = useWhistleChain();

  const items = [
    ["NETWORK",    deployInfo ? (deployInfo.network === "hardhat" ? "localhost:8545" : deployInfo.network) : "Demo"],
    ["CHAIN ID",   deployInfo?.chainId || "—"],
    ["CONTRACT",   deployInfo ? `${deployInfo.contractAddress.slice(0,6)}...${deployInfo.contractAddress.slice(-4)}` : "—"],
    ["COMPLAINTS", complaints.loading ? "…" : complaints.reports.length > 0 ? String(complaints.reports.length) : "5 (mock)"],
  ];

  return (
    <div style={{ marginTop:40, padding:"16px 20px", background:"rgba(0,255,136,0.02)", border:"1px solid rgba(0,255,136,0.08)", borderRadius:10, display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10 }}>
      <div style={{ display:"flex", gap:20 }}>
        {items.map(([k, v]) => (
          <div key={k}>
            <div style={{ fontSize:8, color:"rgba(255,255,255,0.2)", letterSpacing:2, textTransform:"uppercase" }}>{k}</div>
            <div style={{ fontSize:10, color:"rgba(0,255,136,0.6)", fontFamily:"'Space Mono',monospace" }}>{v}</div>
          </div>
        ))}
      </div>
      <div style={{ display:"flex", alignItems:"center", gap:6 }}>
        <div style={{ width:5, height:5, borderRadius:"50%", background: wallet.connected ? "#00FF88" : "#F59E0B", animation:"blink 1s infinite" }} />
        <span style={{ fontSize:9, color:"rgba(0,255,136,0.5)", fontFamily:"'Space Mono',monospace", letterSpacing:1 }}>
          {wallet.connected ? "WALLET CONNECTED" : "DEMO MODE — CONNECT WALLET"}
        </span>
      </div>
    </div>
  );
}

// ─── Layout ───────────────────────────────────────────────────────────────────

export function DashboardLayout({ children }) {
  return (
    <>
      <style>{GLOBAL_CSS}</style>
      <div style={{ minHeight:"100vh", background:"#080808", fontFamily:"'Syne',sans-serif" }}>
        {/* Grid background */}
        <div style={{ position:"fixed", inset:0, pointerEvents:"none", backgroundImage:"linear-gradient(rgba(0,255,136,0.02) 1px,transparent 1px),linear-gradient(90deg,rgba(0,255,136,0.02) 1px,transparent 1px)", backgroundSize:"40px 40px" }} />
        <Header />
        <div style={{ maxWidth:1200, margin:"0 auto", padding:"24px" }}>
          {children}
          <BlockchainFooter />
        </div>
      </div>
    </>
  );
}
