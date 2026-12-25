import { type LevelsOption } from "../internal/levels.js";
/** Options shared by the epiR parallel-trial sample-size and power functions.
 * @category Effect sizes and power
 */
export interface EpiOptions {
    /** Total sample size; null/omitted when solving for sample size. */
    n?: number | null;
    /** Target power; null/omitted when solving for power. */
    power?: number | null;
    /** Treatment/control allocation ratio. Default 1. */
    r?: number;
    /** Equivalence or equality. Default "equivalence". */
    type?: "equivalence" | "equality" | (string & {});
    /**
     * `true`: the group sizes as computed, not rounded (fractional). Default `false`: whole group sizes, each rounded
     * up (with `n` given, the control group's size rounded up and the rest of `n` the treatment group's).
     */
    nfractional?: boolean;
    /** Significance level. Default 0.05. */
    alpha?: number;
    /**
     * Number of tails of the superiority test: 1 or 2. Default 1. The equivalence and non-inferiority functions do not
     * use it (epiR's have no such argument), but it must still be 1 or 2.
     */
    sidedTest?: 1 | 2;
}
/** Sample-size and power result for an epiR parallel-trial design.
 * @category Effect sizes and power
 */
export interface EpiResult {
    /** Total sample size, `nTreat + nControl`. */
    nTotal: number;
    /**
     * Treatment-group size (rounded up unless `nfractional` is true; with `n` given, `n` less the control group's size,
     * as epiR).
     */
    nTreat: number;
    /** Control-group size (rounded up unless `nfractional` is true). */
    nControl: number;
    /** Total sample size before rounding. */
    nTotalUnrounded: number;
    /** Treatment-group size before rounding. */
    nTreatUnrounded: number;
    /** Control-group size before rounding. */
    nControlUnrounded: number;
    /** The target power when solving for sample size, otherwise the power reached with the given `n`. */
    power: number;
    /** The margin used; absent for the equality test, which has none. */
    delta?: number;
    /** Warnings raised by the calculation. */
    warnings: string[];
}
/** Equivalence/equality sample size or power for two proportions. Equivalent to `epiR::epi.ssequb()` in R.
 * @param treat Expected treatment-group proportion.
 * @param control Expected control-group proportion.
 * @param delta Equivalence margin; pass null for equality.
 * @param options Sample-size, power and allocation options.
 * Solving for the size with |treat − control| beyond the margin is an error (epiR returns a finite size).
 * @returns The fractional and requested group sizes, and power. The sample-size formula follows epiR's expression and is not an exact inverse of the TOST power calculation.
 * @example
 * ```ts
 * epiSsequb(0.5, 0.45, 0.1, { n: 3000 }).power;
 * ```
 * @category Effect sizes and power
 */
export declare function epiSsequb(treat: number, control: number, delta: number | null, options?: EpiOptions): EpiResult;
/** Equivalence/equality sample size or power for two means. Equivalent to `epiR::epi.ssequc()` in R.
 * @param treat Expected treatment-group mean.
 * @param control Expected control-group mean.
 * @param sigma Common standard deviation.
 * @param delta Equivalence margin; pass null for equality.
 * @param options Sample-size, power and allocation options.
 * Solving for the size with |treat − control| beyond the margin is an error (epiR returns a finite size).
 * @returns The fractional and requested group sizes, and power. The sample-size formula follows epiR's expression and is not an exact inverse of the TOST power calculation.
 * @example
 * ```ts
 * epiSsequc(20, 21, 10, 5, { n: 120 }).power;
 * ```
 * @category Effect sizes and power
 */
export declare function epiSsequc(treat: number, control: number, sigma: number, delta: number | null, options?: EpiOptions): EpiResult;
/** Non-inferiority sample size or power for two proportions. Equivalent to `epiR::epi.ssninfb()` in R.
 * @param treat Expected treatment-group proportion.
 * @param control Expected control-group proportion.
 * @param delta Non-inferiority margin.
 * @param options Sample-size, power and allocation options.
 * @returns The fractional and requested group sizes, and power.
 * @example
 * ```ts
 * epiSsninfb(0.85, 0.65, 0.1, { n: 120 }).power;
 * ```
 * @category Effect sizes and power
 */
