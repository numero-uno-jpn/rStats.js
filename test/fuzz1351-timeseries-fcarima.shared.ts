// forecast's ARIMA functions on covering arrays of their options and the input axes (1.35.1 P2,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-timeseries-fcarima.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-timeseries-fcarima.json): forecastArima (Arima), forecastFromArima
// (forecast.Arima) and autoArima (auto.arima). The calls and the known differences of the test files of the experiment,
// split to stay under 40 s each (1.35.1 P2k): fuzz1351-timeseries-fcarima.test.ts (Arima and forecast.Arima, and the
// check of the split), -auto1.test.ts, -auto2.test.ts and -auto3.test.ts (auto.arima of the array seeds 1351001-1351002
// with largeN, 1351003-1351004 and the later seeds). See test/helpers/fuzz.ts.
import { autoArima, forecastArima, forecastFromArima } from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzzPart, nums, onceEach, type FuzzCall, type FuzzCase, type FuzzPart, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

export const EXP = "fuzz1351-timeseries-fcarima";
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
/** rStats.js's options from the record (vectors as arrays, the regressors as columns, xregNames as strings) */
const fitOpts = (o: Opts): Opts => {
  const r: Opts = { ...o };
  // (Arima's seasonal order; auto.arima's seasonal is a boolean and stays one: the earlier form made seasonal false an
  // array, which autoArima took as true)
  for (const k of ["order", "seasonal"]) if (r[k] !== undefined && typeof r[k] !== "boolean") r[k] = nums(r[k]);
  if (r.xreg !== undefined) r.xreg = (r.xreg as unknown[]).map(nums);
  if (r.xregNames !== undefined) r.xregNames = [r.xregNames].flat().map(String);
  if (Array.isArray(r.lambda)) r.lambda = r.lambda[0];
  return r;
};
type Fit = ReturnType<typeof forecastArima>;
const fitFields = (f: Fit): Fields => ({
  coef: f.coef, names: f.coefNames, sigma2: f.sigma2, loglik: f.loglik, aic: f.aic, aicc: f.aicc, bic: f.bic, arma: f.arma,
  residuals: f.residuals, fitted: f.fitted, lambda: f.lambda === null ? [] : [f.lambda], warnings: f.warnings,
});
const fcFit = (i: FuzzCase["input"]): Fit => {
  const x = nums(i.x);
  const f = i.frequency === undefined ? {} : { frequency: Number(i.frequency) };
  switch (i.fit) {
    case "drift": return forecastArima(x, { ...f, order: [0, 1, 1], includeDrift: true });
    case "seasonal": return forecastArima(x, { ...f, order: [1, 0, 0], seasonal: [0, 1, 1], lambda: 0.5 });
    case "xreg": return forecastArima(x, { ...f, order: [1, 0, 0], xreg: [nums(i.xreg)] });
    default: return forecastArima(x, { ...f, order: [1, 0, 0] });
  }
};

