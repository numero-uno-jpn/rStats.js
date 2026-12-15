import type { GroupLabel } from "../htest/groups.js";
import { type CoxphResult } from "./coxph.js";
/**
 * The kind of residual of {@link coxphResiduals}.
 *
 * @category Survival analysis
 */
export type CoxphResidualType = "score" | "dfbeta" | "dfbetas";
/**
 * Options of {@link coxphResiduals}.
 *
 * @category Survival analysis
 */
export interface CoxphResidualsOptions {
    /** The kind of residual (R's `type`): `"score"`, `"dfbeta"` or `"dfbetas"`. Required. */
    type: CoxphResidualType;
    /**
     * Multiply by the case weights (R's `weighted`). Default `false` for `"score"` and `true` for `"dfbeta"` and
     * `"dfbetas"`, as R.
     */
    weighted?: boolean;
    /**
     * Sum the rows over groups (R's `collapse`): `true` for the fit's clusters (its `cluster`, or the `id` of a
     * counting-process fit), or one label per row of the data (the fit's data rows, or only the rows used). The rows of
     * the result are then the groups, in sorted order of their labels (as R's).
     */
    collapse?: boolean | readonly GroupLabel[];
}
/**
 * The score, dfbeta or dfbetas residuals of a Cox fit. Equivalent to R's `residuals.coxph()`.
 * One row per observation used (in the order of the data; the rows of a formula fit are its `rows`) and one column
 * per coefficient: `"score"` each observation's contribution to the score vector at the estimates (with Efron's or
 * Breslow's handling of ties, within strata, on the (start, stop] risk sets of counting-process data); `"dfbeta"` the
 * approximate change in the coefficients when the observation is left out, the score residual times the case weight
 * times the model-based variance (`naiveVar` of a robust fit, else `var`); `"dfbetas"` the dfbeta residuals divided
 * by the model-based standard errors. An aliased (NaN) coefficient has a dfbeta of 0 and a dfbetas of NaN, as R.
 * With `collapse` the rows are summed over groups: summed over the fit's clusters, the dfbeta residuals give the robust
 * variance (`var` = their cross-product).
 *
 * @param fit A fit of {@link coxph} (matrix or formula form; not one with a frailty or tt() term).
 * @param options See {@link CoxphResidualsOptions}.
 * @returns The residuals, an array of rows.
 * @throws RangeError for an unknown type, a fit not made by coxph or with a frailty or tt() term, `collapse: true`
 * without clusters, and a collapsing vector of the wrong length.
 *
 * @example
 * ```ts
 * const fit = coxph([5, 3, 8, 1, 9, 4], [1, 1, 0, 1, 0, 1], [[1.2], [0.3], [-0.5], [2], [0.7], [0.1]]);
 * coxphResiduals(fit, { type: "dfbeta" })[0]; // [-0.18477]
 * ```
 *
 * @category Survival analysis
 */
export declare function coxphResiduals(fit: CoxphResult, options: CoxphResidualsOptions): number[][];
/** coxphResiduals without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function coxphResidualsRows(fit: CoxphResult, options: CoxphResidualsOptions): number[][];
