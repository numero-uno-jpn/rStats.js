// Shared helpers for the r functions.

/** Generate n random values. As in R, n must be non-negative (fractions are truncated) */
export function generate(n: number, f: () => number): number[] {
  if (!Number.isFinite(n) || n < 0) throw new RangeError("n must be a non-negative finite number");
  const len = Math.trunc(n);
  const out = new Array<number>(len);
  for (let i = 0; i < len; i++) out[i] = f();
  return out;
}

/** Integer power x^n (by repeated squaring; Math.pow is not used, to round the same way as R's generators) */
export function powInt(x: number, n: number): number {
  let pow = 1;
  if (Number.isNaN(x)) return x;
  if (n !== 0) {
    if (!Number.isFinite(x)) return Math.pow(x, n);
    if (n < 0) {
      n = -n;
      x = 1 / x;
    }
    for (;;) {
      if (n & 1) pow *= x;
      n >>= 1;
      if (n) x *= x;
      else break;
    }
  }
  return pow;
}

/** A distribution parameter that R recycles: a number or a vector (R's recycling rule of the r, d, p and q functions) */
export type RecycledParam = number | readonly number[] | Float64Array;

/** The value of `p` at 0-based position `i`, recycled (a number is the same everywhere) */
export function recycledAt(p: RecycledParam, i: number): number {
  return typeof p === "number" ? p : p[i % p.length]!;
}

/** A copy of `o` without the entries that are undefined (an option not given) */
export function defined<T extends object>(o: T): { [K in keyof T]?: Exclude<T[K], undefined> } {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) out[k] = v;
  return out as { [K in keyof T]?: Exclude<T[K], undefined> };
}

/**
 * Generate n values with distribution parameters that are vectors, recycled as R does: draw i uses element i mod length of each
 * parameter, one draw after another (so the stream is that of R). An empty vector gives NaN throughout (R's NA with a warning).
 * An undefined parameter (not given) is passed on as undefined.
 *
 * The r functions come here for any parameter that is not a number, and draw again with one element of each: a value that
 * is neither a number nor an array of numbers (or a missing required one) would come back here without end, so it is a
 * TypeError.
 */
export function recycleDraws(
  n: number,
  params: readonly (RecycledParam | undefined)[],
  draw: (...v: (number | undefined)[]) => number,
): number[] {
  if (!params.some(isVector)) throw notANumber();
  checkParams(params);
  if (params.some((p) => p !== undefined && typeof p !== "number" && p.length === 0)) return generate(n, () => NaN);
  let i = 0;
  return generate(n, () => {
    const k = i++;
    return draw(...params.map((p) => (p === undefined ? undefined : recycledAt(p, k))));
  });
}

const isVector = (p: unknown): boolean => Array.isArray(p) || ArrayBuffer.isView(p);

/** A TypeError for a parameter that is neither a number nor an array of numbers (undefined: not given) */
export function checkParams(params: readonly (RecycledParam | undefined)[]): void {
  const ok = (p: unknown): boolean =>
    p === undefined || typeof p === "number" || (isVector(p) && Array.prototype.every.call(p, (v: unknown) => typeof v === "number"));
  if (!params.every(ok)) throw notANumber();
}

const notANumber = (): TypeError => new TypeError("each distribution parameter must be a number or an array of numbers");
