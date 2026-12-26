// forecast's STL forecasts, the generic forecast of a series and tslm on covering arrays of their options and the input
// axes (1.35.1 P2, briefs/check-1.35.1.ja.md; experiments/fuzz1351-timeseries-fcstl.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-timeseries-fcstl.json): stlf, stlm, forecastStlm (forecast.stlm), forecast and
// tslm. The calls and the known differences of the test files of the experiment, split to stay under 40 s each
// (1.35.1 P2k): fuzz1351-timeseries-fcstl.test.ts (stlf, and the check of the split), -stlm.test.ts (stlm and
// forecast.stlm), -forecast.test.ts (forecast of a series) and -tslm.test.ts (tslm). See test/helpers/fuzz.ts.
import { ets, forecast, forecastStlm, stlf, stlm, tslm } from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzzPart, nums, onceEach, type FuzzCall, type FuzzCase, type FuzzPart, type KnownFuzz } from "./helpers/fuzz.js";
import { compareCall, type Fields } from "./helpers/degenerate.js";

export const EXP = "fuzz1351-timeseries-fcstl";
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

// R's log-likelihood of the model behind the forecasts (stlf, stlm, forecast) is not compared: it is read by the known
// differences (rStats.js's fit at least as good where the forecasts differ)
const SKIP_LL = { skip: ["loglik"] };
export const CALLS: Record<string, FuzzCall> = {
  stlf: { call: (i, o) => warned(() => { const r = stlf(nums(i.x), withLevel(o)); return { ...fc(r), loglik: r.model?.loglik }; }), options: SKIP_LL },
  stlm: {
    call: (i, o) => warned(() => { const s = stlm(nums(i.x), o as Opts); return { fitted: s.fitted, residuals: s.residuals, loglik: s.model.loglik, warnings: s.warnings }; }),
    keepStrings: true, options: SKIP_LL,
  },
  "forecast.stlm": {
    call: (i, o) => warned(() => fc(forecastStlm(stlm(nums(i.x), { frequency: Number(i.frequency), method: i.method as Opts }), withLevel(o)))),
  },
  forecast: { call: (i, o) => warned(() => fc(forecast(nums(i.x), withLevel(o)))), options: SKIP_LL },
  tslm: {
    call: (i, o) => warned(() => { const m = tslm(nums(i.x), o as Opts); return { coef: m.coefficients, names: m.coefficientNames, fitted: m.fitted, residuals: m.residuals, warnings: m.warnings }; }),
  },
};

