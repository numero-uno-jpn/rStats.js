// Sample sizes of the TrialSize package for two-sample comparative trials (Chow, Shao and Wang 2003): the tests for
// equality, equivalence and non-inferiority/superiority of two proportions, two means, two hazard rates (exponential
// survival with an accrual period) and a Cox model's log hazard ratio, and McNemar's test (Connor 1987).
//
// Written for rStats.js from TrialSize's help pages (read as text) and its outputs, and the published formulas (no R
// or package source read); the behaviour is in oracle/ssize144-behaviour.md, section 1. Each function takes R's
// arguments by position, in R's order, and returns the unrounded sample size, as TrialSize does (R's survival functions
// also print the two variances; nothing is printed here).

// generated: na-normalize.mjs (import)
import { naNumber } from "../internal/missing.js";
import { qnorm1 } from "../distributions/normal.js";
import { reportWarnings } from "../internal/warnings.js";

/** The warning of a true difference on the null side (Choice 5) */
const NULL_SIDE = "the true difference is on the null side: no sample size reaches the power";

/**
 * The upper quantile z(1 - a): qnorm(1 - a) as R computes it, and for a < 1e-8 the quantile of the upper tail a
 * (1 - a loses the digits of a there, and rounds to 1 below 1.1e-16), as the critical values of src/htest/pwr.ts
 */
const upperZ = (a: number): number => (a < 1e-8 ? qnorm1(a, 0, 1, false, false) : qnorm1(1 - a, 0, 1, true, false));

function need(ok: boolean, fn: string, message: string): void {
  if (!ok) throw new RangeError(`${fn}: ${message}`);
}

const isNum = (v: unknown): v is number => typeof v === "number" && !Number.isNaN(v);
const isFiniteNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** alpha and beta strictly between 0 and 1 */
function checkLevels(fn: string, alpha: number, beta: number): void {
  need(isNum(alpha) && alpha > 0 && alpha < 1, fn, "'alpha' must be strictly between 0 and 1");
  need(isNum(beta) && beta > 0 && beta < 1, fn, "'beta' must be strictly between 0 and 1");
}

function checkProbability(fn: string, name: string, p: number): void {
  need(isNum(p) && p >= 0 && p <= 1, fn, `'${name}' must be a probability in [0, 1]`);
}

function checkPositive(fn: string, name: string, v: number): void {
  need(isFiniteNum(v) && v > 0, fn, `'${name}' must be positive and finite`);
}

function checkFinite(fn: string, name: string, v: number): void {
  need(isFiniteNum(v), fn, `'${name}' must be a finite number`);
}

/**
 * z(1 - alpha') + z(1 - beta'), checked positive: where it is not (alpha and beta both near 1), the power asked for does
 * not exceed the significance level and no sample size has a meaning. R squares it and returns a number (the owner's
 * decision of 2026-12-11: an error)
 */
function zSum(fn: string, za: number, zb: number): number {
  const z = za + zb;
  need(z > 0, fn, "the power (1 - beta) must exceed the level (alpha, or alpha/2 for a two-sided test): z(1 - alpha) + z(1 - beta) is not positive");
  return z;
}

/** The value, passing the null-side warning to the handler when `nullSide` (Choice 5) */
function withNullSide(fn: string, value: number, nullSide: boolean): number {
  if (nullSide) reportWarnings(fn, [NULL_SIDE]);
  return value;
}

/** (z / d)^2 v, formed so that z^2 v / d^2 does not overflow or underflow for a tiny or huge difference d */
const scaled = (z: number, d: number, v: number): number => (z / d) ** 2 * v;

// ---- two proportions ----

/**
 * p1 q1 + k p2 q2, the variance factor of the proportion functions. It makes n the size of group 1 with k = n1/n2
 * (n2 = n1/k carries the variance k p2 q2 / n1), as TrialSize's values do; the mean functions' (1 + k) too, while the
 * survival functions' σ²(λ1)/k + σ²(λ2) gives group 2. Matches R (the package is not uniform; each TSDoc says which)
 */
const propVariance = (p1: number, p2: number, k: number): number => p1 * (1 - p1) + k * p2 * (1 - p2);

function checkProportionArgs(fn: string, alpha: number, beta: number, p1: number, p2: number, k: number): void {
  checkLevels(fn, alpha, beta);
  checkProbability(fn, "p1", p1);
  checkProbability(fn, "p2", p2);
  checkPositive(fn, "k", k);
}

/**
 * Sample size of the test of equality of two proportions (Chow, Shao and Wang 2003, sec. 4.2):
 * n = (z_{1−α/2} + z_{1−β})² (p1 (1 − p1) + k p2 (1 − p2)) / (p1 − p2)², unrounded.
 *
 * Equivalent to `TrialSize::TwoSampleProportion.Equality()` in R.
 *
 * The value is the size of group 1 with k = n1/n2 (the factor k p2 q2), as in TrialSize; group 2 has n / k.
 *
 * @example
 * ```ts
 * twoSampleProportionEquality(0.05, 0.2, 0.65, 0.85, 1); // 69.65880764234817
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param p1 the response rate of the test drug
 * @param p2 the response rate of the reference drug
 * @param k the allocation ratio n1/n2
 * @returns the sample size (unrounded); Infinity when p1 = p2
 * @category Effect sizes and power
 */
