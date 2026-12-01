// Kernel regression and isotonic regression: R's ksmooth and isoreg (stats).
//
// Written for rStats.js from R's help pages, checked against R's output (experiments/smooth130-log.md, sections 3 to 5).
// ksmooth is the Nadaraya-Watson estimate sum(w y) / sum(w) at each point, with the "box" kernel of half-width
// 0.5 bandwidth (closed) or the "normal" kernel of standard deviation 0.3706506 bandwidth (R's constant, the quartiles
// at +-0.25 bandwidth to 7 digits) cut off at 4 standard deviations (inclusive); NaN where no observation has weight.
// isoreg is the pool-adjacent-violators algorithm: the slopes of the greatest convex minorant of the cumulative sums.

/** R's standard deviation of the normal kernel per unit bandwidth (its literal constant, measured: log 3) */
const NORMAL_SD = 0.3706506;

/**
 * Options for {@link ksmooth}.
 *
 * @category Smoothing
 */
export interface KsmoothOptions {
  /** `"box"` (default) or `"normal"`. */
  kernel?: "box" | "normal";
  /** The bandwidth: the kernels' quartiles are at +-0.25 bandwidth. Default `0.5`. */
  bandwidth?: number;
  /** The range of the evaluation points. Default: the range of `x`. */
  rangeX?: readonly [number, number];
  /** The number of evaluation points, evenly spaced over `rangeX`. Default max(100, n). */
  nPoints?: number;
  /** The evaluation points (sorted; missing ones left out, infinite ones give NaN); `nPoints` and `rangeX` are then ignored. */
  xPoints?: readonly number[];
}

/**
 * Nadaraya-Watson kernel regression at a grid of points. Equivalent to R's `ksmooth()`. The box kernel weighs the
 * observations within 0.5 bandwidth equally; the normal kernel has standard deviation 0.3706506 bandwidth and is cut
 * off at 4 standard deviations. NaN where no observation has weight, and everywhere when an x is missing (as R).
 *
 * @example
 * ```ts
 * ksmooth([1, 2, 4, 7, 8, 11], [3, 1, 4, 1, 5, 9], { kernel: "normal", bandwidth: 3, nPoints: 3 });
 * // { x: [1, 6, 11], y: [2.2274, 2.3031, 8.8857] }
 * ```
 *
 * @throws RangeError when x and y differ in length (R reads beyond y; Choice 7).
 * @category Smoothing
 */
export function ksmooth(x: readonly number[], y: readonly number[], options: KsmoothOptions = {}): { x: number[]; y: number[] } {
  if (x.length !== y.length) throw new RangeError("'x' and 'y' lengths differ");
  const kernel = options.kernel ?? "box";
  if (kernel !== "box" && kernel !== "normal") throw new RangeError("'kernel' must be \"box\" or \"normal\"");
  const bw = options.bandwidth ?? 0.5;
  // the observations in increasing x; a missing x makes every value missing, as R
  const anyNaX = x.some((v) => Number.isNaN(v));
  const pairs = x.map((v, i) => [v, y[i]!] as const).filter(([v]) => !Number.isNaN(v)).sort((a, b) => a[0] - b[0]);
  let pts: number[];
  if (options.xPoints !== undefined) {
    pts = Array.from(options.xPoints).filter((v) => !Number.isNaN(v)).sort((a, b) => a - b);
  } else {
    const xs = pairs.map((p) => p[0]);
    const [lo, hi] = options.rangeX ?? [Math.min(...xs), Math.max(...xs)];
    // R returns NA everywhere for a decreasing range (its algorithm assumes increasing points): an error here
    if (hi < lo) throw new RangeError("'rangeX' must be increasing");
    const m = Math.trunc(options.nPoints ?? Math.max(100, pairs.length));
    pts = m <= 0 ? [] : m === 1 ? [lo] : Array.from({ length: m }, (_, i) => lo + ((hi - lo) * i) / (m - 1));
  }
  const fits = pts.map((x0) => {
    if (!(bw >= 0) || anyNaX || !Number.isFinite(x0)) return NaN;
    let num = 0, den = 0;
    if (kernel === "box") {
      const h = 0.5 * bw;
      for (const [xi, yi] of pairs) if (Math.abs(xi - x0) <= h) { num += yi; den += 1; }
    } else {
      const s = NORMAL_SD * bw;
      if (!(s > 0)) return NaN;
      for (const [xi, yi] of pairs) {
        const d = Math.abs(xi - x0);
        if (d > 4 * s) continue;
        const w = Math.exp(-0.5 * (d / s) ** 2);
        num += w * yi;
        den += w;
      }
    }
    return den > 0 ? num / den : NaN;
  });
  return { x: pts, y: fits };
}

