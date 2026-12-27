import type { GroupLabel } from "../htest/groups.js";
import type { CoxphResult } from "./coxph.js";
/**
 * Options of {@link concordance}.
 *
 * @category Survival analysis
 */
export interface ConcordanceOptions {
    /**
     * `true` when a larger score means a shorter survival (a risk score, R's `reverse = TRUE`); the default `false` is
     * for a score that is larger for longer survival.
     */
    reverse?: boolean;
    /** Case weights (R's `weights`): a pair has the weight of the product of the two. Default 1. */
    weights?: readonly number[];
    /** Strata (R's `strata()`): only the pairs within a stratum count. */
    strata?: readonly GroupLabel[];
}
/**
 * Result of {@link concordance}.
 *
 * @category Survival analysis
 */
export interface ConcordanceResult {
    /** The concordance, (concordant + tiedX / 2) / (concordant + discordant + tiedX) */
    concordance: number;
    /** The sums of the pair weights (the counts of pairs without weights) */
    count: {
        concordant: number;
        discordant: number;
        tiedX: number;
        tiedY: number;
        tiedXY: number;
    };
    /** The variance of `concordance` (the infinitesimal jackknife, R's `var`) */
    var: number;
    /** The standard error, the square root of `var` */
    std: number;
    /** The number of observations used */
    n: number;
}
/**
 * The concordance of a survival time and a score, and of a Cox fit with its linear predictor. Equivalent to `survival::concordance()` in R.
 * The default time weights are used (`ymin`, `ymax`, `timewt` and `cvar` are not supported). For a fit of {@link coxph}
 * the linear predictor is a risk score (R reverses it) and the fit's weights and strata are used.
 * The work is O(n^2): about 10^8 pairs for 10^4 observations.
 *
 * @param time The survival times, or a fit of {@link coxph} (not a counting-process fit or one with a frailty or tt() term).
 * @param status The event indicators (1 an event; with a fit: not given).
 * @param x The score of each observation (not given for a fit).
 * @param options See {@link ConcordanceOptions}.
 * @returns The concordance, the counts, the variance and standard error.
 * @throws RangeError for arrays of different lengths, no comparable pair, or a fit that is unsupported.
 *
 * @example
 * ```ts
 * concordance([1, 2, 2, 3, 3, 4, 5, 6], [1, 1, 0, 1, 1, 0, 1, 1], [5, 3, 3, 4, 6, 2, 2, 1]).concordance; // 0.175
 * ```
 *
 * @category Survival analysis
 */
export declare function concordance(time: readonly number[], status: readonly (number | string | boolean | null)[], x: readonly number[], options?: ConcordanceOptions): ConcordanceResult;
/**
 * The concordance of a Cox fit with its linear predictor: `reverse` is `true` by default,
 * and the fit's weights and strata are used.
 *
 * @param fit A fit of {@link coxph}.
 * @param options See {@link ConcordanceOptions} (only `reverse` is used).
 */
export declare function concordance(fit: CoxphResult, options?: ConcordanceOptions): ConcordanceResult;
