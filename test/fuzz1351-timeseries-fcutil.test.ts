// forecast's utilities and simple forecasts on covering arrays of their options and the input axes (1.35.1 P2,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-timeseries-fcutil.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-timeseries-fcutil.json): boxCox (BoxCox), invBoxCox (InvBoxCox), boxCoxLambda
// (BoxCox.lambda), fourier, seasonaldummy, monthdays, easter, bizdays, meanf, rwf, naive, snaive, accuracy, cvLm (CV),
// checkresiduals and tsCV. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  accuracy, bizdays, boxCox, boxCoxLambda, checkresiduals, cvLm, easter, fourier, invBoxCox, meanf, monthdays, naive, rwf, seasonaldummy,
  snaive, tsCV, type AccuracyRow, type SimpleForecast,
} from "../src/entries/timeseries.js";
import { setWarningHandler } from "../src/index.js";
import { checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-fcutil";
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
const fc = (f: SimpleForecast): Fields => ({ mean: f.mean, lower: f.lower.flat(), upper: f.upper.flat() });
const withLevel = (o: Opts): Opts => (o.level === undefined ? o : { ...o, level: nums(o.level) });
/** R's columns ME, RMSE, MAE, MPE, MAPE, MASE, ACF1 (and Theil's U) of a row */
const accRow = (r: AccuracyRow, theil: boolean): number[] => [r.ME, r.RMSE, r.MAE, r.MPE, r.MAPE, r.MASE, r.ACF1, ...(theil ? [r.TheilU ?? NaN] : [])];
const columnsOf = (m: number[][]): number[] => m.flat();

const CALLS: Record<string, FuzzCall> = {
  BoxCox: { call: (i) => warned(() => ({ value: boxCox(nums(i.x), Number(i.lambda)) })) },
  InvBoxCox: {
    call: (i, o) => warned(() => {
      const opts: Opts = { ...o };
      if (opts.fvar !== undefined) opts.fvar = nums(opts.fvar).length === 1 ? nums(opts.fvar)[0] : nums(opts.fvar);
      return { value: invBoxCox(nums(i.z), Number(i.lambda), opts) };
    }),
  },
  "BoxCox.lambda": { call: (i, o) => warned(() => ({ value: boxCoxLambda(nums(i.x), o as Opts) })) },
  fourier: { call: (i, o) => warned(() => { const r = fourier({ ...(o as Opts), n: (o as Opts).n ?? Number(i.n) }); return { value: columnsOf(r.columns), names: r.names }; }) },
  seasonaldummy: {
    // (rStats.js's value is the list of the columns: R's as.vector is their concatenation)
    call: (i, o) => warned(() => { const m = seasonaldummy({ ...(o as Opts), n: (o as Opts).n ?? Number(i.n) }); return { value: columnsOf(m), ncol: m.length }; }),
  },
  monthdays: { call: (i, o) => warned(() => ({ value: monthdays({ startYear: 1, ...(o as Opts), n: (o as Opts).n ?? Number(i.n) }) })) },
  easter: { call: (i, o) => warned(() => ({ value: easter({ startYear: 1, ...(o as Opts), n: (o as Opts).n ?? Number(i.n) }) })) },
  // R's option FinCenter is rStats.js's finCenter (briefs/check-1.35.1/fn-map.json)
  bizdays: {
    call: (i, o) => warned(() => {
      const { FinCenter, ...rest } = o as Opts;
      return { value: bizdays({ startYear: 1, ...rest, ...(FinCenter === undefined ? {} : { finCenter: FinCenter }), n: rest.n ?? Number(i.n) }) };
    }),
  },
  meanf: { call: (i, o) => warned(() => fc(meanf(nums(i.y), withLevel(o)))) },
  rwf: { call: (i, o) => warned(() => fc(rwf(nums(i.y), withLevel(o)))) },
  naive: { call: (i, o) => warned(() => fc(naive(nums(i.y), withLevel(o)))) },
  snaive: { call: (i, o) => warned(() => fc(snaive(nums(i.y), withLevel(o)))) },
  accuracy: {
    call: (i, o) => warned(() => {
      const withTest = (o as Opts).test !== undefined;
      const r = accuracy({ y: nums(i.y), fitted: nums(i.fitted) }, {
        ...((o as Opts).frequency === undefined ? {} : { frequency: (o as Opts).frequency }),
        ...(withTest ? { test: { y: nums(i.test), forecast: nums(i.forecast) } } : {}),
      });
      return { training: accRow(r.training, withTest), ...(r.test ? { test: accRow(r.test, true) } : {}) };
    }),
  },
  CV: {
    call: (i) => warned(() => {
      const r = cvLm(rows(i.x, nums(i.y).length), nums(i.y));
      return { value: [r.CV, r.AIC, r.AICc, r.BIC, r.AdjR2], names: ["CV", "AIC", "AICc", "BIC", "AdjR2"] };
    }),
  },
  checkresiduals: { call: (i, o) => warned(() => { const t = checkresiduals(nums(i.x), o as Opts); return { statistic: t.statistic, p: t.pValue, parameter: t.parameter, warnings: t.warnings }; }) },
  tsCV: {
    call: (i, o) => warned(() => {
      const f = i.fn === "mean" ? (y: number[], h: number) => meanf(y, { h }).mean : (y: number[], h: number) => rwf(y, { h }).mean;
      const m = tsCV(nums(i.y), f, o as Opts);
      return { value: m.flat(), nrow: m.length };
    }),
  },
};

// ---- the known differences ----
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const scaled = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny");
const yOf = (c: FuzzCase): number[] => nums(c.input.y ?? c.input.x).filter((v) => !Number.isNaN(v));
const constantY = (c: FuzzCase): boolean => { const y = yOf(c); return y.every((v) => v === y[0]); };
const KNOWN: KnownFuzz[] = [
  ...(["easter", "bizdays"] as const).map((fn) => ({
    fn, when: (c: FuzzCase) => Number(c.opts.startYear ?? 1) < 1000,
    reason: "D1248 (NEW-ts-19, r-fails): the calendar of the years before 1000: R's dates of those years do not parse (\"character string is not in a standard unambiguous format\"): easter stops (\"missing value where TRUE/FALSE needed\"), bizdays counts other days or overflows its stack (\"C stack usage ... too close to the limit\"); rStats.js's calendar is the proleptic Gregorian one (experiments/check1351-p2f-fcutil-probe1.txt: from the year 1000 R agrees)",
  })),
  { fn: "CV", when: (c) => yOf(c).length === 1, reason: "D1249 (NEW-ts-20, r-bug): cvLm of one observation: the adjusted R^2 is NaN (no residual degrees of freedom); R's is 0 (experiments/check1351-p2f-fcutil-probe1.txt)" },
  { fn: "CV", when: (c) => constantY(c) && (scaled(c) || has(c, "offset") || has(c, "pow2")), reason: "D1249 (NEW-ts-26, r-inaccurate): cvLm of a constant response that R's QR does not fit exactly (1e8 + a constant, 2^-k multiples, near 1e-300): rStats.js's residuals are 0 (CV 0, the criteria -Inf, adjusted R^2 NaN, summary.lm's warning, as R's for an exact constant 5); R's are rounding noise (finite criteria and adjusted R^2, with or without the warning) or overflow near 1e300 (Inf)" },
  { fn: "CV", when: scaled, reason: "D0808 (scale): near 1e+-300 R's sums of squares overflow or underflow (AIC, AICc, BIC +-Inf); rStats.js's do not depend on the scale" },
  {
    fn: "snaive", when: (c) => c.opts.frequency === undefined || Number(c.opts.frequency) < 1,
    reason: "D1250 (NEW-ts-21, design): snaive requires a frequency of at least 1 (an error); R takes the series' (1 for a vector: the naive forecasts with h = 2) and, below 1, warns that the lag is not an integer and returns NA (experiments/check1351-p2f-fcutil-probe1.txt)",
  },
  { fn: "accuracy", when: (c) => Number(c.opts.frequency ?? 1) < 1, reason: "D1250 (NEW-ts-22, design): accuracy with a frequency below 1 is an error; R's seasonal lag rounds 0.5 to 0 and gives a meaningless MASE (0.0196 where the lag-1 scale gives 0.586: experiments/check1351-p2f-fcutil-probe1.txt)" },
  { fn: "BoxCox.lambda", when: (c) => Number(c.opts.lower ?? -1) > Number(c.opts.upper ?? 2), reason: "D1250 (NEW-ts-23, design): boxCoxLambda with lower above upper is an error; R's Guerrero search returns a value near upper (with \"NA/NaN replaced by maximum positive value\"), its log-likelihood grid stops (\"wrong sign in 'by' argument\")" },
  { fn: "BoxCox.lambda", when: (c) => constantY(c) && c.opts.method === "loglik", reason: "D0995: boxCoxLambda of a constant series with the log-likelihood: the residual sums of squares are rounding residue, the maximum on the grid an accident" },
  { fn: "BoxCox.lambda", when: scaled, reason: "D0808 (scale): near 1e+-300 R's Box-Cox transforms and group statistics overflow or underflow (Guerrero's criterion NaN with \"NA/NaN replaced by maximum positive value\", the log-likelihood's lm fails: \"NA/NaN/Inf in foreign function call\"); rStats.js's lambda does not depend on the scale" },
  { fn: "BoxCox.lambda", when: (c) => has(c, "offset"), reason: "D0810: a series plus 1e8 with small differences: R's Box-Cox transforms and group statistics lose digits (lambda -0.9 against -1, 0.0106 against 0.0011)" },
  {
    fn: "BoxCox.lambda", when: (c) => has(c, "ties") && nums(c.input.x).length <= 5 && (c.opts.method ?? "guerrero") === "guerrero",
    reason: "both: Guerrero's criterion of two groups, one with a standard deviation of 0, is flat (the coefficient of variation of {0, a} is sqrt(2) for every lambda): the search ends where the rounding of that constant takes it (R 1.651, rStats.js 1.950)",
  },
  // (UNRESOLVED-ts-3, the largeN series with group means of 0 or below, settled in 1.35.1 P2k by the fixes of Guerrero's
  // search: data not strictly positive searched from 0 (the 1e-5 apart was where optimize stops on the other interval)
  // (experiments/check1351-p2k-lambda-nonpos1.txt); the case now agrees with R)
  { fn: "fourier", when: (c) => c.opts.h !== undefined && Number(c.opts.h) < 1, reason: "D1251 (NEW-ts-24, r-bug): fourier with h below 1 is an error; R's rows n + 1 to n + h count down (h = 0 gives the rows n + 1 and n, h = -1 three rows; experiments/check1351-p2f-fcutil-probe1.txt)" },
  ...(["meanf", "rwf", "naive", "snaive"] as const).map((fn) => ({
    fn, when: (c: FuzzCase) => has(c, "scaleHuge"),
    reason: "D1239 (NEW-ts-18, r-fails): the intervals of meanf, rwf, naive and snaive near 1e300: R's sd of the residuals overflows (intervals -Inf and Inf); rStats.js's scales by a power of two",
  })),
  // (meanf with a missing value, D0807: forecast 9.1.0 uses the number of observed values in the interval, as rStats.js)
  { fn: "checkresiduals", when: (c) => has(c, "scaleHuge") && !has(c, "scaleTiny"), reason: "D0698: near 1e300 R's sums in the autocorrelations overflow (Box.test's statistic NaN); rStats.js's do not depend on the scale" },
  { fn: "checkresiduals", when: (c) => has(c, "offset"), reason: "D0810: a series plus 1e8 with small differences: R's mean loses digits, and so its autocorrelations (the Ljung-Box statistic 1e-3 relative off)" },
  { fn: "bizdays", when: (c) => String(c.opts.FinCenter ?? "New York") === "New York" && Number(c.opts.startYear) >= 2018, reason: "1.49.2 (NYSE): the exchange was closed on 2018-12-05 and 2025-01-09 (days of mourning); R's holiday calendar does not have these closings, so it counts one trading day more in those months" },
  { fn: "InvBoxCox", when: (c) => c.opts.biasadj === true && has(c, "largeN"), reason: "D1252 (NEW-ts-25, r-bug): invBoxCox's bias adjustment where lambda z + 1 < 0 (lambda > 0): rStats.js's b (1 + fvar (1 - lambda) / (2 (lambda z + 1)^2)) is the Taylor adjustment of the sign-preserving inverse; R divides by b^(2 lambda), whose sign is wrong for an odd 2 lambda and NaN for a fractional one (experiments/check1351-p2f-fcutil-probe1.txt: lambda 1.5, z = -3 gives -2.3287 in R, -2.2817 in rStats.js, the unadjusted -2.3052)" },
];

describe("fuzz1351-timeseries-fcutil: forecast's utilities on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
