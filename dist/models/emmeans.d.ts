import { type EmmGrid, type LmerDfMethod, type RefGridOptions, type RegridTransform } from "./emmGrid.js";
/**
 * The weights of the averaging (R's `weights`)
 *
 * @category Estimated marginal means
 */
export type EmmWeights = "equal" | "proportional" | "outer" | "cells" | "flat" | readonly number[];
/**
 * Options of {@link emmeans}: those of {@link refGrid} (when given a fit) and the averaging.
 *
 * @category Estimated marginal means
 */
export interface EmmeansOptions extends RefGridOptions {
    /** The `by` variables (conditioning, simple effects). */
    by?: string | readonly string[];
    /** The weights of the averaging. Default "equal". */
    weights?: EmmWeights;
    /**
     * The default multiplicity adjustment of the summaries: of the contrasts with a two-sided formula
     * (`"pairwise ~ A"`), else of the means (as R's `adjust` given to emmeans).
     */
    adjust?: string;
}
/**
 * The result of {@link emmeans} with a two-sided formula `"method ~ specs"` (R's emm_list): the means and their
 * contrasts by the method. The list has no `dataUsage` of its own (a field beside the grids could be taken for one of
 * them): each grid has the fit's counts.
 *
 * @category Estimated marginal means
 */
export interface EmmList {
    /** The estimated marginal means. */
    emmeans: EmmGrid;
    /** Their contrasts (`contrast(emmeans, method)`). */
    contrasts: EmmGrid;
}
/**
 * The result of {@link emtrends} with a two-sided formula `"method ~ specs"` (R's emm_list): the trends and their
 * contrasts by the method. The list has no `dataUsage` of its own (a field beside the grids could be taken for one of
 * them): each grid has the fit's counts.
 *
 * @category Estimated marginal means
 */
export interface EmtrendsList {
    /** The trends. */
    emtrends: EmmGrid;
    /** Their contrasts (`contrast(emtrends, method)`). */
    contrasts: EmmGrid;
}
/**
 * Estimated marginal means: the predictions of the reference grid averaged over the variables not in `specs` (and
 * `by`), as R's `emmeans(fit, specs, by = by, weights = weights)`. `specs` is a variable name, an array of names or
 * a formula `"~ A"`, `"~ A * B"`, `"~ A | B"` (B the `by` variable), `"~ 1"` (the overall mean). The summaries
 * ({@link emmSummary}) give the means with their standard errors, df and confidence intervals; {@link contrast} and
 * {@link pairs} compare them. A two-sided formula `"pairwise ~ A"` (any method of {@link contrast} on the left) gives
 * the means and their contrasts together ({@link EmmList}, R's emm_list).
 *
 * Weights: "equal" (default), "proportional" (the frequencies of the combinations averaged over), "outer" (the
 * product of each factor's marginal frequencies), "cells" (the cell frequencies of each mean), "flat" (the cells with
 * data equally) or a vector, one weight per combination averaged over. A variable nested in the means' variables (a
 * covariate at two values or more of `y ~ A + B + A:x`) is averaged within each of their levels: the frequencies of
 * "proportional" and "outer" are those within the levels, as R. On a counterfactual grid (the option
 * `counterfactuals`) the weights are always the cells' and the counterfactual variables outside `specs` are kept at
 * their actual levels, as R. Equivalent to `emmeans::emmeans()` in R.
 *
 * @param object A fitted model from a formula (lm, aov, glm, manova, lmer, glmer, clm, clmm, polr, coxph or
 *   coxme), the result of {@link emmprep}, or a grid ({@link refGrid}, an earlier result).
 * @param specs The variables of the means.
 * @param options `by`, `weights` and, for a fitted model, the options of {@link refGrid}.
 * @returns The grid of the means.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10, 8, 12], g: ["a", "a", "b", "b", "c", "c", "a", "c"], h: ["u", "v", "u", "v", "u", "v", "v", "u"] };
 * const emm = emmeans(lm("y ~ g + h", d), "g");
 * emmSummary(emm).data.emmean; // the means of g averaged over h
 * ```
 *
 * @category Estimated marginal means
 */
