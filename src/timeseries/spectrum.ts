// Spectral estimation: R's spec.taper, spec.pgram, spectrum and the numbers cpgram draws (stats).
//
// Written for rStats.js from R's help pages, Bloomfield (1976) and Venables and Ripley (2002), and the output of R's
// functions on designed inputs (experiments/ts132-log.md, sections 3 and 5; Decisions 7 to 9 of
// oracle/ts132-behaviour.md). The periodogram: the series detrended (the residuals of the regression on 1 and t) or
// demeaned, tapered by a split cosine bell, padded with zeros to N = N0 + floor(N0 pad) (then to nextn(N) when fast),
// I_ij(k) = f_i(k) conj(f_j(k)) / (N0 frequency u2) with u2 = 1 - (5/8) 2 taper; the value at frequency 0 replaced by
// the mean of those at 1 and N - 1; smoothed circularly over all N frequencies by the kernel (spans: the modified
// Daniell kernels of spans %/% 2); df = dfKernel / (u4 / u2^2) N0 / N with u4 = 1 - (93/128) 2 taper, bandwidth =
// bandwidthKernel frequency / N; coherency |I_ij|^2 / (I_ii I_jj) and phase Arg I_ij. Unlike R, each series is scaled by
// a power of two first (R overflows to Inf from about 1e160), a series of one value is a clear error, and the NA policy
// is an option.
import { fft, nextn } from "./fft.js";
import { bandwidthKernel, dfKernel, kernapply, kernel, type Kernel } from "./kernel.js";
import { specAr, type SpecArResult } from "./forecastUtils.js";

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
 * @category Time series
 */
export function specTaper(x: readonly number[], p = 0.1): number[] {
  if (!(p >= 0 && p <= 0.5)) throw new RangeError("'p' must be between 0 and 0.5");
  const n = x.length;
  const m = Math.floor(n * p);
  const out = Array.from(x);
  for (let i = 1; i <= m; i++) {
    const w = 0.5 * (1 - Math.cos((Math.PI * (2 * i - 1)) / (2 * m)));
    out[i - 1]! *= w;
    out[n - i]! *= w;
  }
  return out;
}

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
  /** Missing values. Default `"fail"`. */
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
}

/** The rows to keep under the NA policy (columns of equal length) */
function naRows(cols: readonly (readonly number[])[], action: SpecNaAction): [number, number] | "pass" {
  const n = cols[0]!.length;
  const bad = Array.from({ length: n }, (_, t) => cols.some((c) => Number.isNaN(c[t])));
  if (!bad.some(Boolean)) return [0, n];
  if (action === "fail") throw new RangeError("missing values in object");
  if (action === "pass") return "pass";
  if (action === "omit") {
    let a = 0, b = n;
    while (a < n && bad[a]) a++;
    while (b > a && bad[b - 1]) b--;
    for (let t = a; t < b; t++) if (bad[t]) throw new RangeError("time series contains internal NAs");
    return [a, b];
  }
  let best: [number, number] = [0, 0];
  for (let t = 0; t < n;) {
    if (bad[t]) { t++; continue; }
    let e = t;
    while (e < n && !bad[e]) e++;
    if (e - t > best[1] - best[0]) best = [t, e];
    t = e;
  }
  if (best[1] - best[0] === 0) throw new RangeError("all times contain an NA");
  return best;
}

/**
 * The (smoothed) periodogram of one series or of several (given as columns), with coherency and phase. Equivalent to
 * R's `spec.pgram()` (the numbers; nothing is drawn). Agrees with R to about 1e-14.
 *
 * @example
 * ```ts
 * const lh = [2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2.0, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9,
 *   1.8, 2.7, 3.0, 2.3, 2.0, 2.0, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1,
 *   3.4, 3.0, 2.9];
 * const s = specPgram(lh, { spans: [3, 3] });
 * [s.spec[0]![0], s.df, s.bandwidth]; // [0.19781, 7.7239, 0.023325]
 * ```
 *
 * @throws RangeError for a series of fewer than 2 values, columns of unequal length, missing values under "fail", a
 *   kernel longer than the padded series, or an invalid taper or spans.
 * @category Time series
 */
