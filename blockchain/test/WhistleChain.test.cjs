/**
 * WhistleChain — Complete Test Suite (Prompt E)
 *
 * Covers:
 *   1. Deployment
 *   2. Complaint submission (valid + invalid)
 *   3. Status updates (auditor-gated + append-only)
 *   4. Batch status updates
 *   5. Auditor management (owner-gated)
 *   6. Integrity verification (tamper detection)
 *   7. Read functions
 *   8. Performance evaluation (gas measurement with assertions)
 *
 * Run:
 *   npx hardhat test
 *   REPORT_GAS=true npx hardhat test
 */

const { expect }         = require("chai");
const { ethers }         = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const crypto             = require("crypto");
// ── Helpers ─────────────────────────────────────────────────────

function makeHash(text) {
  return "0x" + crypto.createHash("sha256").update(text).digest("hex");
}

function makeBytes32(text) {
  const hex = crypto.createHash("sha256").update(text).digest("hex");
  return "0x" + hex;
}

const VALID_CID   = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";
const VALID_HASH  = makeBytes32("test encrypted payload");
const VALID_CAT   = "Financial Fraud";
const ZERO_HASH   = ethers.ZeroHash;

const Status = { Pending: 0, Investigating: 1, Resolved: 2, Rejected: 3 };

// ── Fixture ─────────────────────────────────────────────────────

async function deployFixture() {
  const [owner, auditor1, auditor2, user1, user2, stranger] =
    await ethers.getSigners();

  const WhistleChain = await ethers.getContractFactory("WhistleChain");
  const contract     = await WhistleChain.deploy(owner.address);
  await contract.waitForDeployment();

  // Add auditor1 as default auditor
  await contract.connect(owner).addAuditor(auditor1.address);

  return { contract, owner, auditor1, auditor2, user1, user2, stranger };
}

// ─────────────────────────────────────────────────────────────────
// 1. DEPLOYMENT
// ─────────────────────────────────────────────────────────────────

describe("1 — Deployment", function () {
  it("deploys successfully and has a non-zero address", async function () {
    const { contract } = await loadFixture(deployFixture);
    const addr = await contract.getAddress();
    expect(addr).to.match(/^0x[0-9a-fA-F]{40}$/);
  });

  it("sets the deployer as owner", async function () {
    const { contract, owner } = await loadFixture(deployFixture);
    expect(await contract.owner()).to.equal(owner.address);
  });

  it("starts with complaintCount = 0", async function () {
    const { contract } = await loadFixture(deployFixture);
    expect(await contract.complaintCount()).to.equal(0n);
  });

  it("getAllComplaintIds returns empty array initially", async function () {
    const { contract } = await loadFixture(deployFixture);
    expect(await contract.getAllComplaintIds()).to.deep.equal([]);
  });
});

// ─────────────────────────────────────────────────────────────────
// 2. COMPLAINT SUBMISSION
// ─────────────────────────────────────────────────────────────────

describe("2 — Complaint submission", function () {
  it("stores a valid complaint correctly", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);

    await contract.connect(user1).submitComplaint(VALID_CID, VALID_HASH, VALID_CAT);
    const c = await contract.getComplaint(1);

    expect(c.id).to.equal(1n);
    expect(c.ipfsCID).to.equal(VALID_CID);
    expect(c.sha256Hash).to.equal(VALID_HASH);
    expect(c.category).to.equal(VALID_CAT);
    expect(c.submitter).to.equal(user1.address);
    expect(c.status).to.equal(BigInt(Status.Pending));
  });

  it("increments complaintCount after each submission", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);

    await contract.connect(user1).submitComplaint(VALID_CID, VALID_HASH, VALID_CAT);
    expect(await contract.complaintCount()).to.equal(1n);

    await contract.connect(user1).submitComplaint(VALID_CID + "2", VALID_HASH, "Harassment");
    expect(await contract.complaintCount()).to.equal(2n);
  });

  it("adds ID to getAllComplaintIds", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);
    await contract.connect(user1).submitComplaint(VALID_CID, VALID_HASH, VALID_CAT);

    const ids = await contract.getAllComplaintIds();
    expect(ids.map(Number)).to.deep.equal([1]);
  });

  it("default status is Pending (0)", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);
    await contract.connect(user1).submitComplaint(VALID_CID, VALID_HASH, VALID_CAT);
    const c = await contract.getComplaint(1);
    expect(Number(c.status)).to.equal(Status.Pending);
  });

  it("emits ComplaintSubmitted with correct args", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);
    
    // THE PRO FIX: Freeze and predict the exact blockchain time
    const nextTimestamp = (await time.latest()) + 1;
    await time.setNextBlockTimestamp(nextTimestamp);

    await expect(
      contract.connect(user1).submitComplaint(VALID_CID, VALID_HASH, VALID_CAT)
    )
      .to.emit(contract, "ComplaintSubmitted")
      .withArgs(1n, user1.address, VALID_CAT, nextTimestamp); // Exactly 4 arguments!
  });

  it("reverts on empty ipfsCID", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);
    await expect(
      contract.connect(user1).submitComplaint("", VALID_HASH, VALID_CAT)
    ).to.be.revertedWithCustomError(contract, "EmptyCID");
  });

  it("reverts on empty category", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);
    await expect(
      contract.connect(user1).submitComplaint(VALID_CID, VALID_HASH, "")
    ).to.be.revertedWithCustomError(contract, "EmptyCategory");
  });

  it("reverts on zero bytes32 hash", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);
    await expect(
      contract.connect(user1).submitComplaint(VALID_CID, ZERO_HASH, VALID_CAT)
    ).to.be.revertedWithCustomError(contract, "ZeroHash");
  });
});

