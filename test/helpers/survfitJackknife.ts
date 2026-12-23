// The standard error of the restricted mean of a robust survival curve by its definition (1.49.2, S2): R's
// se(rmean) stays Greenwood's sum there, computed with the case weights as counts, so it changes with a common factor of
// the weights; rStats.js gives the infinitesimal jackknife, which the comparisons with R take from here.

/**
 * sqrt(sum over the rows of (d rmean / d log weight)^2), one value per curve, by central differences.
 * `rmean` returns the restricted means of the curves for the given case weights.
 */
export function jackknifeSeRmean(rmean: (weights: number[]) => readonly number[], weights: readonly number[]): number[] {
  const h = 1e-5;
  const sum: number[] = [];
  weights.forEach((w, i) => {
    if (!(w > 0)) return;
    const at = (f: number): readonly number[] => rmean(weights.map((v, k) => (k === i ? v * f : v)));
    const up = at(1 + h), down = at(1 - h);
    up.forEach((v, c) => { sum[c] = (sum[c] ?? 0) + ((v - down[c]!) / (2 * h)) ** 2; });
  });
  return sum.map(Math.sqrt);
}