export function twoSampleProportionEquality(alpha: number, beta: number, p1: number, p2: number, k: number): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  p1 = naNumber(p1); // generated: na-normalize.mjs
  p2 = naNumber(p2); // generated: na-normalize.mjs
  k = naNumber(k); // generated: na-normalize.mjs
  const fn = "twoSampleProportionEquality";
  checkProportionArgs(fn, alpha, beta, p1, p2, k);
  // (the level first: a power not above it is an error at p1 = p2 too, as in the other functions)
  const z = zSum(fn, upperZ(alpha / 2), upperZ(beta));
  // (p1 = p2: no difference to detect, Infinity; R's 0/0 is NaN when both are 0 or both 1)
  if (p1 === p2) return Infinity;
  return scaled(z, p1 - p2, propVariance(p1, p2, k));
}

/**
 * Sample size of the test of equivalence of two proportions (Chow, Shao and Wang 2003, sec. 4.2), H0: |p1 − p2| ≥
 * margin: n = (z_{1−α} + z_{1−β/2})² (p1 (1 − p1) + k p2 (1 − p2)) / (|δ| − m)², unrounded, with the true difference
 * δ = `delta` (not p1 − p2: the rates only enter the variance, as in TrialSize) and the margin m = `margin`.
 *
 * Equivalent to `TrialSize::TwoSampleProportion.Equivalence()` in R.
 *
 * When |delta| ≥ margin (a negative margin included) no sample size reaches the power: R's value is returned with the
 * warning "the true difference is on the null side: no sample size reaches the power". The value is the size of
 * group 1 with k = n1/n2, as in TrialSize.
 *
 * @example
 * ```ts
 * twoSampleProportionEquivalence(0.05, 0.2, 0.75, 0.8, 1, 0.01, 0.2); // 82.43592671349366
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param p1 the response rate of the test drug
 * @param p2 the response rate of the reference drug
 * @param k the allocation ratio n1/n2
 * @param delta the true difference p1 − p2
 * @param margin the equivalence margin
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export function twoSampleProportionEquivalence(
  alpha: number,
  beta: number,
  p1: number,
  p2: number,
  k: number,
  delta: number,
  margin: number,
): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  p1 = naNumber(p1); // generated: na-normalize.mjs
  p2 = naNumber(p2); // generated: na-normalize.mjs
  k = naNumber(k); // generated: na-normalize.mjs
  delta = naNumber(delta); // generated: na-normalize.mjs
  margin = naNumber(margin); // generated: na-normalize.mjs
  const fn = "twoSampleProportionEquivalence";
  checkProportionArgs(fn, alpha, beta, p1, p2, k);
  checkFinite(fn, "delta", delta);
  checkFinite(fn, "margin", margin);
  // (|delta|, as R: a negative margin, not a negative delta, is what changes R's value (47.6 instead of 132.3 for
  // margin = −0.05), the true difference then being on the null side; experiments/ssize144-log.md, stage 2)
  const d = Math.abs(delta);
  return withNullSide(fn, scaled(zSum(fn, upperZ(alpha), upperZ(beta / 2)), d - margin, propVariance(p1, p2, k)), d >= margin);
}

/**
 * Sample size of the test of non-inferiority or superiority of two proportions (Chow, Shao and Wang 2003, sec. 4.2),
 * H0: p1 − p2 ≤ margin (margin < 0: non-inferiority, margin > 0: superiority):
 * n = (z_{1−α} + z_{1−β})² (p1 (1 − p1) + k p2 (1 − p2)) / (δ − m)², unrounded, with the true difference δ = `delta`
 * (not p1 − p2: the rates only enter the variance, as in TrialSize) and the margin m = `margin`.
 *
 * Equivalent to `TrialSize::TwoSampleProportion.NIS()` in R.
 *
 * When delta ≤ margin (the true difference on the null side) no sample size reaches the power: R's value (the same as
 * for the mirrored difference, the denominator being squared) is returned with the warning "the true difference is on
 * the null side: no sample size reaches the power". The value is the size of group 1 with k = n1/n2, as in TrialSize.
 *
 * @example
 * ```ts
 * twoSampleProportionNis(0.05, 0.2, 0.65, 0.85, 1, 0.2, 0.05); // 97.54701410520067
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param p1 the response rate of the test drug
 * @param p2 the response rate of the reference drug
 * @param k the allocation ratio n1/n2
 * @param delta the true difference p1 − p2
 * @param margin the non-inferiority (negative) or superiority (positive) margin
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export function twoSampleProportionNis(
  alpha: number,
  beta: number,
  p1: number,
  p2: number,
  k: number,
  delta: number,
  margin: number,
): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  p1 = naNumber(p1); // generated: na-normalize.mjs
  p2 = naNumber(p2); // generated: na-normalize.mjs
  k = naNumber(k); // generated: na-normalize.mjs
  delta = naNumber(delta); // generated: na-normalize.mjs
  margin = naNumber(margin); // generated: na-normalize.mjs
  const fn = "twoSampleProportionNis";
  checkProportionArgs(fn, alpha, beta, p1, p2, k);
  checkFinite(fn, "delta", delta);
  checkFinite(fn, "margin", margin);
  // (R's value on the null side too, with a warning: Choice 5)
  return withNullSide(fn, scaled(zSum(fn, upperZ(alpha), upperZ(beta)), delta - margin, propVariance(p1, p2, k)), delta <= margin);
}

// ---- two means ----

function checkMeanArgs(fn: string, alpha: number, beta: number, sigma: number, k: number): void {
  checkLevels(fn, alpha, beta);
  checkPositive(fn, "sigma", sigma);
  checkPositive(fn, "k", k);
}

/**
 * Sample size of the test of equality of two means (Chow, Shao and Wang 2003, sec. 3.2):
 * n = (z_{1−α/2} + z_{1−β})² σ² (1 + k) / margin², unrounded, with `margin` the true difference μ2 − μ1.
 *
 * Equivalent to `TrialSize::TwoSampleMean.Equality()` in R.
 *
 * The value is the size of group 1 with k = n1/n2 (the factor 1 + k), as in TrialSize; group 2 has n / k.
 *
 * @example
 * ```ts
 * twoSampleMeanEquality(0.05, 0.2, 0.1, 1, 0.05); // 62.79103787479269
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param sigma the pooled standard deviation
 * @param k the allocation ratio n1/n2
 * @param margin the true difference of the means μ2 − μ1
 * @returns the sample size (unrounded); Infinity when margin = 0
 * @category Effect sizes and power
 */
