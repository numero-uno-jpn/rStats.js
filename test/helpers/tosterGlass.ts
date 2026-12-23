// TOSTER's intervals of Glass's delta (glass with smd_ci "nct" or "goulet"), which rStats.js does not follow since 1.49.2
// (experiments/fix1492/J5, items H2-1 and H2-2): the comparisons with R check that R's limits are those of TOSTER's
// formula before they leave them out, so that no other difference hides there.
import { hedgesJ } from "../../src/htest/effectSize.js";
import { pt, qt } from "../../src/index.js";

export const GLASS_REASON =
  "1.49.2 (review htest2 H2-1 and H2-2, r-bug): Glass's delta, the nct and goulet intervals: TOSTER scales the noncentralities by sqrt(1/n1 + 1/n2) (two samples; paired: sqrt(1/n) or sqrt(2(1 - r)/n)) whatever the SDs, on n1 + n2 - 2 (nct, two samples) or 2n - 2 (goulet, paired) df, so that the interval can exclude its estimate; rStats.js by the standard error of the difference over the SD of the delta, on that SD's df (check: R's limits are those of TOSTER's formula)";

export interface GlassSample {
  /** The sample of the SD, and the other */
  sG: number;
  nG: number;
  sO: number;
  nO: number;
  /** Paired: the SD of the differences and the correlation */
  sdif?: number;
  r?: number;
}

/** Whether R's limits [lo, hi] of the estimate est are those of TOSTER's formula (within its optimiser's accuracy) */
export function tosterGlassHolds(s: GlassSample, smdCi: "nct" | "goulet", biasCorrection: boolean, alpha: number, est: number, lo: number, hi: number): boolean {
  if (est < 0) [est, lo, hi] = [-est, -hi, -lo];
  const { nG, nO, sG, sO, sdif, r } = s;
  const paired = sdif !== undefined;
  const near = (a: number, b: number): boolean => (Number.isNaN(a) && Number.isNaN(b)) || Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(b));
  if (smdCi === "goulet") {
    const df = paired ? 2 * nG - 2 : nG - 1;
    const c = Math.sqrt(paired ? (2 * (1 - r!)) / nG : 1 / nG + 1 / nO);
    if (est / c > 37.62) return true; // (R's qt is a normal approximation there, D0132)
    return near(lo, (qt(alpha, df, { ncp: est / c }) as number) * c) && near(hi, (qt(alpha, df, { ncp: est / c, lowerTail: false }) as number) * c);
  }
  const J = biasCorrection ? (hedgesJ(nG - 1) as number) : 1;
  const h = Math.sqrt(paired ? 1 / nG : 1 / nG + 1 / nO);
  const df = paired ? nG - 1 : nG + nO - 2;
  const t = est / J / (paired ? h : Math.sqrt(1 / nG + (sO / sG) ** 2 / nO));
  if (Math.max(t, Math.abs(lo) / J / h, Math.abs(hi) / J / h) > 37.62) return true;
  return Math.abs((pt(t, df, { ncp: lo / J / h, lowerTail: false }) as number) - alpha) < 1e-5 && Math.abs((pt(t, df, { ncp: hi / J / h }) as number) - alpha) < 1e-5;
}
