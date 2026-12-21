// Venkatraman's permutation tests of the equality of two ROC curves (all operating points): Venkatraman and Begg
// (1996), "A distribution-free procedure for comparing receiver operating characteristic curves from a paired
// experiment", Biometrika 83, 835-848 (paired), and Venkatraman (2000), "A permutation test to compare receiver
// operating characteristic curves", Biometrics 56, 1134-1138 (unpaired), with R's random stream as pROC draws it
// (oracle/roc-behaviour.md section 6.3 and the 1.35.0 section). Written for rStats.js from the papers and the output
// of pROC's public functions (no ported code).

import { unifRand } from "../random/rng.js";
import { sample } from "../random/sample.js";

/** Ranks 1..N with ties in order of appearance (R's rank(ties.method = "first")) */
function ranksFirst(x: readonly number[]): Int32Array {
  const order = x.map((_, i) => i).sort((a, b) => x[a]! - x[b]! || a - b);
  const r = new Int32Array(x.length);
  order.forEach((i, k) => (r[i] = k + 1));
  return r;
}

/**
 * The paired statistic E = Σ_k |(fn_S(k) + fp_S(k)) − (fn_R(k) + fp_R(k))| over k = 1..N, fn(k) the cases ranked at
 * most k and fp(k) the controls ranked above k (the misclassifications at the k-th cut)
 */
function pairedE(r: Int32Array, s: Int32Array, isCase: readonly boolean[]): number {
  const n = r.length;
  // the class at each rank
  const caseAtR = new Uint8Array(n + 1);
  const caseAtS = new Uint8Array(n + 1);
  let controls = 0;
  for (let i = 0; i < n; i++) {
    caseAtR[r[i]!] = isCase[i] ? 1 : 0;
    caseAtS[s[i]!] = isCase[i] ? 1 : 0;
    if (!isCase[i]) controls++;
  }
  let fnR = 0;
  let fnS = 0;
  let fpR = controls;
  let fpS = controls;
  let e = 0;
  for (let k = 1; k <= n; k++) {
    if (caseAtR[k] === 1) fnR++;
    else fpR--;
    if (caseAtS[k] === 1) fnS++;
    else fpS--;
    e += Math.abs(fnS + fpS - (fnR + fpR));
  }
  return e;
}

/**
 * A permutation's E at least the observed one, ties up to rounding included (1.47.0, W3, UNRESOLVED-roc-5: E is a sum
 * of steps of the curves, so a permutation can tie the observed E exactly, and the order of the sums put such ties a
 * bit either side: pROC counted one of two exact ties of case 222 and missed one of 185's;
 * experiments/w147/w3/c28-venk-mp.mts). A tie is as extreme as the observed statistic.
 */
const atLeast = (ep: number, e: number): boolean => ep >= e - 64 * Number.EPSILON * Math.abs(e);

/**
 * Venkatraman and Begg's paired test: E of the ranks of the two predictors, and the number of the `bootN`
 * permutations (each rank jittered by a uniform − ½, then exchanged between the predictors with probability ½) whose E
 * is at least E
 */
export function venkatramanPaired(
  values1: readonly number[],
  values2: readonly number[],
  isCase: readonly boolean[],
  bootN: number,
): { statistic: number; exceed: number } {
  const n = values1.length;
  // (the predictors as they are, whatever the curves' directions: pROC's ranks; with equal directions the same E
  // as the oriented ones, with different ones roc.test warns)
  const r = ranksFirst(values1);
  const s = ranksFirst(values2);
  const e = pairedE(r, s, isCase);
  let exceed = 0;
  const rj = new Array<number>(n);
  const sj = new Array<number>(n);
  const r2 = new Array<number>(n);
  const s2 = new Array<number>(n);
  for (let b = 0; b < bootN; b++) {
    for (let i = 0; i < n; i++) rj[i] = r[i]! + unifRand() - 0.5;
    for (let i = 0; i < n; i++) sj[i] = s[i]! + unifRand() - 0.5;
    for (let i = 0; i < n; i++) {
      // q = 1 − round(U) (R's round: half to even, so U = 0.5 keeps the order)
      const u = unifRand();
      const q = u > 0.5 ? 0 : 1;
      r2[i] = q === 1 ? rj[i]! : s[i]!;
      s2[i] = q === 1 ? sj[i]! : r[i]!;
    }
    if (atLeast(pairedE(ranksFirst(r2), ranksFirst(s2), isCase), e)) exceed++;
  }
  return { statistic: e, exceed };
}

/**
 * The points (p(k), e(k)) of an unpaired curve, k = 1..N in the order of the ranks: p = mp F + (1 − mp) G and e =
 * mp F + (1 − mp)(1 − G), F and G the proportions of the cases and of the controls ranked at most k
 */