export function twoSampleMeanEquality(alpha: number, beta: number, sigma: number, k: number, margin: number): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  sigma = naNumber(sigma); // generated: na-normalize.mjs
  k = naNumber(k); // generated: na-normalize.mjs
  margin = naNumber(margin); // generated: na-normalize.mjs
  const fn = "twoSampleMeanEquality";
  checkMeanArgs(fn, alpha, beta, sigma, k);
  checkFinite(fn, "margin", margin);
  // (σ/margin and 1 + k kept apart so that σ² / margin² neither overflows nor underflows for an extreme scale)
  return scaled((zSum(fn, upperZ(alpha / 2), upperZ(beta))) * sigma, margin, 1 + k);
}

/**
 * Sample size of the test of equivalence of two means (Chow, Shao and Wang 2003, sec. 3.2), H0: |margin| ≥ delta:
 * n = (z_{1−α} + z_{1−β/2})² σ² (1 + k) / (δ − |ε|)², unrounded, with ε = `margin` the true difference μ2 − μ1 and
 * δ = `delta` the equivalence limit (TrialSize's names).
 *
 * Equivalent to `TrialSize::TwoSampleMean.Equivalence()` in R.
 *
 * When |margin| ≥ delta no sample size reaches the power: R's value is returned with the warning "the true difference
 * is on the null side: no sample size reaches the power". The value is the size of group 1 with k = n1/n2, as in
 * TrialSize.
 *
 * @example
 * ```ts
 * twoSampleMeanEquivalence(0.1, 0.1, 0.1, 1, 0.05, 0.01); // 107.0480918833497
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param sigma the pooled standard deviation
 * @param k the allocation ratio n1/n2
 * @param delta the equivalence limit
 * @param margin the true difference of the means μ2 − μ1
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export function twoSampleMeanEquivalence(alpha: number, beta: number, sigma: number, k: number, delta: number, margin: number): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  sigma = naNumber(sigma); // generated: na-normalize.mjs
  k = naNumber(k); // generated: na-normalize.mjs
  delta = naNumber(delta); // generated: na-normalize.mjs
  margin = naNumber(margin); // generated: na-normalize.mjs
  const fn = "twoSampleMeanEquivalence";
  checkMeanArgs(fn, alpha, beta, sigma, k);
  checkFinite(fn, "delta", delta);
  checkFinite(fn, "margin", margin);
  const m = Math.abs(margin);
  // (R's value on the null side too, with a warning: Choice 5)
  return withNullSide(fn, scaled((zSum(fn, upperZ(alpha), upperZ(beta / 2))) * sigma, delta - m, 1 + k), m >= delta);
}

/**
 * Sample size of the test of non-inferiority or superiority of two means (Chow, Shao and Wang 2003, sec. 3.2),
 * H0: margin ≤ delta (delta < 0: non-inferiority, delta > 0: superiority):
 * n = (z_{1−α} + z_{1−β})² σ² (1 + k) / (ε − δ)², unrounded, with ε = `margin` the true difference μ2 − μ1 and
 * δ = `delta` the non-inferiority or superiority margin (TrialSize's names).
 *
 * Equivalent to `TrialSize::TwoSampleMean.NIS()` in R.
 *
 * When margin ≤ delta (the true difference on the null side) no sample size reaches the power: R's value (the same as
 * for the mirrored difference) is returned with the warning "the true difference is on the null side: no sample size
 * reaches the power". The value is the size of group 1 with k = n1/n2, as in TrialSize.
 *
 * @example
 * ```ts
 * twoSampleMeanNis(0.05, 0.2, 0.1, 1, -0.05, 0); // 49.46045785615811
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param sigma the pooled standard deviation
 * @param k the allocation ratio n1/n2
 * @param delta the non-inferiority (negative) or superiority (positive) margin
 * @param margin the true difference of the means μ2 − μ1
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export function twoSampleMeanNis(alpha: number, beta: number, sigma: number, k: number, delta: number, margin: number): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  sigma = naNumber(sigma); // generated: na-normalize.mjs
  k = naNumber(k); // generated: na-normalize.mjs
  delta = naNumber(delta); // generated: na-normalize.mjs
  margin = naNumber(margin); // generated: na-normalize.mjs
  const fn = "twoSampleMeanNis";
  checkMeanArgs(fn, alpha, beta, sigma, k);
  checkFinite(fn, "delta", delta);
  checkFinite(fn, "margin", margin);
  // (R's value on the null side too, with a warning: Choice 5)
  return withNullSide(fn, scaled((zSum(fn, upperZ(alpha), upperZ(beta))) * sigma, margin - delta, 1 + k), margin <= delta);
}

// ---- two hazard rates (exponential survival, accrual period) ----

/**
 * The probability of observing the event of a patient with hazard λ, in a trial of total length T with entry over
 * the accrual period T0 following the truncated exponential density γ e^(−γt) (uniform entry for γ = 0):
 *
 *   P = 1 + γ e^(−λT) (1 − e^((λ−γ)T0)) / ((1 − e^(−γT0)) (λ − γ)),
 *
 * so that σ²(λ) = λ² / P (Chow, Shao and Wang 2003, sec. 7.2). The two removable singularities have their limits:
 * γ/(1 − e^(−γT0)) → 1/T0 as γ → 0 (uniform entry, P = 1 − (e^(−λ(T−T0)) − e^(−λT))/(λT0)), and
 * (1 − e^((λ−γ)T0))/(λ − γ) → −T0 as γ → λ (P = 1 − λ T0 e^(−λT)/(1 − e^(−λT0))). R's formula gives NaN at both
 * (0/0), although the help says "Assume Uniform patient entry if gamma = 0" (a difference from R, Choice 4). (The
 * specification's section 1 printed the denominator with an extra factor T0 and the second limit without it; R's
 * values, with taccrual ≠ 1, follow the form here: experiments/ssize144-log.md, stage 2.)
 *
 * The form above is 1 plus a product near −1 when P is small (a short trial against the hazard), and loses about
 * ε / P relative (4.5e-10 at λT = 1e-6), in R too; with e^(±γT0) of large arguments about |γT0| ε / P (2.9e-7 at
 * γT0 = −1000). It is computed here without that cancellation (stage 3 of 1.44.0, the owner's decision of 2026-12-12;
 * experiments/ssize144-log.md), as a sum of non-negative terms: with E = e^(−λ(T − T0)) (no exit before T − T0 after
 * the last entry),
 *
 *   P = (1 − E) + E P0,   P0 = λ T0 · e[0, γT0, λT0] / h(γT0),
 *
 * where P0 is the probability for a trial that ends at T0, h(y) = (1 − e^(−y))/y = −e[0, y] and e[0, a, b] is the
 * second divided difference of e^(−x) at 0, a, b (positive), computed without cancellation by {@link expDivDiff2}.
 * For γT0 ≤ −1 (entries growing towards the end of the accrual) the sum (1 − E) + E λ/s − E (g/s) e^(−g T0)
 * (1 − e^(−λ T0)) / (1 − e^(−g T0)), g = −γ, s = g + λ, whose last term is at most 0.58 of the second, keeps e^(−gT0)
 * of a large gT0 out of reach of an overflow.
 */