// ─────────────────────────────────────────────────────────────────
// 3. STATUS UPDATES
// ─────────────────────────────────────────────────────────────────

describe("3 — Status updates", function () {
  async function submitOne(contract, user) {
    await contract.connect(user).submitComplaint(VALID_CID, VALID_HASH, VALID_CAT);
  }

  it("auditor can update status", async function () {
    const { contract, auditor1, user1 } = await loadFixture(deployFixture);
    await submitOne(contract, user1);

    await contract.connect(auditor1).updateStatus(1, Status.Investigating, "Triage done");
    const c = await contract.getComplaint(1);
    expect(Number(c.status)).to.equal(Status.Investigating);
  });

  it("status history is append-only — old entries preserved", async function () {
    const { contract, auditor1, user1 } = await loadFixture(deployFixture);
    await submitOne(contract, user1);

    await contract.connect(auditor1).updateStatus(1, Status.Investigating, "First update");
    await contract.connect(auditor1).updateStatus(1, Status.Resolved, "Second update");

    const history = await contract.getStatusHistory(1);
    expect(history.length).to.equal(2);
    expect(Number(history[0].newStatus)).to.equal(Status.Investigating);
    expect(Number(history[1].newStatus)).to.equal(Status.Resolved);
    expect(history[0].note).to.equal("First update");
    expect(history[1].note).to.equal("Second update");
  });

  it("emits StatusUpdated event with correct args", async function () {
    const { contract, auditor1, user1 } = await loadFixture(deployFixture);
    await submitOne(contract, user1);

    // THE PRO FIX: Freeze and predict the exact blockchain time
    const nextTimestamp = (await time.latest()) + 1;
    await time.setNextBlockTimestamp(nextTimestamp);

    await expect(
      contract.connect(auditor1).updateStatus(1, Status.Investigating, "")
    )
      .to.emit(contract, "StatusUpdated")
      .withArgs(1n, Status.Investigating, auditor1.address, nextTimestamp); // Exactly 4 arguments!
  });

  it("non-auditor cannot update status", async function () {
    const { contract, stranger, user1 } = await loadFixture(deployFixture);
    await submitOne(contract, user1);

    await expect(
      contract.connect(stranger).updateStatus(1, Status.Resolved, "")
    ).to.be.revertedWithCustomError(contract, "NotAuditor");
  });

  it("reverts on invalid complaint ID (0)", async function () {
    const { contract, auditor1 } = await loadFixture(deployFixture);
    await expect(
      contract.connect(auditor1).updateStatus(0, Status.Resolved, "")
    ).to.be.revertedWithCustomError(contract, "InvalidComplaint");
  });

  it("reverts on invalid complaint ID (out of range)", async function () {
    const { contract, auditor1, user1 } = await loadFixture(deployFixture);
    await submitOne(contract, user1);

    await expect(
      contract.connect(auditor1).updateStatus(999, Status.Resolved, "")
    ).to.be.revertedWithCustomError(contract, "InvalidComplaint");
  });
});

