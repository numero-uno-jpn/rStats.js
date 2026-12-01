// The discrete Fourier transform and its relatives: R's fft, mvfft, nextn and convolve (stats).
//
// Written for rStats.js from R's help pages and the output of R's functions (experiments/ts132-log.md, section 1;
// Decisions 1 to 4 of oracle/ts132-behaviour.md). The transform is y[h] = sum_k z[k] exp(-2 pi i k h / n) (the inverse
// with +, not divided by n), for any length: a mixed-radix decimation in time over the small prime factors (up to 31,
// each by a direct short transform), and Bluestein's chirp z-transform (through a power-of-two transform) for the rest
// of a length with a larger prime factor. Every twiddle angle is reduced exactly ((j k) mod n, and k^2 mod 2n for the
// chirp) and the multiples of a quarter and an eighth of a turn are exact, so the relative error stays about 1e-15 for
// every length. R's algorithm (Singleton's) is quadratic in a prime factor and its error grows to about 3e-13 there: the
// two agree to 1e-12 relative, R being the less accurate one for large primes.
import { fftInPlace } from "../internal/fft.js";

/**
 * A complex vector: the real and imaginary parts.
 *
 * @category Time series
 */
export interface ComplexVector {
  /** The real parts. */
  re: number[];
  /** The imaginary parts. */
  im: number[];
}

/**
 * Options for {@link fft} and {@link mvfft}.
 *
 * @category Time series
 */
export interface FftOptions {
  /** The unnormalised inverse transform (the sign +, not divided by the length). Default `false`. */
  inverse?: boolean;
}

/** cos and sin of 2 pi t / n for an integer t, reduced exactly; quarter and eighth turns exact */
function cis(t: number, n: number): [number, number] {
  const r = ((t % n) + n) % n;
  if (r === 0) return [1, 0];
  if (4 * r === n) return [0, 1];
  if (2 * r === n) return [-1, 0];
  if (4 * r === 3 * n) return [0, -1];
  if (8 * r === n || 8 * r === 3 * n || 8 * r === 5 * n || 8 * r === 7 * n) {
    const h = Math.SQRT1_2;
    const o = (8 * r) / n;
    return [o === 1 || o === 7 ? h : -h, o === 1 || o === 3 ? h : -h];
  }
  // the angle in the half turn nearest zero, for accuracy
  const a = r <= n / 2 ? (2 * Math.PI * r) / n : (-2 * Math.PI * (n - r)) / n;
  return [Math.cos(a), Math.sin(a)];
}

const SMALL = 31;

/** a b with an exact zero winning (so an infinite value times an exact zero twiddle part adds nothing, as R) */
const mul = (a: number, b: number): number => (a === 0 || b === 0 ? 0 : a * b);

/** The table cis(s t, n), t = 0..n-1, cached by (n, s) */
const tables = new Map<number, [Float64Array, Float64Array]>();
function twiddles(n: number, s: number): [Float64Array, Float64Array] {
  const key = s * n;
  let t = tables.get(key);
  if (t === undefined) {
    const c = new Float64Array(n), sn = new Float64Array(n);
    for (let k = 0; k < n; k++) [c[k], sn[k]] = cis(s * k, n);
    t = [c, sn];
    if (tables.size > 64) tables.clear();
    tables.set(key, t);
  }
  return t;
}

function smallestFactor(n: number): number {
  if (n % 2 === 0) return 2;
  for (let f = 3; f * f <= n; f += 2) if (n % f === 0) return f;
  return n;
}