export declare function epiSsninfb(treat: number, control: number, delta: number, options?: EpiOptions): EpiResult;
/** Non-inferiority sample size or power for two means. Equivalent to `epiR::epi.ssninfc()` in R.
 * @param treat Expected treatment-group mean.
 * @param control Expected control-group mean.
 * @param sigma Common standard deviation.
 * @param delta Non-inferiority margin.
 * @param options Sample-size, power and allocation options.
 * @returns The fractional and requested group sizes, and power.
 * @example
 * ```ts
 * epiSsninfc(0.22, 0.2, 0.1, 0.05, { n: 120 }).power;
 * ```
 * @category Effect sizes and power
 */
export declare function epiSsninfc(treat: number, control: number, sigma: number, delta: number, options?: EpiOptions): EpiResult;
/** Superiority sample size or power for two proportions. Equivalent to `epiR::epi.sssupb()` in R.
 *
 * With the true difference beyond the margin on the null side no size reaches the power: solving for it is an error, and
 * the power at a given `n` is that of declaring superiority (epiR squares the distance: a finite size, and a power near 1
 * for a much worse treatment).
 * @param treat Expected treatment-group proportion.
 * @param control Expected control-group proportion.
 * @param delta Superiority margin.
 * @param options Sample-size, power and allocation options.
 * @returns The fractional and requested group sizes, and power.
 * @example
 * ```ts
 * epiSssupb(0.5, 0.3, 0.05, { n: 101, r: 0.5, sidedTest: 1 }).power;
 * ```
 * @category Effect sizes and power
 */
export declare function epiSssupb(treat: number, control: number, delta: number, options?: EpiOptions): EpiResult;
/** Superiority sample size or power for two means. Equivalent to `epiR::epi.sssupc()` in R.
 *
 * With the true difference beyond the margin on the null side no size reaches the power: solving for it is an error, and
 * the power at a given `n` is that of declaring superiority (epiR squares the distance: a finite size, and a power near 1
 * for a much worse treatment).
 * @param treat Expected treatment-group mean.
 * @param control Expected control-group mean.
 * @param sigma Common standard deviation.
 * @param delta Superiority margin.
 * @param options Sample-size, power and allocation options.
 * @returns The fractional and requested group sizes, and power.
 * @example
 * ```ts
 * epiSssupc(30, 20, 10, 5, { n: 120, r: 1.5, sidedTest: 1 }).power;
 * ```
 * @category Effect sizes and power
 */
export declare function epiSssupc(treat: number, control: number, sigma: number, delta: number, options?: EpiOptions): EpiResult;
/** Options for the exact paired McNemar power calculation.
 * @category Effect sizes and power
 */
export interface PowerPaired2x2Options {
    /** The significance level. Default `0.05`. */
    sigLevel?: number;
    /** `"two.sided"` (default) or `"one.sided"`. */
    alternative?: "two.sided" | "one.sided" | (string & {});
    /** For a two-sided test: also count rejections in the wrong direction. Default `false`. */
    strict?: boolean;
    /** The odds ratio of the discordant pairs under the null hypothesis. Default `1`. */
    nullOddsRatio?: number;
    /** Probability budget omitted from the extreme tails of the discordant-pair count. Default 1e-6; zero uses all counts. */
    errbound?: number;
    /** The way the two-sided p-value is formed: `"central"` (default), `"minlike"` or `"blaker"`. */
    tsmethod?: "central" | "minlike" | "blaker" | (string & {});
}
/** Result of the exact paired McNemar power calculation.
 * @category Effect sizes and power
 */
export interface PowerPaired2x2Result {
    /** The exact power. */
    power: number;
    /** The number of pairs. */
    npairs: number;
    /** The probability of a discordant pair with control 0 and treatment 1. */
    pb: number;
    /** The probability of a discordant pair with control 1 and treatment 0. */
    pc: number;
    /** The significance level used. */
    sigLevel: number;
    /** The alternative used. */
    alternative: "two.sided" | "one.sided";
    /** The odds ratio of the discordant pairs under the null hypothesis. */
    nullOddsRatio: number;
    /** A note giving the `errbound` used. */
    note: string;
    /** The title of the method, including the `tsmethod` where it matters. */
    method: string;
    /** Warnings raised by the calculation. */
    warnings: string[];
}
/** Exact power of McNemar's test for paired binary outcomes. Equivalent to `exact2x2::powerPaired2x2()` in R.
 * @param pb Probability of a discordant pair with control 0 and treatment 1.
 * @param pc Probability of a discordant pair with control 1 and treatment 0.
 * @param npairs Number of pairs.
 * @param options Test options. `errbound=0` evaluates the full sum; a positive value may omit extreme discordant-pair-count tails with total omitted probability no greater than `errbound`.
 * The non-strict and one-sided tests reject on the side of the alternative against `nullOddsRatio` (exact2x2 takes the side from `pb >= pc` whatever the null).
 * @returns The power and test settings.
 * @example
 * ```ts
 * powerPaired2x2(0.5, 0.3, 40).power;
 * ```
 * @category Effect sizes and power
 */
