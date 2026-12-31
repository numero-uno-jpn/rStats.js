// The note of rCode for the exact two-sided tests: whether R's p-value has outcomes that are slightly more likely than
// the observed one (D1764).
//
// Written for rStats.js (no ported code). R counts the outcomes up to 1 + 1e-7 times as likely as the observed one,
// rStats.js those no more likely. The probabilities fall away on both sides of their largest value, so that only the
// outcomes next to where they pass that of the observed one can be between the two.

import { dbinom1 } from "../distributions/binomial.js";
import { dhyper1 } from "../distributions/hypergeometric.js";
import { dpois1 } from "../distributions/poisson.js";
import { isHyperAtMost, TIE_SLACK } from "../htest/core/exactTies.js";
import { lgamma } from "../special/gamma.js";
import type { Draft } from "./types.js";

/** R's relative slack */
const R_SLACK = 1e-7;
/** The most values of an exact distribution, or tables, looked at for a note */
const MOST = 2e5;

/** Whether an outcome whose log probability is `more` above the observed one's is counted by R only */
const byROnly = (more: number): boolean => more > TIE_SLACK && more <= Math.log1p(R_SLACK);

/** The first k of (from, to] for which `is` holds, which holds from some k on; to + 1 where there is none */
function firstWhere(from: number, to: number, is: (k: number) => boolean): number {
  let a = from, b = to + 1;
  while (b - a > 1) {
    const mid = a + Math.floor((b - a) / 2);
    if (is(mid)) b = mid;
    else a = mid;
  }
  return b;
}

/**
 * Whether R's sum has an outcome that rStats.js's has not, for the log density d over lo..hi, which rises to its largest value
 * and falls after it; `atMost` decides the outcomes too close to tell apart
 */
function addsOutcome(d: (k: number) => number, lo: number, hi: number, x: number, atMost: (k: number) => boolean = () => true): boolean {
  const own = d(x);
  if (!Number.isFinite(own)) return false;
  const mode = firstWhere(lo - 1, hi - 1, (k) => d(k + 1) <= d(k));
  // the outcomes more likely than the observed one are between it and where the density passes it on the other side
  const above = (k: number): boolean => d(k) - own > TIE_SLACK;
  const other = x <= mode ? firstWhere(mode, hi, (k) => !above(k)) : firstWhere(lo - 1, mode, above);
  const near = [other - 1, other, other + 1, x - 1, x + 1];
  return near.some((k) => k >= lo && k <= hi && k !== x && (byROnly(d(k) - own) || (Math.abs(d(k) - own) <= TIE_SLACK && !atMost(k))));
}

/** The binomial test of x successes in n trials */
export const binomialAdds = (x: number, n: number, p: number): boolean =>
  p > 0 && p < 1 && addsOutcome((k) => dbinom1(k, n, p, true), 0, n, x);

/** The Poisson test of the count x at the mean m */
export const poissonAdds = (x: number, m: number): boolean =>
  m > 0 && m < Infinity && addsOutcome((k) => dpois1(k, m, true), 0, Math.ceil(2 * Math.max(x, m) + 40 * Math.sqrt(Math.max(x, m)) + 100), x);

type Table = readonly (readonly number[])[];

/** Fisher's test of a 2 x 2 table at the odds ratio `or` */
export function fisherAdds([[a, b], [c, d]]: Table & { 0: readonly number[]; 1: readonly number[] }, or = 1): boolean {
  const m = a! + c!, n = b! + d!, k = a! + b!, slope = Math.log(or);
  if (!Number.isFinite(slope)) return false;
  return addsOutcome((i) => dhyper1(i, m, n, k, true) + (slope === 0 ? 0 : i * slope), Math.max(0, k - n), Math.min(k, m), a!, slope === 0 ? (i) => isHyperAtMost(i, a!, m, n, k) : undefined);
}

/** The exact Mantel-Haenszel test of 2 x 2 tables; undefined where the distribution is long */
export function strataAdd(tables: readonly Table[]): boolean | undefined {
  let sum = [1], from = 0;
  for (const [[a, b], [c, d]] of tables as readonly (readonly [readonly number[], readonly number[]])[]) {
    const m = a! + c!, n = b! + d!, k = a! + b!, lo = Math.max(0, k - n), size = Math.min(k, m) - lo + 1;
    if (size * sum.length > 50 * MOST) return undefined;
    const own = Array.from({ length: size }, (_, i) => dhyper1(lo + i, m, n, k, false));
    const next = new Array<number>(sum.length + size - 1).fill(0);
    sum.forEach((s, i) => own.forEach((v, j) => { next[i + j]! += s * v; }));
    sum = next;
    from += lo;
  }
  const at = tables.reduce((s, t) => s + t[0]![0]!, 0) - from, own = sum[at]!;
  return sum.some((v) => v > 0 && byROnly(Math.log(v / own)));
}

/** Fisher's test of a larger table: every table with its margins; undefined where they are many */
export function largerFisherAdds(rows: Table): boolean | undefined {
  const rowSums = rows.map((r) => r.reduce((a, b) => a + b, 0)), columns = rows[0]!.map((_, j) => rows.reduce((a, r) => a + r[j]!, 0));
  const total = rowSums.reduce((a, b) => a + b, 0);
  if (!(total <= 1e4)) return undefined;
  const logs = Array.from({ length: total + 1 }, (_, i) => lgamma(i + 1));
  const own = rows.reduce((s, r) => s - r.reduce((a, v) => a + logs[v]!, 0), 0);
  let steps = 0, found = false;
  const left = columns.slice();
  // the cells one by one; the last row and the last column are what the margins leave
  const fill = (i: number, j: number, rest: number, sum: number): void => {
    if (found || ++steps > MOST) return;
    if (i === rows.length - 1) {
      found = byROnly(left.reduce((s, v) => s - logs[v]!, sum) - own);
      return;
    }
    if (j === columns.length - 1) {
      if (rest > left[j]!) return;
      left[j]! -= rest;
      fill(i + 1, 0, rowSums[i + 1]!, sum - logs[rest]!);
      left[j]! += rest;
      return;
    }
    for (let v = Math.min(rest, left[j]!); v >= 0; v--) {
      left[j]! -= v;
      fill(i, j + 1, rest - v, sum - logs[v]!);
      left[j]! += v;
    }
  };
  fill(0, 0, rowSums[0]!, 0);
  return found ? true : steps > MOST ? undefined : false;
}

/** Whether the options ask for the two-sided test (`alternative` can be abbreviated; an R expression can be it) */
export const isTwoSided = ({ alternative }: Record<string, unknown>): boolean =>
  typeof alternative !== "string" || (alternative !== "" && "two.sided".startsWith(alternative));

/** The note, where R's p-value is larger (`adds` true) or can be (undefined: the counts are not known here, or too large) */
export function tieNote(draft: Draft, adds: boolean | undefined): void {
  if (adds === false) return;
  draft.note("different-in-r", `two-sided: R also counts outcomes up to 1e-7 more likely than the observed one, rStats.js only those no more likely. ${adds === true ? "With these data R's p-value is larger." : "In rare cases R's p-value is larger."}`, { difference: "D1764" });
}
