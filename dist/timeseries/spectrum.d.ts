import { type Kernel } from "./kernel.js";
import { type SpecArResult } from "./forecastUtils.js";
/**
 * The split cosine bell taper: the first and last floor(n p) values multiplied by 0.5 (1 - cos(pi (2i - 1) / (2m))),
 * i = 1..m. Equivalent to R's `spec.taper()`.
 *
 * @example
 * ```ts
 * specTaper([1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 0.2); // [0.14645, 0.85355, 1, 1, 1, 1, 1, 1, 0.85355, 0.14645]
 * ```
 *
 * @throws RangeError when p is not between 0 and 0.5.
 * @param x Numeric time series to taper.
 * @param p Proportion of observations tapered at each end (default 0.1).
 * @category Time series
 */
export declare function specTaper(x: readonly number[], p?: number): number[];
/**
 * What to do with missing values in {@link specPgram}: R's na.fail (an error), na.omit (drop them at the ends; an
 * internal one is an error), na.pass (every value NaN) or na.contiguous (the longest stretch without them).
 *
 * @category Time series
 */
export type SpecNaAction = "fail" | "omit" | "pass" | "contiguous";
/**
 * Options for {@link specPgram}.
 *
 * @category Time series
 */
export interface SpecPgramOptions {
    /** The widths of modified Daniell smoothers (odd integers; `spans %/% 2` is the m of each). Wins over `kernel`. */
    spans?: number | readonly number[];
    /** A smoothing kernel. Default: none (the raw periodogram). */
    kernel?: Kernel;
    /** The proportion tapered at each end (0 to 0.5). Default `0.1`. */
    taper?: number;
    /** The proportion of the length added as zeros. Default `0`. */
    pad?: number;
    /** Pad further to a highly composite length (nextn). Default `true`. */
    fast?: boolean;
    /** Subtract the mean (when not detrending). Default `false`. */
    demean?: boolean;
    /** Remove a linear trend. Default `true`. */
    detrend?: boolean;
    /** The number of observations per unit of time. Default `1`. */
    frequency?: number;
    /** Missing values (with {@link spectrum}'s method "ar", applied to the series before the fit, as R's spec.ar). Default `"fail"`. */
    naAction?: SpecNaAction;
}
/**
 * Result of {@link specPgram} and {@link spectrum}.
 *
 * @category Time series
 */
export interface SpecResult {
    /** The frequencies (in cycles per unit of time). */
    freq: number[];
    /** The spectral density of each series (one array per series). */
    spec: number[][];
    /** The squared coherency of each pair (i, j), i < j, in the order (1, 2), (1, 3), (2, 3), (1, 4), ...; empty for one series. */
    coh: number[][];
    /** The phase of each pair, in the order of `coh`. */
    phase: number[][];
    /** The smoothing kernel, or null for the raw periodogram. */
    kernel: Kernel | null;
    /** The equivalent degrees of freedom. */
    df: number;
    /** The bandwidth. */
    bandwidth: number;
    /** The padded length N. */
    nUsed: number;
    /** The length of the series. */
    origN: number;
    /** "Raw Periodogram" or "Smoothed Periodogram". */
    method: string;
    /** The taper used. */
    taper: number;
    /** The padding used. */
    pad: number;
    /** Whether the series were detrended. */
    detrend: boolean;
    /** Whether the series were demeaned. */
    demean: boolean;
    /** R's warnings: always an empty array (spec.pgram gives none; experiments/check134-C2-misc.json, check134-C-ts.json). */
    warnings: string[];
}
/**
 * The (smoothed) periodogram of one series or of several (given as columns), with coherency and phase. Equivalent to
 * R's `spec.pgram()`. Only the numbers: nothing is drawn. Agrees with R to about 1e-14.
 *
 * @example
 * ```ts
 * const lh = [2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2.0, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9,
 *   1.8, 2.7, 3.0, 2.3, 2.0, 2.0, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1,
 *   3.4, 3.0, 2.9];
 * const s = specPgram(lh, { spans: [3, 3] });
 * [s.spec[0]![0], s.df, s.bandwidth]; // [0.19781, 6.5521, 0.021684]
 * ```
 *
 * @throws RangeError for a series of fewer than 2 values, columns of unequal length, missing values under "fail", a
 *   kernel longer than the padded series, or an invalid taper or spans.
 * @param x Numeric series, or a matrix given as an array of series (one array per column of observations).
 * @param options See {@link SpecPgramOptions}; controls tapering, padding, smoothing kernel, and spectral scaling.
 * @category Time series
 */
