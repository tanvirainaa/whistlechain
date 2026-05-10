/**
 * WhistleChain — shared UI/data helpers
 */

/**
 * Truncates an Ethereum address to "0x1234...abcd" format.
 * @param {string} address
 * @returns {string}
 */
export const truncateAddr = (address) =>
  address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "";

/**
 * Formats a Unix timestamp (seconds) into a human-readable date string.
 * @param {number} timestamp  Unix timestamp in seconds
 * @returns {string}          e.g. "Jun 15, 2024"
 */
export const fmtDate = (timestamp) =>
  new Date(timestamp * 1000).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

/**
 * Loads the deployment config from /deployments/localhost.json at runtime.
 * Falls back to localStorage cache for instant subsequent loads.
 * @returns {Promise<object|null>}
 */
export async function loadDeployment() {
  try {
    const res = await fetch("/deployments/localhost.json");
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
/**
 * Exports an array of complaints to a CSV file and triggers download.
 * @param {Array} reports - The complaints array
 */
export function exportReportsToCSV(reports) {
  if (!reports || reports.length === 0) {
    alert("No reports to export.");
    return;
  }

  // Define CSV headers
  const headers = ["ID", "Category", "Status", "Timestamp", "Submitter", "IPFS_CID", "SHA256_Hash"];
  
  // Map data to rows
  const rows = reports.map(r => [
    r.id,
    `"${r.category}"`,
    `"${r.status}"`,
    fmtDate(r.timestamp),
    r.author,
    r.ipfsHash || "N/A",
    r.sha256Hash || "N/A"
  ]);

  // Combine headers and rows
  const csvContent = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
  
  // Trigger download
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `WhistleChain_Audit_Log_${new Date().toLocaleDateString()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}