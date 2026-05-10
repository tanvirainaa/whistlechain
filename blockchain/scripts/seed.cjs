/**
 * WhistleChain — Seed Script (Prompt D)
 *
 * Connects to the deployed WhistleChain contract and submits
 * 3 realistic mock complaints that mirror the dashboard mock data.
 * Updates complaint #1 to "Investigating" status.
 *
 * Usage (run AFTER deploy.js):
 *   npx hardhat run scripts/seed.js --network localhost
 *   npx hardhat run scripts/seed.js --network ganache
 *
 * Reads the deployed contract address from deployments/localhost.json
 */

const { ethers, network } = require("hardhat");
const fs   = require("fs");
const path = require("path");
const crypto = require("crypto");

// ── Helpers ─────────────────────────────────────────────────────

/**
 * Simulates the browser-side AES-256 encryption + SHA-256 hash
 * so we can produce realistic bytes32 values for seeding.
 * In production the browser does this — here Node does it for seeding only.
 */
function mockHashPayload(text) {
  const hash = crypto.createHash("sha256").update(text).digest("hex");
  return "0x" + hash;
}

function mockCID(seed) {
  const hash = crypto.createHash("sha256").update(seed + Date.now()).digest("hex");
  return "Qm" + hash.slice(0, 44).toUpperCase();
}

// ── Mock complaint data (mirrors MOCK_REPORTS in dashboard) ─────

const SEED_COMPLAINTS = [
  {
    category: "Financial Fraud",
    label: "Financial Fraud in Q3 Procurement",
    payloadText: JSON.stringify({
      title: "Financial Fraud in Q3 Procurement",
      description: "Invoices totalling $240,000 approved without POs. Vendor Apex Solutions linked to CFO associate.",
      category: "Financial Fraud",
      submittedAt: new Date().toISOString(),
    }),
  },
  {
    category: "Harassment",
    label: "Workplace Harassment — Engineering Dept",
    payloadText: JSON.stringify({
      title: "Workplace Harassment — Engineering Dept",
      description: "Multiple team members subjected to verbal abuse by department head. Three witnesses willing to testify.",
      category: "Harassment",
      submittedAt: new Date().toISOString(),
    }),
  },
  {
    category: "Data Breach",
    label: "Data Privacy Breach — Customer Records",
    payloadText: JSON.stringify({
      title: "Data Privacy Breach — Customer Records",
      description: "Unauthorized export of 15,000 customer records at 02:00 AM on June 12. CRM access logs attached.",
      category: "Data Breach",
      submittedAt: new Date().toISOString(),
    }),
  },
];

// ────────────────────────────────────────────────────────────────

async function main() {
  console.log("\n╔══════════════════════════════════════════╗");
  console.log("║     WhistleChain — Seed Script           ║");
  console.log("╚══════════════════════════════════════════╝\n");

  // ── Load deployment info ────────────────────────────────────────
  const networkFileName = network.name === "hardhat" ? "localhost" : network.name;
  const deploymentPath  = path.join(__dirname, "..", "deployments", `${networkFileName}.json`);

  if (!fs.existsSync(deploymentPath)) {
    throw new Error(
      `deployments/${networkFileName}.json not found.\n` +
      `Run: npx hardhat run scripts/deploy.js --network ${networkFileName}`
    );
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  console.log("Contract   :", deployment.contractAddress);
  console.log("Network    :", networkFileName);

  // ── Connect to deployed contract ────────────────────────────────
  const [deployer, , , user1, user2] = await ethers.getSigners();
  const contract = await ethers.getContractAt(
    "WhistleChain",
    deployment.contractAddress,
    deployer
  );

  const submitters = [user1 || deployer, user2 || deployer, deployer];

  console.log("\nSubmitting seed complaints...\n");

  const submittedIds = [];

  for (let i = 0; i < SEED_COMPLAINTS.length; i++) {
    const c           = SEED_COMPLAINTS[i];
    const cid         = mockCID(c.label);
    const sha256Hash  = mockHashPayload(c.payloadText);
    const signer      = submitters[i];

    const contractAsUser = contract.connect(signer);
    const tx = await contractAsUser.submitComplaint(cid, sha256Hash, c.category);
    const receipt = await tx.wait();

    // Parse the ComplaintSubmitted event to get the ID
    const event = receipt.logs
      .map(log => { try { return contract.interface.parseLog(log); } catch { return null; } })
      .find(e => e && e.name === "ComplaintSubmitted");

    const complaintId = event ? event.args.id.toString() : (i + 1).toString();
    submittedIds.push(complaintId);

    console.log(`  ✅  #${complaintId.padStart(4, "0")} — ${c.label}`);
    console.log(`       CID  : ${cid.slice(0, 30)}...`);
    console.log(`       Hash : ${sha256Hash.slice(0, 22)}...`);
    console.log(`       Gas  : ${receipt.gasUsed.toString()}`);
    console.log();
  }

  // ── Update complaint #1 to Investigating ───────────────────────
  console.log("Updating complaint #1 → Investigating...");
  const updateTx = await contract.updateStatus(
    1,
    1, // Status.Investigating
    "Initial triage complete. Escalated to financial audit team."
  );
  await updateTx.wait();
  console.log("  ✅  Complaint #1 is now Investigating\n");

  // ── Verification summary ────────────────────────────────────────
  console.log("Verifying seeded data...\n");

  const totalCount = await contract.complaintCount();
  console.log(`  Total complaints on-chain: ${totalCount.toString()}\n`);

  for (const id of submittedIds) {
    const c = await contract.getComplaint(id);
    const statusNames = ["Pending", "Investigating", "Resolved", "Rejected"];
    console.log(`  Complaint #${id}`);
    console.log(`    Category : ${c.category}`);
    console.log(`    Status   : ${statusNames[Number(c.status)]}`);
    console.log(`    Hash     : ${c.sha256Hash.slice(0, 22)}...`);
    console.log(`    Submitter: ${c.submitter}`);
    console.log();
  }

  console.log("╔══════════════════════════════════════════╗");
  console.log("║             Seed Complete                ║");
  console.log(`║  ${totalCount.toString()} complaints on chain${" ".repeat(Math.max(0, 22 - totalCount.toString().length))}           ║`);
  console.log("╚══════════════════════════════════════════╝\n");

  console.log("Next step:");
  console.log("  npx hardhat test\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌  Seed failed:", error.message);
    process.exit(1);
  });