export declare function powerPaired2x2(pb: number, pc: number, npairs: number, options?: PowerPaired2x2Options): PowerPaired2x2Result;
/** Significance-level options for survival sample-size calculations.
 * @category Effect sizes and power
 */
export interface SurvivalOptions {
    /** The significance level (two-sided). Default `0.05`. */
    alpha?: number;
}
/** Options of the forms of {@link ssizeCT}, {@link powerCT}, {@link ssizeEpi}, {@link powerEpi} and {@link numDEpi}
 * with a pilot data set.
 * @category Effect sizes and power
 */
export interface SurvivalPilotOptions extends SurvivalOptions {
    /**
     * The values of the pilot data's columns in order, as R's `factor(x, levels = ...)` (values matched by their text,
     * so `1` and `"1"` are one value; the empty string is missing): `"pilot.status": [<censored value>, <event value>]`
     * and `"pilot.group": [<control value>, <experimental value>]` (ssizeCT, powerCT), `"pilot.x1": [<0 value>, <1
     * value>]` and `"pilot.failureFlag": [<alive value>, <failure value>]` (ssizeEpi, powerEpi, numDEpi). The columns
     * may then hold any two labels; any value not listed and not missing is an error.
     */
    levels?: LevelsOption;
}
/** Result of a Freedman clinical-trial sample-size calculation.
 * @category Effect sizes and power
 */
export interface SSizeCTResult {
    /** Experimental-group sample size (rounded up). */
    nE: number;
    /** Control-group sample size (rounded up). */
    nC: number;
    /** R's warnings: always an empty array (ssizeCT gives none; experiments/check134-C2-misc.json). */
    warnings: string[];
}
/** A pilot data set of a clinical trial for {@link powerCT} and {@link ssizeCT}: times, event indicators and groups.
 * @category Effect sizes and power
 */
export interface CTPilot {
    /** Survival or censoring times. */
    time: readonly number[];
    /** 1 event, 0 censored (other labels with `levels["pilot.status"]`). */
    status: readonly (number | string | boolean | null)[];
    /** `"C"` (control) or `"E"` (experimental) per subject, as R's factor levels (other labels with `levels["pilot.group"]`). */
    group: readonly (string | number | boolean | null)[];
}
/** One row of the life table of a pilot data set (R's `mat.lambda`; NaN where R has NA). The first row is time 0.
 * @category Effect sizes and power
 */
export interface CTPilotLambdaRow {
    /** A distinct time of the control group (0 for the first row). */
    time: number;
    /** The control group's probability of failure at the time among those at risk: events / at risk. */
    lambda: number;
    /** `RR` times `lambda` (the experimental group's, not estimated from its data, as R). */
    RRlambda: number;
    /** The probability of being censored at the time among those at risk who did not fail. */
    delta: number;
    /** The product of (1 − lambda) over the earlier rows. */
    A: number;
    /** The product of (1 − RRlambda) over the earlier rows. */
    B: number;
    /** The product of (1 − delta) over the earlier rows. */
    C: number;
    /** lambda A C. */
    D: number;
    /** RRlambda B C. */
    E: number;
}
/** One row of the control group's event table of a pilot data set (R's `mat.event`). The first row is time 0.
 * @category Effect sizes and power
 */
export interface CTPilotEventRow {
    /** A distinct time of the control group (0 for the first row). */
    time: number;
    /** Events at the time. */
    nEvent: number;
    /** Censorings at the time. */
    nCensored: number;
    /** Still at risk after the time. */
    nSurvive: number;
    /** At risk at the time. */
    nRisk: number;
}
/** The probabilities of failure estimated from a pilot data set, with their tables.
 * @category Effect sizes and power
 */
