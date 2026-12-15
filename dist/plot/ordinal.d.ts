import { type ClmResult } from "../models/clm.js";
import { type ClmmResult } from "../models/clmm.js";
import { type PolrResult } from "../models/polr.js";
/**
 * Options for {@link ordinalProbData}.
 *
 * @category Plot data
 */
export interface OrdinalProbDataOptions {
    /** Values of the other variables (one each); omitted: the mean of a covariate, the first level of a factor. */
    at?: Record<string, number | string | boolean>;
    /** Number of points along a covariate. Default 101. */
    n?: number;
    /** The start of the range of the covariate. Default: the data's minimum. */
    from?: number;
    /** The end of the range of the covariate. Default: the data's maximum. */
    to?: number;
    /** `"prob"` (default): P(Y = j); `"cum.prob"`: P(Y ≤ j). */
    type?: "prob" | "cum.prob";
    /** clm fits: the confidence level of the bands (on the logit scale of each probability). Default 0.95. */
    level?: number;
}
/**
 * One row of the curves: the value of the variable, the category and its probability (with a band for clm).
 *
 * @category Plot data
 */
export interface OrdinalProbRow {
    [key: string]: number | string | boolean;
    /** The value of the variable: a number along a covariate, the level's name for a factor. */
    x: number | string;
    /** The response category's name. */
    category: string;
    /** The probability of the category (or the cumulative probability with `type: "cum.prob"`). */
    prob: number;
    /** The lower limit of the confidence band (NaN where there is none). */
    lower: number;
    /** The upper limit of the confidence band (NaN where there is none). */
    upper: number;
}
/**
 * Plot data for the probabilities of an ordinal model's categories along one variable: a covariate (curves, `n`
 * points) or a factor (one row per level and category), the other variables held at `at` (default the mean of a
 * covariate, the first level of a factor). clm fits get confidence bands (the intervals of {@link clmPredict}); clmm
 * fits the population probabilities (random effects 0) and polr fits the probabilities, without bands (NaN).
 * Not an R function.
 *
 * Layers: `curves` (`x`, `category`, `prob`, `lower`, `upper`). `meta.xLabel` is the variable; `meta.yLabel` is
 * "Probability" or "Cumulative probability".
 *
 * @param fit A fit of clm, clmm or polr.
 * @param variable The variable along which to draw.
 * @param options The other variables' values, the points, the range, the type and the level.
 * @returns The plot data.
 *
 * @example
 * ```ts
 * const d = { y: ["lo","lo","mid","lo","mid","mid","lo","mid","hi","mid","hi","hi","lo","mid","lo","mid","mid","hi","mid","hi","mid","hi","hi","hi"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], g: ["a","a","a","a","a","a","a","a","a","a","a","a","b","b","b","b","b","b","b","b","b","b","b","b"] };
 * const fit = clm("y ~ x + g", d, { levels: { y: ["lo", "mid", "hi"] } });
 * ordinalProbData(fit, "g").layers.curves.length; // 6 (2 levels × 3 categories)
 * ordinalProbData(fit, "x", { n: 5 }).layers.curves.length; // 15
 * ```
 *
 * @category Plot data
 */
export declare function ordinalProbData(fit: ClmResult | ClmmResult | PolrResult, variable: string, options?: OrdinalProbDataOptions): {
    /** The data layers to draw. */
    layers: {
        /** One row per value of the variable and category ({@link OrdinalProbRow}). */
        curves: OrdinalProbRow[];
    };
    /** Labels and settings of the curves. */
    meta: {
        /** The x axis label: the variable's name. */
        xLabel: string;
        /** The y axis label, which depends on `type`. */
        yLabel: string;
        /** The confidence level of the bands (used for clm fits only). */
        level: number;
    };
};