export declare function emmeans(object: object, specs: `~${string}` | readonly string[], options?: EmmeansOptions): EmmGrid;
/**
 * Estimated marginal means and their contrasts, with a two-sided formula `"method ~ specs"` or `"method ~ specs | by"`
 * (R's `emmeans(fit, pairwise ~ A)`): {@link emmeans} of the right-hand side and {@link contrast} of the means by the
 * method on the left; `adjust` is the contrasts' default adjustment.
 *
 * @param object Supported fitted-model result, prepared emmeans object, or existing marginal-means grid.
 * @param specs Variables defining the marginal means; a two-sided formula supplies the contrast method on the left and factors on the right.
 * @param options Reference-grid construction, averaging weights, and contrast adjustment settings.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"] };
 * const { emmeans: means, contrasts } = emmeans(lm("y ~ g", d), "pairwise ~ g");
 * emmSummary(contrasts).data.contrast; // ["a - b", "a - c", "b - c"]
 * ```
 */
export declare function emmeans(object: object, specs: `${string}~${string}`, options?: EmmeansOptions): EmmList;
/**
 * Estimated marginal means of the variables named in `specs` (see the first form).
 *
 * @param object Supported fitted-model result, prepared emmeans object, or existing marginal-means grid.
 * @param specs Variables defining the marginal means; a two-sided formula supplies the contrast method on the left and factors on the right.
 * @param options Reference-grid construction, averaging weights, and contrast adjustment settings.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"] };
 * emmSummary(emmeans(lm("y ~ g", d), "g")).data.emmean; // [6, 7.5, 10.5]
 * ```
 */
export declare function emmeans(object: object, specs: string | readonly string[], options?: EmmeansOptions): EmmGrid;
/**
 * The contrast methods of {@link contrast} (R's `.emmc` families)
 *
 * @category Estimated marginal means
 */
export type ContrastMethod = "pairwise" | "revpairwise" | "trt.vs.ctrl" | "trt.vs.ctrl1" | "trt.vs.ctrlk" | "dunnett" | "consec" | "poly" | "eff" | "del.eff" | "mean_chg" | "identity";
/**
 * Options of {@link contrast}.
 *
 * @category Estimated marginal means
 */