export const CALLS: Record<string, FuzzCall> = {
  Arima: { call: (i, o) => warned(() => fitFields(forecastArima(nums(i.x), fitOpts(o)))), keepStrings: true },
  "forecast.Arima": {
    call: (i, o) => warned(() => {
      const r = forecastFromArima(fcFit(i), { ...o, ...(o.level !== undefined ? { level: nums(o.level) } : {}), ...(o.xreg !== undefined ? { xreg: (o.xreg as unknown[]).map(nums) } : {}) } as Opts);
      return { mean: r.mean, lower: r.lower.flat(), upper: r.upper.flat(), method: r.method, warnings: r.warnings };
    }),
    // R's log-likelihood of the fit is not compared: the known differences read it (D1034)
    options: { skip: ["loglik"] },
  },
  "auto.arima": { call: (i, o) => warned(() => fitFields(autoArima(nums(i.x), fitOpts(o)))), keepStrings: true },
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
const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const observed = (c: FuzzCase): number[] => nums(c.input.x).filter((v) => !Number.isNaN(v));
const maxAbs = (c: FuzzCase): number => Math.max(0, ...observed(c).map(Math.abs));
/** the series far from unit scale (beyond 1e+-100) */
const farScale = (c: FuzzCase): boolean => { const m = maxAbs(c); return m > 1e100 || (m > 0 && m < 1e-100); };
const exactConstant = (c: FuzzCase): boolean => { const o = observed(c); return o.length > 1 && o.every((v) => v === o[0]); };
/** R's fit stops in its optimiser or linear algebra */
const R_FIT_FAILS = /initial value in 'vmmin' is not finite|non-finite value supplied by optim|non-finite finite-difference value|Lapack routine dgesv: system is exactly singular|system is computationally singular|attempt to set an attribute on NULL|non-stationary AR part from CSS/;
const rFitFails = (c: FuzzCase): boolean => c.r.error !== undefined && R_FIT_FAILS.test(c.r.error);
/** rStats.js's log-likelihood is at least R's (R's optimiser stopped short: D1034) */
/** rStats.js's and R's warnings are the same (a known difference of the values must not hide one of the warnings) */
const sameWarnings = (c: FuzzCase): boolean => {
  const j = js(c);
  const a = [...new Set(((j?.warnings as string[] | undefined) ?? []))].sort();
  const e = [...new Set((c.r.warnings as string[] | undefined) ?? [])].sort();
  return j !== undefined && JSON.stringify(a) === JSON.stringify(e);
};
const notWorse = (c: FuzzCase): boolean => {
  const r = nums(rValue(c).loglik)[0];
  const j = js(c);
  return r !== undefined && j !== undefined && Number.isFinite(r) && Number(j.loglik) >= r - 1e-9 && sameWarnings(c);
};
/** a Box-Cox transformation (lambda given or "auto") of a series near 1e8 or beyond (its relative differences are lost to rounding) */
const boxCoxFar = (c: FuzzCase): boolean => {
  const o = observed(c);
  return c.opts.lambda !== undefined && Math.abs(o.reduce((a, b) => a + b, 0) / o.length) >= 1e6;
};
/** the level of the series 1e10 times its spread or more (1e8 plus differences of 1e-5: what is left is a few digits) */
const levelFar = (c: FuzzCase): boolean => {
  const o = observed(c); const sp = Math.max(...o) - Math.min(...o);
  return sp > 0 && Math.abs(o.reduce((a, b) => a + b, 0) / o.length) >= 1e10 * sp;
};
const num = (v: unknown): number | undefined => (v === undefined ? undefined : Number(v));
/** the orders of R's chosen model (arma: p, q, P, Q, period, d, D) */
const rArma = (c: FuzzCase): number[] => nums(rValue(c).arma);
/** R's chosen order above the floor of a fractional maximum order (R's stepwise search raises an order below its maximum) */
const aboveFractionalMax = (c: FuzzCase): boolean => {
  const a = rArma(c);
  if (a.length === 0 || c.opts.stepwise === false) return false;
  const over = (k: string, v: number | undefined): boolean => { const m = num(c.opts[k]); return m !== undefined && m > 0 && m % 1 !== 0 && v !== undefined && v > Math.floor(m); };
  return over("max.p", a[0]) || over("max.q", a[1]) || over("maxSeasonalP", a[2]) || over("maxSeasonalQ", a[3]);
};
/** auto.arima's options (R's names in the record; the seasonal ones under rStats.js's names) */
const opt = (c: FuzzCase, k: string): number | undefined => num(c.opts[k]);
/**
 * The number of starting models of auto.arima's stepwise search (R's trace: the start model, (0,d,0), (1,d,0) unless
 * the AR orders are limited to 0, (0,d,1) unless the MA orders are, and (0,d,0) without the constant where a constant
 * is allowed), with the differencing orders of rStats.js's fit (experiments/check1351-p2k-autoarima-probe2.txt)
 */
const startingModels = (c: FuzzCase): number | undefined => {
  const j = js(c);
  const arma = (j?.arma as number[] | undefined) ?? undefined;
  if (arma === undefined) return undefined;
  const d = arma[5]!, D = arma[6]!, seasonal = arma[4]! > 1 && c.opts.seasonal !== false;
  const lim = (k: string, def: number): number => Math.max(0, opt(c, k) ?? def);
  // (R fits the (1,d,0) and (0,d,1) models for a fractional maximum below 1 too: max.q 0.5 counts)
  const ar = lim("max.p", 5) > 0 || (seasonal && lim("maxSeasonalP", 2) > 0);
  const ma = lim("max.q", 5) > 0 || (seasonal && lim("maxSeasonalQ", 2) > 0);
  const constant = d + D <= 1 && (d + D === 0 ? c.opts.allowmean !== false : c.opts.allowdrift !== false);
  return 2 + (ar ? 1 : 0) + (ma ? 1 : 0) + (constant ? 1 : 0);
};
const FITS = ["Arima", "forecast.Arima", "auto.arima"];
export const KNOWN: KnownFuzz[] = [
  ...FITS.map((fn) => ({ fn, when: farScale, reason: "D0808: far from unit scale (beyond 1e+-100) R's fits overflow or underflow; rStats.js fits the series divided by a power of two" })),
  ...FITS.map((fn) => ({
    fn,
    when: (c: FuzzCase) => exactConstant(c) && rFitFails(c),
    reason: "D1234 (NEW-ts-39, r-fails): ARIMA fits of a constant series: R stops in its optimiser or its linear algebra; rStats.js returns the fit of the constant",
  })),
  ...FITS.map((fn) => ({
    fn,
    when: (c: FuzzCase) => observed(c).length <= 5 && (rFitFails(c) || c.r.error === undefined || /^No ARIMA model (able to be|could be) estimated\.?$/.test(c.r.error ?? "") || /^No suitable ARIMA model found\.?$/.test(c.r.error ?? "")),
    reason: "D1234 (NEW-ts-40, both): ARIMA fits of at most five values: the likelihood is flat or unbounded, so R's CSS start or optimiser fails or stops elsewhere than rStats.js's",
  })),
  ...["Arima", "auto.arima"].map((fn) => ({ fn, when: notWorse, reason: "D1034: R's optim stops short of the maximum likelihood (rStats.js's log-likelihood at least R's and the warnings the same, checked here)" })),
  {
    fn: "Arima",
    when: (c) => c.opts["include.drift"] === true && c.opts.xreg !== undefined && rFitFails(c),
    reason: "D1245 (NEW-ts-48, r-fails): Arima with a drift and the trend regressor (the experiment's first column, the drift divided by n and rounded to 3 digits): the two are collinear up to the rounding, and R's optimiser stops on that regression (\"non-finite value supplied by optim\"); rStats.js returns a fit",
  },
  {
    fn: "forecast.Arima",
    when: (c) => {
      const r = nums(rValue(c).loglik)[0];
      let ll: number | undefined;
      try { ll = fcFit(c.input).loglik; } catch { ll = undefined; }
      return r !== undefined && ll !== undefined && Number.isFinite(r) && ll >= r - 1e-9;
    },
    reason: "D1034: R's optim stops short of the maximum likelihood of the fit behind the forecasts (rStats.js's log-likelihood at least R's, checked here)",
  },
  {
    fn: "forecast.Arima",
    when: (c) => (c.axes ?? []).includes("largeN"),
    reason: "D1034: the AR(1) fit of 10000 values stops short of the maximum in R (the forecasts 1e-5 apart; Arima's largeN case of the same series, checked by its log-likelihood)",
  },
  { fn: "auto.arima", when: levelFar, reason: "D1235 (NEW-ts-42, both): a series whose level is 1e10 times its spread or more: R takes it for a constant (ARIMA(0,0,0) and its mean, whatever d), rStats.js fits it" },
  ...["Arima", "auto.arima"].map((fn) => ({
    fn,
    when: boxCoxFar,
    reason: "D1235 (NEW-ts-42, both): a Box-Cox transformation of a series near 1e8 leaves its relative differences of 1e-7 to rounding, so both fits are rough (coefficients 1e-2 apart, or of any size)",
  })),
  {
    fn: "auto.arima",
    when: (c) => {
      const j = js(c);
      const arma = j?.arma as number[] | undefined;
      return c.r.error === "attempt to set an attribute on NULL" && arma !== undefined && arma.slice(0, 4).every((v) => v === 0) && !((j!.names as string[]).some((n) => n === "intercept" || n === "drift"));
    },
    reason: "D1245 (NEW-ts-41, r-fails): auto.arima whose chosen model has no ARMA coefficient, mean or drift (ARIMA(0,d,0), regressors at most: allowmean or allowdrift false): R fails (\"attempt to set an attribute on NULL\"); rStats.js returns the fit",
  },
  {
    fn: "auto.arima",
    when: (c) => { const k = startingModels(c); const nm = opt(c, "nmodels"); return c.r.error === "subscript out of bounds" && c.opts.stepwise !== false && nm !== undefined && (k === undefined || nm < k); },
    reason: "D1245 (NEW-ts-44, r-fails, was UNRESOLVED-ts-8): auto.arima's stepwise search with nmodels below the number of its starting models (4 or 5: experiments/check1351-p2k-autoarima-probe2.txt, counted here) fails in R (\"subscript out of bounds\"); rStats.js fits the first nmodels of them (none for 0: no suitable model)",
  },
  {
    fn: "auto.arima",
    when: aboveFractionalMax,
    reason: "D1246 (NEW-ts-46, design): a fractional maximum order (0.5): R's stepwise search raises an order while it is below the maximum, so it reaches one above it (ar1 for max.p 0.5, ma1 for max.q 0.5: experiments/check1351-p2k-autoarima-probe1.txt, checked here from R's orders); rStats.js keeps the orders at most the maximum",
  },
  {
    fn: "auto.arima",
    when: (c) => ["max.p", "max.q", "maxSeasonalP", "maxSeasonalQ"].some((k) => (opt(c, k) ?? 0) < 0) && /^No suitable ARIMA model found\.?$/.test(c.r.error ?? ""),
    reason: "D1246 (NEW-ts-49, design): negative maximum orders are 0 in rStats.js, which is R's choice in every probe (experiments/check1351-p2k-autoarima-probe1.txt) but not with every combination of options: with max.p and max.q -1 and allowmean false R finds no model; rStats.js fits the orders 0",
  },
  {
    fn: "auto.arima",
    when: (c) => opt(c, "lambda") === 0 && observed(c).some((v) => v < 0) && (c.r.warnings as string[] | undefined)?.includes("NaNs produced") === true && JSON.stringify(nums(rValue(c).arma)) === JSON.stringify(js(c)?.arma),
    reason: "D0926 (NEW-ts-50, warning, D0926's kind): lambda 0 on a series with negative values: the Box-Cox log is NaN there, which both treat as missing (the same model); R's log warns \"NaNs produced\" (in BoxCox, Arima and both searches: experiments/check1351-ts10-probe1.txt), rStats.js does not (UNRESOLVED-ts-10 was this)",
  },
  {
    fn: "auto.arima",
    when: (c) => (opt(c, "D") ?? 0) < 0,
    reason: "D1246 (NEW-ts-45, design): auto.arima with a negative D is an error; R ignores it for a model that is not seasonal, fits a model without the seasonal difference and without a mean (far below the likelihood of D = 0) for a seasonal one (experiments/check1351-p2k-autoarima-probe1.txt), or fails (\"attempt to set an attribute on NULL\")",
  },
];

export const PARTS: FuzzPart[] = [
  { name: "arima", fns: ["Arima", "forecast.Arima"], select: () => true },
  { name: "auto1", fns: ["auto.arima"], select: (c) => c.set === undefined || c.set <= 1351002 },
  { name: "auto2", fns: ["auto.arima"], select: (c) => c.set !== undefined && c.set > 1351002 && c.set <= 1351004 },
  { name: "auto3", fns: ["auto.arima"], select: (c) => c.set !== undefined && c.set > 1351004 },
];
// a known difference of auto.arima is checked for staleness in the part of seeds 1351003-1351004 (it is optional in the
// others), those that only other seeds meet in their part
const OWNERS: [RegExp, string][] = [[/\(NEW-ts-49\b/, "auto1"], [/\(NEW-ts-50\b/, "auto3"]];
export const ownerOf = (k: KnownFuzz): string => (k.fn !== "auto.arima" ? "arima" : OWNERS.find(([re]) => re.test(k.reason))?.[1] ?? "auto2");
export const checkPart = (name: string): Record<string, number> => checkFuzzPart(EXP, CALLS, KNOWN, PARTS, name, ownerOf);