function eventProbability(lambda: number, T: number, T0: number, gamma: number): number {
  const E = Math.exp(-lambda * (T - T0));
  const oneMinusE = -Math.expm1(-lambda * (T - T0));
  // (γT0 beyond the doubles: every entry at the start of the accrual in the limit, followed for the whole trial)
  if (gamma * T0 === Infinity) return -Math.expm1(-lambda * T);
  if (gamma * T0 <= -1) {
    const g = -gamma;
    const s = g + lambda;
    return oneMinusE + (E * lambda) / s - E * (g / s) * Math.exp(-g * T0) * (Math.expm1(-lambda * T0) / Math.expm1(-g * T0));
  }
  const a = gamma * T0;
  const b = lambda * T0;
  // (λ − γ) T0 formed from λ − γ, not as b − a: the two products' roundings would not cancel)
  const p0 = (b * expDivDiff2(a, b, (lambda - gamma) * T0)) / h1(a);
  return oneMinusE + E * p0;
}

/** h(y) = (1 − e^(−y))/y, 1 at 0: positive and decreasing */
const h1 = (y: number): number => (y === 0 ? 1 : -Math.expm1(-y) / y);

/**
 * The second divided difference e[0, a, b] of e^(−x) at 0, a and b (b > 0, a > −1; d = b − a given apart), positive,
 * to a few ulp: the points shifted to start at their smallest x0 (a factor e^(−x0)), so that with 0 ≤ p ≤ q (and
 * δ = q − p) G(p, q) = e[0, p, q] = (h(p) − h(q))/δ is taken as
 *   - the series Σ (−1)^n H_n(p, q) / (n + 2)! (H_n the sum of p^i q^(n−i)) for q ≤ 1, its first term 1/2 dominant;
 *   - [(1 − e^(−p)) − p e^(−p) h(δ)] / (p q) for p ≥ 1/2, the second term at most 0.8 of the first (also for p and q
 *     close, where the difference of the h would cancel);
 *   - (h(p) − h(q))/δ otherwise (p < 1/2 and q > 1, h(q) at most 0.8 of h(p)).
 */
