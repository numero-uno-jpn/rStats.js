// The distribution of the two-sample Smirnov statistic: R's psmirnov and qsmirnov (stats, R >= 4.3).
//
// Written for rStats.js from R's help page and the method of src/htest/core/smirnov.ts (lattice paths, Schröer and
// Trenkler 1995), checked against R's output (experiments/core129-log.md, section 4). As R, the lower tail is
// P(D < q) and the upper P(D >= q); `z` gives the distribution conditional on the pooled data (ties); `exact: false`
// the limiting (Kolmogorov) distribution of sqrt(m n / (m + n)) D. qsmirnov is the smallest value of the support with
// P(D < q) >= p (R's strict lower tail); at p = 0 and p = 1 the smallest and largest values of the support (R: -1 for a
// one-sided statistic at 0, and Inf with a warning at 1; Choice 5 of oracle/core129-behaviour.md). log.p gives the log
// of the exact probability (R falls back to a Monte Carlo approximation of the whole vector when one probability is 0;
// Choice 7, log 10).
import { pkolmogorovLimit } from "../htest/core/kolmogorov.js";
import { psmirnovTails, type SmirnovAlternative } from "../htest/core/smirnov.js";

/**
 * Options for {@link psmirnov}.
 *
 * @category Distributions
 */
export interface PsmirnovOptions {
  /** The pooled data of both samples (length m + n): the distribution given them, with ties. Default: no ties. */
  z?: readonly number[];
  /** `"two.sided"` (default): max |F_x - F_y|; `"greater"`: max (F_x - F_y); `"less"`: max (F_y - F_x). */
  alternative?: SmirnovAlternative;
  /** The exact distribution (default `true`) or the limiting one. */
  exact?: boolean;
  /** `true` (default): P(D < q); `false`: P(D >= q). */
  lowerTail?: boolean;
  /** Return log probabilities. Default `false`. */
  logP?: boolean;
}

function checkSizes(sizes: readonly number[], fn: string): [number, number] {
  if (sizes.length !== 2) throw new RangeError(`${fn}: 'sizes' must be two sample sizes`);
  const [m, n] = sizes as [number, number];
  if (!(m >= 1 && n >= 1) || !Number.isInteger(m) || !Number.isInteger(n)) throw new RangeError(`${fn}: the sample sizes must be positive integers`);
  return [m, n];
}

function checkAlternative(a: string | undefined, fn: string): SmirnovAlternative {
  const alt = a ?? "two.sided";
  if (alt !== "two.sided" && alt !== "less" && alt !== "greater") throw new RangeError(`${fn}: 'alternative' must be "two.sided", "less" or "greater"`);
  return alt;
}

/**
 * The distribution function of the two-sample Smirnov statistic for samples of sizes m and n: P(D < q) (or P(D >= q)
 * with `lowerTail: false`). Equivalent to R's `psmirnov()`. Exact by default (lattice paths), given the pooled data `z`
 * when there are ties; each tail is summed from its own terms, so small probabilities keep their accuracy.
 *
 * @example
 * ```ts
 * psmirnov(0.5, [5, 7]); // P(D < 0.5) = 0.67172
 * psmirnov(0.75, [5, 7], { lowerTail: false }); // 0.030303
 * ```
 *
 * @category Distributions
 */
export function psmirnov(q: number, sizes: readonly number[], options?: PsmirnovOptions): number;
export function psmirnov(q: readonly number[], sizes: readonly number[], options?: PsmirnovOptions): number[];
export function psmirnov(q: number | readonly number[], sizes: readonly number[], options: PsmirnovOptions = {}): number | number[] {
  const [m, n] = checkSizes(sizes, "psmirnov");
  const alternative = checkAlternative(options.alternative, "psmirnov");
  if (options.z !== undefined && options.z.length !== m + n) throw new RangeError("psmirnov: 'z' must have m + n values");
  const lower = options.lowerTail ?? true;
  const one = (d: number): number => {
    let p: number;
    if (Number.isNaN(d)) p = NaN;
    else if (options.exact === false) {
      const x = Math.sqrt((m * n) / (m + n)) * d;
      if (alternative === "two.sided") p = pkolmogorovLimit(x, lower);
      else {
        // P(sqrt(mn/(m+n)) D+ >= x) -> exp(-2 x^2)
        const up = x <= 0 ? 1 : Math.exp(-2 * x * x);
        p = lower ? (x <= 0 ? 0 : -Math.expm1(-2 * x * x)) : up;
      }
    } else {
      const t = psmirnovTails(d, m, n, { alternative, ...(options.z === undefined ? {} : { z: options.z }) });
      p = lower ? t.lower : t.upper;
    }
    return options.logP === true ? Math.log(p) : p;
  };
  return typeof q === "number" ? one(q) : Array.from(q, one);
}

