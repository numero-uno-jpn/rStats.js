import type { RmaResult } from "../models/metaAnalysis.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** Options for {@link ranktest}.
 * @category Meta-analysis
 */
export interface RanktestOptions {
    /** The sampling variances (or give `sei`). */
    vi?: readonly number[];
    /** The standard errors. */
    sei?: readonly number[];
}
/** Result of {@link ranktest}.
 * @category Meta-analysis
 */
export interface RanktestResult extends DataUsageResult {
    /** Kendall's tau between the standardized deviations and the variances. */
    tau: number;
    /** Its p-value (exact when there are no ties, else the normal approximation). */
    pval: number;
    /** Alias of `pval`: the same value. */
    pValue: number;
    /** Whether the p-value is exact. */
    exact: boolean;
    /** The warnings of the call (always empty here: the normal-approximation warning for ties is suppressed). */
    warnings: string[];
}
/**
 * The rank correlation test of funnel plot asymmetry of Begg and Mazumdar: Kendall's tau between the deviations of
 * the estimates from the equal-effects estimate, standardized by sqrt(v_i - 1 / sum(1/v)), and the variances.
 * Equivalent to `metafor::ranktest()` in R. It does not depend on a fitted model (a fit only gives its yi and vi).
 *
 * @param x The estimates, or an {@link rma} fit without moderators.
 * @param options The variances or standard errors (when x is a vector).
 * @returns Kendall's tau and its p-value.
 * @example
 * ```ts
 * ranktest([0.1, 0.4, -0.2, 0.5, 0.3], { vi: [0.01, 0.04, 0.02, 0.09, 0.05] }).tau;
 * ```
 * @category Meta-analysis
 */
export declare function ranktest(x: readonly number[] | RmaResult, options?: RanktestOptions): RanktestResult;
