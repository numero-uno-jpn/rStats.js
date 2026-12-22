// The concordance of a survival time with a score (survival's concordance(), 1.48.0): Harrell's C with its counts and
// the variance by the infinitesimal jackknife. A pair (i, j) is comparable when i has an event before j's time
// (an event and a censoring at the same time compare as the event first); two events at the same time are `tiedY`.
// The weight of a pair is w_i w_j. With U_k the signed sum of the pairs of k (+1 concordant, -1 discordant, 0 tied x),
// M_k the sum of their weights, N the sum over the pairs and d = (concordant - discordant) / N, the influence of k on d
// is (U_k - d M_k) / N and var(C) is a quarter of the sum of the squares (C = (1 + d) / 2). Checked against R's
// concordance() on its counts and variance (experiments/w148/b4/04-conc.txt); written from the paper (Therneau and
// Atkinson, concordance vignette) and R's output, no ported code. O(n^2).

import type { GroupLabel } from "../htest/groups.js";
import { eventStatus } from "../internal/eventCode.js";
import type { CoxphResult } from "./coxph.js";

/**
 * Options of {@link concordance}.
 *
 * @category Survival analysis
 */
export interface ConcordanceOptions {
  /**
   * `true` when a larger score means a shorter survival (a risk score, R's `reverse = TRUE`); the default `false` is
   * for a score that is larger for longer survival.
   */
  reverse?: boolean;
  /** Case weights (R's `weights`): a pair has the weight of the product of the two. Default 1. */
  weights?: readonly number[];
  /** Strata (R's `strata()`): only the pairs within a stratum count. */
  strata?: readonly GroupLabel[];
}

/**
 * Result of {@link concordance}.
 *
 * @category Survival analysis
 */
export interface ConcordanceResult {
  /** The concordance, (concordant + tiedX / 2) / (concordant + discordant + tiedX) */
  concordance: number;
  /** The sums of the pair weights (the counts of pairs without weights) */
  count: { concordant: number; discordant: number; tiedX: number; tiedY: number; tiedXY: number };
  /** The variance of `concordance` (the infinitesimal jackknife, R's `var`) */
  var: number;
  /** The standard error, the square root of `var` */
  std: number;
  /** The number of observations used */
  n: number;
}

/**
 * The concordance of a survival time and a score, and of a Cox fit with its linear predictor. Equivalent to R's
 * `survival::concordance()` (the default time weights; `ymin`, `ymax`, `timewt` and `cvar` are not supported). For a
 * fit of {@link coxph} the linear predictor is a risk score (R reverses it) and the fit's weights and strata are used.
 * The work is O(n^2): about 10^8 pairs for 10^4 observations.
 *
 * @param time The survival times, or a fit of {@link coxph} (not a counting-process fit or one with a frailty or tt() term).
 * @param status The event indicators (1 an event; with a fit: not given).
 * @param x The score of each observation (not given for a fit).
 * @param options See {@link ConcordanceOptions}.
 * @returns The concordance, the counts, the variance and standard error.
 * @throws RangeError for arrays of different lengths, no comparable pair, or a fit that is unsupported.
 *
 * @example
 * ```ts
 * concordance([1, 2, 2, 3, 3, 4, 5, 6], [1, 1, 0, 1, 1, 0, 1, 1], [5, 3, 3, 4, 6, 2, 2, 1]).concordance; // 0.175
 * ```
 *
 * @category Survival analysis
 */
export function concordance(
  time: readonly number[],
  status: readonly (number | string | boolean | null)[],
  x: readonly number[],
  options?: ConcordanceOptions,
): ConcordanceResult;
/**
 * The concordance of a Cox fit with its linear predictor (R's `concordance(fit)`): `reverse` is `true` by default,
 * and the fit's weights and strata are used.
 *
 * @param fit A fit of {@link coxph}.
 * @param options See {@link ConcordanceOptions} (only `reverse` is used).
 */
