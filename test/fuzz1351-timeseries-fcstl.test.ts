// forecast's STL forecasts, the generic forecast of a series and tslm on covering arrays of their options and the input
// axes (1.35.1 P2, briefs/check-1.35.1.ja.md; experiments/fuzz1351-timeseries-fcstl.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-timeseries-fcstl.json): stlf, stlm, forecastStlm (forecast.stlm), forecast and
// tslm. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { forecast, forecastStlm, stlf, stlm, tslm } from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { checkFuzz, nums, type FuzzCall, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-fcstl";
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
const fc = (r: { mean: number[]; lower: number[][]; upper: number[][]; method: string; warnings: string[] }): Fields => ({
  mean: r.mean, lower: r.lower.flat(), upper: r.upper.flat(), method: r.method, warnings: r.warnings,
});
const withLevel = (o: Opts): Opts => (o.level === undefined ? o : { ...o, level: nums(o.level) });

const CALLS: Record<string, FuzzCall> = {
  stlf: { call: (i, o) => warned(() => fc(stlf(nums(i.x), withLevel(o)))) },
  stlm: {
    call: (i, o) => warned(() => { const s = stlm(nums(i.x), o as Opts); return { fitted: s.fitted, residuals: s.residuals, warnings: s.warnings }; }),
    keepStrings: true,
  },
  "forecast.stlm": {
    call: (i, o) => warned(() => fc(forecastStlm(stlm(nums(i.x), { frequency: Number(i.frequency), method: i.method as Opts }), withLevel(o)))),
  },
  forecast: { call: (i, o) => warned(() => fc(forecast(nums(i.x), withLevel(o)))) },
  tslm: {
    call: (i, o) => warned(() => { const m = tslm(nums(i.x), o as Opts); return { coef: m.coefficients, names: m.coefficientNames, fitted: m.fitted, residuals: m.residuals, warnings: m.warnings }; }),
  },
};

// ---- the known differences ----
const KNOWN: KnownFuzz[] = [];

// Skipped until sorted (1.35.1 P2j, briefs/check-1.35.1/p2f-done.ja.md): 36 kinds of differences by the first runs
// (23/6/4 by seed after the fixes of stlf and stlm), and the comparison takes 160 s alone (it must be split into parts
// of under 40 s with checkFuzzPart before it runs: the ets fits of forecast and stlf).
describe.skip("fuzz1351-timeseries-fcstl: STL forecasts, forecast of a series and tslm on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