export interface CTPilotEstimates {
    /** The control group's probability of failure over the study: the sum of `D`. */
    pC: number;
    /** The experimental group's probability of failure over the study: the sum of `E`. */
    pE: number;
    /** The life table (R's `mat.lambda`). */
    matLambda: CTPilotLambdaRow[];
    /** The control group's events (R's `mat.event`). */
    matEvent: CTPilotEventRow[];
}
/** Result of {@link powerCT} with a pilot data set.
 * @category Effect sizes and power
 */
export interface PowerCTPilotResult extends CTPilotEstimates {
    /** The normal-approximation power. */
    power: number;
    /** R's warnings: always an empty array. */
    warnings: string[];
}
/** Result of {@link ssizeCT} with a pilot data set.
 * @category Effect sizes and power
 */
export interface SSizeCTPilotResult extends CTPilotEstimates {
    /** Experimental-group sample size (rounded up). */
    nE: number;
    /** Control-group sample size (rounded up). */
    nC: number;
    /** R's warnings: always an empty array. */
    warnings: string[];
}
/** Freedman clinical-trial power. Equivalent to `powerSurvEpi::powerCT.default()` and `powerSurvEpi::powerCT()` in R.
 * @param nE Experimental-group sample size.
 * @param nC Control-group sample size.
 * @param pE Experimental-group event probability.
 * @param pC Control-group event probability.
 * @param RR Experimental/control hazard ratio.
 * @param options Significance level.
 * @returns The normal-approximation power.
 * @example
 * ```ts
 * powerCT(200, 200, 0.3707, 0.489, 0.7);
 * ```
 * @category Effect sizes and power
 */
export declare function powerCT(nE: number, nC: number, pE: number, pC: number, RR: number, options?: SurvivalOptions): number;
/** Freedman clinical-trial power with pE and pC estimated from a pilot data set (Rosner 2006, section 14.12): the
 * control group's life table at its distinct times, lambda_i = d_i / n_i, delta_i = c_i / (n_i − d_i), pC = Σ lambda_i
 * A_i C_i and pE = Σ RR lambda_i B_i C_i (the products of (1 − lambda), (1 − RR lambda) and (1 − delta) over the
 * earlier times). RR lambda_i is a probability and at most 1 (with RR > 1 the product can exceed it; R does not limit it).
 *
 * Differences from R: R's lambda at the first time counts the censorings at that time as failures ((d_1 + c_1) / n_1;
 * at the later times d_i / n_i; experiments/feat135-diag3-pilotct1.R), so its pC and pE differ when a control is
 * censored at the first time; rStats.js uses d_1 / n_1, Rosner's definition.
 *
 * The pilot-data form of powerSurvEpi's powerCT (R's counterparts are named on the other form).
 * @param pilot The pilot data: `time`, `status` and `group` (`"C"` or `"E"`).
 * @param nE Experimental-group sample size.
 * @param nC Control-group sample size.
 * @param RR Experimental/control hazard ratio.
 * @param options Significance level.
 * @returns The power, pC, pE and the tables.
 * @example
 * ```ts
 * const pilot = { time: [1, 2, 2, 3, 4, 1, 3, 4, 5, 6], status: [1, 1, 0, 1, 1, 1, 0, 1, 1, 0],
 *   group: ["C", "C", "C", "C", "C", "E", "E", "E", "E", "E"] };
 * powerCT(pilot, 200, 200, 0.7).power;
 * ```
 */
export declare function powerCT(pilot: CTPilot, nE: number, nC: number, RR: number, options?: SurvivalPilotOptions): PowerCTPilotResult;
/** Freedman clinical-trial sample size. Equivalent to `powerSurvEpi::ssizeCT.default()` and `powerSurvEpi::ssizeCT()` in R.
 * @param power Target power.
 * @param k Experimental/control allocation ratio.
 * @param pE Experimental-group event probability.
 * @param pC Control-group event probability.
 * @param RR Experimental/control hazard ratio.
 * @param options Significance level.
 * @returns The integer sample sizes in the two groups.
 * @example
 * ```ts
 * ssizeCT(0.8, 1, 0.3707, 0.489, 0.7);
 * ```
 * @category Effect sizes and power
 */
