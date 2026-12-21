// Spectra on covering arrays of their options and the input axes (1.35.1 P2, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-timeseries-spec.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-timeseries-spec.json):
// specPgram (spec.pgram), spectrum, specAr (spec.ar) and cpgram (the numbers of its recorded plot). See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { cpgram, kernel, specAr, specPgram, spectrum, type SpecArResult, type SpecResult } from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-spec";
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
/** rStats.js's options of a recorded case: the kernel built from its arguments, spans as an array */
const optsOf = (o: Opts): Opts => {
  const out: Opts = { ...o };
  // (method "ar" takes neither: R's spec.ar and rStats.js ignore them, and the kernel's arguments may be invalid)
  if (o.method === "ar") { delete out.kernel; delete out.spans; return out; }
  if (o.kernel !== undefined) {
    const k = o.kernel as Opts;
    out.kernel = k.coef !== undefined ? kernel(nums(k.coef)) : kernel(k.name ?? "daniell", { m: k.m === undefined ? 2 : Number(k.m) });
  }
  if (o.spans !== undefined) out.spans = nums(o.spans);
  return out;
};
const pgram = (r: SpecResult): Fields => ({
  freq: r.freq, spec: r.spec.flat(), df: r.df, bandwidth: r.bandwidth, "n.used": r.nUsed, "orig.n": r.origN,
  ...(r.coh.length ? { coh: r.coh.flat(), phase: r.phase.flat() } : {}), warnings: r.warnings,
});
const arSpec = (r: SpecArResult): Fields => ({ freq: r.freq, spec: r.spec, method: r.method, warnings: r.warnings });

const CALLS: Record<string, FuzzCall> = {
  "spec.pgram": { call: (i, o) => warned(() => pgram(specPgram(i.y === undefined ? nums(i.x) : [nums(i.x), nums(i.y)], optsOf(o)))) },
  spectrum: {
    call: (i, o) => warned(() => {
      const r = spectrum(nums(i.x), optsOf(o));
      return "df" in r ? pgram(r) : arSpec(r);
    }),
  },
  "spec.ar": { call: (i, o) => warned(() => arSpec(specAr(nums(i.x), o as Opts))) },
  cpgram: {
    call: (i, o) => warned(() => {
      const r = cpgram(nums(i.x), o as Opts);
      const [b1, b2] = r.band;
      return { freq: r.freq, cum: r.cum, band: [b1![0], b1![2], b1![1], b1![3], b2![0], b2![2], b2![1], b2![3]] };
    }),
  },
};

// ---- the known differences ----
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const extreme = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny");
const rNotFinite = (c: FuzzCase): boolean => c.r.value !== undefined && Object.values(c.r.value as object).some((v) => typeof v !== "string" && nums(v).some((x) => !Number.isFinite(x)));
const isAr = (c: FuzzCase): boolean => c.fn === "spec.ar" || c.opts.method === "ar";
const arMethod = (c: FuzzCase): unknown => (c.fn === "spec.ar" ? c.opts.method : c.opts.arMethod);
const D0927 = "D0927: each series is scaled by a power of two before the transform, so nothing overflows or underflows; R's periodogram near 1e±300 is NaN or Inf (rStats.js: the spectrum, Inf where it is beyond the range of doubles); cpgram likewise (R NaN)";
const KNOWN: KnownFuzz[] = [
  {
    fn: "cpgram", when: (c) => [0, 3].includes(nums(c.input.x).filter((v) => !Number.isNaN(v)).length % 4),
    reason: "D1472 (1.44.4, the user's decision): the Nyquist ordinate is left out for an even n, every Fourier frequency kept for an odd n; R drops the last ordinate when their number is even (one point more or fewer for n = 0, 3 mod 4)",
  },
  {
    fn: "spec.pgram", when: (c) => c.opts["na.action"] === "pass" && nums(c.input.x).some(Number.isNaN),
    reason: "D1253 (NEW-ts-4): with na.pass the periodogram of a series with a missing value is NaN everywhere; R's fft leaves some frequencies finite",
  },
  ...(["spec.pgram", "spectrum"] as const).map((fn) => ({
    fn, when: (c: FuzzCase) => !isAr(c) && c.r.value !== undefined && nums(c.input.x).filter((v) => !Number.isNaN(v)).length < 2,
    reason: "D1254 (NEW-ts-6, design): spec.pgram of fewer than two observations is an error; R returns NaN",
  })),
  ...(["spec.pgram", "spectrum"] as const).map((fn) => ({
    fn, when: (c: FuzzCase) => !isAr(c) && c.opts.detrend === false && c.opts.demean !== true && has(c, "offset"),
    reason: "D1255 (NEW-ts-9, r-inaccurate): the smoothed periodogram of a series near 1e8 neither demeaned nor detrended: R's kernel smoothing goes through fft, so the values far below the largest (1e16) are its rounding (-0.133 where the value is 4.6e-17); rStats.js sums directly",
  })),
  {
    fn: "spec.pgram", when: (c) => has(c, "offset") && has(c, "pow2"),
    reason: "D0810: a series plus 1e8 with differences of 1e-5 or less: R's detrending and demeaning lose digits (the phase 0.3155 for 0.3163); rStats.js's are exact",
  },
  ...(["spec.pgram", "spectrum", "cpgram"] as const).map((fn) => ({ fn, when: (c: FuzzCase) => !isAr(c) && extreme(c) && rNotFinite(c), reason: D0927 })),
  ...(["spec.ar", "spectrum"] as const).map((fn) => ({
    fn, when: (c: FuzzCase) => isAr(c) && arMethod(c) === "mle",
    reason: "D1035: ar(method = \"mle\"): R's optimiser stops short of the maximum (and fails on degenerate series: \"non-finite value supplied by optim\")",
  })),
  ...(["spec.ar", "spectrum"] as const).map((fn) => ({
    fn, when: (c: FuzzCase) => isAr(c) && arMethod(c) === "ols" && ["argument is not a matrix", "non-conformable arguments"].includes(c.r.error ?? ""),
    reason: "D1237 (NEW-ts-7, r-fails): ar(method = \"ols\") of degenerate series (a constant with a given order, three values): R fails (\"argument is not a matrix\", \"non-conformable arguments\"); rStats.js returns the fit",
  })),
  {
    fn: "spectrum", when: (c) => c.opts.method === "ar" && c.opts["na.action"] === "pass" && nums(c.input.x).some(Number.isNaN),
    reason: "D1256 (NEW-ts-8, design): ar takes no missing values (an error); R's Yule-Walker fit with na.pass uses the autocovariances of the pairs both observed",
  },
  ...(["spec.ar", "spectrum"] as const).map((fn) => ({
    fn, when: (c: FuzzCase) => isAr(c) && extreme(c) && (c.r.error !== undefined || c.r.warnings.length > 0),
    reason: "D0808: ar's fits do not depend on the scale; near 1e±300 R's ar fails (\"zero-variance series\", \"NA/NaN/Inf in foreign function call\", singular projections)",
  })),
];

describe("fuzz1351-timeseries-spec: spectra on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