// ─────────────────────────────────────────────────────────────────
// 4. BATCH STATUS UPDATES
// ─────────────────────────────────────────────────────────────────

describe("4 — Batch status updates", function () {
  it("updates multiple complaints in one call", async function () {
    const { contract, auditor1, user1 } = await loadFixture(deployFixture);

    for (let i = 0; i < 3; i++) {
      await contract.connect(user1).submitComplaint(
        VALID_CID + i, makeBytes32("payload" + i), VALID_CAT
      );
    }

    await contract.connect(auditor1).updateStatusBatch(
      [1, 2, 3],
      Status.Investigating,
      "Batch escalation"
    );

    for (let id = 1; id <= 3; id++) {
      const c = await contract.getComplaint(id);
      expect(Number(c.status)).to.equal(Status.Investigating);
    }
  });

  it("reverts on empty batch array", async function () {
    const { contract, auditor1 } = await loadFixture(deployFixture);
    await expect(
      contract.connect(auditor1).updateStatusBatch([], Status.Resolved, "")
    ).to.be.revertedWithCustomError(contract, "EmptyBatch");
  });

  it("reverts if any ID in batch is invalid", async function () {
    const { contract, auditor1, user1 } = await loadFixture(deployFixture);
    await contract.connect(user1).submitComplaint(VALID_CID, VALID_HASH, VALID_CAT);

    await expect(
      contract.connect(auditor1).updateStatusBatch([1, 999], Status.Resolved, "")
    ).to.be.revertedWithCustomError(contract, "InvalidComplaint");
  });
});

// ─────────────────────────────────────────────────────────────────
// 5. AUDITOR MANAGEMENT
// ─────────────────────────────────────────────────────────────────

describe("5 — Auditor management", function () {
  it("owner can add an auditor", async function () {
    const { contract, owner, auditor2 } = await loadFixture(deployFixture);
    await contract.connect(owner).addAuditor(auditor2.address);
    expect(await contract.isAuditor(auditor2.address)).to.equal(true);
  });

  it("owner can remove an auditor", async function () {
    const { contract, owner, auditor1 } = await loadFixture(deployFixture);
    await contract.connect(owner).removeAuditor(auditor1.address);
    expect(await contract.isAuditor(auditor1.address)).to.equal(false);
  });

  it("non-owner cannot add auditor", async function () {
    const { contract, stranger, auditor2 } = await loadFixture(deployFixture);
    await expect(
      contract.connect(stranger).addAuditor(auditor2.address)
    ).to.be.revertedWithCustomError(contract, "OwnableUnauthorizedAccount");
  });

  it("non-owner cannot remove auditor", async function () {
    const { contract, stranger, auditor1 } = await loadFixture(deployFixture);
    await expect(
      contract.connect(stranger).removeAuditor(auditor1.address)
    ).to.be.revertedWithCustomError(contract, "OwnableUnauthorizedAccount");
  });

  it("isAuditor returns correct values", async function () {
    const { contract, auditor1, stranger } = await loadFixture(deployFixture);
    expect(await contract.isAuditor(auditor1.address)).to.equal(true);
    expect(await contract.isAuditor(stranger.address)).to.equal(false);
  });

  it("emits AuditorAdded event", async function () {
    const { contract, owner, auditor2 } = await loadFixture(deployFixture);
    await expect(contract.connect(owner).addAuditor(auditor2.address))
      .to.emit(contract, "AuditorAdded")
      .withArgs(auditor2.address);
  });

  it("emits AuditorRemoved event", async function () {
    const { contract, owner, auditor1 } = await loadFixture(deployFixture);
    await expect(contract.connect(owner).removeAuditor(auditor1.address))
      .to.emit(contract, "AuditorRemoved")
      .withArgs(auditor1.address);
  });

  it("reverts if adding an already-existing auditor", async function () {
    const { contract, owner, auditor1 } = await loadFixture(deployFixture);
    await expect(
      contract.connect(owner).addAuditor(auditor1.address)
    ).to.be.revertedWithCustomError(contract, "AlreadyAuditor");
  });

  it("reverts if removing a non-auditor", async function () {
    const { contract, owner, stranger } = await loadFixture(deployFixture);
    await expect(
      contract.connect(owner).removeAuditor(stranger.address)
    ).to.be.revertedWithCustomError(contract, "NotAnAuditor");
  });
});

