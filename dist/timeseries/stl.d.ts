/**
 * Options of {@link stl}.
 *
 * @category Time series
 */
export interface StlOptions {
    /** The seasonal period (R's frequency). */
    frequency: number;
    /** The seasonal loess span (odd, >= 7 recommended; below 1 is 1, as R) or "periodic". Required, as R. */
    sWindow: number | "periodic";
    /** The degree of the seasonal loess. Default 0 (and 0 with a periodic `sWindow`). */
    sDegree?: 0 | 1;
    /** The span of the trend loess (made odd; below 1 is 1, as R). Default: from the period and `sWindow`. */
    tWindow?: number;
    /** The degree of the trend loess. Default 1. */
    tDegree?: 0 | 1;
    /** The span of the low-pass loess (made odd; below 1 is 1, as R). Default: the period. */
    lWindow?: number;
    /** The degree of the low-pass loess. Default: `tDegree`. */
    lDegree?: 0 | 1;
    /** The step between the points where the seasonal loess is evaluated (the rest are interpolated; below 1 is 1, as R). Default: a tenth of `sWindow`, rounded up. */
    sJump?: number;
    /** The step of the trend loess (below 1 is 1, as R). Default: a tenth of its span, rounded up. */
    tJump?: number;
    /** The step of the low-pass loess (below 1 is 1, as R). Default: a tenth of its span, rounded up. */
    lJump?: number;
    /** Use robustness iterations. Default `false`. */
    robust?: boolean;
    /** The number of inner (loess) iterations (truncated; below 1 leaves the components 0, as R). Default 1 with `robust`, otherwise 2. */
    inner?: number;
    /** The number of outer (robustness) iterations (truncated; below 0 is 0, as R). Default 15 with `robust`, otherwise 0. */
    outer?: number;
}
/**
 * Result of {@link stl}.
 *
 * @category Time series
 */
