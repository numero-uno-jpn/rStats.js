// Smoothing kernels: R's kernel, df.kernel, bandwidth.kernel, kernapply and the `[` method of tskernel (stats).
//
// Written for rStats.js from R's help pages, Bloomfield (1976) and Brockwell and Davis (1991), and the output of R's
// functions (experiments/ts132-log.md, section 2; Decisions 5 and 6 of oracle/ts132-behaviour.md). A kernel is
// symmetric: coef[i] for i = 0..m is k[i] = k[-i]. The Daniell kernel of m is 1/(2m + 1); the modified Daniell kernel
// 1/(2m) with 1/(4m) at the ends; a vector m is the convolution of the kernels of its elements. The Dirichlet and Fejer
// kernels of order r are sin((r + 1/2) t) / sin(t / 2) and (sin(r t / 2) / sin(t / 2))^2 / r at t = 2 pi k / (2m + 1),
// normalised to add to 1. kernapply sums directly (R uses fft, so a missing value there makes every value NA; here only
// the values whose window holds it).

/**
 * A smoothing kernel (R's tskernel): the coefficients k[0..m] of a symmetric kernel on -m..m, and its name.
 *
 * @category Time series
 */
export interface Kernel {
  /** The coefficients k[0], ..., k[m] (k[-i] = k[i]). */
  coef: number[];
  /** The half-width. */
  m: number;
  /** R's name, such as "Daniell(2)", "mDaniell(1,2)" or "unknown". */
  name: string;
}

/**
 * Options for {@link kernel}.
 *
 * @category Time series
 */
export interface KernelOptions {
  /** The half-width (a vector convolves the kernels of its elements: Daniell and modified Daniell only). Default `2`. */
  m?: number | readonly number[];
  /** The order of the Dirichlet (at least 0) and Fejer (at least 1) kernels (required for them). */
  r?: number;
  /** The name of a kernel given by its coefficients. Default `"unknown"`. */
  name?: string;
}

const full = (k: Kernel): number[] => [...k.coef.slice(1).reverse(), ...k.coef];

const fromFull = (f: number[], name: string): Kernel => {
  const m = (f.length - 1) / 2;
  return { coef: f.slice(m), m, name };
};

const convolveFull = (a: number[], b: number[]): number[] => {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((u, i) => b.forEach((v, j) => (out[i + j]! += u * v)));
  return out;
};

const checkSum = (coef: readonly number[]): void => {
  if (coef.some((v) => Number.isNaN(v))) throw new RangeError("missing value in the coefficients");
  const s = coef[0]! + 2 * coef.slice(1).reduce((a, v) => a + v, 0);
  if (Math.abs(s - 1) > 1e-10) throw new RangeError("coefficients do not add to 1");
};

/**
 * A smoothing kernel: by name ("daniell", "modified.daniell", "dirichlet", "fejer") or by its coefficients k[0..m].
 * Equivalent to R's `kernel()`.
 *
 * @example
 * ```ts
 * kernel("daniell", { m: 1 }); // { coef: [1/3, 1/3], m: 1, name: "Daniell(1)" }
 * kernel("modified.daniell", { m: [1, 1] }).coef; // [0.375, 0.25, 0.0625]
 * kernel([0.5, 0.25]).name; // "unknown"
 * ```
 *
 * @throws RangeError for coefficients that do not add to 1, an unknown name, an invalid m or r.
 * @category Time series
 */
export function kernel(coef: string | readonly number[], options: KernelOptions = {}): Kernel {
  if (typeof coef !== "string") {
    if (coef.length === 0) throw new RangeError("'coef' does not have the correct length");
    checkSum(coef);
    return { coef: Array.from(coef), m: coef.length - 1, name: options.name ?? "unknown" };
  }
  const ms = typeof options.m === "number" ? [options.m] : Array.from(options.m ?? [2]);
  if (ms.length === 0 || ms.some((v) => !Number.isInteger(v) || v < 0)) throw new RangeError("'m' must be numeric with non-negative integers");
  if (coef === "daniell" || coef === "modified.daniell") {
    const one = (m: number): number[] => {
      if (coef === "daniell") return new Array<number>(m + 1).fill(1 / (2 * m + 1));
      if (m === 0) throw new RangeError("coefficients do not add to 1");
      const c = new Array<number>(m + 1).fill(1 / (2 * m));
      c[m] = 1 / (4 * m);
      return c;
    };
    let f = [1];
    for (const m of ms) {
      const c = one(m);
      f = convolveFull(f, [...c.slice(1).reverse(), ...c]);
    }
    return fromFull(f, `${coef === "daniell" ? "Daniell" : "mDaniell"}(${ms.join(",")})`);
  }
  if (coef === "dirichlet" || coef === "fejer") {
    if (ms.length > 1) throw new RangeError("'m' must be a single number for the Dirichlet and Fejer kernels");
    const m = ms[0]!;
    if (m < 1) throw new RangeError("'m' is less than 1");
    const r = options.r;
    if (r === undefined) throw new RangeError("argument \"r\" is missing, with no default");
    if (coef === "dirichlet" && !(r >= 0)) throw new RangeError("'r' is less than 0");
    if (coef === "fejer" && !(r >= 1)) throw new RangeError("'r' is less than 1");
    const N = 2 * m + 1;
    const w = Array.from({ length: m + 1 }, (_, k) => {
      if (k === 0) return coef === "dirichlet" ? 2 * r + 1 : r;
      const t = (2 * Math.PI * k) / N;
      return coef === "dirichlet" ? Math.sin((r + 0.5) * t) / Math.sin(t / 2) : (Math.sin((r * t) / 2) / Math.sin(t / 2)) ** 2 / r;
    });
    const total = w[0]! + 2 * w.slice(1).reduce((a, v) => a + v, 0);
    return { coef: w.map((v) => v / total), m, name: `${coef === "dirichlet" ? "Dirichlet" : "Fejer"}(${m},${r})` };
  }
  throw new RangeError("unknown named kernel");
}

