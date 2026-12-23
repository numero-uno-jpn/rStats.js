// The residual standard deviation sqrt(rss / df), also where the sum of squares leaves the range of a double

/**
 * sqrt(rss / df); where `rss` overflowed or underflowed (a response near 1e200 or 1e-200) from the residuals
 * (weighted by `weights`) scaled by the largest of them
 */
export function residualScale(rss: number, residuals: readonly number[], weights: readonly number[] | undefined, df: number): number {
  if (!(df > 0) || (Number.isFinite(rss) && rss >= 2 ** -900)) return Math.sqrt(rss / df);
  const r = residuals.map((v, i) => v * Math.sqrt(weights?.[i] ?? 1));
  const m = r.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  if (!Number.isFinite(m) || m === 0) return Math.sqrt(rss / df);
  return m * Math.sqrt(r.reduce((s, v) => s + (v / m) ** 2, 0) / df);
}
