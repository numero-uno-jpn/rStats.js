// Running medians: R's runmed and smoothEnds (stats).
//
// Written for rStats.js from R's help pages and Tukey (1977), checked against R's output (experiments/smooth130-log.md,
// section 1). y[j] is the median of the k values centred at j; the k2 = (k - 1) / 2 values at each end follow
// `endrule`: "keep" leaves them, "constant" copies the nearest full median, "median" (default) takes the medians of the
// symmetric windows that fit (3, 5, ..., k) of the smooth with the data at its ends, and at the first and last value
// Tukey's end-point rule median(x1, y2, 3 y2 - 2 y3) (smoothEnds of runmed(x, k, "keep")). Missing values (NaN): by default each is replaced by +B, -B, +B, ... from the
// left (B larger than any value) for the interior medians, and the ends are computed from the data without them; "fail"
// is an error, and "omit" smooths the values that are present and puts the result back at their positions (R 4.6.2
// returns uninitialised values there; Choice 5 of oracle/smooth130-behaviour.md).
import { reported } from "../internal/warnings.js";

/** The median of a few values, NaN left out (NaN when none is left) */
function medianOf(v: readonly number[]): number {
  const s = v.filter((x) => !Number.isNaN(x)).sort((a, b) => a - b);
  const m = s.length;
  if (m === 0) return NaN;
  return m % 2 === 1 ? s[(m - 1) / 2]! : (s[m / 2 - 1]! + s[m / 2]!) / 2;
}

