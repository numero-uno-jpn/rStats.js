// Decompositions and the cleaning of series on covering arrays of their options and the input axes (1.35.1 P2,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-timeseries-decomp.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-timeseries-decomp.json): stl, mstl, decompose, seasadj, seasonalComponent
// (seasonal), trendcycle, remainder, findfrequency, naInterp (na.interp), tsoutliers and tsclean. See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  decompose, findfrequency, mstl, naInterp, remainder, seasadj, seasonalComponent, stl, trendcycle, tsclean, tsoutliers,
} from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-decomp";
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
/** rStats.js's options: the vector option filter as an array */
const optsOf = (o: Opts): Opts => (o.filter === undefined ? o : { ...o, filter: nums(o.filter) });
const component = (f: typeof seasadj) => ({ call: (i: FuzzCase["input"]) => warned(() => ({ value: f(mstl(nums(i.x), { frequency: Number(i.frequency) })) })) });

const CALLS: Record<string, FuzzCall> = {
  stl: { call: (i, o) => warned(() => { const r = stl(nums(i.x), o as Opts); return { seasonal: r.seasonal, trend: r.trend, remainder: r.remainder, weights: r.weights }; }) },
  mstl: {
    call: (i, o) => warned(() => {
      const r = mstl(nums(i.x), o as Opts);
      return { trend: r.trend, remainder: r.remainder, ...(r.seasonal ? { seasonal: r.seasonal } : {}), warnings: r.warnings };
    }),
  },
  decompose: {
    call: (i, o) => warned(() => { const r = decompose(nums(i.x), optsOf(o)); return { seasonal: r.seasonal, trend: r.trend, random: r.random, figure: r.figure, warnings: r.warnings }; }),
  },
  seasadj: component(seasadj),
  seasonal: component(seasonalComponent),
  trendcycle: component(trendcycle),
  remainder: component(remainder),
  findfrequency: { call: (i) => warned(() => ({ value: findfrequency(nums(i.x)) })) },
  "na.interp": { call: (i, o) => warned(() => ({ value: naInterp(nums(i.x), o as Opts) })) },
  tsoutliers: { call: (i, o) => warned(() => { const r = tsoutliers(nums(i.x), o as Opts); return { index: r.index.map((k) => k + 1), replacements: r.replacements }; }) },
  tsclean: { call: (i, o) => warned(() => ({ value: tsclean(nums(i.x), o as Opts) })) },
};

// ---- the known differences ----
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const observed = (c: FuzzCase): number[] => nums(c.input.x).filter((v) => !Number.isNaN(v));
const constant = (c: FuzzCase): boolean => { const x = observed(c); return x.every((v) => v === x[0]); };
const NEW_TS_16 = "D1239 (NEW-ts-16, r-fails): the loess fits of stl (and so mstl, na.interp, tsoutliers, tsclean, findfrequency's spec.ar) near 1e±300: R's sums overflow or underflow (no outliers, \"zero-variance series\" at 1e-300) (mstl's trend 1.62e301 where its fit of the series divided by 1e300 gives -9.36, rStats.js's -9.36e300: experiments/check1351-p2f-decomp-probe1.txt) or fail (\"missing value where TRUE/FALSE needed\", \"NA/NaN/Inf in foreign function call\"); rStats.js's do not depend on the scale";
const KNOWN: KnownFuzz[] = [
  { fn: "stl", when: (c) => constant(c) && (c.opts.robust === true || c.opts.outer !== undefined), reason: "D0814: stl with robustness weights on a constant series: an exact fit keeps the weights 1; R's come from rounding noise" },
  ...(["mstl", "seasonal"] as const).map((fn) => ({
    fn, when: (c: FuzzCase) => constant(c) && has(c, "scaleHuge"),
    reason: "D1240 (NEW-ts-17, both): a constant series near 1e300: the seasonal and remainder components are rounding noise in both (2.2e278 and 4.5e278 next to values of 1e294)",
  })),
  ...(["stl", "mstl", "trendcycle", "findfrequency", "tsoutliers", "tsclean"] as const).map((fn) => ({ fn, when: (c: FuzzCase) => has(c, "scaleHuge") || has(c, "scaleTiny"), reason: NEW_TS_16 })),
  ...(["tsoutliers"] as const).map((fn) => ({ fn, when: (c: FuzzCase) => has(c, "offset"), reason: "D0810: a series plus 1e8 with small differences: R's loess fits and quartiles lose digits (other outliers, components 5e-2 relative off)" })),
  ...(["na.interp", "tsoutliers", "tsclean"] as const).map((fn) => ({
    fn, when: (c: FuzzCase) => has(c, "largeN"),
    reason: "D0800: the robust mstl inside (stl with robustness weights) of a series of even length (10008): R's order statistic for 6 median |R| is wrong for some even lengths, so the interpolations differ (8e-6 relative, a replacement 1.5 %)",
  })),
];

describe("fuzz1351-timeseries-decomp: decompositions on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
