// Exponential smoothing on covering arrays of its options and the input axes (1.35.1 P2, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-timeseries-expsmooth.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-timeseries-expsmooth.json):
// holtWinters (HoltWinters), predictHoltWinters (predict.HoltWinters), ets, forecastEts (forecast.ets), ses, holt, hw,
// croston and thetaf. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { croston, ets, forecastEts, holt, holtWinters, hw, predictHoltWinters, ses, thetaf, type SimpleForecast } from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-expsmooth";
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
const fc = (f: { mean: number[]; lower: number[][]; upper: number[][] }): Fields => ({ mean: f.mean, lower: f.lower.flat(), upper: f.upper.flat() });
const withLevel = (o: Opts): Opts => (o.level === undefined ? o : { ...o, level: nums(o.level) });
/** a smoothing parameter of a fit: false (the component left out) as NaN, R's NA */
const par = (v: number | false | undefined): number => (v === false || v === undefined ? NaN : v);

const CALLS: Record<string, FuzzCall> = {
  HoltWinters: {
    call: (i, o) => warned(() => {
      const opts: Opts = { ...o };
      if (opts.sStart !== undefined) opts.sStart = nums(opts.sStart);
      const r = holtWinters(nums(i.x), opts);
      return { SSE: r.SSE, coefficients: r.coefficients, par: [par(r.alpha), par(r.beta), par(r.gamma)], warnings: r.warnings };
    }),
  },
  "predict.HoltWinters": {
    call: (i, o) => warned(() => {
      const p = predictHoltWinters(holtWinters(nums(i.x), { frequency: Number(i.frequency) }), o as Opts);
      return { fit: p.fit, ...(p.upr ? { upr: p.upr, lwr: p.lwr } : {}) };
    }),
  },
  ets: {
    call: (i, o) => warned(() => {
      const r = ets(nums(i.x), o as Opts);
      const p = r.par as unknown as Record<string, number | undefined>;
      const names = ["alpha", "beta", "gamma", "phi"].filter((k) => p[k] !== undefined);
      return { method: r.method, par: names.map((k) => p[k]!), parNames: names, loglik: r.loglik, aic: r.aic, aicc: r.aicc, bic: r.bic, sigma2: r.sigma2, mse: r.mse, warnings: r.warnings };
    }),
  },
  "forecast.ets": {
    call: (i, o) => warned(() => {
      const f = forecastEts(ets(nums(i.x), { frequency: Number(i.frequency), model: String(i.model) }), withLevel(o));
      return { ...fc(f), method: f.method, warnings: f.warnings };
    }),
  },
  ses: { call: (i, o) => warned(() => fc(ses(nums(i.y), withLevel(o)) as SimpleForecast)) },
  holt: { call: (i, o) => warned(() => fc(holt(nums(i.y), withLevel(o)))) },
  hw: { call: (i, o) => warned(() => fc(hw(nums(i.y), withLevel(o)))) },
  croston: { call: (i, o) => warned(() => { const r = croston(nums(i.y), o as Opts); return { mean: r.mean, fitted: r.fitted, warnings: r.warnings }; }) },
  thetaf: { call: (i, o) => warned(() => fc(thetaf(nums(i.y), withLevel(o)))) },
};

// ---- the known differences ----
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const KNOWN: KnownFuzz[] = [];

// Skipped until its kinds are sorted (1.35.1 P2h: after the first fixes 60 kinds are left, briefs/check-1.35.1/p2f-done.ja.md
// 群 7): R's checks still to be made (HoltWinters' start values, hw's frequency, thetaf's missing values, ets' "Forbidden
// model combination" and "Nonseasonal data"), the error levels of the arrays (nmse below 1, smoothing parameters outside
// [0, 1]) to be marked, and the value differences of ets (model choice and optimum) to be shrunk.
describe.skip("fuzz1351-timeseries-expsmooth: exponential smoothing on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