export function specPgram(x: readonly number[] | readonly (readonly number[])[], options: SpecPgramOptions = {}): SpecResult {
  let cols = (x.length > 0 && Array.isArray(x[0]) ? (x as readonly (readonly number[])[]) : [x as readonly number[]]).map((c) => Array.from(c));
  if (cols.some((c) => c.length !== cols[0]!.length)) throw new RangeError("the series must have the same length");
  if (cols[0]!.length === 0) throw new RangeError("'ts' object must have one or more observations");
  const taper = options.taper ?? 0.1, pad0 = options.pad ?? 0, fast = options.fast ?? true;
  const detrend = options.detrend ?? true, demean = options.demean ?? false, frequency = options.frequency ?? 1;
  if (!(taper >= 0 && taper <= 0.5)) throw new RangeError("'p' must be between 0 and 0.5");
  if (!(frequency > 0)) throw new RangeError("'frequency' must be positive");
  const rows = naRows(cols, options.naAction ?? "fail");
  let passNa = false;
  if (rows === "pass") passNa = true;
  else cols = cols.map((c) => c.slice(rows[0], rows[1]));
  const N0 = cols[0]!.length;
  if (N0 < 2) throw new RangeError("spec.pgram needs at least 2 observations");
  // the kernel
  let k: Kernel | null = options.kernel ?? null;
  if (options.spans !== undefined) {
    const sp = typeof options.spans === "number" ? [options.spans] : Array.from(options.spans);
    k = kernel("modified.daniell", { m: sp.map((s) => Math.floor(s / 2)) });
  }
  const ns = cols.length;
  // detrend or demean, then taper; each series scaled by a power of two (undone at the end)
  const scales: number[] = [];
  cols = cols.map((c) => {
    let v = c;
    if (detrend) {
      const tm = (N0 + 1) / 2, xm = v.reduce((a, b) => a + b, 0) / N0;
      let sxy = 0, sxx = 0;
      v.forEach((y, t) => { sxy += (t + 1 - tm) * (y - xm); sxx += (t + 1 - tm) ** 2; });
      const b = sxy / sxx;
      v = v.map((y, t) => y - xm - b * (t + 1 - tm));
    } else if (demean) {
      const xm = v.reduce((a, b) => a + b, 0) / N0;
      v = v.map((y) => y - xm);
    }
    v = specTaper(v, taper);
    const big = Math.max(...v.map((y) => Math.abs(y)).filter(Number.isFinite), 0);
    const e = big > 0 ? Math.round(Math.log2(big)) : 0;
    scales.push(2 ** e);
    return v.map((y) => y / 2 ** e);
  });
  const u2 = 1 - (5 / 8) * taper * 2, u4 = 1 - (93 / 128) * taper * 2;
  let N = N0 + Math.max(0, Math.floor(N0 * pad0));
  if (fast) N = nextn(N);
  const F = cols.map((c) => fft([...c, ...new Array<number>(N - N0).fill(0)]));
  const norm = N0 * frequency * u2;
  // the cross periodogram of (i, j), smoothed
  const P = (i: number, j: number): [number[], number[]] => {
    const fi = F[i]!, fj = F[j]!;
    const re = fi.re.map((a, t) => (a * fj.re[t]! + fi.im[t]! * fj.im[t]!) / norm);
    const im = fi.re.map((a, t) => (fi.im[t]! * fj.re[t]! - a * fj.im[t]!) / norm);
    re[0] = (re[1 % N]! + re[N - 1]!) / 2;
    im[0] = (im[1 % N]! + im[N - 1]!) / 2;
    if (k === null) return [re, im];
    return [kernapply(re, k, { circular: true }), kernapply(im, k, { circular: true })];
  };
  const nf = Math.floor(N / 2);
  const keep = (v: number[]): number[] => v.slice(1, nf + 1);
  const diag = cols.map((_, i) => keep(P(i, i)[0]));
  const coh: number[][] = [], phase: number[][] = [];
  for (let j = 1; j < ns; j++) {
    for (let i = 0; i < j; i++) {
      const [re, im] = P(i, j).map(keep) as [number[], number[]];
      coh.push(re.map((a, t) => (a * a + im[t]! * im[t]!) / (diag[i]![t]! * diag[j]![t]!)));
      phase.push(re.map((a, t) => Math.atan2(im[t]!, a)));
    }
  }
  const spec = diag.map((d, i) => d.map((v) => (passNa ? NaN : v * scales[i]! * scales[i]!)));
  return {
    freq: Array.from({ length: nf }, (_, t) => ((t + 1) * frequency) / N),
    spec,
    coh: passNa ? coh.map((c) => c.map(() => NaN)) : coh,
    phase: passNa ? phase.map((c) => c.map(() => NaN)) : phase,
    kernel: k,
    // the padding lowers the degrees of freedom by N0 / N (R's output: experiments/ts132-log.md 3, the correction)
    df: ((k === null ? 2 : dfKernel(k)) / (u4 / (u2 * u2))) * (N0 / N),
    bandwidth: ((k === null ? Math.sqrt(1 / 12) : bandwidthKernel(k)) * frequency) / N,
    nUsed: N,
    origN: N0,
    method: k === null ? "Raw Periodogram" : "Smoothed Periodogram",
    taper,
    pad: pad0,
    detrend,
    demean,
  };
}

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
 * @category Time series
 */