export declare function specPgram(x: readonly number[] | readonly (readonly number[])[], options?: SpecPgramOptions): SpecResult;
/**
 * Options for {@link spectrum}: those of {@link specPgram}, or with `method: "ar"` those of {@link specAr}.
 *
 * @category Time series
 */
export interface SpectrumOptions extends SpecPgramOptions {
    /** `"pgram"` (default) or `"ar"`. */
    method?: "pgram" | "ar";
    /** For `"ar"`: the number of frequencies. */
    nFreq?: number;
    /** For `"ar"`: the order (default: chosen by AIC). */
    order?: number;
    /** For `"ar"`: the fitting method. */
    arMethod?: "yule-walker" | "burg" | "ols" | "mle";
}
/**
 * The spectral density by the periodogram (spec.pgram) or by an autoregressive fit (spec.ar). Equivalent to R's
 * `spectrum()`.
 *
 * @example
 * ```ts
 * spectrum([1, 3, 2, 5, 4, 6, 5, 8], { method: "pgram", taper: 0 }).freq; // [0.125, 0.25, 0.375, 0.5]
 * ```
 *
 * @param x Numeric series, or a matrix given as an array of series (one array per column of observations).
 * @param options See {@link SpectrumOptions}; selects the spectral method and its options.
 * @category Time series
 */
export declare function spectrum(x: readonly number[] | readonly (readonly number[])[], options?: SpectrumOptions): SpecResult | SpecArResult;
/**
 * Options for {@link cpgram}.
 *
 * @category Time series
 */
export interface CpgramOptions {
    /** The proportion tapered at each end. Default `0.1`. */
    taper?: number;
    /** The number of observations per unit of time (positive, as R's ts()). Default `1`. */
    frequency?: number;
}
/**
 * The numbers of R's cumulative periodogram plot.
 *
 * @category Time series
 */
export interface CpgramResult {
    /** The frequencies plotted. */
    freq: number[];
    /** The cumulative share of the periodogram at each frequency. */
    cum: number[];
    /** The two lines of the 95% band, each [x0, y0, x1, y1]. */
    band: [number, number, number, number][];
    /** The half-width of the band. */
    crit: number;
}
/**
 * The cumulative periodogram of a series and the 95% Kolmogorov-Smirnov band of a white noise, as R's `cpgram()` draws
 * them (the numbers; nothing is drawn). Missing values are dropped, the series demeaned and tapered; the
 * periodogram at the Fourier frequencies 0..n %/% 2, the Nyquist frequency left out when n is even; the band 1.358 /
 * (sqrt(m) + 0.12 + 0.11 / sqrt(m)) for m the number of frequencies less 1. (R drops the last frequency when their count
 * is even: one frequency more or fewer for n = 0, 3 mod 4; 1.44.4.) Equivalent to R's `cpgram()`.
 *
 * @example
 * ```ts
 * cpgram([1, 3, 2, 5, 4, 6, 5, 8, 7, 9]).crit; // 0.62437
 * ```
 *
 * @throws RangeError for fewer than 4 values.
 * @param x Numeric time series for the cumulative periodogram.
 * @param options See {@link CpgramOptions}; controls tapering and frequency.
 * @category Time series
 */
export declare function cpgram(x: readonly number[], options?: CpgramOptions): CpgramResult;