function expDivDiff2(a: number, b: number, d: number): number {
  let x0: number;
  let p: number;
  let q: number;
  let delta: number;
  if (a < 0) {
    // (points a < 0 < b)
    [x0, p, q, delta] = [a, -a, d, b];
  } else if (a <= b) {
    [x0, p, q, delta] = [0, a, b, d];
  } else {
    [x0, p, q, delta] = [0, b, a, -d];
  }
  let G: number;
  if (q <= 1) {
    let term = 0.5;
    let sum = term;
    let H = 1;
    let pn = 1;
    let fact = 2;
    for (let n = 1; n < 60; n++) {
      pn *= p;
      H = q * H + pn;
      fact *= n + 2;
      term = ((n % 2 === 0 ? 1 : -1) * H) / fact;
      sum += term;
      if (Math.abs(term) <= 1e-18 * sum) break;
    }
    G = sum;
  } else if (p >= 0.5) {
    // (1 − e^(−p) − p e^(−p) h(δ)) / (p q): from h(p) − h(q) = [δ (1 − e^(−p)) − p e^(−p) (1 − e^(−δ))] / (p q);
    // each factor divided separately, so that p q does not overflow for huge points)
    G = ((-Math.expm1(-p) - p * Math.exp(-p) * h1(delta)) / p) / q;
  } else {
    G = (h1(p) - h1(q)) / delta;
  }
  return Math.exp(-x0) * G;
}

function checkSurvivalArgs(
  fn: string,
  alpha: number,
  beta: number,
  lam1: number,
  lam2: number,
  k: number,
  ttotal: number,
  taccrual: number,
  gamma: number,
): void {
  checkLevels(fn, alpha, beta);
  checkPositive(fn, "lam1", lam1);
  checkPositive(fn, "lam2", lam2);
  checkPositive(fn, "k", k);
  checkPositive(fn, "ttotal", ttotal);
  checkPositive(fn, "taccrual", taccrual);
  need(taccrual <= ttotal, fn, "'taccrual' must not exceed 'ttotal'");
  checkFinite(fn, "gamma", gamma);
}

/**
 * (σ²(λ1)/k + σ²(λ2)) / d²: n is the size of group 2 with k = n1/n2, unlike the proportion and mean functions (group
 * 1); matches R's values (TrialSize's own convention, kept so that the numbers are R's). Each λ is divided by d before
 * it is squared, so that a tiny or huge scale of the hazards neither overflows nor underflows (the event probabilities
 * depend on λT only)
 */
function survivalVariance(lam1: number, lam2: number, k: number, T: number, T0: number, gamma: number, d: number): number {
  const p1 = eventProbability(lam1, T, T0, gamma);
  const p2 = eventProbability(lam2, T, T0, gamma);
  return (lam1 / d) ** 2 / (k * p1) + (lam2 / d) ** 2 / p2;
}

/**
 * Sample size of the test of equality of two hazard rates under exponential survival with an accrual period (Chow,
 * Shao and Wang 2003, sec. 7.2): n = (z_{1−α/2} + z_{1−β})² (σ²(λ1)/k + σ²(λ2)) / (λ2 − λ1)², unrounded, with
 * σ²(λ) = λ² [1 + γ e^(−λT) (1 − e^((λ−γ)T0)) / ((1 − e^(−γT0)) (λ − γ))]^(−1), T = ttotal, T0 = taccrual.
 *
 * Equivalent to `TrialSize::TwoSampleSurvival.Equality()` in R.
 *
 * The value is the size of group 2 with k = n1/n2 (the factor σ²(λ1)/k), as in TrialSize: unlike the functions for
 * means and proportions, which give group 1. Unlike R, gamma = 0 (uniform entry, as R's help says) and gamma = lam1
 * or lam2 take the limits of σ² (R gives NaN); R also prints the two variances, which are not printed here.
 *
 * @example
 * ```ts
 * twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 1, 0.00001); // 40.229258953885555
 * twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 1, 0); // 40.229260007474906 (uniform entry; R NaN)
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param lam1 the hazard rate of the control group
 * @param lam2 the hazard rate of the test group
 * @param k the allocation ratio n1/n2
 * @param ttotal the total length of the trial
 * @param taccrual the length of the accrual period
 * @param gamma the parameter of the exponential entry distribution (0: uniform entry)
 * @returns the sample size (unrounded); Infinity when lam1 = lam2
 * @category Effect sizes and power
 */