export function spectrum(x: readonly number[] | readonly (readonly number[])[], options: SpectrumOptions = {}): SpecResult | SpecArResult {
  const { method = "pgram", nFreq, order, arMethod, ...rest } = options;
  if (method === "ar") {
    if (x.length > 0 && Array.isArray(x[0])) throw new RangeError("'spec.ar' is not implemented for several series");
    return specAr(x as readonly number[], { ...(nFreq !== undefined ? { nFreq } : {}), ...(order !== undefined ? { order } : {}), ...(arMethod !== undefined ? { method: arMethod } : {}), ...(rest.frequency !== undefined ? { frequency: rest.frequency } : {}) });
  }
  if (method !== "pgram") throw new RangeError(`'method' should be one of "pgram", "ar"`);
  return specPgram(x, rest);
}

/**
 * Options for {@link cpgram}.
 *
 * @category Time series
 */
export interface CpgramOptions {
  /** The proportion tapered at each end. Default `0.1`. */
  taper?: number;
  /** The number of observations per unit of time. Default `1`. */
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
 * periodogram at frequencies 0..n %/% 2 (the last dropped when their count is even); the band 1.358 / (sqrt(m) + 0.12 +
 * 0.11 / sqrt(m)) for m the number of frequencies less 1. Equivalent to R's `cpgram()`.
 *
 * @example
 * ```ts
 * cpgram([1, 3, 2, 5, 4, 6, 5, 8, 7, 9]).crit; // 0.60713
 * ```
 *
 * @throws RangeError for fewer than 4 values.
 * @category Time series
 */
export function cpgram(x: readonly number[], options: CpgramOptions = {}): CpgramResult {
  const taper = options.taper ?? 0.1, frequency = options.frequency ?? 1;
  const v0 = x.filter((v) => !Number.isNaN(v));
  const n = v0.length;
  if (n < 4) throw new RangeError("cpgram needs at least 4 values");
  const xm = v0.reduce((a, b) => a + b, 0) / n;
  const v = specTaper(v0.map((t) => t - xm), taper);
  const f = fft(v);
  let npts = Math.floor(n / 2) + 1;
  const y = Array.from({ length: npts }, (_, j) => (j === 0 ? 0 : (f.re[j]! ** 2 + f.im[j]! ** 2) / n));
  if (npts % 2 === 0) npts--;
  const yk = y.slice(0, npts);
  const total = yk.reduce((a, b) => a + b, 0);
  let s = 0;
  const cum = yk.map((t) => (s += t) / total);
  const freq = Array.from({ length: npts }, (_, j) => (j * frequency) / n);
  const m = npts - 1;
  const crit = 1.358 / (Math.sqrt(m) + 0.12 + 0.11 / Math.sqrt(m));
  const xmax = frequency / 2;
  return { freq, cum, band: [[0, crit, xmax * (1 - crit), 1], [xmax * crit, 0, xmax, 1 - crit]], crit };
}