export declare function ssizeCT(power: number, k: number, pE: number, pC: number, RR: number, options?: SurvivalOptions): SSizeCTResult;
/** Freedman clinical-trial sample size with pE and pC estimated from a pilot data set (as {@link powerCT} with a pilot
 * data set, including its difference from R at the first time).
 *
 * The pilot-data form of powerSurvEpi's ssizeCT (R's counterparts are named on the other form).
 * @param pilot The pilot data: `time`, `status` and `group` (`"C"` or `"E"`).
 * @param power Target power.
 * @param k Experimental/control allocation ratio.
 * @param RR Experimental/control hazard ratio.
 * @param options Significance level.
 * @returns The integer sample sizes, pC, pE and the tables.
 * @example
 * ```ts
 * const pilot = { time: [1, 2, 2, 3, 4, 1, 3, 4, 5, 6], status: [1, 1, 0, 1, 1, 1, 0, 1, 1, 0],
 *   group: ["C", "C", "C", "C", "C", "E", "E", "E", "E", "E"] };
 * ssizeCT(pilot, 0.8, 1, 0.7);
 * ```
 */
export declare function ssizeCT(pilot: CTPilot, power: number, k: number, RR: number, options?: SurvivalPilotOptions): SSizeCTPilotResult;
/** A pilot data set for {@link powerEpi}, {@link ssizeEpi} and {@link numDEpi}: the binary covariate of interest, the
 * other covariate and (except for numDEpi) the failure indicators.
 * @category Effect sizes and power
 */
export interface EpiPilot {
    /** The covariate of interest, 0 or 1 per subject (other labels with `levels["pilot.x1"]`). */
    x1: readonly (number | string | boolean | null)[];
    /** The other covariate (binary or not). */
    x2: readonly number[];
    /** 1 failure, 0 alive (not used by numDEpi; other labels with `levels["pilot.failureFlag"]`). */
    failureFlag?: readonly (number | string | boolean | null)[];
}
/** The parameters estimated from a pilot data set by {@link powerEpi}, {@link ssizeEpi} and {@link numDEpi}.
 * @category Effect sizes and power
 */
export interface EpiPilotEstimates {
    /** The proportion of subjects with x1 = 1. */
    p: number;
    /** The squared Pearson correlation of x1 and x2. */
    rho2: number;
    /** The proportion of failures (NaN for numDEpi, which has none). */
    psi: number;
}
/** Result of {@link powerEpi} with a pilot data set.
 * @category Effect sizes and power
 */
export interface PowerEpiPilotResult extends EpiPilotEstimates {
    /** The normal-approximation power. */
    power: number;
    /** R's warnings: always an empty array. */
    warnings: string[];
}
/** Result of {@link ssizeEpi} with a pilot data set.
 * @category Effect sizes and power
 */
export interface SSizeEpiPilotResult extends EpiPilotEstimates {
    /** The integer total sample size. */
    n: number;
    /** R's warnings: always an empty array. */
    warnings: string[];
}
/** Result of {@link numDEpi} with a pilot data set.
 * @category Effect sizes and power
 */
export interface NumDEpiPilotResult {
    /** The integer number of events required. */
    D: number;
    /** The proportion of subjects with x1 = 1. */
    p: number;
    /** The squared Pearson correlation of x1 and x2. */
    rho2: number;
    /** R's warnings: always an empty array. */
    warnings: string[];
}
/** Schoenfeld/Latouche Cox-model power. Equivalent to `powerSurvEpi::powerEpi.default()` and `powerSurvEpi::powerEpi()` in R.
 * @param n Total sample size.
 * @param theta Hazard ratio.
 * @param p Prevalence of the binary covariate.
 * @param psi Event proportion.
 * @param rho2 Squared correlation with another covariate.
 * @param options Significance level.
 * @returns The normal-approximation power.
 * @example
 * ```ts
 * powerEpi(139, 2, 0.39, 0.505, 0.132 ** 2);
 * ```
 * @category Effect sizes and power
 */
export declare function powerEpi(n: number, theta: number, p: number, psi: number, rho2: number, options?: SurvivalOptions): number;
/** Schoenfeld/Latouche Cox-model power with p, rho² and psi estimated from a pilot data set: the proportion with
 * x1 = 1, the squared Pearson correlation of x1 and x2, and the proportion of failures.
 *
 * The pilot-data form of powerSurvEpi's powerEpi (R's counterparts are named on the other form).
 * @param pilot The pilot data: `x1` (0 or 1), `x2` and `failureFlag` (0 or 1).
 * @param n Total sample size.
 * @param theta Hazard ratio.
 * @param options Significance level.
 * @returns The power and the estimates.
 * @example
 * ```ts
 * powerEpi({ x1: [1, 1, 0, 0, 1, 0], x2: [1, 0, 0, 1, 1, 0], failureFlag: [1, 0, 1, 1, 0, 0] }, 139, 2);
 * ```
 */