export function twoSampleSurvivalEquality(
  alpha: number,
  beta: number,
  lam1: number,
  lam2: number,
  k: number,
  ttotal: number,
  taccrual: number,
  gamma: number,
): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  lam1 = naNumber(lam1); // generated: na-normalize.mjs
  lam2 = naNumber(lam2); // generated: na-normalize.mjs
  k = naNumber(k); // generated: na-normalize.mjs
  ttotal = naNumber(ttotal); // generated: na-normalize.mjs
  taccrual = naNumber(taccrual); // generated: na-normalize.mjs
  gamma = naNumber(gamma); // generated: na-normalize.mjs
  const fn = "twoSampleSurvivalEquality";
  checkSurvivalArgs(fn, alpha, beta, lam1, lam2, k, ttotal, taccrual, gamma);
  const z = zSum(fn, upperZ(alpha / 2), upperZ(beta));
  return z * z * survivalVariance(lam1, lam2, k, ttotal, taccrual, gamma, lam2 - lam1);
}

/**
 * Sample size of the test of equivalence of two hazard rates under exponential survival with an accrual period
 * (Chow, Shao and Wang 2003, sec. 7.2), H0: |λ1 − λ2| ≥ margin:
 * n = (z_{1−α} + z_{1−β/2})² (σ²(λ1)/k + σ²(λ2)) / (m − |λ1 − λ2|)², unrounded, m = `margin`, σ² as in
 * {@link twoSampleSurvivalEquality}.
 *
 * Equivalent to `TrialSize::TwoSampleSurvival.Equivalence()` in R.
 *
 * When |lam1 − lam2| ≥ margin no sample size reaches the power: R's value is returned with the warning "the true
 * difference is on the null side: no sample size reaches the power". The value is the size of group 2 with
 * k = n1/n2, as in TrialSize. gamma = 0 and gamma = lam1 or lam2 take the limits of σ² (R gives NaN).
 *
 * @example
 * ```ts
 * twoSampleSurvivalEquivalence(0.05, 0.2, 1, 1, 1, 3, 1, 0.00001, 0.5); // 74.92005009471055
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param lam1 the hazard rate of the control group
 * @param lam2 the hazard rate of the test group
 * @param k the allocation ratio n1/n2
 * @param ttotal the total length of the trial
 * @param taccrual the length of the accrual period
 * @param gamma the parameter of the exponential entry distribution (0: uniform entry)
 * @param margin the equivalence limit of the difference of the hazard rates
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export function twoSampleSurvivalEquivalence(
  alpha: number,
  beta: number,
  lam1: number,
  lam2: number,
  k: number,
  ttotal: number,
  taccrual: number,
  gamma: number,
  margin: number,
): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  lam1 = naNumber(lam1); // generated: na-normalize.mjs
  lam2 = naNumber(lam2); // generated: na-normalize.mjs
  k = naNumber(k); // generated: na-normalize.mjs
  ttotal = naNumber(ttotal); // generated: na-normalize.mjs
  taccrual = naNumber(taccrual); // generated: na-normalize.mjs
  gamma = naNumber(gamma); // generated: na-normalize.mjs
  margin = naNumber(margin); // generated: na-normalize.mjs
  const fn = "twoSampleSurvivalEquivalence";
  checkSurvivalArgs(fn, alpha, beta, lam1, lam2, k, ttotal, taccrual, gamma);
  checkFinite(fn, "margin", margin);
  const diff = Math.abs(lam1 - lam2);
  const z = zSum(fn, upperZ(alpha), upperZ(beta / 2));
  // (R's value on the null side too, with a warning: Choice 5)
  return withNullSide(fn, z * z * survivalVariance(lam1, lam2, k, ttotal, taccrual, gamma, margin - diff), diff >= margin);
}

/**
 * Sample size of the test of non-inferiority or superiority of two hazard rates under exponential survival with an
 * accrual period (Chow, Shao and Wang 2003, sec. 7.2), H0: λ2 − λ1 ≤ margin:
 * n = (z_{1−α} + z_{1−β})² (σ²(λ1)/k + σ²(λ2)) / (λ2 − λ1 − m)², unrounded, m = `margin`, σ² as in
 * {@link twoSampleSurvivalEquality}.
 *
 * Equivalent to `TrialSize::TwoSampleSurvival.NIS()` in R.
 *
 * The difference is λ2 − λ1 as in R's value (the help's text names it λ1 − λ2; the value is the same for either sign
 * of the difference, the denominator being squared). When lam2 − lam1 ≤ margin no sample size reaches the power: R's
 * value is returned with the warning "the true difference is on the null side: no sample size reaches the power".
 * The value is the size of group 2 with k = n1/n2, as in TrialSize. gamma = 0 and gamma = lam1 or lam2 take the limits
 * of σ² (R gives NaN).
 *
 * @example
 * ```ts
 * twoSampleSurvivalNis(0.05, 0.2, 1, 2, 1, 3, 1, 0.00001, 0.2); // 49.51337489836048
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param lam1 the hazard rate of the control group
 * @param lam2 the hazard rate of the test group
 * @param k the allocation ratio n1/n2
 * @param ttotal the total length of the trial
 * @param taccrual the length of the accrual period
 * @param gamma the parameter of the exponential entry distribution (0: uniform entry)
 * @param margin the non-inferiority or superiority margin of λ2 − λ1
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export function twoSampleSurvivalNis(
  alpha: number,
  beta: number,
  lam1: number,
  lam2: number,
  k: number,
  ttotal: number,
  taccrual: number,
  gamma: number,
  margin: number,
): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  lam1 = naNumber(lam1); // generated: na-normalize.mjs
  lam2 = naNumber(lam2); // generated: na-normalize.mjs
  k = naNumber(k); // generated: na-normalize.mjs
  ttotal = naNumber(ttotal); // generated: na-normalize.mjs
  taccrual = naNumber(taccrual); // generated: na-normalize.mjs
  gamma = naNumber(gamma); // generated: na-normalize.mjs
  margin = naNumber(margin); // generated: na-normalize.mjs
  const fn = "twoSampleSurvivalNis";
  checkSurvivalArgs(fn, alpha, beta, lam1, lam2, k, ttotal, taccrual, gamma);
  checkFinite(fn, "margin", margin);
  const diff = lam2 - lam1;
  const z = zSum(fn, upperZ(alpha), upperZ(beta));
  // (R's value on the null side too, with a warning: Choice 5)
  return withNullSide(fn, z * z * survivalVariance(lam1, lam2, k, ttotal, taccrual, gamma, diff - margin), diff <= margin);
}

// ---- Cox proportional hazards ----

function checkCoxArgs(fn: string, alpha: number, beta: number, loghr: number, p1: number, d: number): void {
  checkLevels(fn, alpha, beta);
  checkFinite(fn, "loghr", loghr);
  need(isNum(p1) && p1 > 0 && p1 < 1, fn, "'p1' must be strictly between 0 and 1");
  need(isNum(d) && d > 0 && d <= 1, fn, "'d' must be a probability in (0, 1]");
}

/**
 * Sample size of the test of equality in a Cox proportional-hazards model (Chow, Shao and Wang 2003, sec. 7.3),
 * H0: b = 0: n = (z_{1−α/2} + z_{1−β})² / (b² p1 (1 − p1) d), unrounded (the total over both groups), b the log hazard
 * ratio, p1 the proportion of patients in group 1, d the probability of observing an event.
 *
 * Equivalent to `TrialSize::Cox.Equality()` in R.
 *
 * @example
 * ```ts
 * coxEquality(0.05, 0.2, Math.log(2), 0.5, 0.8); // 81.68207407358861
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param loghr the log hazard ratio b = log(λ2/λ1)
 * @param p1 the proportion of patients in group 1
 * @param d the probability of observing an event
 * @returns the sample size (unrounded); Infinity when loghr = 0
 * @category Effect sizes and power
 */