export interface ContrastOptions {
    /** The `by` variables (default: those of the grid). */
    by?: string | readonly string[] | null;
    /** The default adjustment of the summaries (default: the method's). */
    adjust?: string;
    /** The reference level of trt.vs.ctrl, trt.vs.ctrl1, trt.vs.ctrlk and dunnett (1-based position or a label); given, it
     * overrides trt.vs.ctrl1's first level and trt.vs.ctrlk's last, as emmeans. Default 1 (trt.vs.ctrlk: the last). */
    ref?: number | string;
    /**
     * Reverse the direction of the comparisons: pairwise differences (pairs, and also pairwise and revpairwise here,
     * where emmeans' contrast ignores it), the control minus each treatment (trt.vs.ctrl, trt.vs.ctrl1, trt.vs.ctrlk,
     * dunnett), each level minus the next (consec), the mean changes negated (mean_chg), as emmeans. Ignored by eff,
     * del.eff, poly and identity, as in emmeans.
     */
    reverse?: boolean;
    /** Interaction contrasts: one method per variable (or one for all). */
    interaction?: ContrastMethod | readonly ContrastMethod[];
    /**
     * Simple contrasts: the variable(s) contrasted, the others becoming `by` variables (a given `by` is then ignored, as
     * emmeans). `"each"`: the simple contrasts of each variable in turn, bound into one grid as emmeans' data frame of
     * its list of them (the `by` columns of all of them, "." where a part has none); each part keeps its families and
     * adjustment, and the notes of only some parts follow "The following messages apply only to some rows:".
     * A list of sets of variables (an array with an array in it, as `[["A", "B"], "C"]`, R's `simple = list(c("A", "B"),
     * "C")`) gives the simple contrasts of each set in the same way, bound into one grid.
     */
    simple?: string | readonly (string | readonly string[])[];
    /**
     * With `simple` as a list or `"each"`: the parts as one family (R's `combine = TRUE`, the rbind of the list): the
     * adjustment is `adjust` (default "bonferroni") over all the rows, with no `by` groups. Otherwise no effect.
     */
    combine?: boolean;
    /**
     * Levels left out of the contrasts (weight 0 in all of them): 1-based positions among the means of a `by` group,
     * or their labels (R's `exclude`). Not with `include`, "poly", given coefficients or `interaction`.
     */
    exclude?: readonly (number | string)[] | number | string;
    /** The levels contrasted, the others left out (R's `include`, the complement of `exclude`). */
    include?: readonly (number | string)[] | number | string;
}
/** Orthogonal polynomial coefficients for k equally spaced levels, scaled to the smallest integers (log 2.1) */
export declare function polyCoefficients(k: number): {
    K: number[][];
    names: string[];
};
/**
 * Contrasts of estimated marginal means, as R's `contrast(emm, method)`: "pairwise" ("a - b" for every pair),
 * "revpairwise", "trt.vs.ctrl" (each level minus the reference `ref`, default the first; "trt.vs.ctrlk" the last;
 * "dunnett" the same), "consec" (each level minus the previous), "poly" (orthogonal polynomials, integer
 * coefficients), "eff" (each level minus the mean of all), "del.eff" (minus the mean of the others), "mean_chg"
 * (the mean of the later levels minus the mean of the earlier ones), "identity", or named coefficient vectors. Each
 * `by` group is a family. `interaction` makes interaction contrasts of several variables (products of the methods);
 * `simple` contrasts one variable within the levels of the others (`"each"`: every variable in turn).
 *
 * The default p-value adjustment depends on the method: tukey for pairwise, dunnettx for trt.vs.ctrl, mvt for consec
 * and mean_chg, fdr for eff and del.eff, none otherwise. Equivalent to `emmeans::contrast()` in R.
 *
 * @param grid A grid from {@link emmeans} (or any grid).
 * @param method The method, or coefficients by name (one per mean of a `by` group).
 * @param options `by`, `adjust`, `ref`, `reverse`, `interaction`, `simple`, `exclude`, `include`.
 * @returns The grid of the contrasts.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"] };
 * const c = contrast(emmeans(lm("y ~ g", d), "g"), "trt.vs.ctrl");
 * emmSummary(c).data.contrast; // ["b - a", "c - a"]
 * ```
 *
 * @category Estimated marginal means
 */
export declare function contrast(grid: EmmGrid, method?: ContrastMethod | Record<string, readonly number[]>, options?: ContrastOptions): EmmGrid;
/**
 * Pairwise comparisons of estimated marginal means: {@link contrast} with "pairwise" ("revpairwise" with `reverse`),
 * as R's `pairs(emm)`. Default adjustment tukey. Equivalent to `emmeans::pairs.emmGrid()` in R.
 *
 * @param grid An estimated-marginal-means grid.
 * @param options See {@link ContrastOptions} (without `interaction`).
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"] };
 * emmSummary(pairs(emmeans(lm("y ~ g", d), "g"))).data["p.value"];
 * ```
 *
 * @category Estimated marginal means
 */
export declare function pairs(grid: EmmGrid, options?: Omit<ContrastOptions, "interaction">): EmmGrid;
/**
 * Options of {@link emmSummary}, {@link emmConfint} and {@link emmTest}.
 *
 * @category Estimated marginal means
 */
