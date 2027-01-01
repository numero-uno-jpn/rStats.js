import type { MatrixInput } from "../linalg/matrix.js";
import type { Sample } from "../htest/types.js";
import { type DataUsageResult } from "../internal/dataUsage.js";
import { type LevelsOption } from "../internal/levels.js";
import type { WeightitEstimand, WeightitMethod, WeightitResult } from "./weightit.js";
/** The variance of the models weighted by {@link weightit}: `"asympt"` takes the estimation of the weights into account
 * (M-estimation), `"HC0"` takes the weights as fixed.
 * @category Causal inference
 */
export type WeightitVcovType = "asympt" | "HC0";
/** Options of {@link lmWeightit}, and those common to {@link glmWeightit} and {@link coxphWeightit}.
 * @category Causal inference
 */
export interface LmWeightitOptions {
    /** The result of `weightit()` for the same units, in the same order as the rows of `x`. */
    weightit: WeightitResult;
    /** The variance (R's `vcov`): `"asympt"` (default) takes the estimation of the weights into account, `"HC0"` takes
     * them as fixed. `"asympt"` is an error for trimmed weights and those it is not available for (R's default changes to
     * `"HC0"` there). */
    vcov?: WeightitVcovType;
    /** Confidence level of `lower` and `upper` (default 0.95). */
    confLevel?: number;
    /** Units with a missing value in the outcome model: `"omit"` (default) leaves them out of that model, their part in the
     * estimation of the weights being kept in the variance; `"fail"` is an error (as R, whatever its `na.action`). */
    naAction?: "omit" | "fail";
}
/** Options of {@link glmWeightit}.
 * @category Causal inference
 */
export interface GlmWeightitOptions extends LmWeightitOptions {
    /** The family with its default link (default `"gaussian"`): `"gaussian"` (identity: differences of means),
     * `"binomial"` (logit: log odds ratios) or `"quasipoisson"` (log: log ratios of means or risks). */
    family?: "gaussian" | "binomial" | "quasipoisson";
    /** The values of a binomial response in order, `{ y: [<failure value>, <success value>] }`, as {@link glm}'s. */
    levels?: LevelsOption;
}
/** Options of {@link coxphWeightit}.
 * @category Causal inference
 */
export interface CoxphWeightitOptions extends LmWeightitOptions {
    /** The treatment of tied event times: `"breslow"` (default, as R's `coxph_weightit()`, which has no other) or
     * `"efron"` (the default of {@link coxph}). */
    ties?: "breslow" | "efron";
    /** The values of the event indicator in order, `{ status: [<censored value>, <event value>] }`, as {@link coxph}'s. */
    levels?: LevelsOption;
}
/** Result of {@link lmWeightit} and {@link glmWeightit}.
 * @category Causal inference
 */
export interface WeightitModelResult extends DataUsageResult {
    /** The names of the coefficients: `"(Intercept)"` (not in a Cox model), `"x1"`, `"x2"`, ... */
    names: string[];
    /** The coefficients on the scale of the link (log odds ratios, log ratios, log hazard ratios); NaN for a column aliased
     * with earlier ones. */
    coefficients: number[];
    /** The variance matrix of the coefficients (array of rows). */
    vcov: number[][];
    /** The standard errors. */
    se: number[];
    /** z statistics, coefficient / standard error. */
    zValue: number[];
    /** Two-sided p-values from the normal distribution. */
    pValue: number[];
    /** Lower confidence limits of the coefficients (on their scale: take `exp` for a ratio). */
    lower: number[];
    /** Upper confidence limits of the coefficients. */
    upper: number[];
    /** The confidence level of `lower` and `upper`. */
    confLevel: number;
    /** The variance used. */
    vcovType: WeightitVcovType;
    /** The method of the weights. */
    method: Exclude<WeightitMethod, "ps">;
    /** The estimand of the weights. */
    estimand: WeightitEstimand;
    /** The number of units in the outcome model. */
    n: number;
    /** Whether the outcome model converged. */
    converged: boolean;
    /** Warnings of the outcome model, each once. */
    warnings: string[];
}
/** Result of {@link coxphWeightit}.
 * @category Causal inference
 */
