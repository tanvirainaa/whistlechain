/**
 * WhistleChain — Objective 1 Test Suite
 * Run with: node --experimental-vm-modules src/utils/crypto.test.js
 *
 * Covers:
 *   ✅ Key generation, export, import roundtrip
 *   ✅ Encrypt → Decrypt roundtrip (plain, unicode, empty)
 *   ✅ Unique IV per encryption call
 *   ✅ Wrong key throws on decrypt
 *   ✅ SHA-256 determinism + known test vectors
 *   ✅ toBytes32 formatting
 *   ✅ hashComplaintPayload produces valid bytes32
 *   ✅ verifyHash tamper detection (intact / modified ciphertext / modified IV)
 *   ✅ Full end-to-end whistleblower flow
 */

import {
  generateKey,
  exportKey,
  importKey,
  encryptComplaint,
  decryptComplaint,
  generateSHA256,
  toBytes32,
  hashComplaintPayload,
  verifyHash,
} from "./crypto.js";

// ─── tiny test harness ───────────────────────
let passed = 0;
let failed = 0;
const failures = [];

function assert(condition, label) {
  if (condition) {
    console.log(`  ✅  ${label}`);
    passed++;
  } else {
    console.error(`  ❌  FAIL: ${label}`);
    failed++;
    failures.push(label);
  }
}

async function suite(name, fn) {
  console.log(`\n▶ ${name}`);
  try {
    await fn();
  } catch (err) {
    console.error(`  💥  UNCAUGHT: ${err.message}`);
    failed++;
    failures.push(`${name} — uncaught: ${err.message}`);
  }
}
// ─────────────────────────────────────────────

// ── Suite 1: Key management ──────────────────
await suite("Key Management", async () => {
  const key = await generateKey();
  assert(key instanceof CryptoKey,       "generateKey() returns CryptoKey");
  assert(key.algorithm.name === "AES-GCM","Key algorithm is AES-GCM");
  assert(key.algorithm.length === 256,   "Key length is 256-bit");
  assert(key.extractable === true,       "Key is extractable");

  const b64 = await exportKey(key);
  assert(typeof b64 === "string",        "exportKey() returns string");
  assert(b64.length === 44,             "Exported key is 44 base64 chars (32 bytes)");

  const reimported = await importKey(b64);
  assert(reimported instanceof CryptoKey,"importKey() returns CryptoKey");
  assert(reimported.algorithm.name === "AES-GCM", "Re-imported key is AES-GCM");

  // Confirm reimported key actually works
  const { iv, ciphertext } = await encryptComplaint("roundtrip", reimported);
  const decrypted = await decryptComplaint(iv, ciphertext, reimported);
  assert(decrypted === "roundtrip", "exportKey → importKey produces working key");
});

// ── Suite 2: Encrypt / Decrypt roundtrip ─────
await suite("Encrypt → Decrypt Roundtrip", async () => {
  const key = await generateKey();
  const original = "Financial Fraud in Q3 — invoices totalling $240,000";

  const { iv, ciphertext } = await encryptComplaint(original, key);

  assert(typeof iv === "string" && iv.length > 0,         "iv is non-empty string");
  assert(typeof ciphertext === "string" && ciphertext.length > 0, "ciphertext is non-empty string");
  assert(ciphertext !== original,                          "ciphertext ≠ plaintext");

  const decrypted = await decryptComplaint(iv, ciphertext, key);
  assert(decrypted === original, "Roundtrip returns original plaintext");

  // Empty string
  const ep = await encryptComplaint("", key);
  assert(await decryptComplaint(ep.iv, ep.ciphertext, key) === "", "Empty string roundtrips");

  // Unicode
  const unicode = "Bribery 🚨 ₹1,20,000 secretly transferred";
  const up = await encryptComplaint(unicode, key);
  assert(await decryptComplaint(up.iv, up.ciphertext, key) === unicode, "Unicode roundtrips");
});

// ── Suite 3: Unique IV ────────────────────────
await suite("Unique IV Per Encryption", async () => {
  const key = await generateKey();
  const text = "Same complaint submitted twice";
  const p1 = await encryptComplaint(text, key);
  const p2 = await encryptComplaint(text, key);

  assert(p1.iv !== p2.iv,           "Each call produces a unique IV");
  assert(p1.ciphertext !== p2.ciphertext, "Ciphertexts differ due to unique IVs");

  const d1 = await decryptComplaint(p1.iv, p1.ciphertext, key);
  const d2 = await decryptComplaint(p2.iv, p2.ciphertext, key);
  assert(d1 === text && d2 === text, "Both still decrypt to original text");
});

// ── Suite 4: Wrong key throws ─────────────────
await suite("Wrong Key Decryption Failure", async () => {
  const correctKey = await generateKey();
  const wrongKey   = await generateKey();
  const { iv, ciphertext } = await encryptComplaint("secret", correctKey);

  let threw = false;
  try { await decryptComplaint(iv, ciphertext, wrongKey); }
  catch { threw = true; }
  assert(threw, "Decrypting with wrong key throws (AES-GCM auth tag mismatch)");
});

