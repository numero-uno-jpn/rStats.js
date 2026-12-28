// ARIMA fits and their tools on covering arrays of their options and the input axes (1.35.1 P2,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-timeseries-arima.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-timeseries-arima.json): arima, predictArima (predict.Arima), arima0, arimaorder,
// tsdiag (the numbers of R's plot) and makeArima (makeARIMA). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { arima, arima0, arimaorder, makeArima, predictArima, structTS, tsdiag } from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzz, nums, onceEach, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-arima";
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
const triple = (v: unknown): [number, number, number] => nums(v) as [number, number, number];
/** rStats.js's arima options from the record (vectors as arrays, the regressors as columns) */
const arimaOpts = (o: Opts): Opts => {
  const r: Opts = { ...o };
  if (r.order !== undefined) r.order = triple(r.order);
  if (r.seasonal !== undefined) r.seasonal = { ...r.seasonal, ...(r.seasonal.order !== undefined ? { order: triple(r.seasonal.order) } : {}), ...(r.seasonal.period !== undefined ? { period: Number(r.seasonal.period) } : {}) };
  if (r.xreg !== undefined) r.xreg = (r.xreg as unknown[]).map(nums);
  if (r.xregNames !== undefined) r.xregNames = [r.xregNames].flat().map(String);
  if (r.fixed !== undefined) r.fixed = nums(r.fixed);
  if (r.init !== undefined) r.init = nums(r.init);
  return r;
};
const fitOf = (i: FuzzCase["input"]) => arima(nums(i.x), {
  order: triple(i.order), seasonal: triple(i.seasonal), ...(i.frequency !== undefined ? { frequency: Number(i.frequency) } : {}),
  ...(i.xreg !== undefined ? { xreg: [nums(i.xreg)] } : {}),
});
const arimaFields = (f: ReturnType<typeof arima>, exact = false): Fields => ({
  coef: f.coef, names: f.coefNames, sigma2: f.sigma2, ...(exact ? {} : { var: f.varCoef.flat() }), loglik: f.loglik, aic: f.aic,
  arma: f.arma, residuals: f.residuals, nobs: f.nobs, warnings: f.warnings,
});