export declare function powerEpi(pilot: EpiPilot, n: number, theta: number, options?: SurvivalPilotOptions): PowerEpiPilotResult;
/** Schoenfeld/Latouche total sample size. Equivalent to `powerSurvEpi::ssizeEpi.default()` and `powerSurvEpi::ssizeEpi()` in R.
 * @param power Target power.
 * @param theta Hazard ratio.
 * @param p Prevalence of the binary covariate.
 * @param psi Event proportion.
 * @param rho2 Squared correlation with another covariate.
 * @param options Significance level.
 * @returns The integer total sample size.
 * @example
 * ```ts
 * ssizeEpi(0.8, 2, 0.39, 0.505, 0.132 ** 2);
 * ```
 * @category Effect sizes and power
 */
export declare function ssizeEpi(power: number, theta: number, p: number, psi: number, rho2: number, options?: SurvivalOptions): number;
/** Schoenfeld/Latouche total sample size with p, rho² and psi estimated from a pilot data set (as {@link powerEpi}
 * with a pilot data set).
 *
 * The pilot-data form of powerSurvEpi's ssizeEpi (R's counterparts are named on the other form).
 * @param pilot The pilot data: `x1` (0 or 1), `x2` and `failureFlag` (0 or 1).
 * @param power Target power.
 * @param theta Hazard ratio.
 * @param options Significance level.
 * @returns The integer total sample size and the estimates.
 * @example
 * ```ts
 * ssizeEpi({ x1: [1, 1, 0, 0, 1, 0], x2: [1, 0, 0, 1, 1, 0], failureFlag: [1, 0, 1, 1, 0, 0] }, 0.8, 2);
 * ```
 */
export declare function ssizeEpi(pilot: EpiPilot, power: number, theta: number, options?: SurvivalPilotOptions): SSizeEpiPilotResult;
/** Schoenfeld/Latouche required event count. Equivalent to `powerSurvEpi::numDEpi.default()` and `powerSurvEpi::numDEpi()` in R.
 * @param power Target power.
 * @param theta Hazard ratio.
 * @param p Prevalence of the binary covariate.
 * @param rho2 Squared correlation with another covariate.
 * @param options Significance level.
 * @returns The integer number of events required.
 * @example
 * ```ts
 * numDEpi(0.8, 2, 0.39, 0.132 ** 2);
 * ```
 * @category Effect sizes and power
 */
export declare function numDEpi(power: number, theta: number, p: number, rho2: number, options?: SurvivalOptions): number;
/** Schoenfeld/Latouche required event count with p and rho² estimated from a pilot data set (as {@link powerEpi}
 * with a pilot data set; `failureFlag` is not used, as R, whose numDEpi has no such argument).
 *
 * The pilot-data form of powerSurvEpi's numDEpi (R's counterparts are named on the other form).
 * @param pilot The pilot data: `x1` (0 or 1) and `x2`.
 * @param power Target power.
 * @param theta Hazard ratio.
 * @param options Significance level.
 * @returns The integer number of events and the estimates.
 * @example
 * ```ts
 * numDEpi({ x1: [1, 1, 0, 0, 1, 0], x2: [1, 0, 0, 1, 1, 0] }, 0.8, 2);
 * ```
 */
export declare function numDEpi(pilot: EpiPilot, power: number, theta: number, options?: SurvivalPilotOptions): NumDEpiPilotResult;
/** A feasible two-stage Simon candidate.
 * @category Effect sizes and power
 */
export interface SimonRow {
    /** Stage 1: the trial stops for futility if at most this many responses are seen. */
    r1: number;
    /** The number of patients in stage 1. */
    n1: number;
    /** Final cutoff: the drug is rejected if at most this many responses are seen in all `n` patients. */
    r: number;
    /** The total number of patients (both stages). */
    n: number;
    /** The expected sample size when the response rate is `pu`. */
    enP0: number;
    /** The probability of stopping early (after stage 1) when the response rate is `pu`. */
    petP0: number;
}
/** A selected Simon design and its interval of q values.
 * @category Effect sizes and power
 */
export interface SimonDesign extends SimonRow {
    /** The lower end of the interval of weights q for which this design is the best. */
    qLo: number;
    /** The upper end of the interval of weights q for which this design is the best. */
    qHi: number;
}
/** Candidate designs and selected minimax, optimal and admissible Simon designs.
 * @category Effect sizes and power
 */