export interface StlResult {
    /** The seasonal component. */
    seasonal: number[];
    /** The trend component. */
    trend: number[];
    /** The remainder: the series minus the seasonal and trend components. */
    remainder: number[];
    /** The robustness weights of the last pass (all 1 without robustness iterations). */
    weights: number[];
    /** The windows (s, t, l), degrees, jumps and iteration counts used. */
    win: [number, number, number];
    /** The degrees (s, t, l) used. */
    deg: [number, number, number];
    /** The jumps (s, t, l) used. */
    jump: [number, number, number];
    /** The number of inner iterations used. */
    inner: number;
    /** The number of outer iterations used. */
    outer: number;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * Seasonal-trend decomposition by loess (Cleveland et al. 1990). Equivalent to R's `stl()`. It differs in that the
 * robustness weights use the true median of |remainder| (R takes a wrong order statistic for some even-length series:
 * R bug 19370, see the documentation's departures from R).
 *
 * @param x Numeric seasonal time series to decompose.
 * @param options See {@link StlOptions}.
 * @category Time series
 */
export declare function stl(x: readonly number[], options: StlOptions): StlResult;
/**
 * Options for {@link supsmu}.
 *
 * @category Smoothing
 */
export interface SupsmuOptions {
    /** `"cv"` (default): the span chosen at each point by cross-validation; or a fixed span in [0, 1]. */
    span?: number | "cv";
    /** Bass enhancement in [0, 10]: larger values give smoother curves (with span "cv"). Default `0`. */
    bass?: number;
    /** Weights of the observations. Default: equal. */
    wt?: readonly number[];
    /** x is periodic with period 1 (x must lie in [0, 1]). Default `false`. */
    periodic?: boolean;
}
/**
 * Friedman's super smoother (running lines with a cross-validated variable span). Equivalent to R's `supsmu()`.
 * Observations with a missing or infinite value are left out with R's warning. The
 * result has the unique x; tied x are ordered by y (as R) and their fits averaged. With tied x and the span `"cv"` the
 * result differs from R's (R's cross-validation with ties was not found): give a fixed span for such data.
 *
 * @example
 * ```ts
 * supsmu([1, 2, 3, 4, 5, 6, 7, 8], [1, 3, 2, 5, 4, 6, 7, 6], { span: 0.5 }).y;
 * ```
 *
 * @throws RangeError for a span outside [0, 1], weights of the wrong length, or periodic x outside [0, 1].
 * @param x Numeric predictor or time values.
 * @param y Numeric response values corresponding to `x`.
 * @param options See {@link SupsmuOptions}; controls the smoothing span and periodicity.
 * @category Smoothing
 */
export declare function supsmu(x: readonly number[], y: readonly number[], options?: SupsmuOptions): {
    /** The unique x values, sorted. */
    x: number[];
    /** The smoothed values at them. */
    y: number[];
};
/**
 * Result of {@link mstl}.
 *
 * @category Time series
 */
export interface MstlResult {
    /** The series (missing values kept). */
    data: number[];
    /** The trend component. */
    trend: number[];
    /** The seasonal component (absent for a non-seasonal series). */
    seasonal?: number[];
    /** The remainder: the series minus the trend and seasonal components (NaN where the series is missing). */
    remainder: number[];
    /** The seasonal period used (1 by default). */
    frequency: number;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/** Options of {@link mstl}. */
interface MstlOptions {
    /** Seasonal period. Default 1 (no seasonal component). */
    frequency?: number;
    /** Seasonal LOESS window, or "periodic" for a fixed seasonal pattern. */
    sWindow?: number | "periodic";
    /** Use robust STL fitting. Default false. */
    robust?: boolean;
}
/** Options of {@link nsdiffs}. */
interface NsdiffsOptions {
    /** Seasonal period; required and must exceed 1 for seasonal differencing. */
    frequency: number;
    /** Seasonal differencing test: seasonal strength (default "seas") or OCSB. */
    test?: "seas" | "ocsb";
    /** Maximum number of seasonal differences. Default 1. */
    maxD?: number;
}
/** Options of {@link ocsbTest}. */
interface OcsbTestOptions {
    /** Seasonal period; required and must exceed 1. */
    frequency: number;
    /** Maximum autoregressive lag considered. Default 0. */
    maxlag?: number;
    /** Lag selection: fixed (default), AIC, BIC or AICc.
   */
    lagMethod?: "fixed" | "AIC" | "BIC" | "AICc";
}
/**
 * forecast's `mstl()` for one seasonal period: stl(x, s.window = 11); for a non-seasonal series the trend is
 * supsmu(1:n, x).
 * Equivalent to `forecast::mstl()` in R. As forecast, a seasonal series of at most two periods is an error ("series is not
 * periodic or has less than two periods"), as are a frequency of 0 or below and fewer than two observed values with
 * missing ones.
 *
 * @param x Numeric time series to decompose.
 * @param options See {@link MstlOptions}.
 * @category Time series
 */
export declare function mstl(x: readonly number[], options?: MstlOptions): MstlResult;
/**
 * {@link mstl} without its checks of short series (the trend alone for at most two periods), for the functions that
 * decompose series of any length.
 *
 * @internal
 */
export declare function mstlFit(x: readonly number[], options?: {
    frequency?: number;
    sWindow?: number | "periodic";
    robust?: boolean;
}): MstlResult;
/**
 * The seasonally adjusted series of an mstl / stl decomposition (data - seasonal). Equivalent to `forecast::seasadj()` in R.
 *
 * @param dec Seasonal decomposition returned by {@link mstl} or {@link stl}.
 * @category Time series
 */
export declare function seasadj(dec: MstlResult): number[];
/**
 * The number of seasonal differences: 1 when the seasonal strength of mstl, max(0, 1 - var(remainder) /
 * var(seasonal + remainder)), exceeds 0.64 (test "seas"), or by the OCSB test. Equivalent to `forecast::nsdiffs()` in R.
 * As forecast, a constant series (without missing values; constant within all.equal's tolerance 1.5e-8 relative to
 * the first value; R's comparison is absolute below that, so R gives 0 for any series near 1e-305) gives 0, a frequency of 1 is an error ("`x` must be a seasonal time series."), a frequency
 * below 1 gives 0 with forecast's warning, and one of 0 or below is an error. A test that fails (a series too short
 * for it, an internal missing value for "ocsb") ends the differencing with forecast's warning "The chosen seasonal unit
 * root test encountered an error when testing for the first difference. ..." (1.48.0).
 *
 * @param x Numeric seasonal time series.
 * @param options See {@link NsdiffsOptions}.
 * @category Time series
 */
export declare function nsdiffs(x: readonly number[], options: NsdiffsOptions): number;
/**
 * The 5% critical value of the OCSB test for period m. As forecast's `ocsb.test`, a smooth function of log m,
 * d - exp(a + b log m + c log^2 m), which tends to d = -1.652202 for large m (R's own values at m = 2..400, 500, 730,
 * 1000 and 8766); a non-integer m is rounded half to even first. Not an R function.
 *
 * @param m Seasonal period for which the 5% OCSB critical value is required.
 * @category Time series
 */
export declare function ocsbCritical(m: number): number;
/**
 * The Osborn-Chui-Smith-Birchenhall test for a seasonal unit root: with w = Delta_m Delta_1 y and L lags, the AR(L)
 * coefficients a of w by least squares (no mean), then the regression of w_t on w_{t-1..L} and the two auxiliary
 * series filtered by a, (1 - a(B)) Delta_m y_{t-1} and (1 - a(B)) Delta_1 y_{t-m}, without a constant; the statistic
 * is the t value of the second (log 41, 80). Equivalent to `forecast::ocsb.test()` in R. A frequency of 1 or below is an error, as R. With `lagMethod` "fixed" (the
 * default) L = `maxlag` (R's default 0). With "AIC", "BIC" or "AICc" the lags 0..maxlag are compared on a common
 * sample (the rows of maxlag lags, the prefilter too) by the lm criterion with k = coefficients + 1 (AICc = AIC +
 * 2k(k + 1) / (n - k - 1), forecast's help), and the chosen L is used. **This departs from R:** forecast 9.0.2 compares
 * L = 1..maxlag that way but reports and uses one lag fewer than the chosen L (log 89-90, an off-by-one; the user's
 * decision 2026-11-27 is not to imitate it). A candidate with as many coefficients as rows has the criterion -Inf and is chosen (the first of them), as forecast 9.1.0, and its fit then stops with "Model did not reach a solution" (an error here too); a candidate with more coefficients than rows is left out; any other perfect fit is skipped. With fewer than m + maxlag + 3 values no lag can be compared and an error is raised (R's, from inside ts(), at m + maxlag + 2).
 *
 * @param x Numeric seasonal time series tested for a seasonal unit root.
 * @param options See {@link OcsbTestOptions}.
 * @category Time series
 */
export declare function ocsbTest(x: readonly number[], options: OcsbTestOptions): {
    /** The test statistic. */
    statistic: number;
    /** The critical value for the period. */
    critical: number;
    /** The number of lags used. */
    lagOrder: number;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
};
export {};