/** The transform of (re, im) with the sign s (-1 forward, +1 inverse), for any length */
function transform(re: Float64Array, im: Float64Array, s: number): [Float64Array, Float64Array] {
  const n = re.length;
  if (n <= 1) return [re.slice(), im.slice()];
  const p = smallestFactor(n);
  if (p > SMALL) return bluestein(re, im, s);
  if (p === n) return direct(re, im, s);
  const m = n / p;
  // the p decimated subsequences x[j + p r], each transformed with length m
  const subs: [Float64Array, Float64Array][] = [];
  for (let j = 0; j < p; j++) {
    const sr = new Float64Array(m), si = new Float64Array(m);
    for (let r = 0; r < m; r++) { sr[r] = re[j + p * r]!; si[r] = im[j + p * r]!; }
    subs.push(transform(sr, si, s));
  }
  // X[k + m q] = sum_j W_p^{j q} (W_n^{j k} Y_j[k])
  const outR = new Float64Array(n), outI = new Float64Array(n);
  const [pc, ps] = twiddles(p, s), [nc, ns] = twiddles(n, s);
  const tr = new Float64Array(p), ti = new Float64Array(p);
  for (let k = 0; k < m; k++) {
    for (let j = 0; j < p; j++) {
      const [yr, yi] = [subs[j]![0][k]!, subs[j]![1][k]!];
      if (j === 0 || k === 0) { tr[j] = yr; ti[j] = yi; continue; }
      const c = nc[(j * k) % n]!, sn = ns[(j * k) % n]!;
      tr[j] = mul(yr, c) - mul(yi, sn);
      ti[j] = mul(yr, sn) + mul(yi, c);
    }
    for (let q = 0; q < p; q++) {
      let ar = 0, ai = 0;
      for (let j = 0; j < p; j++) {
        const c = pc[(j * q) % p]!, sn = ps[(j * q) % p]!;
        ar += mul(tr[j]!, c) - mul(ti[j]!, sn);
        ai += mul(tr[j]!, sn) + mul(ti[j]!, c);
      }
      outR[k + m * q] = ar;
      outI[k + m * q] = ai;
    }
  }
  return [outR, outI];
}

/** The direct transform of a short prime length */
function direct(re: Float64Array, im: Float64Array, s: number): [Float64Array, Float64Array] {
  const n = re.length;
  const [wc, ws] = twiddles(n, s);
  const outR = new Float64Array(n), outI = new Float64Array(n);
  for (let h = 0; h < n; h++) {
    let ar = 0, ai = 0;
    for (let k = 0; k < n; k++) {
      const c = wc[(k * h) % n]!, sn = ws[(k * h) % n]!;
      ar += mul(re[k]!, c) - mul(im[k]!, sn);
      ai += mul(re[k]!, sn) + mul(im[k]!, c);
    }
    outR[h] = ar;
    outI[h] = ai;
  }
  return [outR, outI];
}

/** Bluestein's chirp z-transform: X[h] = w_h sum_k (z_k w_k) conj(w_{h-k}), w_k = exp(s i pi k^2 / n) */
function bluestein(re: Float64Array, im: Float64Array, s: number): [Float64Array, Float64Array] {
  const n = re.length;
  let M = 1;
  while (M < 2 * n - 1) M *= 2;
  // the chirp: angle pi k^2 / n = 2 pi (k^2 mod 2n) / (2n)
  const wr = new Float64Array(n), wi = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const t = Number((BigInt(k) * BigInt(k)) % BigInt(2 * n));
    [wr[k], wi[k]] = cis(s * t, 2 * n);
  }
  const ar = new Array<number>(M).fill(0), ai = new Array<number>(M).fill(0);
  for (let k = 0; k < n; k++) {
    ar[k] = re[k]! * wr[k]! - im[k]! * wi[k]!;
    ai[k] = re[k]! * wi[k]! + im[k]! * wr[k]!;
  }
  // b_k = conj(w_k), symmetric about 0 (cyclic in M)
  const br = new Array<number>(M).fill(0), bi = new Array<number>(M).fill(0);
  br[0] = wr[0]!; bi[0] = -wi[0]!;
  for (let k = 1; k < n; k++) {
    br[k] = br[M - k] = wr[k]!;
    bi[k] = bi[M - k] = -wi[k]!;
  }
  fftInPlace(ar, ai, false);
  fftInPlace(br, bi, false);
  for (let k = 0; k < M; k++) {
    const r = ar[k]! * br[k]! - ai[k]! * bi[k]!, i = ar[k]! * bi[k]! + ai[k]! * br[k]!;
    ar[k] = r; ai[k] = i;
  }
  fftInPlace(ar, ai, true);
  const outR = new Float64Array(n), outI = new Float64Array(n);
  for (let h = 0; h < n; h++) {
    const cr = ar[h]! / M, ci = ai[h]! / M;
    outR[h] = cr * wr[h]! - ci * wi[h]!;
    outI[h] = cr * wi[h]! + ci * wr[h]!;
  }
  return [outR, outI];
}