const CALLS: Record<string, FuzzCall> = {
  arima: {
    call: (i, o) => warned(() => arimaFields(arima(nums(i.x), arimaOpts(o)), o.hessian === "exact")),
    // rStats.js's own hessian "exact" is a converged Hessian: R has only its numerical one (the default "R"), so the
    // variance matrix is not compared there
    options: (c) => (c.opts.hessian === "exact" ? { skip: ["var"] } : {}),
    // xregNames as strings (fixed, init and the regressors are read as numbers by arimaOpts)
    keepStrings: true,
  },
  "predict.Arima": {
    call: (i, o) => warned(() => {
      const fit = fitOf(i);
      const p = predictArima(fit, Number(i.nAhead), { ...(o.newxreg !== undefined ? { newxreg: (o.newxreg as unknown[]).map(nums) } : {}), ...(o.sigma2 !== undefined ? { sigma2: Number(o.sigma2) } : {}) });
      return { pred: p.pred, se: p.se, loglik: fit.loglik, warnings: p.warnings };
    }),
  },
  arima0: {
    call: (i, o) => warned(() => {
      const f = arima0(nums(i.x), { ...o, ...(o.order !== undefined ? { order: triple(o.order) } : {}), ...(o.seasonal !== undefined ? { seasonal: triple(o.seasonal) } : {}) } as Opts);
      return { coef: f.coef, names: f.coefNames, sigma2: f.sigma2, var: f.varCoef.flat(), loglik: f.loglik, aic: f.aic, arma: f.arma, residuals: f.residuals, warnings: f.warnings };
    }),
  },
  arimaorder: { call: (i) => warned(() => { const a = arimaorder(fitOf(i)); return { value: Object.values(a), names: Object.keys(a) }; }) },
  tsdiag: {
    call: (i, o) => warned(() => {
      const fit = i.fit === "StructTS" ? structTS(nums(i.x), { type: "level" }) : arima(nums(i.x), { order: triple(i.order) });
      const d = tsdiag(fit, o as Opts);
      return { std: d.stdResiduals, acf: d.acf, band: [d.acfBand, -d.acfBand], p: d.pValues, loglik: fit.loglik, warnings: d.warnings };
    }),
  },
  makeARIMA: {
    call: (i, o) => {
      const { SSinit, ...rest } = o as Opts;
      const m = makeArima(nums(i.phi), nums(i.theta), nums(i.Delta), { ...rest, ...(SSinit !== undefined ? { ssInit: SSinit } : {}) });
      return { Z: m.Z, T: m.T.flat(), V: m.V.flat(), h: m.h, a: m.a, P: m.P.flat(), Pn: m.Pn.flat(), warnings: [] };
    },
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
const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const observed = (c: FuzzCase): number[] => nums(c.input.x).filter((v) => !Number.isNaN(v));
const maxAbs = (c: FuzzCase): number => Math.max(0, ...observed(c).map(Math.abs));
/** the series far from unit scale (beyond 1e+-100) */
const farScale = (c: FuzzCase): boolean => { const m = maxAbs(c); return m > 1e100 || (m > 0 && m < 1e-100); };
const exactConstant = (c: FuzzCase): boolean => { const o = observed(c); return o.length > 1 && o.every((v) => v === o[0]); };
/** R's fit stops in its optimiser or linear algebra (the start or the Hessian not finite, a singular system) */
const R_FIT_FAILS = /initial value in 'vmmin' is not finite|non-finite value supplied by optim|non-finite finite-difference value|Lapack routine dgesv: system is exactly singular|system is computationally singular|attempt to set an attribute on NULL|non-stationary AR part from CSS/;
const rFitFails = (c: FuzzCase): boolean => c.r.error !== undefined && R_FIT_FAILS.test(c.r.error);
/** rStats.js's log-likelihood is at least R's (R's optimiser stopped short: D1034) */
const notWorse = (c: FuzzCase): boolean => {
  const r = nums(rValue(c).loglik)[0];
  const j = js(c);
  return r !== undefined && j !== undefined && Number.isFinite(r) && Number(j.loglik) >= r - 1e-9;
};
/** a seasonal order with a period below 1 (given, or the frequency taken for it) */
const seasonalBelow1 = (c: FuzzCase): boolean => {
  const so = c.opts.seasonal?.order === undefined ? [0] : nums(c.opts.seasonal.order);
  const period = c.opts.seasonal?.period ?? c.opts.frequency ?? 1;
  return so.some((v) => v > 0) && Number(period) < 1;
};
/** a level more than 1e12 times the spread of the series (its rounding, 2^-52 of it, is above 1e-4 of the spread) */
const levelRounding = (c: FuzzCase): boolean => {
  const o = observed(c);
  const m = o.reduce((a, b) => a + b, 0) / o.length;
  const sd = Math.sqrt(o.reduce((a, b) => a + (b - m) ** 2, 0) / (o.length - 1));
  return sd > 0 && Math.abs(m) > 1e12 * sd;
};
/** The standard deviation of the series */
const spread = (c: FuzzCase): number => {
  const o = observed(c), m = o.reduce((a, b) => a + b, 0) / o.length;
  return Math.sqrt(o.reduce((a, b) => a + (b - m) ** 2, 0) / (o.length - 1));
};
const ALL = ["arima", "predict.Arima", "arima0", "arimaorder", "tsdiag"];
const D0808 = "D0808: far from unit scale (beyond 1e+-100) R's fits overflow or underflow (\"initial value in 'vmmin' is not finite\", \"non-finite value supplied by optim\", a log-likelihood of -Inf); rStats.js fits the series divided by a power of two";
const D1034 = "D1034: R's optim (BFGS, reltol 1e-8) stops short of the maximum likelihood (rStats.js's log-likelihood at least R's, checked here), so the coefficients, their variances, the residuals and what follows from them (the predictions, tsdiag's panels) differ; where R's search passes through invalid points it also warns \"NaNs produced\"";
const KNOWN: KnownFuzz[] = [
  ...ALL.map((fn) => ({ fn, when: farScale, reason: D0808 })),
  // (not tsdiag since 1.52.0: (0,1,1) of a constant, whose differences are all 0, is an error here too; its fit was rounding,
  // a variance of 1e-31 or Infinity)
  ...ALL.filter((fn) => fn !== "tsdiag").map((fn) => ({
    fn,
    when: (c: FuzzCase) => exactConstant(c) && rFitFails(c),
    reason: "D1234 (NEW-ts-39, r-fails): ARIMA fits of a constant series (a constant also after differencing): R stops in its optimiser or its linear algebra (\"Lapack routine dgesv: system is exactly singular\", \"non-finite value supplied by optim\", \"initial value in 'vmmin' is not finite\", \"system is computationally singular\"); rStats.js returns the fit of the constant",
  })),
  ...["arima", "predict.Arima", "arima0", "tsdiag"].map((fn) => ({
    fn,
    when: (c: FuzzCase) => observed(c).length <= 5 && (rFitFails(c) || c.r.error === undefined),
    reason: "D1234 (NEW-ts-40, both): ARIMA fits of at most five values, about as many as the coefficients: the likelihood is flat or unbounded, so R's CSS start or optimiser fails (\"non-finite value supplied by optim\" for one value, \"Lapack routine dgesv: system is exactly singular\", \"non-stationary AR part from CSS\") or stops elsewhere than rStats.js's (other coefficients, residuals of other signs)",
  })),
  ...["arima", "predict.Arima", "arima0"].map((fn) => ({ fn, when: notWorse, reason: D1034 })),
  {
    fn: "predict.Arima",
    when: (c) => Math.abs(observed(c)[0]!) > 1e10 * spread(c) && Number(c.input.order[1]) + Number(c.input.seasonal?.[1] ?? 0) > 0,
    reason: "1.49.2: a differenced model of a series of 1e8 plus steps of 1e-5: R's likelihood depends on the level (its prior of the past levels, normal about 0 with variance kappa sigma^2, is not wide there); rStats.js gives that of the series less its first value (395.374 for case 173, where R has 405.564)",
  },
  ...["arima0", "tsdiag"].map((fn) => ({
    fn,
    when: levelRounding,
    reason: "D1235 (NEW-ts-42, both): a series of 1e8 plus differences of 1e-5 (the level 1e12 times its spread or more): the level's rounding (1.5e-8) is a visible part of the innovations, so both likelihoods are rough there and the fits differ (tsdiag's residuals 5% apart, R's log-likelihood 238.048 against rStats.js's 238.039) or R's arima0 finds its system singular",
  })),
  {
    fn: "arima",
    when: (c) => seasonalBelow1(c) && c.r.error === undefined,
    reason: "D1236 (NEW-ts-37, design): arima with a seasonal order and a period below 1 is an error; R fits a seasonal lag of 0 (period 0: the seasonal AR repeats the AR) or truncates the period 0.5 (and crashes for a negative period with a seasonal AR part: experiments/check1351-p2j-arima-probe1.txt)",
  },
  {
    fn: "arima0",
    when: (c) => c.r.error === "all parameters were fixed",
    reason: "D0994: arima0 with no coefficient to estimate (no ARMA term and no mean): R fails (\"all parameters were fixed\"); rStats.js returns the fit (sigma2 and the log-likelihood), as arima",
  },
];

describe("fuzz1351-timeseries-arima: ARIMA fits and their tools on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