function unpairedPoints(ranks: Int32Array, isCase: readonly boolean[], mp: number): { p: number[]; e: number[] } {
  const n = ranks.length;
  const caseAt = new Uint8Array(n + 1);
  let m = 0;
  for (let i = 0; i < n; i++) {
    caseAt[ranks[i]!] = isCase[i] ? 1 : 0;
    if (isCase[i]) m++;
  }
  const c = n - m;
  const p: number[] = [];
  const e: number[] = [];
  let cases = 0;
  let controls = 0;
  for (let k = 1; k <= n; k++) {
    if (caseAt[k] === 1) cases++;
    else controls++;
    const f = cases / m;
    const g = controls / c;
    p.push(mp * f + (1 - mp) * g);
    e.push(mp * f + (1 - mp) * (1 - g));
  }
  return { p, e };
}

/**
 * R's approxfun(x, y) (linear, ties averaged, NaN outside the range) evaluated at sorted points
 */
function interpolate(x: readonly number[], y: readonly number[], at: readonly number[]): number[] {
  // collapse tied x to the mean of their y (R's ties = mean), x sorted
  const order = x.map((_, i) => i).sort((a, b) => x[a]! - x[b]!);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let k = 0; k < order.length; ) {
    let j = k;
    let sum = 0;
    while (j < order.length && x[order[j]!] === x[order[k]!]) sum += y[order[j++]!]!;
    xs.push(x[order[k]!]!);
    ys.push(sum / (j - k));
    k = j;
  }
  const out: number[] = [];
  let seg = 0;
  for (const v of at) {
    if (v < xs[0]! || v > xs[xs.length - 1]!) {
      out.push(NaN);
      continue;
    }
    while (seg < xs.length - 2 && xs[seg + 1]! < v) seg++;
    if (xs.length === 1) out.push(ys[0]!);
    else if (v === xs[seg + 1]) out.push(ys[seg + 1]!);
    else if (v === xs[seg]) out.push(ys[seg]!);
    else out.push(ys[seg]! + ((ys[seg + 1]! - ys[seg]!) * (v - xs[seg]!)) / (xs[seg + 1]! - xs[seg]!));
  }
  return out;
}

/** The unpaired statistic: the trapezoidal integral of |e_1(p) − e_2(p)| over the union of the p values */
function unpairedE(r1: Int32Array, c1: readonly boolean[], r2: Int32Array, c2: readonly boolean[], mp: number): number {
  const a = unpairedPoints(r1, c1, mp);
  const b = unpairedPoints(r2, c2, mp);
  const grid = [...new Set([...a.p, ...b.p])].sort((u, v) => u - v);
  const ea = interpolate(a.p, a.e, grid);
  const eb = interpolate(b.p, b.e, grid);
  const d = grid.map((_, k) => Math.abs(ea[k]! - eb[k]!));
  let sum = 0;
  for (let k = 0; k + 1 < grid.length; k++) {
    const term = ((grid[k + 1]! - grid[k]!) * (d[k]! + d[k + 1]!)) / 2;
    if (!Number.isNaN(term)) sum += term;
  }
  return sum;
}

/**
 * Venkatraman's unpaired test: E of the two curves (ranks within each), and the number of the `bootN` permutations
 * (ranks jittered by a uniform − ½, the jittered controls of both curves shuffled together, then the cases) whose E
 * is at least E. `mp` is the pooled proportion of cases, (m₁ + m₂)/(N₁ + N₂) (pROC: (m₁ + m₂)/(2 N₁))
 */
export function venkatramanUnpaired(
  values1: readonly number[],
  isCase1: readonly boolean[],
  values2: readonly number[],
  isCase2: readonly boolean[],
  bootN: number,
  mp: number,
): { statistic: number; exceed: number } {
  const r1 = ranksFirst(values1);
  const r2 = ranksFirst(values2);
  const e = unpairedE(r1, isCase1, r2, isCase2, mp);
  // the indices of the controls and cases of each curve, in order
  const ctrl1 = isCase1.flatMap((c, i) => (c ? [] : [i]));
  const case1 = isCase1.flatMap((c, i) => (c ? [i] : []));
  const ctrl2 = isCase2.flatMap((c, i) => (c ? [] : [i]));
  const case2 = isCase2.flatMap((c, i) => (c ? [i] : []));
  // R's sample(x) without replacement
  const shuffle = (x: number[]): number[] => sample(x);
  let exceed = 0;
  for (let b = 0; b < bootN; b++) {
    const j1 = Array.from(r1, (v) => v + unifRand() - 0.5);
    const j2 = Array.from(r2, (v) => v + unifRand() - 0.5);
    const controls = shuffle([...ctrl1.map((i) => j1[i]!), ...ctrl2.map((i) => j2[i]!)]);
    const cases = shuffle([...case1.map((i) => j1[i]!), ...case2.map((i) => j2[i]!)]);
    const p1 = j1.slice();
    const p2 = j2.slice();
    ctrl1.forEach((i, k) => (p1[i] = controls[k]!));
    ctrl2.forEach((i, k) => (p2[i] = controls[ctrl1.length + k]!));
    case1.forEach((i, k) => (p1[i] = cases[k]!));
    case2.forEach((i, k) => (p2[i] = cases[case1.length + k]!));
    if (atLeast(unpairedE(ranksFirst(p1), isCase1, ranksFirst(p2), isCase2, mp), e)) exceed++;
  }
  return { statistic: e, exceed };
}
