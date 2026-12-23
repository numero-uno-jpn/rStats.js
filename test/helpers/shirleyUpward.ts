// PMCMRplus' two-sided Shirley-Williams test by its definition (1.49.2): the upward statistic alone, whatever the
// direction of the data, and the permutations (R's stream) whose upward statistic is as large in absolute value. rStats.js
// takes the larger of the upward and the downward statistic; the comparisons with R that differ are checked against this.
import { sample } from "../../src/entries/distributions.js";
import { midRanks } from "./exactRanks.js";

/** For each dose after the control: the largest mean rank of doses u..i less the control's, over its standard error */
export function upwardStatistics(x: readonly number[], n: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < n.length; i++) {
    const N = n.slice(0, i + 1).reduce((a, b) => a + b, 0);
    const y = x.slice(0, N);
    const r = midRanks(y);
    const sums = n.slice(0, i + 1).map((m, j) => {
      const from = n.slice(0, j).reduce((a, b) => a + b, 0);
      return r.slice(from, from + m).reduce((a, b) => a + b, 0);
    });
    let best = -Infinity;
    let s = 0;
    let w = 0;
    for (let u = i; u >= 1; u--) best = Math.max(best, (s += sums[u]!) / (w += n[u]!));
    const ties = new Map<number, number>();
    for (const v of y) ties.set(v, (ties.get(v) ?? 0) + 1);
    let c = 0;
    for (const t of ties.values()) c += t ** 3 - t;
    out.push((best - sums[0]! / n[0]!) / Math.sqrt(((N * (N + 1)) / 12 - c / (12 * (N - 1))) * (1 / n[i]! + 1 / n[0]!)));
  }
  return out;
}

/** The statistics and, for the doses after the first, the p-values of nperm permutations from the current seed (equal statistics up to rounding count) */
export function upwardTest(x: readonly number[], n: readonly number[], nperm: number): { statistic: number[]; p: number[] } {
  const statistic = upwardStatistics(x, n);
  const hits = statistic.map(() => 0);
  for (let b = 0; b < nperm; b++) {
    upwardStatistics(sample([...x]) as number[], n).forEach((t, k) => { if (Math.abs(t) >= Math.abs(statistic[k]!) * (1 - 1e-13)) hits[k]!++; });
  }
  return { statistic, p: hits.map((h) => h / nperm).slice(1) };
}