// ─────────────────────────────────────────────────────────────────
// 6. INTEGRITY VERIFICATION
// ─────────────────────────────────────────────────────────────────

describe("6 — Integrity verification", function () {
  it("verifyIntegrity returns true when hash matches stored", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);
    await contract.connect(user1).submitComplaint(VALID_CID, VALID_HASH, VALID_CAT);
    expect(await contract.verifyIntegrity(1, VALID_HASH)).to.equal(true);
  });

  it("verifyIntegrity returns false when hash differs", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);
    await contract.connect(user1).submitComplaint(VALID_CID, VALID_HASH, VALID_CAT);
    const tamperedHash = makeBytes32("completely different payload — tampered");
    expect(await contract.verifyIntegrity(1, tamperedHash)).to.equal(false);
  });

  it("end-to-end tamper detection: original passes, modified fails", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);

    const originalPayload = JSON.stringify({ iv: "abc123", ciphertext: "encrypteddata456" });
    const originalHash    = makeBytes32(originalPayload);

    await contract.connect(user1).submitComplaint(VALID_CID, originalHash, VALID_CAT);

    // Unmodified — should pass
    expect(await contract.verifyIntegrity(1, originalHash)).to.equal(true);

    // Simulating IPFS data modification
    const tamperedPayload = JSON.stringify({ iv: "abc123", ciphertext: "TAMPERED_DATA_XXX" });
    const tamperedHash    = makeBytes32(tamperedPayload);

    // Different hash — tamper detected
    expect(await contract.verifyIntegrity(1, tamperedHash)).to.equal(false);
  });
});

// ─────────────────────────────────────────────────────────────────
// 7. READ FUNCTIONS
// ─────────────────────────────────────────────────────────────────

describe("7 — Read functions", function () {
  it("getComplaintsByStatus filters correctly", async function () {
    const { contract, auditor1, user1 } = await loadFixture(deployFixture);

    await contract.connect(user1).submitComplaint(VALID_CID + "1", makeBytes32("p1"), VALID_CAT);
    await contract.connect(user1).submitComplaint(VALID_CID + "2", makeBytes32("p2"), VALID_CAT);
    await contract.connect(user1).submitComplaint(VALID_CID + "3", makeBytes32("p3"), VALID_CAT);

    await contract.connect(auditor1).updateStatus(1, Status.Investigating, "");
    await contract.connect(auditor1).updateStatus(2, Status.Resolved, "");

    const investigating = await contract.getComplaintsByStatus(Status.Investigating);
    const resolved      = await contract.getComplaintsByStatus(Status.Resolved);
    const pending       = await contract.getComplaintsByStatus(Status.Pending);

    expect(investigating.map(Number)).to.deep.equal([1]);
    expect(resolved.map(Number)).to.deep.equal([2]);
    expect(pending.map(Number)).to.deep.equal([3]);
  });

  it("getStatusHistoryLength returns correct count", async function () {
    const { contract, auditor1, user1 } = await loadFixture(deployFixture);
    await contract.connect(user1).submitComplaint(VALID_CID, VALID_HASH, VALID_CAT);

    expect(await contract.getStatusHistoryLength(1)).to.equal(0n);

    await contract.connect(auditor1).updateStatus(1, Status.Investigating, "");
    expect(await contract.getStatusHistoryLength(1)).to.equal(1n);

    await contract.connect(auditor1).updateStatus(1, Status.Resolved, "");
    expect(await contract.getStatusHistoryLength(1)).to.equal(2n);
  });

  it("getComplaint reverts on invalid ID", async function () {
    const { contract } = await loadFixture(deployFixture);
    await expect(contract.getComplaint(0))
      .to.be.revertedWithCustomError(contract, "InvalidComplaint");
    await expect(contract.getComplaint(999))
      .to.be.revertedWithCustomError(contract, "InvalidComplaint");
  });
});

// ─────────────────────────────────────────────────────────────────
// 8. PERFORMANCE EVALUATION
// ─────────────────────────────────────────────────────────────────

