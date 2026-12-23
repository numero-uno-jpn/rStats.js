// Handling of integer parameters and arguments (matched to observed R output).
//
// - "Not an integer" means |x - round(x)| > 1e-9 max(1, |x|)
//   (e.g. R's dhyper(2 + 2e-9, ...) is 0, while dhyper(2 + 1.1e-9, ...) is treated as an integer)
// - Parameters are rounded half to even (R's nearbyint: 4.5 -> 4, 5.5 -> 6)
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): first written in the preliminary repository
// rStats.js-dev (2026-10-20 and 21) under its rule of not reading R's source; no ported code. Its lines from
// 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API documentation,
// made from R's output and the reports, not from R's source.

/** Whether x is not an integer (relative slack 1e-9) */
export function nonInt(x: number): boolean {
  return Math.abs(x - roundHalfEven(x)) > 1e-9 * Math.max(1, Math.abs(x));
}

/**
 * The largest count k with k <= q, for the distribution functions of discrete distributions on the integers. A q within
 * min(1e-7, 1e-9 max(1, |q|)) of an integer is that integer (a computed 2.9999999999999996 counts as 3); any other q
 * gives floor(q). R adds 1e-7 before taking the floor (or, in psignrank, rounding to the nearest integer), which counts
 * q in [k - 1e-7, k) as k although P[X <= q] is P[X <= k - 1] there, and does not agree with its densities
 * (dpois(1 - 1e-8, 1) is 0 while ppois(1 - 1e-8, 1) is P[X <= 1]) (#145, #146). The slack of {@link nonInt} alone
 * would be wider than R's above q = 100 (ppois(1000 - 5e-7, 1000) would be P[X <= 1000]), so it is capped at 1e-7.
 */
export function countAtMost(q: number): number {
  const r = roundHalfEven(q);
  return Math.abs(q - r) <= Math.min(1e-7, 1e-9 * Math.max(1, Math.abs(q))) ? r : Math.floor(q);
}

/** Round half to even (0.5 goes to the nearest even number) */
export function roundHalfEven(x: number): number {
  if (!Number.isFinite(x)) return x;
  const r = Math.round(x);
  // Math.round rounds 0.5 towards +∞. Only for exact halves, move back to the even side
  return r - x === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

/**
 * A number of steps or horizons: a whole number of at least `least`. R reads a fraction, a negative number or a string
 * here in ways that give an empty or another result (predict.Arima(n.ahead = -1), rStats.js before 1.49.2); an error.
 */
export function checkSteps(v: unknown, name: string, least = 1): number {
  if (typeof v !== "number" || !Number.isInteger(v) || v < least) {
    throw new RangeError(`'${name}' must be a whole number of at least ${least}, not ${typeof v === "number" ? v : v === null ? "null" : `a ${typeof v}`}`);
  }
  return v;
}
