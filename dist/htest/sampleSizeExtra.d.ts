import { type PowerPaired2x2Options } from "./sampleSize.js";
/**
 * The two binary covariates of {@link powerEpiInt} and {@link ssizeEpiInt}, in one of R's three forms: `{ p, G, rho2 }`
 * (R's `.default0`), the cell proportions `{ p00, p01, p10, p11 }` (`.default1`; they must sum to 1, within the rounding to two decimals), or the cell counts of a pilot study
 * `{ mya, myb, myc, myd }` (R's `powerEpiInt2` and `ssizeEpiInt2`: x1 = 0 and x2 = 0, x1 = 0 and x2 = 1, x1 = 1 and
 * x2 = 0, x1 = 1 and x2 = 1).
 *
 * @category Effect sizes and power
 */
export type EpiIntCovariates = {
    /** Pr(x1 = 1). */
    p: number;
    /** The factor G of Schmoor et al. (4 for independent covariates with Pr(x2 = 1) = 0.5). */
    G: number;
    /** The squared correlation of x1 and x2. */
    rho2: number;
} | {
    /** Pr(x1 = 0, x2 = 0). */
    p00: number;
    /** Pr(x1 = 0, x2 = 1). */
    p01: number;
    /** Pr(x1 = 1, x2 = 0). */
    p10: number;
    /** Pr(x1 = 1, x2 = 1). */
    p11: number;
} | {
    /** The pilot study's count with x1 = 0 and x2 = 0. */
    mya: number;
    /** The count with x1 = 0 and x2 = 1. */
    myb: number;
    /** The count with x1 = 1 and x2 = 0. */
    myc: number;
    /** The count with x1 = 1 and x2 = 1. */
    myd: number;
};
/**
 * Options for {@link powerEpiInt} and {@link ssizeEpiInt}.
 *
 * @category Effect sizes and power
 */
export interface EpiIntOptions {
    /** The type I error rate of the two-sided test. Default 0.05. */
    alpha?: number;
}
/**
 * The quantities derived from the cell counts of a pilot study (R's `powerEpiInt2` and `ssizeEpiInt2`).
 *
 * @category Effect sizes and power
 */
export interface EpiIntPilot {
    /** Pr(x1 = 1). */
    p: number;
    /** Pr(x2 = 1). */
    q: number;
    /** Pr(x1 = 1 | x2 = 0). */
    p0: number;
    /** Pr(x1 = 1 | x2 = 1). */
    p1: number;
    /** The squared correlation of x1 and x2. */
    rho2: number;
    /** The factor G. */
    G: number;
}
/**
 * Result of {@link powerEpiInt}.
 *
 * @category Effect sizes and power
 */
export interface PowerEpiIntResult {
    /** The power of the two-sided test of the interaction. */
    power: number;
    /** With cell counts: the derived quantities (R's `powerEpiInt2` list); otherwise undefined. */
    pilot?: EpiIntPilot;
    /** R's warnings: always an empty array. */
    warnings: string[];
}
/**
 * Result of {@link ssizeEpiInt}.
 *
 * @category Effect sizes and power
 */