/**
 * Result of {@link isoreg}.
 *
 * @category Smoothing
 */
export interface IsoregResult {
  /** The x values (1, ..., n when only y was given). */
  x: number[];
  /** The y values, in the given order. */
  y: number[];
  /** The fitted values in the order of increasing x. */
  yf: number[];
  /** The cumulative sums of y in the order of increasing x, with a leading 0 (n + 1 values). */
  yc: number[];
  /** The 1-based positions (in the order of increasing x) where a block of equal fitted values ends. */
  iKnots: number[];
  /** Whether x was already strictly increasing. */
  isOrd: boolean;
  /** The 1-based order of x (tied x by decreasing y, as R), when x was not strictly increasing. */
  ord?: number[];
  /** The fitted values in the given order (R's `fitted()`). */
  fitted: number[];
}

/**
 * Isotonic (monotonically increasing) least-squares regression by the pool-adjacent-violators algorithm. Equivalent to
 * R's `isoreg()`. With one argument, x is 1, ..., n. Tied x values get one fitted value (as R).
 *
 * @example
 * ```ts
 * isoreg([1, 0, 4, 3, 3, 5, 4, 2, 0]).yf; // [0.5, 0.5, 3, 3, 3, 3, 3, 3, 3]
 * ```
 *
 * @throws RangeError for missing values, an infinite sum of y, or lengths that differ.
 * @category Smoothing
 */
export function isoreg(x: readonly number[], y?: readonly number[]): IsoregResult {
  const ys = y === undefined ? Array.from(x) : Array.from(y);
  const xs = y === undefined ? ys.map((_, i) => i + 1) : Array.from(x);
  if (xs.length !== ys.length) throw new RangeError("'x' and 'y' lengths differ");
  if (xs.some(Number.isNaN) || ys.some(Number.isNaN)) throw new RangeError("missing values not allowed");
  const n = ys.length;
  let isOrd = true;
  for (let i = 1; i < n; i++) if (!(xs[i]! > xs[i - 1]!)) { isOrd = false; break; }
  // R's order: by x, tied x by decreasing y (its ord and yc; the fits do not depend on it)
  const ord = isOrd ? undefined : xs.map((_, i) => i).sort((a, b) => xs[a]! - xs[b]! || ys[b]! - ys[a]! || a - b);
  const yo = ord === undefined ? ys : ord.map((i) => ys[i]!);
  const yc = [0];
  for (const v of yo) yc.push(yc[yc.length - 1]! + v);
  if (!Number.isFinite(yc[n]!)) throw new RangeError("non-finite sum(y) == inf is not allowed");
  // the greatest convex minorant of (i, yc[i]): from each knot, the next knot is the point of least slope
  // tied x values form one point of the minorant (their fits are equal, whatever their order: R's results): the
  // candidate knots are the ends of the groups of equal x
  const xo = ord === undefined ? xs : ord.map((i) => xs[i]!);
  const ends: number[] = [];
  for (let j = 1; j <= n; j++) if (j === n || xo[j] !== xo[j - 1]) ends.push(j);
  const yf = new Array<number>(n);
  const iKnots: number[] = [];
  let k = 0;
  while (k < n) {
    const first = ends.find((e) => e > k)!;
    let best = first, slope = (yc[first]! - yc[k]!) / (first - k);
    for (const j of ends) {
      if (j <= first) continue;
      const s = (yc[j]! - yc[k]!) / (j - k);
      // the first of equal slopes: R ends a block there (a knot between two blocks of the same fit)
      if (s < slope) { slope = s; best = j; }
    }
    for (let i = k; i < best; i++) yf[i] = slope;
    iKnots.push(best);
    k = best;
  }
  const fitted = new Array<number>(n);
  if (ord === undefined) yf.forEach((v, i) => (fitted[i] = v));
  else ord.forEach((i, j) => (fitted[i] = yf[j]!));
  const out: IsoregResult = { x: xs, y: ys, yf, yc, iKnots, isOrd, fitted };
  if (ord !== undefined) out.ord = ord.map((i) => i + 1);
  return out;
}
