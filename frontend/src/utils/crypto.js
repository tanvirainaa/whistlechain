/**
 * WhistleChain — Cryptographic Utilities (Objective 1, Part A)
 * ISOMORPHIC VERSION: Runs in both Node.js (Tests) and Browser (React).
 */

// 1. Map universal globals so it works flawlessly in both environments
const cryptoObj = globalThis.crypto;
const encodeBase64 = globalThis.btoa;
const decodeBase64 = globalThis.atob;

// ─────────────────────────────────────────────
// 1. AES-GCM KEY MANAGEMENT
// ─────────────────────────────────────────────

export async function generateKey() {
  return cryptoObj.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
}

export async function exportKey(cryptoKey) {
  const raw = await cryptoObj.subtle.exportKey("raw", cryptoKey);
  return _bufferToBase64(raw);
}

export async function importKey(base64String) {
  const raw = _base64ToBuffer(base64String);
  return cryptoObj.subtle.importKey(
    "raw",
    raw,
    { name: "AES-GCM" },
    true,
    ["encrypt", "decrypt"]
  );
}

// ─────────────────────────────────────────────
// 2. ENCRYPTION / DECRYPTION
// ─────────────────────────────────────────────

export async function encryptComplaint(plaintext, cryptoKey) {
  const iv = cryptoObj.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);

  const ciphertextBuffer = await cryptoObj.subtle.encrypt(
    { name: "AES-GCM", iv },
    cryptoKey,
    encoded
  );

  return {
    iv: _bufferToBase64(iv),
    ciphertext: _bufferToBase64(ciphertextBuffer),
  };
}

export async function decryptComplaint(iv, ciphertext, cryptoKey) {
  const ivBuffer = _base64ToBuffer(iv);
  const ciphertextBuffer = _base64ToBuffer(ciphertext);

  const plaintextBuffer = await cryptoObj.subtle.decrypt(
    { name: "AES-GCM", iv: ivBuffer },
    cryptoKey,
    ciphertextBuffer
  );

  return new TextDecoder().decode(plaintextBuffer);
}

// ─────────────────────────────────────────────
// 3. SHA-256 HASHING
// ─────────────────────────────────────────────

export async function generateSHA256(text) {
  const encoded = new TextEncoder().encode(text);
  const hashBuffer = await cryptoObj.subtle.digest("SHA-256", encoded);
  return _bufferToHex(hashBuffer);
}

export function toBytes32(hexString) {
  const clean = hexString.startsWith("0x") ? hexString.slice(2) : hexString;
  if (clean.length !== 64) {
    throw new Error(`toBytes32: expected 64 hex chars, got ${clean.length}`);
  }
  return "0x" + clean;
}

export async function hashComplaintPayload(encryptedPayload) {
  const json = JSON.stringify(encryptedPayload);
  const hex = await generateSHA256(json);
  return toBytes32(hex);
}

// ─────────────────────────────────────────────
// 4. INTEGRITY VERIFICATION
// ─────────────────────────────────────────────

export async function verifyHash(encryptedPayload, storedHashBytes32) {
  const recomputed = await hashComplaintPayload(encryptedPayload);
  return recomputed.toLowerCase() === storedHashBytes32.toLowerCase();
}

// ─────────────────────────────────────────────
// INTERNAL HELPERS
// ─────────────────────────────────────────────

function _bufferToBase64(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return encodeBase64(binary);
}

function _base64ToBuffer(base64) {
  const binary = decodeBase64(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function _bufferToHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}