// ---- the known differences ----
const CACHED = onceEach(CALLS);
/** rStats.js's record of a case (undefined where it throws) */
const js = (c: FuzzCase): Fields | undefined => {
  try {
    return CACHED[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
  } catch {
    return undefined;
  }
};
const series = (c: FuzzCase): number[] => nums(c.input.x);
const observed = (c: FuzzCase): number[] => series(c).filter((v) => !Number.isNaN(v));
const maxAbs = (c: FuzzCase): number => Math.max(0, ...observed(c).map(Math.abs));
const has = (c: FuzzCase, axis: string): boolean => (c.axes ?? []).includes(axis);
/** the series far from unit scale (beyond 1e+-100) */
const farScale = (c: FuzzCase): boolean => { const m = maxAbs(c); return m > 1e100 || (m > 0 && m < 1e-100); };
/** a series below 1e-3 in size (R's ets optimiser stops by an absolute rule there: D0808) */
const tiny = (c: FuzzCase): boolean => { const m = maxAbs(c); return m > 0 && m < 1e-3; };
const exactConstant = (c: FuzzCase): boolean => { const o = observed(c); return o.length > 1 && o.every((v) => v === o[0]); };
const rWarns = (c: FuzzCase, re: RegExp): boolean => ((c.r.warnings as string[] | undefined) ?? []).some((w) => re.test(w));
/** rStats.js's log-likelihood of the model behind the forecasts at least R's (R's optimiser stopped short: D0802) */
const notWorse = (c: FuzzCase, ll: number | undefined): boolean => {
  const r = nums((c.r.value as Record<string, unknown> | undefined)?.loglik)[0];
  return r !== undefined && ll !== undefined && Number.isFinite(r) && ll >= r - 1e-9;
};
/** forecast of a series: the ets fit behind it refitted (forecast gives no model) */
const forecastLoglik = (c: FuzzCase): number | undefined => {
  try {
    return ets(series(c), { frequency: c.opts.frequency === undefined ? 1 : Number(c.opts.frequency) }).loglik;
  } catch {
    return undefined;
  }
};
const D0808 = "D0808: far from unit scale (beyond 1e+-100) R's fits overflow or underflow (NaN or infinite limits, \"No model able to be fitted\", \"Unable to estimate a model\", rounding noise for residuals that are 0); rStats.js fits the series divided by a power of two";
const TINY = "D0808: a series below 1e-3 in size: R's ets optimiser stops by its absolute rule (another model, or other parameters); rStats.js's fit does not depend on the scale";
const D0802 = "D0802: R's ets optimiser stops at a worse point (rStats.js's log-likelihood of the model behind the forecasts at least R's, checked here)";
const mean = (c: FuzzCase): number => { const o = observed(c); return o.reduce((a, b) => a + b, 0) / o.length; };
/** a Box-Cox transformation of a series near 1e8 or beyond (its relative differences are lost to rounding) */
const boxCoxFar = (c: FuzzCase): boolean => c.opts.lambda !== undefined && Math.abs(mean(c)) >= 1e6;
const NEW_TS_42 = "D1235 (NEW-ts-42, both): a series whose level is 1e10 times its spread or more (1e8 plus differences of 1e-5), or a Box-Cox transformation of a series near 1e8: what is left of its relative differences is a few digits above the rounding, so both fits are rough (another model, or parameters of any size)";
export const KNOWN: KnownFuzz[] = [
  ...["stlf", "stlm", "forecast.stlm", "forecast", "tslm"].map((fn) => ({ fn, when: farScale, reason: D0808 })),
  ...["stlf", "forecast.stlm"].map((fn) => ({
    fn,
    when: exactConstant,
    reason: "D0814: a constant series: its seasonally adjusted series is STL's rounding noise around the constant, on which the choice between additive and multiplicative errors (and R's intervals) rests",
  })),
  // (stlm with a Box-Cox lambda, biasadj and a missing value, D1247: forecast 9.1.0 takes the variance of the observed
  // residuals, as rStats.js; 9.0.2 gave NA fitted values)
  { fn: "stlm", when: boxCoxFar, reason: NEW_TS_42 },
  // (#387: values of 1e8 that differ by 1e-5; rStats.js's further starts of 1.50.0 reach a damped trend, R chooses no trend)
  { fn: "forecast.stlm", when: (c) => Math.abs(mean(c)) >= 1e10 * (Math.max(...observed(c)) - Math.min(...observed(c))), reason: NEW_TS_42 },
  {
    fn: "forecast",
    when: (c) => series(c).length <= 5,
    reason: "D1241 (NEW-ts-29): ets on at most 5 values (forecast of 4 or 5 values): R's simple fits there differ with missing values, constants or far scales added (experiments/check1351-p2j-ets-short1.txt)",
  },
  // (forecast of a series, the same rule: no case is left with forecast 9.1.0)
  ...["forecast.stlm"].map((fn) => ({
    fn,
    when: (c: FuzzCase) => has(c, "na") && series(c).slice(0, 10).some(Number.isNaN),
    reason: "D0957 and D0812: a missing value among the first 10 observations (of the series, or of its seasonally adjusted series): R's ets fits from other initial states (another model; forecast 9.0.2 warned \"1 missing value deleted\", 9.1.0 does not)",
  })),
  {
    fn: "forecast.stlm",
    when: (c) => series(c).some(Number.isNaN) && compareCall(c.r, () => js(c) as Fields, { skip: ["lower", "upper"] }).length === 0,
    reason: "1.49.2: a missing value: R's variance of an ets fit is the sum of squares of the observed errors over the length of the series less the parameters, so its limits are too narrow; rStats.js divides by the number of observed values less them (everything but the limits agrees, checked here)",
  },
  // (stlf's tiny series agree since its missing values are interpolated as R's: experiments/check1351-ts9-log.md)
  { fn: "forecast", when: tiny, reason: TINY },
  ...["stlf", "stlm"].map((fn) => ({ fn, when: (c: FuzzCase) => notWorse(c, js(c)?.loglik as number | undefined), reason: D0802 })),
  {
    fn: "stlf",
    when: (c) => {
      const m = String(js(c)?.method ?? ""); const r = String((c.r.value as { method?: string } | undefined)?.method ?? "");
      const o = observed(c);
      return Math.max(...o) - Math.min(...o) < 1e-3 && m !== r && m.replace(/ETS\([AM],/, "ETS(") === r.replace(/ETS\([AM],/, "ETS(");
    },
    reason: "D0808's kind (TINY): a series of 1e8 whose spread is below 1e-3 (the offset and 2^-20: 1e-5, about a thousand ulps of the level): the log-likelihoods of additive and multiplicative errors agree to 1e-4 and R's optimiser stops by its absolute rule, so the choice between A and M differs (R's M 135.17283 against rStats.js's M 135.17270 and A 135.17268; or rStats.js's M 778.583 above R's 778.455); experiments/check1351-ts9-log.md (UNRESOLVED-ts-9 was the missing value, fixed)",
  },
  { fn: "forecast", when: (c) => notWorse(c, forecastLoglik(c)), reason: D0802 },
];

export const PARTS: FuzzPart[] = [
  { name: "stlf", fns: ["stlf"], select: () => true },
  { name: "stlm", fns: ["stlm", "forecast.stlm"], select: () => true },
  { name: "forecast", fns: ["forecast"], select: () => true },
  { name: "tslm", fns: ["tslm"], select: () => true },
];
export const ownerOf = (k: KnownFuzz): string => PARTS.find((p) => p.fns.includes(k.fn))!.name;
export const checkPart = (name: string): Record<string, number> => checkFuzzPart(EXP, CALLS, KNOWN, PARTS, name, ownerOf);
