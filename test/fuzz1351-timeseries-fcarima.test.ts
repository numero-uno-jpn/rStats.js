// forecast's ARIMA functions on covering arrays of their options and the input axes (1.35.1 P2,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-timeseries-fcarima.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-timeseries-fcarima.json): forecastArima (Arima), forecastFromArima
// (forecast.Arima) and autoArima (auto.arima). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { autoArima, forecastArima, forecastFromArima } from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzz, nums, onceEach, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-fcarima";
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
  for (const k of ["order", "seasonal"]) if (r[k] !== undefined) r[k] = nums(r[k]);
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

const CALLS: Record<string, FuzzCall> = {
  Arima: { call: (i, o) => warned(() => fitFields(forecastArima(nums(i.x), fitOpts(o)))), keepStrings: true },
  "forecast.Arima": {
    call: (i, o) => warned(() => {
      const r = forecastFromArima(fcFit(i), { ...o, ...(o.level !== undefined ? { level: nums(o.level) } : {}), ...(o.xreg !== undefined ? { xreg: (o.xreg as unknown[]).map(nums) } : {}) } as Opts);
      return { mean: r.mean, lower: r.lower.flat(), upper: r.upper.flat(), method: r.method, warnings: r.warnings };
    }),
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
const notWorse = (c: FuzzCase): boolean => {
  const r = nums(rValue(c).loglik)[0];
  const j = js(c);
  return r !== undefined && j !== undefined && Number.isFinite(r) && Number(j.loglik) >= r - 1e-9;
};
/** a Box-Cox transformation of a series near 1e8 or beyond (its relative differences are lost to rounding) */
const boxCoxFar = (c: FuzzCase): boolean => {
  const o = observed(c);
  return c.opts.lambda !== undefined && Math.abs(o.reduce((a, b) => a + b, 0) / o.length) >= 1e6;
};
const FITS = ["Arima", "forecast.Arima", "auto.arima"];
const KNOWN: KnownFuzz[] = [
  ...FITS.map((fn) => ({ fn, when: farScale, reason: "D0808: far from unit scale (beyond 1e+-100) R's fits overflow or underflow; rStats.js fits the series divided by a power of two" })),
  ...FITS.map((fn) => ({
    fn,
    when: (c: FuzzCase) => exactConstant(c) && rFitFails(c),
    reason: "NEW-ts-39 (r-fails): ARIMA fits of a constant series: R stops in its optimiser or its linear algebra; rStats.js returns the fit of the constant",
  })),
  ...FITS.map((fn) => ({
    fn,
    when: (c: FuzzCase) => observed(c).length <= 5 && (rFitFails(c) || c.r.error === undefined || c.r.error === "No ARIMA model able to be estimated"),
    reason: "NEW-ts-40 (both): ARIMA fits of at most five values: the likelihood is flat or unbounded, so R's CSS start or optimiser fails or stops elsewhere than rStats.js's",
  })),
  ...["Arima", "auto.arima"].map((fn) => ({ fn, when: notWorse, reason: "D1034: R's optim stops short of the maximum likelihood (rStats.js's log-likelihood at least R's, checked here)" })),
  {
    fn: "forecast.Arima",
    when: (c) => (c.axes ?? []).includes("largeN"),
    reason: "D1034: the AR(1) fit of 10000 values stops short of the maximum in R (the forecasts 1e-5 apart; Arima's largeN case of the same series, checked by its log-likelihood)",
  },
  {
    fn: "Arima",
    when: boxCoxFar,
    reason: "NEW-ts-42 (both): a Box-Cox transformation of a series near 1e8 (lambda given or \"auto\": -0.9 at the end of the search) leaves its relative differences of 1e-7 to rounding, so both fits are rough (coefficients 1e-2 apart or, for lambda -0.9, of any size)",
  },
  {
    fn: "auto.arima",
    when: (c) => c.r.error === "attempt to set an attribute on NULL" && (js(c)?.coef as number[] | undefined)?.length === 0,
    reason: "NEW-ts-41 (r-fails): auto.arima whose chosen model has no coefficient (ARIMA(0,d,0) without a mean or drift: allowmean false): R fails (\"attempt to set an attribute on NULL\"); rStats.js returns the fit (sigma2 and the log-likelihood)",
  },
  {
    fn: "auto.arima",
    when: (c) => c.r.error === "subscript out of bounds" || c.r.error === "No suitable ARIMA model found",
    reason: "UNRESOLVED-ts-8 (one look, fuzz1351-timeseries-fcarima): auto.arima stops with \"subscript out of bounds\" (20 cases, mostly with ties and an outlier, often with xreg and allowdrift false) or \"No suitable ARIMA model found\" (start orders 0 and max.d 0) for combinations of its options whose rule is not settled; rStats.js returns a model",
  },
];

describe("fuzz1351-timeseries-fcarima: forecast's ARIMA functions on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