export interface CoxphWeightitResult extends WeightitModelResult {
    /** The number of events in the outcome model. */
    nevent: number;
}
/**
 * A linear model of the outcome weighted by the weights of {@link weightit}, with a variance that takes into account that
 * the weights were estimated. Equivalent to `WeightIt::lm_weightit()` in R. The call followed is
 * `lm_weightit(y ~ x, data, weightit = w, vcov)` and its `summary(, ci = TRUE)`.
 *
 * With the treatment as the only column of `x`, its coefficient is the weighted difference of means. `vcov: "asympt"`
 * is the sandwich variance of the equations of the weights and of the outcome model stacked (Stefanski & Boos 2002;
 * Lunceford & Davidian 2004), for every method and estimand of {@link weightit} with the logit link; it is usually, not
 * always, smaller than `"HC0"`, which takes the weights as fixed. The tests and intervals use the normal distribution.
 *
 * Units with a missing outcome or a missing value of `x` are left out of the outcome model but keep their part in the
 * estimation of the weights, which must have been estimated with them (R stops). Not covered, and errors with
 * `"asympt"`: trimmed or otherwise changed weights, other links, an estimation of the weights that did not converge or
 * separates the groups.
 * @category Causal inference
 * @example
 * ```ts
 * const tr = [1, 0, 1, 0, 0, 1, 0, 0, 1, 0];
 * const age = [52, 40, 61, 58, 33, 47, 50, 45, 39, 44];
 * const y = [128, 131, 135, 142, 120, 126, 137, 130, 119, 133];
 * const w = weightit(tr, { age }, { estimand: "ATE" });
 * const fit = lmWeightit(tr, y, { weightit: w });
 * // the weighted difference of means and its standard error
 * fit.coefficients[1]; // -8.473171019809786
 * fit.se[1]; // 1.126037513132214
 * ```
 * @param x The treatment, or a matrix with one row per unit: the treatment and other columns (0/1 for a factor).
 * @param y The outcome, one value per unit, in the order of the weights.
 * @param options See {@link LmWeightitOptions}: the weights and the variance.
 */
export declare function lmWeightit(x: MatrixInput | Sample, y: Sample, options: LmWeightitOptions): WeightitModelResult;
/**
 * A generalised linear model of the outcome weighted by the weights of {@link weightit}, with a variance that takes into
 * account that the weights were estimated. Equivalent to `WeightIt::glm_weightit()` in R. The call followed is
 * `glm_weightit(y ~ x, data, family, weightit = w, vcov)` and its `summary(, ci = TRUE)`.
 *
 * As {@link lmWeightit}, for the families gaussian, binomial (log odds ratios) and quasipoisson (log ratios of means; for
 * a 0/1 outcome log risk ratios) with their default links. The coefficients and limits are on the scale of the link:
 * take `exp` for the ratios.
 * @category Causal inference
 * @example
 * ```ts
 * const tr = [1, 0, 1, 0, 0, 1, 0, 0, 1, 0];
 * const age = [52, 40, 61, 58, 33, 47, 50, 45, 39, 44];
 * const y = [1, 0, 1, 1, 0, 0, 1, 0, 0, 1];
 * const w = weightit(tr, { age }, { estimand: "ATT" });
 * const fit = glmWeightit(tr, y, { weightit: w, family: "binomial" });
 * Math.exp(fit.coefficients[1]); // 0.4182164565572787 (the weighted odds ratio)
 * ```
 * @param x The treatment, or a matrix with one row per unit: the treatment and other columns (0/1 for a factor).
 * @param y The outcome, one value per unit, in the order of the weights (with `levels.y`, binomial, any two labels).
 * @param options See {@link GlmWeightitOptions}: the weights, the family and the variance.
 */
export declare function glmWeightit(x: MatrixInput | Sample, y: Sample | readonly (number | string | boolean | null)[], options: GlmWeightitOptions): WeightitModelResult;
/**
 * A Cox proportional hazards model weighted by the weights of {@link weightit}, with a variance that takes into account
 * that the weights were estimated. Equivalent to `WeightIt::coxph_weightit()` in R. The call followed is
 * `coxph_weightit(Surv(time, status) ~ x, data, weightit = w, vcov)` and its `summary(, ci = TRUE)`.
 *
 * As {@link lmWeightit}, with the units' contributions to the score of the Cox model of Lin & Wei (1989); `vcov: "HC0"`
 * is the robust variance of {@link coxph}. With `"asympt"` the standard errors are those of WeightIt 2.2.0 and later;
 * those of WeightIt 2.1.0 differ by about 1 %, an error that 2.2.0 corrected. The coefficients, `lower` and `upper` are
 * log hazard ratios (unlike the limits of {@link coxph}): take `exp` for the hazard ratios.
 * @category Causal inference
 * @example
 * ```ts
 * const tr = [1, 0, 1, 0, 0, 1, 0, 0, 1, 0];
 * const age = [52, 40, 61, 58, 33, 47, 50, 45, 39, 44];
 * const w = weightit(tr, { age }, { estimand: "ATE" });
 * const fit = coxphWeightit([5, 8, 12, 3, 9, 14, 6, 11, 7, 2], [1, 1, 0, 1, 0, 1, 1, 0, 1, 1], tr, { weightit: w });
 * Math.exp(fit.coefficients[0]); // 0.5830658120723307 (the weighted hazard ratio)
 * ```
 * @param time Follow-up times, one per unit, in the order of the weights.
 * @param status The event indicator: 0/1, 1/2 (2 = event) or booleans, as {@link coxph}'s.
 * @param x The treatment, or a matrix with one row per unit: the treatment and other columns (0/1 for a factor).
 * @param options See {@link CoxphWeightitOptions}: the weights, the treatment of ties and the variance.
 */
export declare function coxphWeightit(time: Sample, status: readonly (number | string | boolean | null)[], x: MatrixInput | Sample, options: CoxphWeightitOptions): CoxphWeightitResult;