export interface SimonDesignResult {
    /** For each total size n, the candidate design with the smallest expected sample size. */
    out: SimonRow[];
    /** The design with the smallest total sample size. */
    minimax: SimonDesign;
    /** The design with the smallest expected sample size under `pu`. */
    optimal: SimonDesign;
    /** The admissible designs, from the minimax to the optimal one. */
    admissible: SimonDesign[];
    /** The unacceptable response rate. */
    pu: number;
    /** The desirable response rate. */
    pa: number;
    /** The maximum type-I error allowed (`ep1`). */
    alpha: number;
    /** The maximum type-II error allowed (`ep2`). */
    beta: number;
    /** The maximum total sample size searched. */
    nmax: number;
    /** Warnings raised by the search. */
    warnings: string[];
}
/** Enumerates Simon's two-stage Phase II designs. Equivalent to `clinfun::ph2simon()` in R.
 * @param pu Unacceptable response rate.
 * @param pa Desirable response rate.
 * @param ep1 Maximum type-I error at pu.
 * @param ep2 Maximum type-II error at pa.
 * @param options Maximum total sample size, at most 1000.
 * @returns Candidate rows and structured minimax, optimal and admissible designs.
 * @example
 * ```ts
 * ph2simon(0.2, 0.4, 0.05, 0.1).minimax.n;
 * ```
 * @category Effect sizes and power
 */
export declare function ph2simon(pu: number, pa: number, ep1: number, ep2: number, options?: {
    nmax?: number;
}): SimonDesignResult;
/**
 * Options for {@link ph2single}.
 *
 * @category Effect sizes and power
 */
export interface Ph2singleOptions {
    /** The number of designs (R's `nsoln`). Default `5`. */
    nsoln?: number;
    /** The largest sample size searched. Default `5000`. */
    nmax?: number;
}
/**
 * A design of {@link ph2single}.
 *
 * @category Effect sizes and power
 */
export interface Ph2singleDesign {
    /** The sample size. */
    n: number;
    /** The cutoff: the treatment is desirable if more than `r` responses are seen. */
    r: number;
    /** The type I error P(X > r) at `pu`. */
    typeIError: number;
    /** The type II error P(X ≤ r) at `pa`. */
    typeIIError: number;
}
/**
 * Result of {@link ph2single}.
 *
 * @category Effect sizes and power
 */
export interface Ph2singleResult {
    /** The designs, by sample size, then cutoff (R's data frame). */
    designs: Ph2singleDesign[];
    /** The unacceptable response rate. */
    pu: number;
    /** The desirable response rate. */
    pa: number;
    /** The largest type I error allowed (`ep1`). */
    alpha: number;
    /** The largest type II error allowed (`ep2`). */
    beta: number;
    /** R's warnings, each once (an empty array when there are none). */
    warnings: string[];
}
/**
 * Exact single-stage phase II designs: the first `nsoln` pairs (n, r), by n and then r, whose exact binomial errors
 * are within the limits, P(X > r | n, pu) ≤ ep1 and P(X ≤ r | n, pa) ≤ ep2 (the treatment is desirable if more than
 * r of n respond). Equivalent to `clinfun::ph2single()` in R.
 *
 * The type I error is the binomial upper tail itself (clinfun's 1 − pbinom loses digits below about 1e-4). clinfun
 * does not return for inputs without designs (`pu ≥ pa`, `ep1` 0); here they are errors, and the search stops at
 * `nmax`.
 *
 * @param pu The unacceptable response rate, in [0, 1).
 * @param pa The desirable response rate, in (pu, 1].
 * @param ep1 The largest type I error, in (0, 1).
 * @param ep2 The largest type II error, in (0, 1).
 * @param options See {@link Ph2singleOptions}.
 * @throws RangeError for rates or errors out of range, `pu ≥ pa`, an `nsoln` or `nmax` that is not a positive
 * integer; Error when no design has n ≤ nmax.
 *
 * @example
 * ```ts
 * const d = ph2single(0.2, 0.4, 0.1, 0.1).designs[0]!;
 * [d.n, d.r]; // [36, 10]
 * ```
 *
 * @category Effect sizes and power
 */
export declare function ph2single(pu: number, pa: number, ep1: number, ep2: number, options?: Ph2singleOptions): Ph2singleResult;