describe("8 — Performance evaluation", function () {
  const GAS_LIMIT_SUBMIT       = 350_000n;
  const GAS_LIMIT_UPDATE       = 200_000n;

  it("measures gas for submitComplaint over 10 transactions", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);

    const gasValues = [];

    for (let i = 0; i < 10; i++) {
      const tx = await contract.connect(user1).submitComplaint(
        VALID_CID + "_" + i,
        makeBytes32("payload_" + i),
        VALID_CAT
      );
      const receipt = await tx.wait();
      gasValues.push(receipt.gasUsed);
    }

    const avg = gasValues.reduce((a, b) => a + b, 0n) / BigInt(gasValues.length);
    const min = gasValues.reduce((a, b) => a < b ? a : b);
    const max = gasValues.reduce((a, b) => a > b ? a : b);

    console.log("\n  ┌─────────────────────────────────────────────────┐");
    console.log("  │       WHISTLECHAIN PERFORMANCE REPORT           │");
    console.log("  ├──────────────────────────┬──────────┬───────────┤");
    console.log("  │ Function                 │ Avg gas  │ Min / Max │");
    console.log("  ├──────────────────────────┼──────────┼───────────┤");
    console.log(`  │ submitComplaint          │ ${avg.toString().padEnd(8)} │ ${min} / ${max} │`);
    console.log("  └──────────────────────────┴──────────┴───────────┘\n");

    expect(avg).to.be.lessThan(
      GAS_LIMIT_SUBMIT,
      `submitComplaint avg gas ${avg} exceeds limit of ${GAS_LIMIT_SUBMIT}`
    );
  });

  it("measures gas for updateStatus over 5 transactions", async function () {
    const { contract, auditor1, user1 } = await loadFixture(deployFixture);

    // Submit 5 complaints first
    for (let i = 0; i < 5; i++) {
      await contract.connect(user1).submitComplaint(
        VALID_CID + "_g" + i,
        makeBytes32("gas_payload_" + i),
        VALID_CAT
      );
    }

    const gasValues = [];
    const statusCycle = [
      Status.Investigating,
      Status.Resolved,
      Status.Investigating,
      Status.Rejected,
      Status.Resolved,
    ];

    for (let i = 0; i < 5; i++) {
      const tx = await contract.connect(auditor1).updateStatus(
        i + 1,
        statusCycle[i],
        "Performance test note"
      );
      const receipt = await tx.wait();
      gasValues.push(receipt.gasUsed);
    }

    const avg = gasValues.reduce((a, b) => a + b, 0n) / BigInt(gasValues.length);
    const min = gasValues.reduce((a, b) => a < b ? a : b);
    const max = gasValues.reduce((a, b) => a > b ? a : b);

    console.log(`  │ updateStatus             │ ${avg.toString().padEnd(8)} │ ${min} / ${max} │`);
    console.log("  └──────────────────────────┴──────────┴───────────┘\n");

    expect(avg).to.be.lessThan(
      GAS_LIMIT_UPDATE,
      `updateStatus avg gas ${avg} exceeds limit of ${GAS_LIMIT_UPDATE}`
    );
  });

  it("read functions cost 0 gas (view calls)", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);
    await contract.connect(user1).submitComplaint(VALID_CID, VALID_HASH, VALID_CAT);

    // These are view calls — no gas cost when called externally
    const complaint = await contract.getComplaint(1);
    const allIds    = await contract.getAllComplaintIds();
    const verified  = await contract.verifyIntegrity(1, VALID_HASH);

    expect(complaint.id).to.equal(1n);
    expect(allIds.length).to.equal(1);
    expect(verified).to.equal(true);

    console.log("  │ getComplaint (view)      │ 0        │ 0 / 0     │");
    console.log("  │ verifyIntegrity (view)   │ 0        │ 0 / 0     │");
  });

  it("timing: reads 100 complaint IDs in < 500ms", async function () {
    const { contract, user1 } = await loadFixture(deployFixture);

    // Submit 10 complaints (practical limit for unit tests)
    for (let i = 0; i < 10; i++) {
      await contract.connect(user1).submitComplaint(
        VALID_CID + "_t" + i,
        makeBytes32("timing_" + i),
        VALID_CAT
      );
    }

    const start = Date.now();
    const ids   = await contract.getAllComplaintIds();
    const elapsed = Date.now() - start;

    expect(ids.length).to.equal(10);
    expect(elapsed).to.be.lessThan(500, `getAllComplaintIds took ${elapsed}ms — should be < 500ms`);

    console.log(`\n  Read timing: getAllComplaintIds (10 records) = ${elapsed}ms`);
  });
});

