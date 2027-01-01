import { type RmaResult } from "./metaAnalysis.js";
import type { EmmprepObject } from "./emmGrid.js";
import type { RmaMvResult } from "../meta/rmaMv.js";
import type { RmaGlmmResult } from "../meta/rmaGlmm.js";
/** Options for {@link emmprep}.
 * @category Estimated marginal means
 */
export interface EmmprepOptions {
    /** The degrees of freedom (default: Infinity for z tests, the fit's for t tests: k - p, or the smallest of rma.mv's). */
    df?: number;
    /** sqrt(tau^2) for the prediction intervals and the bias adjustment (default: the fit's, when it has one tau^2). */
    sigma?: number;
    /** The effect-size measure, for the back-transformation (type "response"): ratios (RR, OR, IRR, PETO) exp, PLO the
     * inverse logit. Default: the fit's (rmaGlmm, or rma of an escalc result). */
    measure?: string;
}
/**
 * Prepares an {@link rma}, {@link rmaMv} or {@link rmaGlmm} fit with a formula of moderators for {@link emmeans} (and
 * the other functions of reference grids). Equivalent to `metafor::emmprep()` in R. It wraps emmeans' qdrg.
 *
 * @param fit A fit whose moderators were a one-sided formula with `data`.
 * @param options The df, sigma and the measure (for the back-transformation).
 * @returns An object to pass to emmeans.
 * @example
 * ```ts
 * const data = { yi: [-0.9, -1.6, -1.4, -1.4, -0.2, -0.8], vi: [0.3, 0.2, 0.4, 0.02, 0.05, 0.01], alloc: ["a", "b", "a", "b", "a", "b"] };
 * const f = rma(data.yi, data.vi, { mods: "~ alloc", data });
 * emmSummary(emmeans(emmprep(f), "alloc"));
 * ```
 * @category Estimated marginal means
 */
export declare function emmprep(fit: RmaResult | RmaMvResult | RmaGlmmResult, options?: EmmprepOptions): EmmprepObject;