export interface SsizeEpiIntResult {
    /** The total number of subjects (rounded up). */
    n: number;
    /** With cell counts: the derived quantities (R's `ssizeEpiInt2` list); otherwise undefined. */
    pilot?: EpiIntPilot;
    /** R's warnings: always an empty array. */
    warnings: string[];
}
/**
 * Power of the test of the interaction of two binary covariates in a Cox model (Schmoor, Sauerbrei and Schumacher
 * 2000): Φ(−z_{1−α/2} + √(n [log θ]² ψ / F)), F = G / (p (1 − p) (1 − ρ²)) or Σ 1 / p_ij, with G = [(1 − q)(1 − p0) p0
 * + q (1 − p1) p1]² / ((1 − q) q (1 − p0) p0 (1 − p1) p1) and ρ = (p1 − p0) √(q (1 − q) / (p (1 − p))) from cell counts.
 *
 * Equivalent to `powerSurvEpi::powerEpiInt.default0()`, `powerSurvEpi::powerEpiInt.default1()` and
 * `powerSurvEpi::powerEpiInt2()` in R.
 *
 * @example
 * ```ts
 * powerEpiInt(184, 3, 139 / 184, { p: 0.61, G: 4.79177, rho2: 0.015 ** 2 }).power;
 * powerEpiInt(184, 3, 139 / 184, { mya: 50, myb: 21, myc: 78, myd: 35 }).pilot;
 * ```
 *
 * @param n total number of subjects
 * @param theta the hazard ratio of the interaction
 * @param psi the proportion of subjects who die of the disease of interest
 * @param covariates `{ p, G, rho2 }`, `{ p00, p01, p10, p11 }` or `{ mya, myb, myc, myd }`
 * @param options `alpha`
 * @category Effect sizes and power
 */
export declare function powerEpiInt(n: number, theta: number, psi: number, covariates: EpiIntCovariates, options?: EpiIntOptions): PowerEpiIntResult;
/**
 * Total number of subjects for the test of the interaction of two binary covariates in a Cox model (Schmoor,
 * Sauerbrei and Schumacher 2000): ⌈(z_{1−α/2} + z_{power})² F / ([log θ]² ψ)⌉, F as in {@link powerEpiInt}.
 *
 * Equivalent to `powerSurvEpi::ssizeEpiInt.default0()`, `powerSurvEpi::ssizeEpiInt.default1()` and
 * `powerSurvEpi::ssizeEpiInt2()` in R.
 *
 * @example
 * ```ts
 * ssizeEpiInt(0.8227, 3, 139 / 184, { p00: 50 / 184, p01: 21 / 184, p10: 78 / 184, p11: 35 / 184 }).n; // 184
 * ```
 *
 * @param power the power
 * @param theta the hazard ratio of the interaction
 * @param psi the proportion of subjects who die of the disease of interest
 * @param covariates `{ p, G, rho2 }`, `{ p00, p01, p10, p11 }` or `{ mya, myb, myc, myd }`
 * @param options `alpha`
 * @category Effect sizes and power
 */
export declare function ssizeEpiInt(power: number, theta: number, psi: number, covariates: EpiIntCovariates, options?: EpiIntOptions): SsizeEpiIntResult;
/**
 * Options for {@link powerStratify} and {@link ssizeStratify}.
 *
 * @category Effect sizes and power
 */
export interface StratifyOptions {
    /** The type I error rate (one-sided in Palta and Amini's formula, as R). Default 0.05. */
    alpha?: number;
}
/**
 * Power of the stratified log-rank test with a binary predictor and exponential survival (Palta and Amini 1985,
 * formula 1, as powerSurvEpi's help): n = (z_{1−α} + z_{power})² / μ², μ = log(HR) √(Σ_s g_s P_s (1 − P_s) V_s), V_s =
 * P_s [1 − (e^{−λ1s (T − 1)} − e^{−λ1s T}) / λ1s] + (1 − P_s) [1 − (e^{−λ0s (T − 1)} − e^{−λ0s T}) / λ0s], λ1s = HR λ0s;
 * the power is the formula solved for it, Φ(√(n μ²) − z_{1−α}).
 *
 * V_s is the probability of an event with entry at a constant rate over the first unit of time and follow-up of every
 * subject until T. The unit is therefore the length of the entry period: `timeUnit` is the study length divided by it,
 * and the hazards are per that unit. For entry over 4 years, 1 more year of follow-up and a hazard of 0.1 per year,
 * give the time unit 5 / 4 and the hazard 0.4.
 *
 * Differences from R: R finds the power by optim on (ssize(power) − n)², whose rounded-up sample size makes every power
 * of a plateau a minimum: R returns a point of the plateau (0.900399 where the formula gives 0.901213 at n = 146), and
 * stops at its bounds 0.001 or 0.999 where its start is far from the plateau (n = 50 and n = 5000 of
 * oracle/powersurvepi2.R, the objective then 23 and 4710, not 0). rStats.js solves the formula exactly. A `timeUnit`
 * below 1 (the study would end before the entry) and proportions `gVec` that do not sum to 1 are errors (up to
 * the rounding of each to two decimals, 0.005 per stratum and at least 0.01 are let through: six times 0.17); R returns
 * a number, or NaN with a warning.
 *
 * Equivalent to `powerSurvEpi::power.stratify()` in R.
 *
 * @example
 * ```ts
 * powerStratify(146, 1.25, [0.5, 0.5], [0.5, 0.5], 1 / 1.91, [2.303, 1.139]);
 * ```
 *
 * @param n the total sample size
 * @param timeUnit the total study length T in units of the entry period, at least 1
 * @param gVec the proportion of the sample size in each stratum, summing to 1
 * @param PVec the proportion of each stratum in treatment group 1
 * @param HR the hazard ratio of group 1 to group 0
 * @param lambda0Vec the hazard of group 0 in each stratum, per entry period
 * @param options `alpha`
 * @category Effect sizes and power
 */