export interface EmmSummaryOptions {
    /** [intervals, tests] (one value for both). Defaults: intervals for means, tests for contrasts. */
    infer?: boolean | readonly [boolean, boolean];
    /** The confidence level. Default 0.95. */
    level?: number;
    /** The multiplicity adjustment: tukey, scheffe, sidak, bonferroni, dunnettx, mvt, none, holm, hochberg, hommel, BH, BY, fdr. tukey is changed to sidak where a family joins several sets of pairwise comparisons (`by: null`). */
    adjust?: string;
    /** The `by` variables of the families (null: one family). Default: the grid's. */
    by?: string | readonly string[] | null;
    /** "response" back-transforms (the link and the response transformation); "link" does not. */
    type?: "link" | "response";
    /** The null value(s) on the linear-predictor scale. Default 0. */
    null?: number | readonly number[];
    /**
     * -1 (left-tailed: "<", "-", "left", "nonsuperiority"), 0 (two-sided: 2, "=", "!=", "two-sided", "both",
     * "equivalence") or 1 (right-tailed: ">", "+", "right", "noninferiority"). Default 0.
     */
    side?: -1 | 0 | 1 | 2 | "<" | ">" | "=" | "!=" | "-" | "+" | "two-sided" | "both" | "left" | "right" | "equivalence" | "noninferiority" | "nonsuperiority";
    /**
     * The threshold δ of equivalence (side 0), non-inferiority (side 1) and non-superiority (side −1) tests, on the
     * linear-predictor scale (R's `delta`). Default 0 (the ordinary tests). A negative value is taken as |δ| (as R).
     */
    delta?: number;
    /** A fixed df for every row (Infinity for asymptotic results). */
    df?: number;
    /**
     * An adjustment of the p values across `by` groups of equal size: one of pAdjust's methods or "sidak". Confidence
     * intervals do not change. No effect with one group, with groups of unequal sizes or on a joint test.
     */
    crossAdjust?: string;
    /**
     * Adjust back-transformed estimates (`type: "response"`) for bias (R's `bias.adjust`): h(η) + h''(η) σ²/2 with h
     * the inverse transformation, its SE |h'(η) + h'''(η) σ²/2| × SE and the interval limits the same function of the
     * limits on the linear-predictor scale (the tests are unchanged). σ is `sigma`, else the grid's (the fit's residual
     * SD for lm, lmer and gaussian glm fits); without a valid σ the adjustment is skipped with R's warning. Default: the
     * grid's `biasAdjust`, else false.
     */
    biasAdjust?: boolean;
    /** The error SD σ of the bias adjustment, one value or one per row (recycled). */
    sigma?: number | readonly number[];
}
/**
 * A summary table: the columns by R's names and R's annotations.
 *
 * @category Estimated marginal means
 */