export function coxEquality(alpha: number, beta: number, loghr: number, p1: number, d: number): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  loghr = naNumber(loghr); // generated: na-normalize.mjs
  p1 = naNumber(p1); // generated: na-normalize.mjs
  d = naNumber(d); // generated: na-normalize.mjs
  const fn = "coxEquality";
  checkCoxArgs(fn, alpha, beta, loghr, p1, d);
  return scaled(zSum(fn, upperZ(alpha / 2), upperZ(beta)), loghr, 1 / (p1 * (1 - p1) * d));
}

/**
 * Sample size of the test of equivalence in a Cox proportional-hazards model (Chow, Shao and Wang 2003, sec. 7.3),
 * H0: |b| ≥ delta: n = (z_{1−α} + z_{1−β/2})² / ((δ − |b|)² p1 (1 − p1) d), unrounded (the total over both groups), δ = `delta`.
 *
 * Equivalent to `TrialSize::Cox.Equivalence()` in R.
 *
 * When |loghr| ≥ delta no sample size reaches the power (as in R's help example, log 2 against 0.5): R's value is
 * returned with the warning "the true difference is on the null side: no sample size reaches the power".
 *
 * @example
 * ```ts
 * coxEquivalence(0.05, 0.2, 0.1, 0.5, 0.8, 0.5); // 267.6202297083741
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param loghr the log hazard ratio b = log(λ2/λ1)
 * @param p1 the proportion of patients in group 1
 * @param d the probability of observing an event
 * @param delta the equivalence limit of the log hazard ratio
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export function coxEquivalence(alpha: number, beta: number, loghr: number, p1: number, d: number, delta: number): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  loghr = naNumber(loghr); // generated: na-normalize.mjs
  p1 = naNumber(p1); // generated: na-normalize.mjs
  d = naNumber(d); // generated: na-normalize.mjs
  delta = naNumber(delta); // generated: na-normalize.mjs
  const fn = "coxEquivalence";
  checkCoxArgs(fn, alpha, beta, loghr, p1, d);
  checkFinite(fn, "delta", delta);
  const b = Math.abs(loghr);
  // (R's value on the null side too, with a warning: Choice 5)
  return withNullSide(fn, scaled(zSum(fn, upperZ(alpha), upperZ(beta / 2)), delta - b, 1 / (p1 * (1 - p1) * d)), b >= delta);
}

/**
 * Sample size of the test of non-inferiority or superiority in a Cox proportional-hazards model (Chow, Shao and Wang
 * 2003, sec. 7.3), H0: b ≤ delta: n = (z_{1−α} + z_{1−β})² / ((b − δ)² p1 (1 − p1) d), δ = `delta`, unrounded (the total over
 * both groups).
 *
 * Equivalent to `TrialSize::Cox.NIS()` in R.
 *
 * When loghr ≤ delta (the true log hazard ratio on the null side) no sample size reaches the power: R's value is
 * returned with the warning "the true difference is on the null side: no sample size reaches the power".
 *
 * @example
 * ```ts
 * coxNis(0.05, 0.2, Math.log(2), 0.5, 0.8, 0.5); // 828.6314331390628
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param loghr the log hazard ratio b = log(λ2/λ1)
 * @param p1 the proportion of patients in group 1
 * @param d the probability of observing an event
 * @param delta the non-inferiority or superiority margin of the log hazard ratio
 * @returns the sample size (unrounded)
 * @category Effect sizes and power
 */
