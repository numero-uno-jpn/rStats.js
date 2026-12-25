import { type RmaResult } from "../models/metaAnalysis.js";
import { type MetaCommonOptions, type MetaResult } from "./metagen.js";
import { type MetapropGlmmResult } from "./metaother.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * The result of {@link metaSubgroup}.
 *
 * @category Meta-analysis
 */
export interface MetaSubgroupResult extends DataUsageResult {
    /**
     * The subgroup labels, in order of first appearance. A subgroup whose studies all have no weight (an NA estimate or
     * standard error) is kept with k.w 0 and NaN values, as in meta (before 1.34.0 it was left out).
     */
    levels: string[];
    /** Summary measure inherited from the overall meta-analysis, when present. */
    sm?: string;
    /** The common-effect estimate of each subgroup. */
    "TE.common.w": number[];
    /** Lower bound of the common-effect interval for each subgroup. */
    "lower.common.w": number[];
    /** Upper bound of the common-effect interval for each subgroup. */
    "upper.common.w": number[];
    /** The standard error of the common-effect estimate of each subgroup. */
    "seTE.common.w": number[];
    /** The random-effects estimate of each subgroup. */
    "TE.random.w": number[];
    /** Lower bound of the random-effects interval for each subgroup. */
    "lower.random.w": number[];
    /** Upper bound of the random-effects interval for each subgroup. */
    "upper.random.w": number[];
    /** The standard error of the random-effects estimate of each subgroup. */
    "seTE.random.w": number[];
    /** The between-study variance of each subgroup (the common one with `tauCommon`). */
    "tau2.w": number[];
    /** Q within each subgroup. */
    "Q.w": number[];
    /** I-squared within each subgroup, as a proportion. */
    "I2.w": number[];
    /** The number of studies in each subgroup. */
    "k.w": number[];
    /** The within-subgroup Q summed over the subgroups. */
    "Q.w.common": number;
    /** The upper-tail chi-square p-value of Q.w.common. */
    "pval.Q.w.common": number;
    /** With `tauCommon`: equal to Q.w.common (as meta); otherwise absent. */
    "Q.w.random"?: number;
    /** Q between subgroups, from the common-effect subgroup estimates. */
    "Q.b.common": number;
    /** Q between subgroups, from the random-effects subgroup estimates. */
    "Q.b.random": number;
    /** Degrees of freedom of Q between subgroups (the number of subgroups with studies - 1). */
    "df.Q.b": number;
    /** Degrees of freedom of Q within subgroups (the sum of k - 1 over the subgroups with studies). */
    "df.Q.w": number;
    /** The p-value of `Q.b.common` (upper tail of chi-square). */
    "pval.Q.b.common": number;
    /** The p-value of `Q.b.random` (upper tail of chi-square). */
    "pval.Q.b.random": number;
    /** The overall tau2 (of `overall`). */
    tau2: number;
    /** The overall random-effects estimate (of `overall`). */
    "TE.random": number;
    /** The standard error of the overall random-effects estimate (of `overall`). */
    "seTE.random": number;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of `overall` and of the fits of
     * the subgroups.
     */
    warnings: string[];
}
/**
 * Subgroup analysis (meta's `subgroup` argument): `refit(rows)` fits the same meta-analysis to the given study rows
 * (for example `(r) => metabin(pick(e1, r), ...)`). Within each subgroup the common and random effects; Q.b = Q of the
 * subgroup estimates with weights 1/se^2 (common and random), Q.w = the within-subgroup Q. With `tauCommon`, one tau2
 * for all subgroups: that of the meta-regression on the subgroup (rma with the subgroup as a factor); the overall
 * estimates stay those of `overall`.
 * Not an R function. R: the `subgroup` argument of meta's functions.
 *
 * @param overall Overall meta-analysis result.
 * @param subgroup Subgroup label for each study in `overall`.
 * @param refit Callback that refits the same meta-analysis using the supplied zero-based study-row indices.
 * @param options Common meta-analysis settings; `tauCommon` requests a common between-study variance across subgroups.
 * @category Meta-analysis
 */
export declare function metaSubgroup(overall: MetaResult, subgroup: readonly (string | number)[], refit: (rows: number[]) => MetaResult, options?: Omit<MetaCommonOptions, "studlab"> & {
    tauCommon?: boolean;
}): MetaSubgroupResult;
/**
 * A test for funnel plot asymmetry from {@link metabias}.
 *
 * @category Meta-analysis
 */
export interface MetabiasResult extends DataUsageResult {
    /** The test statistic (t, or z for "Begg" and "Thompson"). */
    statistic: number;
    /** Degrees of freedom of the test (null for "Begg"). */
    df: number | null;
    /** The two-sided p-value. */
    pValue: number;
    /** The coefficient and its standard error ("Begg": Kendall's S and its standard deviation). */
    estimate: [number, number];
    /** The name of the test. */
    method: string;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the meta-analysis given, then
     * "n observation(s) dropped due to missing values" when it has n studies without weight.
     */
    warnings: string[];
}
/**
 * Counts required by the binary-outcome Harbord and Peters funnel-asymmetry tests.
 */