export declare function powerStratify(n: number, timeUnit: number, gVec: readonly number[], PVec: readonly number[], HR: number, lambda0Vec: readonly number[], options?: StratifyOptions): number;
/**
 * Sample size of the stratified log-rank test with a binary predictor and exponential survival: ⌈(z_{1−α} + z_{power})²
 * / μ²⌉ (Palta and Amini 1985; see {@link powerStratify}).
 *
 * Equivalent to `powerSurvEpi::ssize.stratify()` in R.
 *
 * @example
 * ```ts
 * ssizeStratify(0.9, 1.25, [0.5, 0.5], [0.5, 0.5], 1 / 1.91, [2.303, 1.139]); // 146
 * ```
 *
 * @param power the power
 * @param timeUnit the total study length T in units of the entry period, at least 1
 * @param gVec the proportion of the sample size in each stratum, summing to 1
 * @param PVec the proportion of each stratum in treatment group 1
 * @param HR the hazard ratio of group 1 to group 0
 * @param lambda0Vec the hazard of group 0 in each stratum, per entry period
 * @param options `alpha`
 * @category Effect sizes and power
 */
export declare function ssizeStratify(power: number, timeUnit: number, gVec: readonly number[], PVec: readonly number[], HR: number, lambda0Vec: readonly number[], options?: StratifyOptions): number;
/**
 * Options for {@link ssizePaired2x2}: those of {@link powerPaired2x2} and the largest number of pairs searched.
 *
 * @category Effect sizes and power
 */
export interface SsizePaired2x2Options extends PowerPaired2x2Options {
    /** The largest number of pairs tried. Default 2000. */
    nmax?: number;
}
/**
 * Result of {@link ssizePaired2x2}.
 *
 * @category Effect sizes and power
 */
export interface SsizePaired2x2Result {
    /** The smallest number of pairs whose exact power reaches the target. */
    npairs: number;
    /** The exact power at `npairs`. */
    power: number;
    /** Warnings (none so far). */
    warnings: string[];
}
/**
 * The smallest number of pairs for which the exact McNemar test reaches a given power: {@link powerPaired2x2} at n =
 * 1, 2, ... until the power is at least the target. The exact power is not monotone in n (it saw-tooths with the
 * discreteness of the test), so a larger n can fall below the target again (with pb 0.3 and pc 0.6 the powers at n = 7
 * and 8 are 0.0607 and 0.0523; at practical powers the mixture over the number of discordant pairs smooths it out).
 * exact2x2 has no sample-size function; the powers are those of R's `powerPaired2x2` with the same options.
 *
 * Not an R function.
 *
 * @example
 * ```ts
 * ssizePaired2x2(0.1, 0.3, 0.8); // npairs and the exact power there
 * ```
 *
 * @param pb the probability of a discordant pair with control 0 and treatment 1
 * @param pc the probability of a discordant pair with control 1 and treatment 0
 * @param power the target power
 * @param options the options of {@link powerPaired2x2} and `nmax`
 * @category Effect sizes and power
 */
