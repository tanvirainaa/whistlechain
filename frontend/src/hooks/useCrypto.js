/**
 * WhistleChain — useCrypto
 *
 * Wraps the crypto.js utilities in React state so components can
 * encrypt complaints, manage keys, and hash payloads with loading states.
 *
 * The CryptoKey object lives in a ref (memory only) — it is never serialised
 * or stored outside the browser session.
 *
 * Usage:
 *   const { encrypt, decrypt, generateNewKey, importSavedKey, status } = useCrypto();
 *   const { payload, hash, exportedKey } = await encrypt(plaintextString);
 */

import { useState, useCallback, useRef } from "react";
import {
  generateKey,
  exportKey,
  importKey,
  encryptComplaint,
  decryptComplaint,
  hashComplaintPayload,
  verifyHash,
} from "../utils/crypto.js";

/**
 * @typedef {"idle"|"generating"|"encrypting"|"decrypting"|"error"} CryptoStatus
 *
 * @typedef {Object} UseCryptoReturn
 * @property {CryptoStatus}  status
 * @property {string|null}   error
 * @property {string|null}   exportedKey         — base64 key string, set after encrypt/generate
 * @property {Function}      hasKey              — () => boolean
 * @property {Function}      generateNewKey      — () => Promise<string|null>
 * @property {Function}      importSavedKey      — (base64: string) => Promise<boolean>
 * @property {Function}      exportCurrentKey    — () => Promise<string|null>
 * @property {Function}      encrypt             — (plaintext: string) => Promise<{payload, hash, exportedKey}|null>
 * @property {Function}      decrypt             — (iv: string, ciphertext: string) => Promise<string|null>
 * @property {Function}      verify              — (payload, storedHash) => Promise<boolean>
 */

/** @returns {UseCryptoReturn} */
export function useCrypto() {
  const cryptoKeyRef = useRef(null); // CryptoKey — lives in memory only

  const [status,      setStatus]      = useState("idle");
  const [error,       setError]       = useState(null);
  const [exportedKey, setExportedKey] = useState(null);

  // ── Generate a new AES-GCM key ──
  const generateNewKey = useCallback(async () => {
    setStatus("generating");
    setError(null);
    try {
      const key      = await generateKey();
      const exported = await exportKey(key);
      cryptoKeyRef.current = key;
      setExportedKey(exported);
      setStatus("idle");
      return exported;
    } catch (err) {
      setError(err.message);
      setStatus("error");
      return null;
    }
  }, []);

  // ── Import an existing base64 key ──
  const importSavedKey = useCallback(async (base64String) => {
    setStatus("generating");
    setError(null);
    try {
      const key = await importKey(base64String);
      cryptoKeyRef.current = key;
      setExportedKey(base64String);
      setStatus("idle");
      return true;
    } catch {
      setError("Invalid key. Make sure you pasted the full key string.");
      setStatus("error");
      return false;
    }
  }, []);

  // ── Export the current in-memory key to base64 ──
  const exportCurrentKey = useCallback(async () => {
    if (!cryptoKeyRef.current) {
      setError("No key loaded. Generate or import a key first.");
      return null;
    }
    try {
      const exported = await exportKey(cryptoKeyRef.current);
      setExportedKey(exported);
      return exported;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, []);

  // ── Encrypt a complaint + produce on-chain hash ──
  /**
   * Auto-generates a key if none is in memory.
   * @param {string} plaintext
   * @returns {Promise<{payload:{iv,ciphertext}, hash:string, exportedKey:string}|null>}
   */
  const encrypt = useCallback(async (plaintext) => {
    setStatus("encrypting");
    setError(null);
    try {
      let key      = cryptoKeyRef.current;
      let keyExport = exportedKey;

      // Auto-generate if no key present
      if (!key) {
        key       = await generateKey();
        keyExport = await exportKey(key);
        cryptoKeyRef.current = key;
        setExportedKey(keyExport);
      }

      const payload = await encryptComplaint(plaintext, key);
      const hash    = await hashComplaintPayload(payload);

      setStatus("idle");
      return { payload, hash, exportedKey: keyExport };
    } catch (err) {
      setError(err.message);
      setStatus("error");
      return null;
    }
  }, [exportedKey]);

  // ── Decrypt a complaint ──
  /**
   * @param {string} iv          — base64 IV from encryptComplaint
   * @param {string} ciphertext  — base64 ciphertext from encryptComplaint
   * @returns {Promise<string|null>}
   */
  const decrypt = useCallback(async (iv, ciphertext) => {
    if (!cryptoKeyRef.current) {
      setError("No key loaded. Import your saved key to decrypt.");
      return null;
    }
    setStatus("decrypting");
    setError(null);
    try {
      const plaintext = await decryptComplaint(iv, ciphertext, cryptoKeyRef.current);
      setStatus("idle");
      return plaintext;
    } catch {
      setError("Decryption failed. Wrong key or corrupted data.");
      setStatus("error");
      return null;
    }
  }, []);

  // ── Verify hash without a contract ──
  const verify = useCallback(async (payload, storedHashBytes32) => {
    try {
      return await verifyHash(payload, storedHashBytes32);
    } catch {
      return false;
    }
  }, []);

  return {
    status,
    error,
    exportedKey,
    hasKey:          () => cryptoKeyRef.current !== null,
    generateNewKey,
    importSavedKey,
    exportCurrentKey,
    encrypt,
    decrypt,
    verify,
  };
}