/**
 * Options for {@link qsmirnov}.
 *
 * @category Distributions
 */
export interface QsmirnovOptions {
  /** The pooled data of both samples (length m + n), as in {@link psmirnov}. */
  z?: readonly number[];
  /** The statistic, as in {@link psmirnov}. */
  alternative?: SmirnovAlternative;
}

/**
 * The quantile function of the exact two-sample Smirnov statistic, the inverse of {@link psmirnov}'s lower tail as R
 * defines it: the smallest value q of the support with P(D < q) >= p. Equivalent to R's `qsmirnov()` (exact). At p = 1
 * the largest value of the support, and at p = 0 the smallest (R: Inf at 1, and -1 for a one-sided statistic at 0).
 *
 * @example
 * ```ts
 * qsmirnov([0.05, 0.5, 0.95], [5, 7]); // [0.28571, 0.45714, 0.8]
 * ```
 *
 * @throws RangeError for a probability outside [0, 1].
 * @category Distributions
 */
export function qsmirnov(p: number, sizes: readonly number[], options?: QsmirnovOptions): number;
export function qsmirnov(p: readonly number[], sizes: readonly number[], options?: QsmirnovOptions): number[];
export function qsmirnov(p: number | readonly number[], sizes: readonly number[], options: QsmirnovOptions = {}): number | number[] {
  const [m, n] = checkSizes(sizes, "qsmirnov");
  const alternative = checkAlternative(options.alternative, "qsmirnov");
  const N = m + n;
  let observed: boolean[] | undefined;
  if (options.z !== undefined) {
    if (options.z.length !== N) throw new RangeError("qsmirnov: 'z' must have m + n values");
    const zs = [...options.z].sort((a, b) => a - b);
    observed = Array.from({ length: N + 1 }, (_, s) => s > 0 && s < N && zs[s]! !== zs[s - 1]!);
  }
  // the support on the integer scale i n - j m (the statistic times m n), 0 included (the start of every path)
  const support = new Set<number>([0]);
  for (let i = 0; i <= m; i++) {
    for (let j = 0; j <= n; j++) {
      const s = i + j;
      if (s === 0 || s >= N || (observed !== undefined && !observed[s])) continue;
      const diff = i * n - j * m;
      const v = alternative === "two.sided" ? Math.abs(diff) : alternative === "greater" ? diff : -diff;
      if (v > 0) support.add(v);
    }
  }
  const values = [...support].sort((a, b) => a - b);
  const zOpt = options.z === undefined ? {} : { z: options.z };
  // R's lower tail P(D < values[t]) (0 for the first): qsmirnov inverts psmirnov as R defines it (strict), so the
  // quantile is the smallest value q with P(D < q) >= p (log 10)
  const cdf = (t: number): number => (t === 0 ? 0 : psmirnovTails(values[t]! / (m * n), m, n, { alternative, ...zOpt }).lower);
  const one = (prob: number): number => {
    if (Number.isNaN(prob)) return NaN;
    if (!(prob >= 0 && prob <= 1)) throw new RangeError("qsmirnov: 'p' must be in [0, 1]");
    // p = 1: no value of the support has P(D < q) = 1; the largest value (R: Inf with a warning; Choice 5)
    if (prob === 1) return values[values.length - 1]! / (m * n);
    let lo = 0, hi = values.length - 1;
    // within rounding of p counts as reaching it
    const target = prob * (1 - 64 * Number.EPSILON);
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf(mid) >= target) hi = mid;
      else lo = mid + 1;
    }
    return values[lo]! / (m * n);
  };
  return typeof p === "number" ? one(p) : Array.from(p, one);
}
