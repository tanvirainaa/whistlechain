/**
 * WhistleChain — Tamper Detection & Verification Layer (Objective 1, Part B)
 *
 * Sits on top of crypto.js. Connects IPFS-fetched payloads to
 * blockchain-stored hashes and surfaces integrity status to the UI.
 *
 * Core tamper-detection logic:
 *   H(C_current) ≠ H(C_blockchain)  →  TAMPERED
 *   H(C_current) = H(C_blockchain)  →  INTACT
 */

import { hashComplaintPayload, verifyHash } from "./crypto.js";

// ─────────────────────────────────────────────
// IPFS FETCH HELPER
// ─────────────────────────────────────────────

/**
 * Fetches encrypted payload JSON from IPFS via a public gateway.
 * Falls back through multiple gateways if the first fails.
 * @param {string} cid  IPFS content identifier (e.g. "QmXoypiz...")
 * @returns {Promise<{iv: string, ciphertext: string}>}
 */
async function fetchFromIPFS(cid) {
  const gateways = [
    `https://gateway.pinata.cloud/ipfs/${cid}`,
    `https://ipfs.io/ipfs/${cid}`,
    `https://cloudflare-ipfs.com/ipfs/${cid}`,
  ];

  for (const url of gateways) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const data = await res.json();
      // Validate shape
      if (typeof data.iv === "string" && typeof data.ciphertext === "string") {
        return data;
      }
    } catch {
      // Try next gateway
    }
  }
  throw new Error(`Failed to fetch CID ${cid} from all IPFS gateways`);
}

// ─────────────────────────────────────────────
// 1. SINGLE COMPLAINT VERIFICATION
// ─────────────────────────────────────────────

/**
 * Verifies the integrity of one complaint by comparing its current
 * IPFS payload against the hash stored on the smart contract.
 *
 * @param {string|number} complaintId   The complaint ID
 * @param {object} contract             ethers.js contract instance
 * @param {string} [ipfsGateway]        Optional custom IPFS gateway base URL
 * @returns {Promise<VerificationResult>}
 *
 * @typedef {Object} VerificationResult
 * @property {string|number} complaintId
 * @property {string}  storedHash    — from blockchain
 * @property {string}  computedHash  — from current IPFS data
 * @property {boolean} intact        — true if hashes match
 * @property {Date}    checkedAt
 * @property {string}  ipfsCID
 * @property {string|null} error     — null if no error
 */
export async function verifyComplaintIntegrity(complaintId, contract, ipfsGateway) {
  const result = {
    complaintId,
    storedHash: null,
    computedHash: null,
    intact: false,
    checkedAt: new Date(),
    ipfsCID: null,
    error: null,
  };

  try {
    // 1. Fetch complaint data from the smart contract
    const complaint = await contract.getComplaint(complaintId);
    result.storedHash = complaint.sha256Hash;
    result.ipfsCID = complaint.ipfsCID;

    // 2. Fetch the current encrypted payload from IPFS
    const encryptedPayload = await fetchFromIPFS(complaint.ipfsCID);

    // 3. Recompute H(C_current)
    result.computedHash = await hashComplaintPayload(encryptedPayload);

    // 4. Compare: H(C_current) vs H(C_blockchain)
    result.intact = await verifyHash(encryptedPayload, complaint.sha256Hash);
  } catch (err) {
    result.error = err.message;
    result.intact = false;
  }

  return result;
}

// ─────────────────────────────────────────────
// 2. BATCH VERIFICATION
// ─────────────────────────────────────────────

/**
 * Verifies multiple complaints in parallel and returns a summary.
 *
 * @param {Array<string|number>} complaintIds
 * @param {object} contract   ethers.js contract instance
 * @param {string} [ipfsGateway]
 * @returns {Promise<BatchVerifyResult>}
 *
 * @typedef {Object} BatchVerifyResult
 * @property {VerificationResult[]} results
 * @property {{ total: number, intact: number, tampered: number, errors: number }} summary
 */
export async function batchVerify(complaintIds, contract, ipfsGateway) {
  // Run all verifications in parallel
  const results = await Promise.all(
    complaintIds.map((id) => verifyComplaintIntegrity(id, contract, ipfsGateway))
  );

  const summary = {
    total: results.length,
    intact: results.filter((r) => r.intact && !r.error).length,
    tampered: results.filter((r) => !r.intact && !r.error).length,
    errors: results.filter((r) => Boolean(r.error)).length,
  };

  return { results, summary };
}

// ─────────────────────────────────────────────
// 3. VERIFICATION REPORT GENERATOR
// ─────────────────────────────────────────────

/**
 * Generates a human-readable plain-text audit report from batchVerify output.
 *
 * @param {BatchVerifyResult} batchResult
 * @returns {string} Formatted report string
 */
export function generateVerificationReport(batchResult) {
  const { results, summary } = batchResult;
  const timestamp = new Date().toISOString();

  const divider = "═".repeat(54);
  const thinLine = "─".repeat(54);

  let report = `
WHISTLECHAIN INTEGRITY REPORT
${divider}
Generated : ${timestamp}
${thinLine}
Total Checked : ${summary.total}
Intact        : ${summary.intact}
Tampered      : ${summary.tampered}
Errors        : ${summary.errors}
${divider}

COMPLAINT DETAILS:
${thinLine}
`.trimStart();

  for (const r of results) {
    const id = String(r.complaintId).padStart(4, "0");
    const cid = r.ipfsCID
      ? r.ipfsCID.slice(0, 16) + "..."
      : "unavailable";

    if (r.error) {
      report += `[ID #${id}] ⚠  ERROR      CID: ${cid}\n`;
      report += `           Error: ${r.error}\n`;
    } else if (r.intact) {
      const hash = r.storedHash ? r.storedHash.slice(0, 18) + "..." : "—";
      report += `[ID #${id}] ✓  INTACT     CID: ${cid}  Hash: ${hash}\n`;
    } else {
      const stored = r.storedHash ? r.storedHash.slice(0, 18) + "..." : "—";
      const computed = r.computedHash ? r.computedHash.slice(0, 18) + "..." : "—";
      report += `[ID #${id}] ✗  TAMPERED   CID: ${cid}\n`;
      report += `           Stored  : ${stored}\n`;
      report += `           Computed: ${computed}\n`;
    }
  }

  report += `\n${divider}\n`;
  report += summary.tampered === 0 && summary.errors === 0
    ? "VERDICT: All complaints verified INTACT. No tampering detected.\n"
    : `VERDICT: ${summary.tampered} tampered, ${summary.errors} error(s) detected. Requires audit.\n`;
  report += `${divider}\n`;

  return report;
}

// ─────────────────────────────────────────────
// MOCK VERSION (for use without a live contract)
// ─────────────────────────────────────────────

/**
 * Verifies integrity using only local data (no contract/IPFS needed).
 * Used by the dashboard before the blockchain is wired up.
 *
 * @param {{ iv: string, ciphertext: string }} encryptedPayload
 * @param {string} storedHashBytes32
 * @returns {Promise<boolean>}
 */
export async function verifyHashLocally(encryptedPayload, storedHashBytes32) {
  return verifyHash(encryptedPayload, storedHashBytes32);
}