interface MetabiasCounts {
    /** Event counts in the first group, one value per study. */
    e1: readonly number[];
    /** Total sample sizes in the first group, one value per study. */
    n1: readonly number[];
    /** Event counts in the second group, one value per study. */
    e2: readonly number[];
    /** Total sample sizes in the second group, one value per study. */
    n2: readonly number[];
}
/** Options for tests of funnel-plot asymmetry. */
interface MetabiasOptions {
    /**
     * Test method: Egger, Begg, Thompson, or the binary-outcome Harbord/Peters tests. Default, as meta: Harbord for the
     * odds ratio of a binary outcome (`counts` given), else Egger.
     */
    method?: "Egger" | "Begg" | "Thompson" | "Harbord" | "Peters";
    /** Per-study 2 x 2 event counts, required for Harbord and Peters. */
    counts?: MetabiasCounts;
}
/**
 * Tests for funnel plot asymmetry (meta's `metabias()`): "Egger" (default for continuous outcomes: the intercept of
 * TE/seTE on 1/seTE, t on k - 2), "Begg" (Kendall's S of the standardised deviations against the variances, no
 * continuity correction), "Thompson" (Thompson-Sharp: the REML meta-regression on seTE, its z with t(k - 2) p),
 * "Harbord" (binary: lm(Z/sqrt(V) ~ sqrt(V)) with Z = O - E and V the hypergeometric variance; for a metabin fit with
 * sm "RR" the score of the log risk ratio, Z = (a n2 - c n1) / F and V = N E / (4 F), as meta) and "Peters" (binary:
 * lm(TE ~ 1/N) with weights 1/(1/(a + c) + 1/(b + d))). Harbord and Peters need the 2 x 2 counts (`counts`).
 * Equivalent to `meta::metabias()` in R.
 *
 * @param m Meta-analysis result containing the study effect estimates, standard errors, and pooling method.
 * @param options Choice of asymmetry test and, for Harbord/Peters, per-study binary event counts.
 * @category Meta-analysis
 */
export declare function metabias(m: MetaResult, options?: MetabiasOptions): MetabiasResult;
/**
 * Meta-regression (meta's `metareg()`): rma(TE, seTE^2, mods, method = the meta-analysis's tau2 method) on the studies
 * with finite values. `mods` has one row per study (all studies, as given to the meta function). Studies without
 * weight or with a missing (NaN) moderator are left out with metafor's note "n study / studies with NAs omitted from
 * model fitting." in `warnings`; an infinite moderator is an error, as in R.
 * Equivalent to `meta::metareg()` in R.
 *
 * @param m Meta-analysis result whose study effects are regressed on moderators.
 * @param mods Moderator matrix with one row per study in `m`, or one moderator as a vector.
 * @category Meta-analysis
 */
export declare function metareg(m: MetaResult, mods: readonly number[] | readonly (readonly number[])[]): RmaResult;
/**
 * Leave-one-out or cumulative estimates of {@link metainf} / {@link metacum}: one step per study, as in meta (from
 * 1.34.0 also for a study without weight, which before was left out).
 *
 * @category Meta-analysis
 */
export interface MetaInfluenceResult extends DataUsageResult {
    /** Study labels, in the order of the leave-one-out or cumulative steps. */
    studlab: string[];
    /** Number of studies with usable data in each refitted step. */
    k: number[];
    /** The operation represented by each row: omit one study or add one study. */
    action: "omit" | "add";
    /** Summary measure of the pooled estimates. */
    sm?: string;
    /** The pooled estimate of each step. */
    TE: number[];
    /** The standard error of the pooled estimate of each step. */
    seTE: number[];
    /** The lower bound of the pooled interval of each step. */
    lower: number[];
    /** The upper bound of the pooled interval of each step. */
    upper: number[];
    /** The p-value of the pooled effect of each step. */
    pval: number[];
    /** The between-study variance of each step (NaN with one study). */
    tau2: number[];
    /** I2 of each step, as a proportion. */
    I2: number[];
    /** R's warnings, each once, in R's order (an empty array when there are none): those of the meta-analysis given. */
    warnings: string[];
}
/**
 * Leave-one-out meta-analysis (meta's `metainf()`): the pooled estimate without each study in turn; `pooled` "common"
 * (default) or "random". One step per study as in meta: omitting a study without weight (an NA estimate or standard
 * error) gives the full fit. Each step is pooled with the method of `m` and its settings (interval methods, levels, null
 * effect), as meta: a {@link metapropGlmm} fit is refitted as a GLMM (one study alone: its own logit); a {@link metabin} fit by
 * Mantel-Haenszel or Peto and a {@link metainc} fit by Mantel-Haenszel are refitted on the studies of the step (before
 * 1.34.0 every step was pooled by the inverse variance).
 * Equivalent to `meta::metainf()` in R.
 *
 * @param m Meta-analysis result to analyze by leaving out one study at a time.
 * @param options Common meta-analysis settings and the pooled estimate (`common` or `random`) to report at each step.
 * @category Meta-analysis
 */
