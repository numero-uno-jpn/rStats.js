// Exponential smoothing on covering arrays of its options and the input axes (1.35.1 P2, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-timeseries-expsmooth.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-timeseries-expsmooth.json):
// holtWinters (HoltWinters), predictHoltWinters (predict.HoltWinters), ets, forecastEts (forecast.ets), ses, holt, hw,
// croston and thetaf. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { boxCox, croston, ets, forecastEts, holt, holtWinters, hw, predictHoltWinters, ses, thetaf, type SimpleForecast } from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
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
      const p = predictHoltWinters(holtWinters(nums(i.x), { frequency: Number(i.frequency), ...(i.gamma === false ? { gamma: false } : {}) }), o as Opts);
      return { fit: p.fit, ...(p.upr ? { upr: p.upr, lwr: p.lwr } : {}) };
    }),
  },
  ets: {
    call: (i, o) => warned(() => {
      const r = ets(nums(i.x), o as Opts);
      const p = r.par as unknown as Record<string, number | undefined>;
      const names = ["alpha", "beta", "gamma", "phi"].filter((k) => p[k] !== undefined);
      // R's simple fits of very short series and its ses of a constant series have no likelihood, criteria or mse (NULL);
      // rStats.js's criteria are NaN and its simple fits keep their mse
      const none = Number.isNaN(r.loglik);
      const or = (v: number): number | number[] => (none ? [] : v);
      return { method: r.method, par: names.map((k) => p[k]!), parNames: names, loglik: or(r.loglik), aic: or(r.aic), aicc: or(r.aicc), bic: or(r.bic), sigma2: r.sigma2, mse: or(r.mse), warnings: r.warnings };
    }),
    // R's par also lists the smoothing parameters given as options that its model does not have (ets(x, model = "ANN",
    // beta = 0.1, gamma = 0.1, phi = 0.9) has all four: experiments/check1351-p2i-expsmooth-probe1.txt); those are left
    // out here (rStats.js's par has the model's parameters only)
    prepareR: (c) => {
      const v = c.r.value as Record<string, unknown> | undefined;
      if (v === undefined || !Array.isArray(v.parNames)) return c.r;
      const m = /^ETS\(\w,(\w)(d?),(\w)\)$/.exec(String(v.method));
      const has = (k: string): boolean => (m === null ? k === "alpha" : k === "alpha" || (k === "beta" && m[1] !== "N") || (k === "gamma" && m[3] !== "N") || (k === "phi" && m[2] === "d"));
      const keep = (v.parNames as string[]).map((k) => !(k in c.opts) || has(k));
      return { ...c.r, value: { ...v, par: (v.par as unknown[]).filter((_, j) => keep[j]), parNames: (v.parNames as string[]).filter((_, j) => keep[j]) } };
    },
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
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const series = (c: FuzzCase): number[] => nums(c.input.x ?? c.input.y);
const observed = (c: FuzzCase): number[] => series(c).filter((v) => !Number.isNaN(v));
/** every observed value the same */
const exactConstant = (c: FuzzCase): boolean => { const o = observed(c); return o.length > 0 && o.every((v) => v === o[0]); };
/**
 * every observed value the same after the case's Box-Cox transformation (lambda given): values near 1e-305 with lambda
 * 2 or 0.5, whose powers are 0 or vanish beside 1 (forecast 9.1.0 fits these, 9.0.2 warned or failed: 1.48.0 A1)
 */
const constantAfterBoxCox = (c: FuzzCase): boolean => {
  const l = Number(c.opts.lambda);
  if (c.opts.lambda === undefined || !Number.isFinite(l)) return false;
  const o = boxCox(observed(c), l);
  return o.length > 0 && o.every((v) => v === o[0]);
};
/**
 * a missing value among the first 10 observations, which forecast's ets uses for its initial states: R starts from
 * other initial states and reaches another fit (D0957; forecast 9.0.2 warned "1 missing value deleted" there, 9.1.0
 * does not: experiments/w148/a1/03-ets-na-91.txt)
 */
const naAmongFirst = (c: FuzzCase): boolean => has(c, "na") && series(c).slice(0, 10).some(Number.isNaN);
/** at most 5 values: R's simple fits */
const short = (c: FuzzCase): boolean => series(c).length <= 5;
const rWarns = (c: FuzzCase, re: RegExp): boolean => c.r.warnings.some((w) => re.test(w));
/** the series far from unit scale, where R's fits depend on the scale (D0808): above 1e100 or below 1e-3 in size */
const farScale = (c: FuzzCase): boolean => { const m = Math.max(0, ...observed(c).map(Math.abs)); return m > 1e100 || m < 1e-3; };
/** rStats.js's fields of the case (undefined where it throws) */
const ours = (c: FuzzCase): Fields | undefined => { try { return CALLS[c.fn]!.call(c.input, camelOptions(c.opts)); } catch { return undefined; } };
/** rStats.js's chosen fit has an information criterion (the case's ic) at most R's: its optimum is at least as good */
const betterOptimum = (c: FuzzCase): boolean => {
  const v = ours(c); const r = c.r.value as Record<string, unknown> | undefined;
  if (v === undefined || r === undefined) return false;
  const ic = String(c.opts.ic ?? "aicc"); const a = Number(v[ic]); const e = nums(r[ic])[0];
  return e !== undefined && Number.isFinite(a) && Number.isFinite(e) && a <= e + 1e-9 * Math.abs(e);
};
/**
 * forecast.ets: R's model is rStats.js's with the other damping, and rStats.js's fit of R's model has the larger AICc
 * (so rStats.js's choice is the better of its two fits)
 */
const rChoseOtherDamping = (c: FuzzCase): boolean => {
  const v = ours(c); const r = c.r.value as Record<string, unknown> | undefined;
  if (v === undefined || r === undefined) return false;
  const mine = String(v.method); const theirs = String(r.method);
  if (mine.replace("d,", ",") !== theirs.replace("d,", ",") || mine === theirs) return false;
  try {
    const o: Opts = c.fn === "ets" ? camelOptions(c.opts) : { frequency: Number(c.input.frequency), model: String(c.input.model) };
    const ic = String(c.opts.ic ?? "aicc") as "aic" | "aicc" | "bic";
    const fit = (damped: boolean): number => ets(nums(c.input.x), { ...o, damped })[ic];
    const rDamped = /d,/.test(theirs);
    return fit(rDamped) >= fit(!rDamped);
  } catch { return false; }
};
/** HoltWinters: rStats.js's SSE is clearly below R's */
const lowerSse = (c: FuzzCase): boolean => { const a = nums(ours(c)?.SSE)[0], e = nums((c.r.value as Record<string, unknown> | undefined)?.SSE)[0]; return a !== undefined && e !== undefined && a < e * (1 - 1e-4); };
/** the largest relative difference of a field below tol */
const within = (c: FuzzCase, field: string, tol: number): boolean => {
  const v = ours(c); const e = nums((c.r.value as Record<string, unknown> | undefined)?.[field]);
  if (v === undefined || e.length === 0) return false;
  const a = [v[field]].flat() as number[];
  return a.length === e.length && e.every((x, i) => Math.abs(a[i]! - x) <= tol * Math.abs(x));
};
const D0808 = "D0808: far from unit scale R's fits overflow or underflow (L-BFGS-B's \"needs finite values\", \"No model able to be fitted\", \"Unable to estimate a model\", -Inf limits) or its optimiser's absolute stopping rule stops early (series below 1e-3); rStats.js fits the series divided by a power of two";
const SHORT = "D1241 (NEW-ts-29): ets on at most 5 values: on clean short series R and rStats.js give the same model, warnings and forecasts (162 of 192 designed calls, experiments/check1351-p2j-ets-short1.txt); they differ (a) on two values with a trend, where the squared errors are minimal along a valley and each optimiser stops at another point of it (both: sigma2 equal, alpha and beta not), and (b) for AAA on m < n < 2m values, where R keeps its starting parameters with sigma2 NaN and NA forecasts and rStats.js refuses (design); the fuzz cases meet these with missing values, constants or far scales added (UNRESOLVED-ts-5, settled)";
const CONSTANT = "D0814: a constant series: rStats.js fits the model asked for at its starting parameters with sigma2 0; R's fit is rounding noise (any alpha, a damped trend chosen, forecasts from simulated paths that explode, NA)";
const KNOWN: KnownFuzz[] = [
  // HoltWinters and its predictions
  { fn: "HoltWinters", when: (c) => farScale(c) && (c.r.error !== undefined || rWarns(c, /Inf replaced/)), reason: D0808 },
  { fn: "HoltWinters", when: (c) => lowerSse(c), reason: "D1715: R's search stops at the higher of several minima of the SSE" },
  { fn: "HoltWinters", when: (c) => exactConstant(c), reason: "D0980: a series fitted exactly (a constant): the SSE does not depend on the smoothing parameters; R's L-BFGS-B stops at one value, rStats.js at another" },
  { fn: "predict.HoltWinters", when: (c) => farScale(c), reason: D0808 },
  // (a fit of #953's series: R's SSE 94251.268, rStats.js's 94079.406)
  { fn: "predict.HoltWinters", when: (c) => Math.abs(holtWinters(nums(c.input.x), { frequency: Number(c.input.frequency), ...(c.input.gamma === false ? { gamma: false } : {}) }).SSE - 94079.406) < 0.001, reason: "D1715: R's search stops at the higher of several minima of the SSE" },
  { fn: "predict.HoltWinters", when: (c) => within(c, "fit", 1e-4), reason: "D0802: R's L-BFGS-B stops short of the minimum (case 288: R's SSE 300071.4763724, rStats.js's 300071.4763706; experiments/check1351-p2i-expsmooth-probe2.txt), which moves the predictions by about 1e-6 relative" },
  // ets
  { fn: "ets", when: (c) => exactConstant(c) || constantAfterBoxCox(c), reason: CONSTANT },
  { fn: "ets", when: (c) => short(c), reason: SHORT },
  // (D0808's case of R's error far from unit scale, #397, and D0802's other damping, #379: forecast 9.1.0 fits #397,
  // whose Box-Cox transformation is constant, and chooses rStats.js's model for #379, 385, 387 and 518)
  { fn: "ets", when: (c) => betterOptimum(c), reason: "D0802: R's optimiser stops at a worse point (or does not reach the better model): rStats.js's chosen fit has the smaller information criterion" },
  { fn: "ets", when: (c) => { const o = observed(c); return Math.max(...o) - Math.min(...o) < 1e-11 * Math.max(...o) && within(c, "loglik", 1e-6); },
    reason: "D0808's kind: a series of 1e8 with a spread of 1e-5, a few digits above rounding: the log-likelihoods agree to 1e-6 and rounding decides beta (R 1.013e-4, rStats.js its lower bound 1e-4)" },
  // (D1241 NEW-ts-33, two models nearly tied: the case had a missing value, and from 1.48.0 the multiplicative
  // log-likelihood counts log|mu| at the missing times as R's, D1557, so that both choose the same model)
  { fn: "ets", when: (c) => naAmongFirst(c), reason: "D0957 and D0812: a missing value among the first 10 observations: R fits from other initial states (its fits there can have infinite log-likelihoods)" },
  { fn: "ets", when: (c) => c.opts.model === undefined && observed(c).length === series(c).length && Math.max(...observed(c).map(Math.abs)) < 1.5e-8 && (c.r.value as { method?: string } | undefined)?.method === "Simple exponential smoothing",
    reason: "D1243 (NEW-ts-27): R's ets takes a series as constant when its first value is below 1.5e-8 in size and the mean absolute difference from it is below 1.5e-8 (all.equal compares absolutely there): simple exponential smoothing for any series near 1e-300; rStats.js compares relatively (experiments/check1351-p2i-expsmooth-probe1.txt)" },
  // forecast.ets
  { fn: "forecast.ets", when: (c) => exactConstant(c), reason: CONSTANT },
  { fn: "forecast.ets", when: (c) => short(c), reason: SHORT },
  // (#606, D1244: rStats.js fits it from 1.50.0; both sets of forecasts are near 0 beside compareCall's tolerance, which is
  // absolute below 1, so the case counts as agreeing, though R's -4e-290 is no forecast of a series of 2e-299)
  { fn: "forecast.ets", when: (c) => rChoseOtherDamping(c), reason: "D0802: R chose the other damping; rStats.js's fit of R's model has the larger AICc (R's optimiser stops at a worse point)" },
  { fn: "forecast.ets", when: (c) => naAmongFirst(c), reason: "D0957 and D0812: a missing value among the first 10 observations: R fits from other initial states" },
  { fn: "forecast.ets", when: (c) => has(c, "largeN"), reason: "D0802: R's optimiser stops at a worse point (the ets fit of the same series: rStats.js's log-likelihood is higher)" },
  // ses, holt, hw, thetaf, croston
  ...(["ses", "holt", "hw", "thetaf"] as const).flatMap((fn): KnownFuzz[] => [
    // (thetaf's constant cases with missing values agree with R from 1.47.0, when thetaf stopped refusing them, D1443;
    // ses's from forecast 9.1.0, which fits them)
    ...(fn === "thetaf" || fn === "ses" ? [] : [{ fn, when: (c: FuzzCase) => exactConstant(c), reason: CONSTANT }]),
    ...(fn === "hw" ? [] : [{ fn, when: short, reason: SHORT }]),
    { fn, when: (c) => farScale(c), reason: D0808 },
    // (forecast 9.1.0 fits the series with missing values of this experiment that 9.0.2 could not, D1242: see
    // test/fuzz1351-na-ts.test.ts for those it still cannot; a missing value among the first observations, D0957)
    ...(fn === "ses" ? [{ fn, when: (c: FuzzCase) => naAmongFirst(c), reason: "D0957 and D0812: a missing value among the first 10 observations: R fits from other initial states" }] : []),
    { fn, when: (c) => has(c, "largeN"), reason: "D0802: R's optimiser stops at a worse point (the ets fit of the same series: rStats.js's log-likelihood is higher)" },
  ]),
  { fn: "ses", when: (c) => has(c, "na") && within(c, "mean", 1e-4), reason: "D0812: missing values skipped by the filter; R's likelihood counts the length, which moves the optimum (relative 1e-5 in the forecasts)" },
];

describe("fuzz1351-timeseries-expsmooth: exponential smoothing on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
