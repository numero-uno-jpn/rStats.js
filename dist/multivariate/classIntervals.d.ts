/**
 * The styles of {@link classIntervals}
 *
 * @category Multivariate analysis
 */
export type ClassIntervalStyle = "fixed" | "sd" | "equal" | "pretty" | "quantile" | "kmeans" | "hclust" | "bclust" | "fisher" | "jenks" | "dpih" | "headtails" | "maximum" | "box";
/**
 * Options of {@link classIntervals}: classInt's arguments, and those it passes on to the style's method.
 *
 * @category Multivariate analysis
 */
export interface ClassIntervalsOptions {
    /** The style (classInt's `style`). Default "quantile" */
    style?: ClassIntervalStyle;
    /** Whether the intervals are closed on the left (the default, "[a, b)") or the right ("(a, b]"); jenks gives "right" */
    intervalClosure?: "left" | "right";
    /** The number of decimals of the data (classInt's `dataPrecision`): kept in the result, the breaks are not rounded */
    dataPrecision?: number | null;
    /** style "fixed": the breaks */
    fixedBreaks?: readonly number[];
    /** style "sd": the multiples of the standard deviation about the mean (classInt's `sd_m`); default from pretty() */
    sdM?: readonly number[];
    /** style "headtails": the largest share of the values in the head for another break. Default 0.4 */
    thr?: number;
    /** style "box": the multiple of the interquartile range for the fences (classInt's `iqr_mult`). Default 1.5 */
    iqrMult?: number;
    /** style "quantile": the type of the quantiles (1 to 9). Default 7 */
    type?: number;
    /** style "hclust": the linkage (hclust's `method`). Default "complete" */
    method?: string;
    /** style "kmeans": kmeans's `algorithm` */
    algorithm?: string;
    /** style "kmeans": kmeans's `iter.max` */
    iterMax?: number;
    /** style "kmeans": kmeans's `nstart` */
    nstart?: number;
    /** styles "kmeans" and "bclust": the number of copies of the values to jitter and cluster together. Default 3 */
    rtimes?: number;
    /**
     * Above this many distinct values, styles "fisher" and "jenks" work on a random sample (classInt's `largeN`). Default 3000
     */
    largeN?: number;
    /** The share of the distinct values in that sample (classInt's `samp_prop`). Default 0.1 */
    sampProp?: number;
    /** false: no sampling (and no warning) for large inputs (classInt's `warnLargeN`). Default true */
    warnLargeN?: boolean;
    /** false: no warnings when n reaches the number of distinct values (classInt's `warnSmallN`). Default true */
    warnSmallN?: boolean;
    /** style "dpih": the levels of the plug-in (KernSmooth's `level`, 0 to 5). Default 2 */
    level?: number;
    /** style "dpih": the scale estimate (KernSmooth's `scalest`). Default "minim" (the smaller of the two) */
    scalest?: "minim" | "stdev" | "iqr";
    /** style "dpih": the number of points of the binning grid (KernSmooth's `gridsize`). Default 401 */
    gridsize?: number;
    /** style "dpih": the range of the grid, and the first break (KernSmooth's `range.x`). Default the range of the values */
    rangeX?: readonly [number, number];
    /** style "dpih": leave out values outside rangeX (true, the default) or count them at its ends */
    truncate?: boolean;
    /** style "bclust": the number of bootstrap samples (e1071's `iter.base`). Default 10 */
    iterBase?: number;
    /** style "bclust": the number of k-means centers in each sample (e1071's `base.centers`). Default 20 */
    baseCenters?: number;
    /** style "bclust": the linkage of the tree of the centers (e1071's `hclust.method`). Default "average" */
    hclustMethod?: string;
}
/**
 * The class intervals of a variable (classInt's `classIntervals` object).
 *
 * @category Multivariate analysis
 */
export interface ClassIntervalsResult {
    /** The values (missing values dropped) */
    readonly var: readonly number[];
    /** The breaks, increasing */
    readonly brks: readonly number[];
    /** The style used (classInt's `style`) */
    readonly style: ClassIntervalStyle;
    /** The number of distinct values */
    readonly nobs: number;
    /** Whether the intervals are closed on the left ("[a, b)") or the right ("(a, b]"); jenks gives "right" */
    readonly intervalClosure: "left" | "right";
    /** The number of decimals of the data given (classInt's `dataPrecision`), or null; the breaks are not rounded */
    readonly dataPrecision: number | null;
    /** style "sd": the mean and standard deviation */
    readonly parameters?: {
        readonly mean: number;
        readonly sd: number;
    };
    /** R's warnings. */
    readonly warnings: readonly string[];
}
/**
 * Class intervals of a numeric variable, as for a choropleth map: the breaks of n classes by one of classInt's 14
 * styles. The styles are "equal" (equal widths), "quantile" (equal counts), "pretty" (round numbers), "sd" (multiples of the standard
 * deviation about the mean), "fixed" (`fixedBreaks`), "maximum" (at the n - 1 largest gaps and,
 * as classInt, at every gap equal to the last of them: more than n classes on whole numbers), "headtails" (repeated means of
 * the head, for heavy tails), "box" (the quartiles and the box plot's fences), "fisher" and "jenks" (the natural
 * breaks: the partition with the least within sum of squares), "kmeans" and "hclust" (the clusters of {@link kmeans}
 * and {@link hclust}), "dpih" (the bin width of KernSmooth's dpih) and "bclust" (e1071's bagged clustering).
 * Missing values are dropped with a warning; n defaults to Sturges' number of classes. Equivalent to
 * `classInt::classIntervals()` in R.
 *
 * @param x - the values
 * @param n - the number of classes (default: Sturges' rule); styles "fixed", "headtails" and "box" do not use it
 * @param options - classing method and method-specific settings, such as fixed breakpoints
 * @category Multivariate analysis
 * @example
 * ```ts
 * const v = [1, 2, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144];
 * classIntervals(v, 4, { style: "quantile" }).brks;   // [1, 2.75, 10.5, 39.25, 144]
 * classIntervals(v, 4, { style: "fisher" }).brks;     // [1, 27.5, 72, 116.5, 144]
 * classIntervals(v, 4, { style: "jenks" }).brks;      // [1, 21, 55, 89, 144]
 * ```
 */
export declare function classIntervals(x: readonly (number | null)[], n?: number, options?: ClassIntervalsOptions): ClassIntervalsResult;