export function concordance(fit: CoxphResult, options?: ConcordanceOptions): ConcordanceResult;
export function concordance(
  time: readonly number[] | CoxphResult,
  status?: readonly (number | string | boolean | null)[] | ConcordanceOptions,
  x?: readonly number[],
  options: ConcordanceOptions = {},
): ConcordanceResult {
  let t: readonly number[];
  let s: number[];
  let score: readonly number[];
  let w: readonly number[] | undefined = options.weights;
  let g: readonly GroupLabel[] | undefined = options.strata;
  let reverse = options.reverse ?? false;
  if (!Array.isArray(time) && typeof time === "object") {
    const fit = time as CoxphResult;
    const data = fit.coxZphData;
    if (data === undefined) throw new RangeError("concordance: the fit is not a fit of coxph without a frailty or tt() term");
    if (data.start !== undefined) throw new RangeError("concordance: a counting-process fit is not supported");
    const opts = (status ?? {}) as ConcordanceOptions;
    if (Array.isArray(status)) throw new RangeError("concordance of a fit takes only options");
    t = data.time;
    s = data.status.map((v) => (v ? 1 : 0));
    score = fit.linearPredictors;
    w = data.weights;
    g = data.strata;
    reverse = opts.reverse ?? true;
  } else {
    if (status === undefined || x === undefined) throw new RangeError("concordance: 'time', 'status' and 'x' are required");
    t = time as readonly number[];
    s = eventStatus(status as readonly (number | string | boolean | null)[], "status");
    score = x;
  }
  const nIn = t.length;
  if (s.length !== nIn || score.length !== nIn) throw new RangeError("'time', 'status' and 'x' must have the same length");
  if (w !== undefined && w.length !== nIn) throw new RangeError("'weights' must have the same length as 'time'");
  if (g !== undefined && g.length !== nIn) throw new RangeError("'strata' must have the same length as 'time'");
  // rows with a missing value are dropped (R's na.omit)
  const keep: number[] = [];
  for (let i = 0; i < nIn; i++) {
    const missing = !Number.isFinite(t[i]!) || Number.isNaN(score[i]!) || (w !== undefined && !Number.isFinite(w[i]!)) || (g !== undefined && (g[i] === null || g[i] === undefined));
    if (!missing) keep.push(i);
  }
  const n = keep.length;
  const sign = reverse ? -1 : 1;
  const cnt = { concordant: 0, discordant: 0, tiedX: 0, tiedY: 0, tiedXY: 0 };
  const u = new Array<number>(n).fill(0);
  const m = new Array<number>(n).fill(0);
  let total = 0;
  let net = 0;
  for (let a = 0; a < n; a++) {
    const i = keep[a]!;
    for (let b = 0; b < n; b++) {
      const j = keep[b]!;
      if (a === b || (g !== undefined && g[i] !== g[j])) continue;
      const weight = (w?.[i] ?? 1) * (w?.[j] ?? 1);
      if (!(s[i] === 1 && (t[i]! < t[j]! || (t[i] === t[j] && s[j] !== 1)))) {
        if (a < b && t[i] === t[j] && s[i] === 1 && s[j] === 1) {
          if (score[i] === score[j]) cnt.tiedXY += weight;
          else cnt.tiedY += weight;
        }
        continue;
      }
      const sg = score[j]! === score[i]! ? 0 : (score[j]! > score[i]! ? 1 : -1) * sign;
      if (sg > 0) cnt.concordant += weight;
      else if (sg < 0) cnt.discordant += weight;
      else cnt.tiedX += weight;
      total += weight;
      net += sg * weight;
      u[a]! += sg * weight;
      u[b]! += sg * weight;
      m[a]! += weight;
      m[b]! += weight;
    }
  }
  if (!(total > 0)) throw new RangeError("concordance: there are no comparable pairs");
  const d = net / total;
  let v = 0;
  for (let k = 0; k < n; k++) {
    const influence = (u[k]! - d * m[k]!) / total;
    v += influence * influence;
  }
  v /= 4;
  return { concordance: (1 + d) / 2, count: cnt, var: v, std: Math.sqrt(v), n };
}
