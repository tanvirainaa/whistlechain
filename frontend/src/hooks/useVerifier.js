/**
 * WhistleChain — useVerifier
 *
 * Manages state for single and batch integrity verification.
 * Connects verifier.js logic to React component state.
 *
 * Usage:
 *   const { loading, results, summary, verifyOne, verifyAll, getResult, reset } = useVerifier();
 *   await verifyOne(complaintId, contract);
 *   await verifyAll([1, 2, 3], contract);
 */

import { useState, useCallback } from "react";
import {
  verifyComplaintIntegrity,
  batchVerify,
  generateVerificationReport,
} from "../utils/verifier.js";

/**
 * @typedef {Object} UseVerifierReturn
 * @property {boolean}      loading
 * @property {object[]}     results
 * @property {{ total:number, intact:number, tampered:number, errors:number }|null} summary
 * @property {string|null}  report      — plain-text audit report
 * @property {string|null}  error
 * @property {Function}     verifyOne   — (id, contract) => Promise<object|null>
 * @property {Function}     verifyAll   — (ids, contract) => Promise<object|null>
 * @property {Function}     getResult   — (id) => object|null
 * @property {Function}     reset
 */

/** @returns {UseVerifierReturn} */
export function useVerifier() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [summary, setSummary] = useState(null);
  const [report,  setReport]  = useState(null);
  const [error,   setError]   = useState(null);

  // ── Single complaint verification ──
  const verifyOne = useCallback(async (complaintId, contract) => {
    setLoading(true);
    setError(null);
    try {
      const result = await verifyComplaintIntegrity(complaintId, contract);

      // Merge: replace existing result for this ID, or append
      setResults((prev) => {
        const filtered = prev.filter((r) => r.complaintId !== complaintId);
        return [...filtered, result];
      });

      const singleSummary = {
        total:    1,
        intact:   result.intact && !result.error ? 1 : 0,
        tampered: !result.intact && !result.error ? 1 : 0,
        errors:   result.error ? 1 : 0,
      };
      setSummary(singleSummary);
      setReport(generateVerificationReport({ results: [result], summary: singleSummary }));

      return result;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Batch verification ──
  const verifyAll = useCallback(async (complaintIds, contract) => {
    setLoading(true);
    setError(null);
    setResults([]);
    setSummary(null);
    setReport(null);
    try {
      const batchResult = await batchVerify(complaintIds, contract);
      setResults(batchResult.results);
      setSummary(batchResult.summary);
      setReport(generateVerificationReport(batchResult));
      return batchResult;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Reset all state ──
  const reset = useCallback(() => {
    setLoading(false);
    setResults([]);
    setSummary(null);
    setReport(null);
    setError(null);
  }, []);

  // ── Get result for a specific complaint ID ──
  const getResult = useCallback(
    (complaintId) => results.find((r) => r.complaintId === complaintId) ?? null,
    [results]
  );

  return { loading, results, summary, report, error, verifyOne, verifyAll, getResult, reset };
}