export declare function metainf(m: MetaResult | MetapropGlmmResult, options?: Omit<MetaCommonOptions, "studlab"> & {
    pooled?: "common" | "random";
}): MetaInfluenceResult;
/**
 * Cumulative meta-analysis (meta's `metacum()`): the pooled estimate of the first 1, 2, ... studies; `pooled` "common"
 * (default) or "random". One step per study as in meta: adding a study without weight (an NA estimate or standard
 * error) repeats the step before, NaN when no study with weight comes before it. Each step is pooled with the method
 * of `m`, as meta: a {@link metabin} fit by Mantel-Haenszel or Peto and a {@link metainc} fit by Mantel-Haenszel are
 * refitted on the studies of the step (before 1.34.0 every step was pooled by the inverse variance).
 * Equivalent to `meta::metacum()` in R.
 *
 * @param m Meta-analysis result to analyze cumulatively in study order.
 * @param options Common meta-analysis settings and the pooled estimate (`common` or `random`) to report at each step.
 * @category Meta-analysis
 */
export declare function metacum(m: MetaResult | MetapropGlmmResult, options?: Omit<MetaCommonOptions, "studlab"> & {
    pooled?: "common" | "random";
}): MetaInfluenceResult;
/**
 * The coordinates of Baujat's plot (meta's `baujat()`): x = each study's contribution to Q, w (TE - TE.common)^2;
 * y = its influence on the common estimate, (TE.common - TE.common without it)^2 / seTE.common without it^2.
 * Equivalent to `meta::baujat()` in R.
 *
 * @param m Meta-analysis result for which study-level heterogeneity and influence coordinates are computed.
 * @category Meta-analysis
 */
export declare function baujat(m: MetaResult): {
    /** Each study's contribution to Q. */
    x: number[];
    /** Each study's influence on the common estimate. */
    y: number[];
    /**
     * The study of each value: its label in `m` (`studlab`; without one its number in `m`, 1-based, R's default
     * labels), since the studies without weight (a seTE of 0 in metagen) have no value.
     */
    studlab: string[];
};
/**
 * The result of {@link trimfill}.
 *
 * @category Meta-analysis
 */
export interface TrimfillResult extends DataUsageResult {
    /** Study labels of the original studies followed by labels for the filled studies. */
    studlab: string[];
    /** The estimated number of missing studies. */
    k0: number;
    /** The side on which studies were filled (meta's `left`, metafor's `side`), also when none was needed. */
    side: "left" | "right";
    /** The study estimates: the originals followed by the filled ones. */
    TE: number[];
    /** The study standard errors: the originals followed by the filled ones. */
    seTE: number[];
    /** True for each filled (added) study. */
    filled: boolean[];
    /** The meta-analysis of the augmented data. */
    meta: MetaResult;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the meta-analysis given, then
     * "n observation(s) dropped due to missing values" when it has n studies without weight. (R's warning for fewer than
     * three studies, where it returns NULL, is an error here.)
     */
    warnings: string[];
}
/**
 * Duval and Tweedie's trim-and-fill (meta's `trimfill()`): the L0 estimator on the common-effect model, iterated
 * (trim the k0 most extreme studies on one side, re-estimate, re-rank); the k0 mirrored studies 2 theta - TE added on the
 * other side, then the meta-analysis of the augmented data (random effect with the given tau2 method, default REML).
 * `side` is the side where studies are filled, as meta's `left` and metafor's `side`; when not given it is the side
 * opposite to the asymmetry (the sign of the Egger-type regression of TE on seTE). (Until 1.49.1 it named the side
 * trimmed, the opposite one.) Studies without weight (an NA estimate or
 * standard error) are left out, with R's note in `warnings`.
 * Equivalent to `meta::trimfill()` in R.
 *
 * @throws RangeError with fewer than three studies with weight (R warns "Minimal number of three studies for
 *   trim-and-fill method" and returns NULL; before 1.34.0 rStats.js gave a result for two studies).
 * @param m Meta-analysis result to assess and adjust for funnel-plot asymmetry.
 * @param options Common meta-analysis settings plus the side to fill and maximum iteration count.
 * @category Meta-analysis
 */
export declare function trimfill(m: MetaResult, options?: Omit<MetaCommonOptions, "studlab"> & {
    side?: "left" | "right"; /** Maximum number of iterations; default `100`. Stopped there before the number of missing studies settles, the filled studies mirror the last iteration's estimate, as meta's `n.iter.max`. */
    maxiter?: number;
}): TrimfillResult;
export {};
