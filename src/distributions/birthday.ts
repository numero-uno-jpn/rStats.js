// Probabilities of coincidences (the generalised birthday problem): R's pbirthday and qbirthday (stats).
//
// Written for rStats.js from R's help page (Diaconis and Mosteller 1989) and R's output (experiments/core129-log.md,
// section 9). For 2 coincident the probability is exact, 1 - prod_{i < n} (c - i) / c. For k >= 3 R uses an
// approximation, found by designed probes to be P = 1 - exp(-n^k e^(-n/c) / (c^(k-1) k! (1 - n / (c (k + 1))))), with
// P = 0 for n < k and P = 1 for n > c (k - 1) (a coincidence is certain). rStats.js gives it by default, as R, and the
// exact probability with `exact: true`: 1 - S_c(n), S_g(m) the probability that m people in g equally likely classes
// leave every class below k, by doubling g with
//   S_{a+b}(m) = sum_j dbinom(j; m, a / (a + b)) S_a(j) S_b(m - j),
// all terms probabilities (no cancellation).
import { dbinom1 } from "./binomial.js";

/**
 * Options for {@link pbirthday} and {@link qbirthday}.
 *
 * @category Distributions
 */
export interface BirthdayOptions {
  /** The number of equally likely classes. Default `365`. */
  classes?: number;
  /** How many must share a class. Default `2`. */
  coincident?: number;
  /** For `coincident` >= 3, the exact probability instead of R's approximation. Default `false`. */
  exact?: boolean;
}

function check(options: BirthdayOptions, fn: string): { c: number; k: number; exact: boolean } {
  const c = options.classes ?? 365;
  const k = options.coincident ?? 2;
  if (!(c >= 1) || !Number.isFinite(c)) throw new RangeError(`${fn}: 'classes' must be at least 1`);
  if (!(k >= 1) || !Number.isInteger(k)) throw new RangeError(`${fn}: 'coincident' must be a positive integer`);
  return { c, k, exact: options.exact === true };
}

/** The exact probability that n people in c classes have k or more in some class (integer n, c) */
function exactCoincidence(n: number, c: number, k: number): number {
  if (n < k) return 0;
  if (n > c * (k - 1)) return 1;
  // S for one class: 1 for m < k, 0 otherwise
  const one: number[] = Array.from({ length: n + 1 }, (_, m) => (m < k ? 1 : 0));
  const combine = (a: number[], ga: number, b: number[], gb: number): number[] => {
    const p = ga / (ga + gb);
    return Array.from({ length: n + 1 }, (_, m) => {
      let s = 0;
      for (let j = 0; j <= m; j++) {
        const x = a[j]!, y = b[m - j]!;
        if (x === 0 || y === 0) continue;
        s += dbinom1(j, m, p, false) * x * y;
      }
      return Math.min(s, 1);
    });
  };
  // binary powers of the one-class S, combined for the bits of c
  let result: number[] | undefined, gr = 0;
  let pow = one, gp = 1;
  for (let rest = c; rest > 0; rest = Math.floor(rest / 2)) {
    if (rest % 2 === 1) {
      result = result === undefined ? pow : combine(result, gr, pow, gp);
      gr += gp;
    }
    if (rest > 1) {
      pow = combine(pow, gp, pow, gp);
      gp *= 2;
    }
  }
  return 1 - result![n]!;
}

function pOne(n: number, c: number, k: number, exact: boolean): number {
  if (Number.isNaN(n)) return NaN;
  if (k === 1) return n >= 1 ? 1 : 0;
  if (k === 2) {
    // exact: 1 - prod_{i < n} (c - i) / c, as a sum of logarithms
    if (n > c) return 1;
    let s = 0;
    for (let i = 1; i < n; i++) s += Math.log1p(-i / c);
    return n < 2 ? 0 : -Math.expm1(s);
  }
  if (n < k) return 0;
  if (n > c * (k - 1)) return 1;
  if (exact) return exactCoincidence(Math.floor(n), Math.round(c), k);
  const x = n / c;
  let logf = 0;
  for (let i = 2; i <= k; i++) logf += Math.log(i);
  const lambda = Math.exp(k * Math.log(n) - x - (k - 1) * Math.log(c) - logf) / (1 - x / (k + 1));
  return -Math.expm1(-lambda);
}

/**
 * The probability that among n people, `coincident` or more fall in the same of `classes` equally likely classes (the
 * birthday problem). Equivalent to R's `pbirthday()`: exact for 2 coincident, Diaconis and Mosteller's approximation
 * for more (as R), or exact for any number with `exact: true`.
 *
 * @example
 * ```ts
 * pbirthday(23); // 0.50730
 * pbirthday(23, { coincident: 3 }); // 0.014415 (R's approximation)
 * ```
 *
 * @category Distributions
 */
export function pbirthday(n: number, options: BirthdayOptions = {}): number {
  const { c, k, exact } = check(options, "pbirthday");
  return pOne(n, c, k, exact);
}

/**
 * The smallest number of people for a probability of at least `prob` that `coincident` or more share one of `classes`
 * equally likely classes. Equivalent to R's `qbirthday()` (the smallest n with pbirthday(n) >= prob).
 *
 * @example
 * ```ts
 * qbirthday(0.5); // 23
 * qbirthday(0.5, { coincident: 3 }); // 88
 * ```
 *
 * @throws RangeError for a probability outside [0, 1].
 * @category Distributions
 */
export function qbirthday(prob = 0.5, options: BirthdayOptions = {}): number {
  const { c, k, exact } = check(options, "qbirthday");
  if (Number.isNaN(prob)) return NaN;
  if (!(prob >= 0 && prob <= 1)) throw new RangeError("qbirthday: 'prob' must be in [0, 1]");
  const top = Math.floor(c * (k - 1)) + 1;
  if (prob === 0) return 1;
  // certain only from c (k - 1) + 1 on (P rounds to 1 long before)
  if (prob === 1) return top;
  // P is increasing in n: bisection over 1..top (P(top) = 1)
  let lo = 1, hi = top;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (pOne(mid, c, k, exact) >= prob) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