// ── Suite 5: SHA-256 determinism ──────────────
await suite("SHA-256 Determinism + Test Vectors", async () => {
  const input = "Insider trading — pre-merger stock purchase";

  const h1 = await generateSHA256(input);
  const h2 = await generateSHA256(input);
  assert(h1 === h2,                     "Same input → same hash (deterministic)");
  assert(h1.length === 64,             "Digest is 64 chars");
  assert(/^[0-9a-f]{64}$/.test(h1),   "Digest is lowercase hex only");

  const hOther = await generateSHA256(input + " X");
  assert(h1 !== hOther, "Different input → different hash");

  // Known test vectors
  const hashAbc = await generateSHA256("abc");
  assert(
    hashAbc === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    "SHA-256('abc') matches known vector"
  );

  const hashEmpty = await generateSHA256("");
  assert(
    hashEmpty === "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "SHA-256('') matches known empty-string vector"
  );
});

// ── Suite 6: toBytes32 ───────────────────────
await suite("toBytes32 Formatting", async () => {
  const hex64 = "ba7816bf8f01cfea414140de5dae2ec73b00361bbef0469f4f21f8b6fca7a29e";

  const result = toBytes32(hex64);
  assert(result.startsWith("0x"), "Result starts with 0x");
  assert(result.length === 66,   "Result is 66 chars (0x + 64)");

  // Already prefixed
  const result2 = toBytes32("0x" + hex64);
  assert(result2 === result, "Handles pre-prefixed hex");

  let threw = false;
  try { toBytes32("abc123"); } catch { threw = true; }
  assert(threw, "Throws on non-64-char input");
});

// ── Suite 7: hashComplaintPayload ────────────
await suite("hashComplaintPayload", async () => {
  const key = await generateKey();
  const payload = await encryptComplaint("Data breach — 15,000 records", key);

  const h1 = await hashComplaintPayload(payload);
  const h2 = await hashComplaintPayload(payload);
  assert(h1 === h2,                      "Same payload → same hash");
  assert(h1.startsWith("0x"),           "Returns 0x-prefixed string");
  assert(h1.length === 66,             "Returns 66-char bytes32");
  assert(/^0x[0-9a-f]{64}$/.test(h1), "Only lowercase hex chars");

  const p2 = await encryptComplaint("Different complaint", key);
  const h3 = await hashComplaintPayload(p2);
  assert(h1 !== h3, "Different payloads → different hashes");
});

// ── Suite 8: verifyHash tamper detection ─────
await suite("verifyHash — Tamper Detection", async () => {
  const key = await generateKey();
  const payload = await encryptComplaint("Bribery — $1.2M contract", key);
  const storedHash = await hashComplaintPayload(payload);

  // Intact
  assert(await verifyHash(payload, storedHash), "Returns true for unmodified payload");

  // Tampered ciphertext
  const tampCT = { iv: payload.iv, ciphertext: payload.ciphertext.slice(0,-4) + "XXXX" };
  assert(!(await verifyHash(tampCT, storedHash)),  "Returns false when ciphertext modified");

  // Tampered IV
  const tampIV = { iv: payload.iv.slice(0,-2) + "ZZ", ciphertext: payload.ciphertext };
  assert(!(await verifyHash(tampIV, storedHash)),  "Returns false when IV modified");

  // Completely different payload
  const diff = await encryptComplaint("Different complaint", key);
  assert(!(await verifyHash(diff, storedHash)), "Returns false for different payload");

  // Case-insensitive comparison
  assert(await verifyHash(payload, storedHash.toUpperCase()), "Case-insensitive comparison");
});

// ── Suite 9: Full end-to-end flow ─────────────
await suite("End-to-End WhistleChain Flow", async () => {
  // 1. Whistleblower generates key + encrypts complaint
  const userKey   = await generateKey();
  const complaint = "Financial Fraud in Q3 — $240,000 in unapproved invoices.";

  const encrypted    = await encryptComplaint(complaint, userKey);
  const onChainHash  = await hashComplaintPayload(encrypted);
  const exportedKeyB64 = await exportKey(userKey);

  assert(encrypted.iv && encrypted.ciphertext, "Step 1: Complaint encrypted");
  assert(onChainHash.startsWith("0x") && onChainHash.length === 66, "Step 2: bytes32 hash ready");
  assert(typeof exportedKeyB64 === "string", "Step 3: Key exported for user");

  // 2. User recovers their key later
  const recoveredKey = await importKey(exportedKeyB64);
  assert(recoveredKey instanceof CryptoKey, "Step 4: Key recovered");

  // 3. Auditor verifies integrity
  assert(await verifyHash(encrypted, onChainHash), "Step 5: Integrity check passes");

  // 4. User decrypts with recovered key
  const decrypted = await decryptComplaint(encrypted.iv, encrypted.ciphertext, recoveredKey);
  assert(decrypted === complaint, "Step 6: Decrypted with recovered key");

  // 5. Simulate IPFS corruption → tamper detected
  const corrupted = { iv: encrypted.iv, ciphertext: encrypted.ciphertext.replace(/a/g, "b") };
  assert(!(await verifyHash(corrupted, onChainHash)), "Step 7: Tamper detected after IPFS corruption");
});

// ─── Summary ────────────────────────────────

console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  WHISTLECHAIN OBJ 1 — TEST RESULTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Passed : ${passed}
  Failed : ${failed}
  Total  : ${passed + failed}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ${failed === 0 ? "🟢  ALL TESTS PASSED" : `🔴  ${failed} FAILED`}
${failures.length ? "\nFailed tests:\n" + failures.map(f => "  • " + f).join("\n") : ""}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`);

if (failed > 0) process.exit(1);