const toComplex = (z: readonly number[] | ComplexVector): [Float64Array, Float64Array] => {
  if (Array.isArray(z)) return [Float64Array.from(z as readonly number[]), new Float64Array(z.length)];
  const c = z as ComplexVector;
  if (c.re.length !== c.im.length) throw new RangeError("the real and imaginary parts must have the same length");
  return [Float64Array.from(c.re), Float64Array.from(c.im)];
};

/**
 * The discrete Fourier transform y[h] = sum_k z[k] exp(-2 pi i k h / n) of a real or complex vector of any length (the
 * inverse with +, not divided by n). Equivalent to R's `fft()` (for a vector). Agrees with R to 1e-12 relative (R's
 * error for a length with a large prime factor is about 1e-13; rStats.js's stays about 1e-15). A missing value makes
 * every value NaN, as R.
 *
 * @example
 * ```ts
 * fft([1, 2, 3, 4]); // { re: [10, -2, -2, -2], im: [0, 2, 0, -2] }
 * fft(fft([1, 2, 3]), { inverse: true }).re; // [3, 6, 9]
 * ```
 *
 * @category Time series
 */
export function fft(z: readonly number[] | ComplexVector, options: FftOptions = {}): ComplexVector {
  const [re, im] = toComplex(z);
  const [r, i] = transform(re, im, options.inverse === true ? 1 : -1);
  return { re: Array.from(r), im: Array.from(i) };
}

/**
 * The transform of each column (given as arrays, real or complex). Equivalent to R's `mvfft()`.
 *
 * @example
 * ```ts
 * mvfft([[1, 4, 2], [8, 5, 7]]).map((c) => c.re[0]); // [7, 20]
 * ```
 *
 * @throws RangeError when the columns differ in length.
 * @category Time series
 */
export function mvfft(columns: readonly (readonly number[] | ComplexVector)[], options: FftOptions = {}): ComplexVector[] {
  const len = (c: readonly number[] | ComplexVector): number => (Array.isArray(c) ? c.length : (c as ComplexVector).re.length);
  if (columns.some((c) => len(c) !== len(columns[0]!))) throw new RangeError("the columns must have the same length");
  return columns.map((c) => fft(c, options));
}

/**
 * The smallest integer not less than n that is a product of powers of the factors. Equivalent to R's `nextn()`. Unlike R,
 * n must be a non-negative integer (R truncates 10.5 to 10 and returns 1 for negative n) and the factors integers of at
 * least 2, and the result is the true smallest product also for factors that are not coprime (R: nextn(91, c(2, 6)) is
 * 128, the smallest is 96). nextn(0) is 1, as R.
 *
 * @example
 * ```ts
 * nextn(7); // 8
 * nextn(91, [2, 6]); // 96
 * ```
 *
 * @throws RangeError for a negative or non-integer n, or invalid factors.
 * @category Time series
 */
export function nextn(n: number, factors: readonly number[] = [2, 3, 5]): number {
  if (!Number.isInteger(n) || n < 0) throw new RangeError("'n' must be a non-negative integer");
  if (factors.length === 0) throw new RangeError("no factors");
  if (factors.some((f) => !Number.isInteger(f) || f < 2)) throw new RangeError("invalid factors");
  const fs = [...new Set(factors)].sort((a, b) => b - a);
  const memo = new Map<number, boolean>();
  const isProduct = (m: number): boolean => {
    if (m === 1) return true;
    const known = memo.get(m);
    if (known !== undefined) return known;
    const r = fs.some((f) => m % f === 0 && isProduct(m / f));
    memo.set(m, r);
    return r;
  };
  for (let m = Math.max(n, 1); ; m++) if (isProduct(m)) return m;
}

