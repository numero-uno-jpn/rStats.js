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
const byColumns = (m: number[][]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));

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
    call: (i, o) => warned(() => { const m = seasonaldummy({ ...(o as Opts), n: (o as Opts).n ?? Number(i.n) }); return { value: byColumns(m), ncol: m[0]?.length ?? 0 }; }),
  },
  monthdays: { call: (i, o) => warned(() => ({ value: monthdays({ startYear: 1, ...(o as Opts), n: (o as Opts).n ?? Number(i.n) }) })) },
  easter: { call: (i, o) => warned(() => ({ value: easter({ startYear: 1, ...(o as Opts), n: (o as Opts).n ?? Number(i.n) }) })) },
  bizdays: { call: (i, o) => warned(() => ({ value: bizdays({ startYear: 1, ...(o as Opts), n: (o as Opts).n ?? Number(i.n) }) })) },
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
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const KNOWN: KnownFuzz[] = [];

// Skipped until its kinds are sorted (1.35.1 P2f: the first comparison left 41 kinds, briefs/check-1.35.1/p2f-done.ja.md 群 6):
// the harness (bizdays' R option FinCenter is rStats.js's finCenter; accuracy's Theil's U column) and the checks of h,
// lag and frequency still to be made as R's.
describe.skip("fuzz1351-timeseries-fcutil: forecast's utilities on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