export interface EmmSummary extends DataUsageResult {
    /** The column names in order. */
    columns: string[];
    /** The columns (one value per row). */
    data: Record<string, (number | string)[]>;
    /** R's annotations (averaging, confidence level, adjustments, scales). */
    messages: string[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the grid (the fit's).
     * The summaries give none of their own (experiments/emmeans123-*.json, emmeans124-*.json, check134-C2-log.md).
     */
    warnings: string[];
}
/**
 * The covariance of linear functions l_i of the coefficients as V_ij = s_i s_j W_ij: each row is divided by the power
 * of two of its largest term l_a 2^(−e_a) (e the grid's column exponents), so that W is of order one and the scales
 * s_i = sd 2^K_i carry the magnitudes (a covariate of 1e−300 gives coefficient variances of 1e600, whose products
 * overflow, while the standard errors are in range).
 */
export declare function rowsCovariance(g: Pick<EmmGrid, "cov" | "covExp" | "sd">, rows: readonly (readonly number[])[]): {
    W: number[][];
    s: number[];
};
/** The estimate, SE and df of each row (NaN for non-estimable rows) */
export declare function rowInference(g: EmmGrid, dfFixed?: number): {
    est: number[];
    se: number[];
    df: number[];
    nonEst: boolean[];
};
/**
 * The summary of a grid: one row per row of the grid with the estimate (back-transformed with `type: "response"`),
 * its standard error, df, confidence interval and/or test, as R's `summary(emm, infer, level, adjust, type, null,
 * side)` (columns named as R's). Adjustments apply within each `by` group. Intervals are computed on the
 * linear-predictor scale and back-transformed; tests stay on that scale. Equivalent to `emmeans::summary.emmGrid()` in R.
 *
 * @param grid A grid from {@link refGrid}, {@link emmeans}, {@link contrast}, {@link emtrends} or {@link regrid}.
 * @param options See {@link EmmSummaryOptions}.
 * @returns The table and R's annotations.
 *
 * @category Estimated marginal means
 */
export declare function emmSummary(grid: EmmGrid, options?: EmmSummaryOptions): EmmSummary;
/**
 * The intervals of a grid: {@link emmSummary} with `infer: [true, false]`, as R's `confint(emm)`. Equivalent to `emmeans::confint.emmGrid()` in R.
 *
 * @category Estimated marginal means
 * @param grid An estimated-marginal-means grid.
 * @param options Summary options other than `infer`; see {@link EmmSummaryOptions}.
 */
export declare function emmConfint(grid: EmmGrid, options?: Omit<EmmSummaryOptions, "infer">): EmmSummary;
/**
 * Options of {@link emmTest}.
 *
 * @category Estimated marginal means
 */
export interface EmmTestOptions extends Omit<EmmSummaryOptions, "infer"> {
    /** The joint (F or chi-square) test of all rows of each `by` group instead of row-wise tests. */
    joint?: boolean;
}
/**
 * Tests of a grid's rows (as {@link emmSummary} with `infer: [false, true]`), or with `joint: true` the joint Wald
 * test of each `by` group (linearly dependent rows reduced), as R's `test(emm, joint = TRUE)`: F with df2 (the
 * residual df; for lmer the smallest df of an orthonormal basis of the rows, as emmeans), or chi-square when the df
 * are infinite. Equivalent to `emmeans::test.emmGrid()` in R.
 *
 * @category Estimated marginal means
 * @param grid An estimated-marginal-means grid returned by {@link emmeans} or another grid constructor.
 * @param options See {@link EmmTestOptions}; `joint` requests a joint test within each `by` group.
 */
export declare function emmTest(grid: EmmGrid, options?: EmmTestOptions): EmmSummary;
/** The joint Wald test of some rows of a grid */
export declare function jointTestOf(g: EmmGrid, rowsGiven: readonly number[], nullValue?: number | readonly number[], dfFixed?: number, dropNonEst?: boolean): {
    df1: number;
    df2: number;
    F: number;
    p: number;
    note: string;
    tested?: number[][];
};
/**
 * Options of {@link jointTests}.
 *
 * @category Estimated marginal means
 */
export interface JointTestsOptions extends RefGridOptions {
    /**
     * `by` variables: separate tables for each of their combinations. With nesting, a `by` variable may not be nested
     * or group a nested variable.
     */
    by?: string | readonly string[];
    /**
     * Add the row "(confounded)" where the terms' tests do not account for every estimable contrast of the grid (empty
     * cells): the joint test of the rest (R's `showconf`). Default true.
     */
    showconf?: boolean;
}
/**
 * Joint tests of the terms of a model: for each term, the joint test of its (interaction) contrasts among the
 * estimated marginal means of the reference grid (covariates at their mean ± 1, so that their terms are tested),
 * as R's `joint_tests(fit)`. Every set of the grid's variables within a term is tested (`y ~ A:x` tests A, x and
 * A:x), by the number of variables, then in the grid's order; a nested variable with its grouping factors (x %in% A of
 * `y ~ A + B + A:x`: A, B and A:x). With only factors and equal weights these are type III tests. Equivalent to `emmeans::joint_tests()` in R.
 *
 * @param fit A fitted model from a formula (lm, aov, glm, manova, lmer, glmer, clm, clmm, polr, coxph or coxme),
 *   the result of {@link emmprep}, or a grid.
 * @param options `by` and the options of {@link refGrid}; with a grid only `by` and `showconf`, the others an error.
 * @returns The table: model term, df1, df2, F.ratio (Chisq), p.value.
 *
 * @category Estimated marginal means
 */
export declare function jointTests(fit: object, options?: JointTestsOptions): EmmSummary;
/**
 * Options of {@link regrid}.
 *
 * @category Estimated marginal means
 */
export interface RegridOptions {
    /** The new scale: "response" (default), "log", "logit", "probit", "cloglog", "sqrt" or "identity". */
    transform?: RegridTransform;
    /**
     * Bias-adjust the back-transformed estimates (R's `bias.adjust`): h(η) + h''(η) σ²/2 and its derivative, before any
     * new scale. Default false.
     */
    biasAdjust?: boolean;
    /** The error SD σ of the bias adjustment (default the grid's), one value or one per row. */
    sigma?: number | readonly number[];
}
/**
 * A grid re-expressed on a new scale, as R's `regrid(emm, transform)`: the estimates are back-transformed (the link
 * and the response transformation) and become the new linear scale, their covariance by the delta method, so that
 * later means and contrasts are of the back-transformed values (differences of probabilities, for instance).
 * `transform: "log"` puts them on the log scale (then ratios with `type: "response"`), "logit" on the logit scale. Equivalent to `emmeans::regrid()` in R.
 *
 * @category Estimated marginal means
 * @param grid An estimated-marginal-means grid to re-express on another scale.
 * @param options See {@link RegridOptions}.
 */
export declare function regrid(grid: EmmGrid, options?: RegridOptions): EmmGrid;
export type { EmmGrid, LmerDfMethod };
/**
 * Options of {@link emtrends}.
 *
 * @category Estimated marginal means
 */
export interface EmtrendsOptions extends EmmeansOptions {
    /** The numeric variable of the trends, or a monotone function of one such as "log(x)" (the chain rule). */
    var: string;
    /** The step h of the difference quotient (f(x + h) − f(x)) / h. Default 0.001 × the range of the variable. */
    deltaVar?: number;
    /** The highest degree of the trends (1 to 5): more than 1 adds the factor "degree" (Newton divided differences). */
    maxDegree?: number;
}
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Estimated marginal means of linear trends: the slopes of the linear predictor with respect to a numeric variable
 * (of the values on the scale of `regrid`, and of an ordinal fit's values in its `mode`, with their delta-method
 * standard errors), by difference quotients of the reference-grid predictions, averaged as {@link emmeans}, as R's
 * `emtrends(fit, specs, var)`. Use {@link pairs} or {@link contrast} to compare the slopes, or a two-sided formula
 * `"pairwise ~ A"` for the trends and their contrasts together ({@link EmtrendsList}). Equivalent to `emmeans::emtrends()` in R.
 *
 * @param fit A fitted model from a formula (lm, aov, glm, manova, lmer, glmer, clm, clmm, polr, coxph or coxme) or
 *   the result of {@link emmprep}.
 * @param specs The variables over which the trends are given (as in {@link emmeans}).
 * @param options `var` (required), `deltaVar`, `maxDegree` and the options of {@link emmeans}.
 * @returns The grid of the trends (estimate name `<var>.trend`).
 *
 * @example
 * ```ts
 * const d = { y: [1, 2, 3, 2, 5, 8], g: ["a", "a", "a", "b", "b", "b"], x: [1, 2, 3, 1, 2, 3] };
 * emmSummary(emtrends(lm("y ~ g * x", d), "g", { var: "x" })).data["x.trend"]; // [1, 3]
 * ```
 *
 * @category Estimated marginal means
 */
export declare function emtrends(fit: object, specs: `~${string}` | readonly string[], options: EmtrendsOptions): EmmGrid;
/**
 * Trends and their contrasts, with a two-sided formula `"method ~ specs"` (R's `emtrends(fit, pairwise ~ A, var)`):
 * {@link emtrends} of the right-hand side and {@link contrast} of the trends by the method on the left; `adjust` is
 * the contrasts' default adjustment.
 *
 * @param fit Supported fitted-model result used to estimate the marginal trends.
 * @param specs Variables defining the groups over which trends are estimated; a two-sided formula also requests contrasts.
 * @param options Required trend variable (`var`), finite-difference settings, and reference-grid options.
 *
 * @example
 * ```ts
 * const d = { y: [1, 2, 3, 2, 5, 8], g: ["a", "a", "a", "b", "b", "b"], x: [1, 2, 3, 1, 2, 3] };
 * emmSummary(emtrends(lm("y ~ g * x", d), "pairwise ~ g", { var: "x" }).contrasts).data.estimate; // [-2]
 * ```
 */
export declare function emtrends(fit: object, specs: `${string}~${string}`, options: EmtrendsOptions): EmtrendsList;
/**
 * Trends over the variables named in `specs` (see the first form).
 *
 * @param fit Supported fitted-model result used to estimate the marginal trends.
 * @param specs Variables defining the groups over which trends are estimated; a two-sided formula also requests contrasts.
 * @param options Required trend variable (`var`), finite-difference settings, and reference-grid options.
 *
 * @example
 * ```ts
 * const d = { y: [1, 2, 3, 2, 5, 8], g: ["a", "a", "a", "b", "b", "b"], x: [1, 2, 3, 1, 2, 3] };
 * emmSummary(emtrends(lm("y ~ g * x", d), "g", { var: "x" })).data["x.trend"]; // [1, 3]
 * ```
 */
export declare function emtrends(fit: object, specs: string | readonly string[], options: EmtrendsOptions): EmmGrid;
