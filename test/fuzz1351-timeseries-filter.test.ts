// Filters, fft and kernels on covering arrays of their options and the input axes (1.35.1 P2, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-timeseries-filter.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-timeseries-filter.json):
// tsFilter (filter), diffinv, convolve, fft, mvfft, nextn, kernel, dfKernel (df.kernel), bandwidthKernel
// (bandwidth.kernel), kernapply, specTaper (spec.taper) and ma (forecast's ma). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  bandwidthKernel, convolve, dfKernel, diffinv, fft, kernapply, kernel, ma, mvfft, nextn, specTaper, tsFilter,
} from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-filter";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;

/** The fields of f's value and the warnings given through the handler while it runs (and any of its own). */
const warned = (f: () => Fields): Fields => {
  const warnings: string[] = [];
  const previous = setWarningHandler((w) => { warnings.push(...(Array.isArray(w) ? w : [String((w as { message?: string }).message ?? w)])); });
  try {
    const v = f();
    return { ...v, warnings: [...new Set([...((v.warnings as string[] | undefined) ?? []), ...warnings])] };
  } finally {
    setWarningHandler(previous);
  }
};
/** The kernel of the recorded arguments of R's kernel() (coef or kcoef: a name or the coefficients; m, r, name). */
const kernelOf = (k: Opts) => {
  const opts: Opts = {};
  if (k.m !== undefined) opts.m = nums(k.m).length === 1 ? nums(k.m)[0] : nums(k.m);
  if (k.r !== undefined) opts.r = Number(k.r);
  if (k.name !== undefined) opts.name = k.name;
  const coef = k.kcoef ?? k.coef;
  return kernel(typeof coef === "string" ? coef : nums(coef), opts);
};
/** The columns of a matrix recorded by columns. */
const columns = (v: unknown, nrow: number): number[][] => {
  const a = nums(v);
  return Array.from({ length: a.length / nrow }, (_, j) => a.slice(j * nrow, (j + 1) * nrow));
};

/** A vector option recorded as a scalar (R's vector of length 1) as an array. */
const withArray = (o: Opts, key: string): Opts => (o[key] === undefined ? o : { ...o, [key]: nums(o[key]) });
/** R's complex result { re, im } as one field z = [re, im] (the normwise tolerance over both parts). */
const complexR = (c: FuzzCase): FuzzCase["r"] => {
  if (c.r.value === undefined) return c.r;
  const v = c.r.value as { re: unknown; im: unknown };
  return { ...c.r, value: { z: [...[v.re].flat(), ...[v.im].flat()] } };
};

const CALLS: Record<string, FuzzCall> = {
  filter: { call: (i, o) => warned(() => ({ value: tsFilter(nums(i.x), nums(i.filter), withArray(o, "init")) })) },
  diffinv: { call: (i, o) => warned(() => ({ value: diffinv(nums(i.x), withArray(o, "xi")) })) },
  convolve: { call: (i, o) => warned(() => ({ value: convolve(nums(i.x), nums(i.y), o as Opts) })) },
  fft: {
    call: (i, o) => warned(() => {
      const r = fft(i.z === undefined ? { re: nums(i.re), im: nums(i.im) } : nums(i.z), o as Opts);
      return { z: [...r.re, ...r.im] };
    }),
    // normwise, as the transform's accuracy (D0922): the real and imaginary parts as one field
    normTol: 1e-13,
    prepareR: complexR,
  },
  mvfft: {
    call: (i, o) => warned(() => {
      const n = Number(i.nrow);
      const cols = i.z === undefined
        ? columns(i.re, n).map((re, j) => ({ re, im: columns(i.im, n)[j]! }))
        : columns(i.z, n);
      const r = mvfft(cols, o as Opts);
      return { z: [...r.flatMap((c) => c.re), ...r.flatMap((c) => c.im)] };
    }),
    normTol: 1e-13,
    prepareR: complexR,
  },
  nextn: { call: (i) => warned(() => ({ value: nextn(Number(i.n), nums(i.factors)) })) },
  kernel: {
    call: (i, o) => warned(() => {
      const k = kernelOf({ ...(o as Opts), coef: i.coef });
      return { coef: k.coef, m: k.m, name: k.name };
    }),
  },
  "df.kernel": { call: (i) => warned(() => ({ value: dfKernel(kernelOf(i.k)) })) },
  "bandwidth.kernel": { call: (i) => warned(() => ({ value: bandwidthKernel(kernelOf(i.k)) })) },
  kernapply: {
    call: (i, o) => warned(() => ({ value: kernapply(nums(i.x), kernelOf(i.k), (o as Opts).circular === undefined ? {} : { circular: (o as Opts).circular }) })),
  },
  "spec.taper": { call: (i) => warned(() => ({ value: specTaper(nums(i.x), Number(i.p)) })) },
  ma: { call: (i, o) => warned(() => ({ value: ma(nums(i.x), Number(i.order), o as Opts) })) },
};

// ---- the known differences ----
const anyNaN = (v: unknown): boolean => nums(v).some(Number.isNaN);
const NEW_TS_4 = "D1253 (NEW-ts-4, r-bug): the transform of a vector with a missing value is NaN everywhere (every value depends on every input); R's fft and mvfft leave some values finite (or NA only in part of them)";
const KNOWN: KnownFuzz[] = [
  {
    fn: "nextn", when: (c) => !(Number(c.input.n) >= 0 && Number.isInteger(Number(c.input.n))),
    reason: "D0923: nextn of a negative or non-integer n is an error; R truncates a non-integer n (nextn(10.5) is 10) and returns 1 for a negative n",
  },
  {
    fn: "convolve", when: (c) => c.opts.type === "filter" && (nums(c.input.y).length === 1 || nums(c.input.y).length >= nums(c.input.x).length),
    reason: "D0924: convolve \"filter\" returns the middle n - m + 1 values also for m = 1 and n = m, and is an error for y longer than x; R drops values there or returns an empty vector",
  },
  { fn: "kernapply", when: (c) => anyNaN(c.input.x), reason: "D0925: kernapply with a missing value: rStats.js's direct sums make NaN only the values whose window holds it; R convolves through fft, so every value is NA" },
  { fn: "bandwidth.kernel", when: (c) => c.r.warnings.includes("NaNs produced"), reason: "D0926: bandwidthKernel is NaN where the sum under the square root is negative (Dirichlet kernels), as R, without R's warning \"NaNs produced\"" },
  { fn: "fft", when: (c) => anyNaN(c.input.z) || anyNaN(c.input.re) || anyNaN(c.input.im), reason: NEW_TS_4 },
  { fn: "mvfft", when: (c) => anyNaN(c.input.z) || anyNaN(c.input.re) || anyNaN(c.input.im), reason: NEW_TS_4 },
];

describe("fuzz1351-timeseries-filter: filters, fft and kernels on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