/**
 * Options for {@link convolve}.
 *
 * @category Time series
 */
export interface ConvolveOptions {
  /** R's conj: `true` (default) correlates (the second sequence conjugated in the frequency domain), `false` convolves. */
  conj?: boolean;
  /** `"circular"` (default; equal lengths), `"open"` (length n + m - 1) or `"filter"` (the middle n - m + 1 values of open). */
  type?: "circular" | "open" | "filter";
}

/**
 * R's convolve: with the default conj, the correlation r[k] = sum_j x[(j + k) mod n] y[j] ("circular"), of the
 * zero-padded sequences ("open": x preceded by m - 1 zeros, y followed by n - 1), or its middle part ("filter", a
 * weighted running sum without reversing y). The usual convolution is `convolve(x, [...y].reverse(), { type: "open" })`
 * (or conj false for "circular"). Equivalent to R's `convolve()`. The sums are direct (exact zeros stay zero; R's values
 * come through fft, with errors about 1e-15) and for long inputs through fft. Unlike R, "filter" returns the middle
 * n - m + 1 values also for m = 1 and n = m (R drops values there) and is an error when y is longer than x (R returns an
 * empty vector).
 *
 * @example
 * ```ts
 * convolve([1, 2, 3, 4, 5], [1, 2, 0, 0, 3]); // [20, 11, 17, 23, 19]
 * convolve([1, 2, 3, 4, 5], [-1, 0, 1], { type: "open" }); // [1, 2, 2, 2, 2, -4, -5]
 * convolve([1, 2, 3, 4, 5, 6], [1, 1], { type: "filter" }); // [3, 5, 7, 9, 11]
 * ```
 *
 * @throws RangeError for unequal lengths with "circular", an empty y with "open" or "filter", or y longer than x with
 *   "filter".
 * @category Time series
 */
export function convolve(x: readonly number[], y: readonly number[], options: ConvolveOptions = {}): number[] {
  const type = options.type ?? "circular";
  if (type !== "circular" && type !== "open" && type !== "filter") throw new RangeError(`'type' should be one of "circular", "open", "filter"`);
  const conj = options.conj ?? true;
  const n = x.length, m = y.length;
  let xp: number[], yp: number[];
  if (type === "circular") {
    if (n !== m) throw new RangeError("length mismatch in convolution");
    xp = Array.from(x); yp = Array.from(y);
  } else {
    if (m === 0) throw new RangeError("'y' must not be empty");
    if (type === "filter" && m > n) throw new RangeError("'y' must not be longer than 'x' for type \"filter\"");
    xp = [...new Array<number>(m - 1).fill(0), ...x];
    yp = [...y, ...new Array<number>(n - 1).fill(0)];
  }
  const N = xp.length;
  if (N === 0) return [];
  let r: number[];
  if (N * N <= 4e6) {
    r = new Array<number>(N);
    for (let k = 0; k < N; k++) {
      let s = 0;
      for (let j = 0; j < N; j++) if (yp[j] !== 0) s += xp[conj ? (j + k) % N : (k - j + N) % N]! * yp[j]!;
      r[k] = s;
    }
    // a NaN anywhere makes every value NaN, as R (fft spreads it)
    if (xp.some((v) => Number.isNaN(v)) || yp.some((v) => Number.isNaN(v))) r = r.map(() => NaN);
  } else {
    const X = fft(xp), Y = fft(yp);
    const s = conj ? -1 : 1;
    const P = { re: X.re.map((a, k) => a * Y.re[k]! - X.im[k]! * s * Y.im[k]!), im: X.re.map((a, k) => a * s * Y.im[k]! + X.im[k]! * Y.re[k]!) };
    r = fft(P, { inverse: true }).re.map((v) => v / N);
  }
  return type === "filter" ? r.slice(m - 1, n) : r;
}