export function coxNis(alpha: number, beta: number, loghr: number, p1: number, d: number, delta: number): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  loghr = naNumber(loghr); // generated: na-normalize.mjs
  p1 = naNumber(p1); // generated: na-normalize.mjs
  d = naNumber(d); // generated: na-normalize.mjs
  delta = naNumber(delta); // generated: na-normalize.mjs
  const fn = "coxNis";
  checkCoxArgs(fn, alpha, beta, loghr, p1, d);
  checkFinite(fn, "delta", delta);
  // (R's value on the null side too, with a warning: Choice 5)
  return withNullSide(fn, scaled(zSum(fn, upperZ(alpha), upperZ(beta)), loghr - delta, 1 / (p1 * (1 - p1) * d)), loghr <= delta);
}

// ---- McNemar ----

/**
 * Sample size (number of pairs) of McNemar's test by Connor's (1987) approximation (Chow, Shao and Wang 2003, sec.
 * 6.4): n = [z_{1−α/2} (ψ + 1) + z_{1−β} √((ψ + 1)² − (ψ − 1)² π)]² / ((ψ − 1)² π), unrounded, with ψ = p01/p10 (`psai`)
 * and π = p01 + p10 (`paid`) the discordant proportions.
 *
 * Equivalent to `TrialSize::McNemar.Test()` in R.
 *
 * The name says what it computes: `mcnemarTest` is the test itself (R's `mcnemar.test`), and `mcNemarTest` would
 * differ from it by case only.
 *
 * @example
 * ```ts
 * mcnemarSampleSize(0.05, 0.2, 0.2 / 0.5, 0.7); // 58.63223791061182
 * ```
 *
 * @param alpha the significance level
 * @param beta one minus the power
 * @param psai the ratio of the discordant proportions p01/p10
 * @param paid the sum of the discordant proportions p01 + p10
 * @returns the number of pairs (unrounded); Infinity when psai = 1
 * @category Effect sizes and power
 */
export function mcnemarSampleSize(alpha: number, beta: number, psai: number, paid: number): number {
  alpha = naNumber(alpha); // generated: na-normalize.mjs
  beta = naNumber(beta); // generated: na-normalize.mjs
  psai = naNumber(psai); // generated: na-normalize.mjs
  paid = naNumber(paid); // generated: na-normalize.mjs
  const fn = "mcnemarSampleSize";
  checkLevels(fn, alpha, beta);
  checkPositive(fn, "psai", psai);
  need(isNum(paid) && paid > 0 && paid <= 1, fn, "'paid' must be a probability in (0, 1]");
  const za = upperZ(alpha / 2);
  const zb = upperZ(beta);
  // (the level checked first, on z(1 − α/2) + z(1 − β) as in the other functions: the numerator below can stay
  // positive with a negative sum when ψ is far from 1, which hid the decision's error; ψ = 1 then gives Infinity)
  zSum(fn, za, zb);
  if (psai === 1) return Infinity;
  // (divided through by (ψ − 1)²: c = (ψ + 1)/|ψ − 1|, so that (ψ + 1)² does not overflow for a huge ψ; and
  // c² − π = (c − 1)(c + 1) + (1 − π) with c − 1 = 2/(ψ − 1) for ψ > 1, 2ψ/(1 − ψ) for ψ < 1, a sum of non-negative
  // terms: (c − √π)(c + √π) lost the digits of c − 1 for ψ far from 1 and π near 1, 2e-12 relative at ψ = 1e10, π = 1)
  const d = Math.abs(psai - 1);
  const c = (psai + 1) / d;
  const cMinus1 = (psai > 1 ? 2 : 2 * psai) / d;
  const s = za * c + zb * Math.sqrt(cMinus1 * (c + 1) + (1 - paid));
  return (s * s) / paid;
}