/**
 * The kernel's coefficient k[i] (k[-i] = k[i]; NaN outside -m..m; i truncated to an integer, as R). Equivalent to R's
 * `[` on a tskernel.
 *
 * @example
 * ```ts
 * kernelValue(kernel("modified.daniell", { m: 2 }), -2); // 0.125
 * ```
 *
 * @category Time series
 */
export function kernelValue(k: Kernel, i: number): number {
  const j = Math.abs(Math.trunc(i));
  return j <= k.m ? k.coef[j]! : NaN;
}

/**
 * The kernel's coefficients on -m..m. Equivalent to R's `k[-m:m]`.
 *
 * @example
 * ```ts
 * kernelCoefficients(kernel("modified.daniell", { m: 1 })); // [0.25, 0.5, 0.25]
 * ```
 *
 * @category Time series
 */
export function kernelCoefficients(k: Kernel): number[] {
  return full(k);
}

/**
 * The equivalent degrees of freedom of a smoothing kernel, 2 / sum k[i]^2. Equivalent to R's `df.kernel()`.
 *
 * @example
 * ```ts
 * dfKernel(kernel("daniell", { m: 1 })); // 6
 * ```
 *
 * @category Time series
 */
export function dfKernel(k: Kernel): number {
  return 2 / full(k).reduce((a, v) => a + v * v, 0);
}

/**
 * The bandwidth of a smoothing kernel, sqrt(sum (1/12 + i^2) k[i]) (Bloomfield, with a continuity correction). NaN when
 * the sum is negative (some Dirichlet kernels), as R (which also warns). Equivalent to R's `bandwidth.kernel()`.
 *
 * @example
 * ```ts
 * bandwidthKernel(kernel("daniell", { m: 1 })); // 0.86603
 * ```
 *
 * @category Time series
 */
export function bandwidthKernel(k: Kernel): number {
  const s = full(k).reduce((a, v, j) => a + (1 / 12 + (j - k.m) ** 2) * v, 0);
  return s >= 0 ? Math.sqrt(s) : NaN;
}

/**
 * Options for {@link kernapply}.
 *
 * @category Time series
 */
export interface KernapplyOptions {
  /** Wrap around the ends (n values; default `false`: the n - 2m values whose windows lie inside). */
  circular?: boolean;
}

/**
 * Smooths a series (or each column) with a kernel: r[i] = sum_j k[j] x[i + j], or convolves two kernels. Equivalent to
 * R's `kernapply()`. Without `circular` the result has n - 2m values (the window of the first is x[0..2m]); with it, n
 * values centred on each x[i]. The sums are direct: a missing value makes NaN only the values whose window holds it (R:
 * every value, through fft).
 *
 * @example
 * ```ts
 * kernapply([3, 1, 4, 1, 5], kernel("daniell", { m: 1 })); // [2.6667, 2, 3.3333]
 * kernapply(kernel("daniell", { m: 1 }), kernel("daniell", { m: 1 })).coef; // [1/3, 2/9, 1/9]
 * ```
 *
 * @throws RangeError when the series is shorter than the kernel (2m + 1), also with `circular`.
 * @category Time series
 */
export function kernapply(x: readonly number[], k: Kernel, options?: KernapplyOptions): number[];
export function kernapply(x: readonly (readonly number[])[], k: Kernel, options?: KernapplyOptions): number[][];
export function kernapply(x: Kernel, k: Kernel): Kernel;
export function kernapply(x: readonly number[] | readonly (readonly number[])[] | Kernel, k: Kernel, options: KernapplyOptions = {}): number[] | number[][] | Kernel {
  if (!Array.isArray(x)) return fromFull(convolveFull(full(x as Kernel), full(k)), "unknown");
  if (x.length > 0 && Array.isArray(x[0])) return (x as readonly (readonly number[])[]).map((c) => kernapply(c, k, options));
  const v = x as readonly number[];
  const n = v.length, m = k.m;
  if (m === 0) return v.map((t) => t * k.coef[0]!);
  if (n < 2 * m + 1) throw new RangeError("'x' is shorter than kernel 'k'");
  const w = full(k);
  if (options.circular === true) {
    return Array.from({ length: n }, (_, i) => w.reduce((s, c, j) => s + c * v[(((i + j - m) % n) + n) % n]!, 0));
  }
  return Array.from({ length: n - 2 * m }, (_, i) => w.reduce((s, c, j) => s + c * v[i + j]!, 0));
}