export declare function ssizePaired2x2(pb: number, pc: number, power: number, options?: SsizePaired2x2Options): SsizePaired2x2Result;
/**
 * Options for {@link epiSssimpleestb}.
 *
 * @category Effect sizes and power
 */
export interface EpiSssimpleestbOptions {
    /** The number of individuals eligible (a finite population correction n / (1 + n / N)); default: infinite. */
    N?: number;
    /** `"relative"` (default: the error is `epsilon` times `Py`) or `"absolute"`. */
    error?: "relative" | "absolute";
    /** The sensitivity of the test. Default 1. */
    se?: number;
    /** The specificity of the test. Default 1. */
    sp?: number;
    /** Return the fractional sample size instead of rounding up. Default false. */
    nfractional?: boolean;
    /** The confidence level. Default 0.95. */
    confLevel?: number;
}
/**
 * Sample size to estimate a proportion by simple random sampling with an imperfect test (Humphry, Cameron and Gunn
 * 2004): n = z² P_a (1 − P_a) / (ε² (se + sp − 1)²), P_a = Py se + (1 − Py)(1 − sp) the apparent prevalence, z =
 * z_{(1+confLevel)/2}, ε the absolute error (`epsilon` × `Py` for a relative one); with N, n / (1 + n / N); rounded up
 * unless `nfractional`.
 *
 * Equivalent to `epiR::epi.sssimpleestb()` in R.
 *
 * @example
 * ```ts
 * epiSssimpleestb(0.15, 0.2); // 545
 * epiSssimpleestb(0.15, 0.2, { se: 0.94, sp: 0.88 }); // 1168
 * ```
 *
 * @param Py the expected proportion
 * @param epsilon the largest difference between the estimate and the true value, relative or absolute (`error`)
 * @param options `N`, `error`, `se`, `sp`, `nfractional` and `confLevel`
 * @category Effect sizes and power
 */
export declare function epiSssimpleestb(Py: number, epsilon: number, options?: EpiSssimpleestbOptions): number;
/**
 * Options for {@link epiSssimpleestc}.
 *
 * @category Effect sizes and power
 */
export interface EpiSssimpleestcOptions {
    /** The number of individuals eligible (a finite population correction, see {@link epiSssimpleestc}); default:
     * infinite. */
    N?: number;
    /** `"relative"` (default: the error is `epsilon` times `xbar`) or `"absolute"`. */
    error?: "relative" | "absolute";
    /** Return the fractional sample size instead of rounding up. Default false. */
    nfractional?: boolean;
    /** The confidence level. Default 0.95. */
    confLevel?: number;
}
/**
 * Sample size to estimate a mean by simple random sampling (Levy and Lemeshow 1999): n = z² σ² / ε² without N, and n =
 * z² N σ² / (z² σ² + (N − 1) ε²) with N (not the correction n / (1 + n / N) that the help shows, which is the one of
 * {@link epiSssimpleestb}); z = z_{(1+confLevel)/2}, ε the absolute error (`epsilon` × `xbar` for a relative one);
 * rounded up unless `nfractional`.
 *
 * Equivalent to `epiR::epi.sssimpleestc()` in R.
 *
 * @example
 * ```ts
 * epiSssimpleestc(200, 30, 10, { N: 278, error: "absolute" }); // 31
 * ```
 *
 * @param xbar the expected mean
 * @param sigma the expected standard deviation
 * @param epsilon the largest difference between the estimate and the true value, relative or absolute (`error`)
 * @param options `N`, `error`, `nfractional` and `confLevel`
 * @category Effect sizes and power
 */
export declare function epiSssimpleestc(xbar: number, sigma: number, epsilon: number, options?: EpiSssimpleestcOptions): number;
