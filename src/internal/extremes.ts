// Largest and smallest values of an array, as Math.max(...v) and Math.min(...v) (NaN if any value is NaN) but
// without spreading the array into arguments, which overflows the call stack for large arrays.
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.

/** Math.max(...v) without spreading (-Infinity for an empty array) */
export function maxOf(v: ArrayLike<number>): number {
  let m = -Infinity;
  for (let i = 0; i < v.length; i++) m = Math.max(m, v[i]!);
  return m;
}

/**
 * (a + b) / 2, falling back to a / 2 + b / 2 only when a and b are finite and their sum overflows (so that the
 * value is the usual one otherwise)
 */
export function midpoint(a: number, b: number): number {
  const m = 0.5 * (a + b);
  return Number.isFinite(m) || !Number.isFinite(a) || !Number.isFinite(b) ? m : 0.5 * a + 0.5 * b;
}

/** Math.min(...v) without spreading (Infinity for an empty array) */
export function minOf(v: ArrayLike<number>): number {
  let m = Infinity;
  for (let i = 0; i < v.length; i++) m = Math.min(m, v[i]!);
  return m;
}

/** out.push(...v) without spreading: a call takes only about 1e5 arguments */
export function pushAll<T>(out: T[], v: ArrayLike<T>): void {
  for (let i = 0; i < v.length; i++) out.push(v[i]!);
}