/** Running medians of window k (odd) over the interior positions k2 .. n - 1 - k2; the ends left as NaN */
function interior(x: readonly number[], k: number): number[] {
  const n = x.length, k2 = (k - 1) / 2;
  const out = new Array<number>(n).fill(NaN);
  if (n < k) return out;
  // a sorted window, updated by one removal and one insertion per step
  const win = x.slice(0, k).sort((a, b) => a - b);
  const find = (v: number): number => {
    let lo = 0, hi = win.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (win[mid]! < v) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  out[k2] = win[k2]!;
  for (let j = k2 + 1; j + k2 < n; j++) {
    win.splice(find(x[j - k2 - 1]!), 1);
    win.splice(find(x[j + k2]!), 0, x[j + k2]!);
    out[j] = win[k2]!;
  }
  return out;
}

/**
 * Smooths the ends of a running-median smooth by medians of decreasing odd windows and Tukey's end-point rule.
 * Equivalent to R's `smoothEnds()`. `y` is the vector whose ends are replaced (the interior is kept); positions 2 to
 * k2 get the medians of the symmetric windows of `y` that fit (3, 5, ..., k), then the first and last values Tukey's
 * rule on the smoothed neighbours. Missing values are left out of the medians.
 *
 * @example
 * ```ts
 * smoothEnds([1, 9, 2, 8, 3, 7, 4], 5); // [2, 2, 2, 8, 3, 4, 4]
 * ```
 *
 * @throws RangeError for a k that is not odd and positive.
 * @category Smoothing
 */
export function smoothEnds(y: readonly number[], k = 3): number[] {
  if (!(k >= 1) || !Number.isInteger(k) || k % 2 === 0) throw new RangeError("bandwidth 'k' must be >= 1 and odd!");
  const n = y.length;
  // n < 3: unchanged (R's internal errors there are accidents; Choice 7); k > n: the largest odd k <= n, as runmed
  if (k === 1 || n < 3) return y.slice();
  const kk = k > n ? (n % 2 === 1 ? n : n - 1) : k;
  return endsOf(y, y, (kk - 1) / 2);
}

/** The ends of `sm` from the medians of the symmetric windows of `x` and Tukey's rule; the interior of sm kept */
function endsOf(x: readonly number[], sm: readonly number[], k2: number): number[] {
  const n = x.length;
  const out = sm.slice();
  for (let j = 1; j < k2; j++) {
    // window 2 j + 1 around position j (0-based) at both ends
    out[j] = medianOf(x.slice(0, 2 * j + 1));
    out[n - 1 - j] = medianOf(x.slice(n - 1 - 2 * j));
  }
  if (n >= 3) {
    out[0] = medianOf([x[0]!, out[1]!, 3 * out[1]! - 2 * out[2]!]);
    out[n - 1] = medianOf([x[n - 1]!, out[n - 2]!, 3 * out[n - 2]! - 2 * out[n - 3]!]);
  }
  return out;
}

/**
 * Options for {@link runmed}.
 *
 * @category Smoothing
 */
export interface RunmedOptions {
  /** How the k2 values at each end are smoothed: `"median"` (default, smoothEnds), `"keep"` or `"constant"`. */
  endrule?: "median" | "keep" | "constant";
  /**
   * Missing values (NaN): `"+Big_alternate"` (default) or `"-Big_alternate"` (replaced by +B, -B, ... for the interior),
   * `"na.omit"` (the values present are smoothed) or `"fail"` (an error).
   */
  naAction?: "+Big_alternate" | "-Big_alternate" | "na.omit" | "fail";
}

/**
 * Result of {@link runmed}.
 *
 * @category Smoothing
 */
export interface RunmedResult {
  /** The running medians. */
  y: number[];
  /** The (odd) window used. */
  k: number;
  /** R's warnings (an even k, or k larger than n). */
  warnings: string[];
}

/**
 * Running medians of odd span k, with Tukey's end rules. Equivalent to R's `runmed()`. Both of R's algorithms give the
 * same values). An even k is made odd (k + 1) and a k larger than n the largest odd k <= n, with R's warnings.
 *
 * @example
 * ```ts
 * runmed([1, 9, 2, 8, 3, 7, 4], 3).y; // [1, 2, 8, 3, 7, 4, 4]
 * ```
 *
 * @throws RangeError for a negative k, or a missing value with `naAction: "fail"`.
 * @category Smoothing
 */
export function runmed(x: readonly number[], k: number, options: RunmedOptions = {}): RunmedResult {
  const endrule = options.endrule ?? "median";
  if (endrule !== "median" && endrule !== "keep" && endrule !== "constant") throw new RangeError("'endrule' must be \"median\", \"keep\" or \"constant\"");
  const naAction = options.naAction ?? "+Big_alternate";
  if (!["+Big_alternate", "-Big_alternate", "na.omit", "fail"].includes(naAction)) throw new RangeError(`unknown 'naAction' "${String(naAction)}"`);
  const warnings: string[] = [];
  let kk = Math.trunc(k);
  if (Number.isNaN(kk)) throw new RangeError("'k' must be a number");
  if (kk < 0) throw new RangeError("'k' must be positive");
  if (kk % 2 === 0) {
    kk += 1;
    warnings.push(`'k' must be odd!  Changing 'k' to ${kk}`);
  }
  const n = x.length;
  if (kk > n && n > 0) {
    kk = n % 2 === 1 ? n : n - 1;
    warnings.push(`'k' is bigger than 'n'!  Changing 'k' to ${kk}`);
  }
  if (n === 0) return reported("runmed", { y: [], k: kk, warnings });
  const nas = x.flatMap((v, i) => (Number.isNaN(v) ? [i] : []));
  if (nas.length > 0 && naAction === "fail") throw new RangeError(`runmed(x, .., na.action="na.fail"): have NAs starting at x[${nas[0]! + 1}]`);
  if (nas.length > 0 && naAction === "na.omit") {
    const kept = x.filter((v) => !Number.isNaN(v));
    if (kept.length === 0) throw new RangeError("bandwidth/span of running medians is larger than n");
    const inner = smoothed(kept, Math.min(kk, kept.length % 2 === 1 ? kept.length : kept.length - 1), endrule);
    let j = 0;
    return reported("runmed", { y: x.map((v) => (Number.isNaN(v) ? NaN : inner[j++]!)), k: kk, warnings });
  }
  // +B, -B, ... (or -B first) for the interior medians
  let big = 1;
  for (const v of x) if (!Number.isNaN(v) && Number.isFinite(v)) big = Math.max(big, Math.abs(v));
  const B = Number.isFinite(2 * big) ? 2 * big : Number.MAX_VALUE;
  let sign = naAction === "-Big_alternate" ? -1 : 1;
  const filled = x.map((v) => {
    if (!Number.isNaN(v)) return v;
    const r = sign * B;
    sign = -sign;
    return r;
  });
  const k2 = (kk - 1) / 2;
  // a median that is +-B comes from a window of mostly missing values: missing (also for the end rules after it)
  const mid = interior(filled, kk).map((v) => (Math.abs(v) === B ? NaN : v));
  const y = endsFor(x, mid, k2, endrule);
  return reported("runmed", { y, k: kk, warnings });
}

/** runmed of data without missing values */
function smoothed(x: readonly number[], k: number, endrule: "median" | "keep" | "constant"): number[] {
  return endsFor(x, interior(x, k), (k - 1) / 2, endrule);
}

function endsFor(x: readonly number[], mid: number[], k2: number, endrule: "median" | "keep" | "constant"): number[] {
  const n = x.length;
  if (k2 === 0) return x.slice();
  if (endrule === "keep") return mid.map((v, i) => (i < k2 || i >= n - k2 ? x[i]! : v));
  if (endrule === "constant") return mid.map((v, i) => (i < k2 ? mid[k2]! : i >= n - k2 ? mid[n - 1 - k2]! : v));
  // smoothEnds of the vector with the data at the ends (R's endrule "keep"): its windows include interior medians
  const keep = mid.slice();
  for (let i = 0; i < k2; i++) keep[i] = x[i]!;
  for (let i = n - k2; i < n; i++) keep[i] = x[i]!;
  return endsOf(keep, keep, k2);
}
