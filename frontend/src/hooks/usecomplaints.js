/**
 * WhistleChain — useComplaints  (v2)
 *
 * Changes from v1:
 * - Updated IPFS gateway list (Cloudflare is dead, Pinata CORS-blocked on free tier)
 * - IPFS fetch failures are silent — mapComplaint handles null gracefully
 * - fetchAll is stable (no unnecessary re-runs)
 */

import { useState, useEffect, useCallback, useRef } from "react";

// ─── IPFS Gateways (updated June 2025) ───────────────────────────────────────
// Cloudflare (cloudflare-ipfs.com) — SHUT DOWN
// Pinata public gateway — CORS-blocked on free tier from localhost
// ipfs.io — overloaded/unreliable
// Using Protocol Labs dweb.link + w3s.link as primaries
const IPFS_GATEWAYS = [
  (cid) => `https://dweb.link/ipfs/${cid}`,
  (cid) => `https://w3s.link/ipfs/${cid}`,
  (cid) => `https://ipfs.io/ipfs/${cid}`,
];

const STATUS_MAP = ["Pending", "Investigating", "Resolved", "Rejected"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function fetchIPFSPayload(cid) {
  for (const gateway of IPFS_GATEWAYS) {
    try {
      const res = await fetch(gateway(cid), {
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) continue;
      return await res.json();
    } catch { /* try next */ }
  }
  return null; // all gateways failed — caller handles gracefully
}

function mapComplaint(raw, ipfsData) {
  return {
    id:               Number(raw.id),
    author:           raw.submitter,
    // Title: use localStorage cache (set at submit time) → IPFS data → fallback
    title:            localStorage.getItem(`wc_title_${Number(raw.id)}`)
                      || ipfsData?.title
                      || `Complaint #${raw.id}`,
    description:      ipfsData?.description || "Encrypted — provide your key to decrypt.",
    category:         raw.category,
    ipfsHash:         raw.ipfsCID,
    sha256Hash:       raw.sha256Hash,
    status:           STATUS_MAP[Number(raw.status)] || "Pending",
    timestamp:        Number(raw.timestamp),
    integrityStatus:  "unverified",
    encryptedPayload: ipfsData
      ? { iv: ipfsData.iv, ciphertext: ipfsData.ciphertext }
      : null,
  };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useComplaints(contract) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  const listenersRef   = useRef([]);
  // Prevent duplicate fetches if contract reference changes rapidly
  const fetchingRef    = useRef(false);

  const fetchAll = useCallback(async () => {
    if (!contract || fetchingRef.current) return;
    fetchingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const ids = await contract.getAllComplaintIds();
      if (ids.length === 0) {
        setReports([]);
        return;
      }

      const rawComplaints = await Promise.all(
        ids.map((id) => contract.getComplaint(id))
      );

      // Fetch IPFS in parallel — failures return null, not thrown
      const ipfsPayloads = await Promise.all(
        rawComplaints.map((c) => fetchIPFSPayload(c.ipfsCID))
      );

      const mapped = rawComplaints
        .map((raw, i) => mapComplaint(raw, ipfsPayloads[i]))
        .sort((a, b) => b.timestamp - a.timestamp);

      setReports(mapped);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [contract]);

  // Initial fetch + real-time event subscriptions
  useEffect(() => {
    if (!contract) return;

    fetchAll();

    const onSubmitted = async (id) => {
      try {
        const raw     = await contract.getComplaint(id);
        const payload = await fetchIPFSPayload(raw.ipfsCID);
        const mapped  = mapComplaint(raw, payload);
        setReports((prev) =>
          prev.find((r) => r.id === mapped.id) ? prev : [mapped, ...prev]
        );
      } catch {
        fetchAll();
      }
    };

    const onStatusUpdated = (id, newStatus) => {
      setReports((prev) =>
        prev.map((r) =>
          r.id === Number(id)
            ? { ...r, status: STATUS_MAP[Number(newStatus)] || r.status }
            : r
        )
      );
    };

    contract.on("ComplaintSubmitted", onSubmitted);
    contract.on("StatusUpdated",      onStatusUpdated);

    listenersRef.current = [
      () => contract.off("ComplaintSubmitted", onSubmitted),
      () => contract.off("StatusUpdated",      onStatusUpdated),
    ];

    return () => {
      listenersRef.current.forEach((unsub) => unsub());
      listenersRef.current = [];
    };
  }, [contract, fetchAll]);

  // ── Local state mutators ──────────────────────────────────────────────────

  const addLocalReport = useCallback((report) => {
    // Cache the title in localStorage so it survives IPFS fetch failures
    if (report.id && report.title) {
      try { localStorage.setItem(`wc_title_${report.id}`, report.title); } catch { /* ignore */ }
    }
    setReports((prev) => [report, ...prev]);
  }, []);

  const updateLocalStatus = useCallback((id, newStatus) => {
    setReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
    );
  }, []);

  const updateIntegrityStatus = useCallback((id, integrityStatus) => {
    setReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, integrityStatus } : r))
    );
  }, []);

  return {
    reports,
    loading,
    error,
    refresh: fetchAll,
    addLocalReport,
    updateLocalStatus,
    updateIntegrityStatus,
  };
}
