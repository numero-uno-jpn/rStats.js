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
    /** The range of the covariate. Default: the data's range. */
    from?: number;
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
    x: number | string;
    category: string;
    prob: number;
    lower: number;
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
    layers: {
        curves: OrdinalProbRow[];
    };
    meta: {
        xLabel: string;
        yLabel: string;
        level: number;
    };
};
