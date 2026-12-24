// Recycling of the distribution parameters of the d, p and q functions (R's rule of math2, math3 and math4: the result
// has the length of the longest argument, shorter ones are repeated, and one of length 0 gives a result of length 0).
// Written for rStats.js from R's documented behaviour (the output of calls such as pnorm(x, mean = c(0, 10), sd = 1:3)).

/**
 * A distribution parameter of a d, p or q function that R recycles: a number or a vector.
 *
 * Recycling rule (R's, for every `d*`, `p*` and `q*` function whose parameters are given as vectors): the result has the
 * length of the longest of `x` and the vector parameters; a shorter one is repeated from its start; if any of them has
 * length 0 the result is empty. The result is a `number[]` (a `Float64Array` if `x` is one). `log`, `lowerTail` and
 * `logP` are never recycled. A call with only numbers for the parameters is unchanged and gives the shape of `x`.
 *
 * @category Distributions
 */
export type RecycledParam = number | readonly number[] | Float64Array;

/**
 * The options of a d, p or q function with every numeric entry also accepted as a vector (see {@link RecycledParam}).
 *
 * @category Distributions
 */
export type Recycled<O> = { [K in keyof O]: O[K] extends number | undefined ? O[K] | RecycledParam : O[K] };

/**
 * The result of a recycled call (see {@link RecycledParam}): a `Float64Array` if `x` is one, else a `number[]`.
 *
 * @category Distributions
 */
export type RecycledOut<T> = T extends Float64Array ? Float64Array : number[];

// (any typed array: an Int32Array was taken as one number and gave a wrong one, or a quantile search without an end)
const isVec = (v: unknown): v is readonly number[] | Float64Array =>
  typeof v === "object" && (Array.isArray(v) || v instanceof Float64Array || (ArrayBuffer.isView(v) && !(v instanceof DataView)));

// logical options are never recycled (a vector there is left to the function's own check)
const NOT_RECYCLED = new Set(["log", "lowerTail", "logP"]);

/**
 * Evaluate the d, p or q function `impl` (a scalar-parameter implementation) with R's recycling of vector parameters.
 * Without a vector parameter this is exactly `impl(x, ...params, options)`.
 * @internal
 */
export function recycleDpq(
  impl: (...args: never[]) => unknown,
  x: unknown,
  params: readonly unknown[],
  options: unknown,
): number | number[] | Float64Array {
  const call = impl as unknown as (...args: unknown[]) => number | number[] | Float64Array;
  const opts = options !== null && typeof options === "object" && !isVec(options) ? (options as Record<string, unknown>) : undefined;
  // the fast path of the calls without a vector parameter (every call before 1.48.0): no array is made, so that a
  // scalar pnorm costs about what it did (the filter and the spread made pnorm, dnorm and qnorm about 1.5 times slower)
  let vector = false;
  for (let i = 0; i < params.length; i++) {
    const v = params[i];
    if (typeof v !== "object" || v === null) continue;
    if (isVec(v)) vector = true;
    // (pt(-1, { df: 5 }) gave the value of another distribution)
    else throw new TypeError("a parameter of the distribution must be a number or a vector, not an object: pt(q, df), not pt(q, { df }); only the options after the parameters are an object");
  }
  if (!vector && opts !== undefined) {
    for (const k in opts) {
      if (Object.hasOwn(opts, k) && !NOT_RECYCLED.has(k) && isVec(opts[k])) {
        vector = true;
        break;
      }
    }
  }
  if (!vector) {
    if (params.length === 0) return call(x, options);
    if (params.length === 1) return call(x, params[0], options);
    if (params.length === 2) return call(x, params[0], params[1], options);
    return call(x, ...params, options);
  }
  const optKeys = opts === undefined ? [] : Object.keys(opts).filter((k) => !NOT_RECYCLED.has(k) && isVec(opts[k]));

  const lens = [x, ...params, ...optKeys.map((k) => opts![k])].map((v) => (isVec(v) ? v.length : 1));
  const len = lens.includes(0) ? 0 : Math.max(...lens);
  const at = (v: unknown, i: number): unknown => (isVec(v) ? v[i % v.length] : v);
  const out = new Array<number>(len);
  for (let i = 0; i < len; i++) {
    let o = options;
    if (opts !== undefined) {
      const copy: Record<string, unknown> = { ...opts };
      for (const k of optKeys) copy[k] = at(opts[k], i);
      o = copy;
    }
    out[i] = call(at(x, i), ...params.map((p) => at(p, i)), o) as number;
  }
  return ArrayBuffer.isView(x) ? Float64Array.from(out) : out;
}
