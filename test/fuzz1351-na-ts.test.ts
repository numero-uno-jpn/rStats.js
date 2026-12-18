// Missing values in a time series against R (1.43.0 stage 3, briefs/na-143.ja.md section 3, experiments/fuzz1351-na-ts.R,
// the arrays briefs/check-1.35.1/arrays/fuzz1351-na-ts.json): 48 monthly values with one in the middle, the first, the
// last, three in a row or three scattered missing (R's NA or NaN; rStats.js's NaN), and the naAction of runmed, acf,
// pacf, ccf, specPgram and spectrum. Within 1e-6 (the fitted models looser); R's warnings are not compared.
import { describe, expect, it } from "vitest";
import * as R from "../src/api-reference.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { CompareOptions, Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-na-ts";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const OPT: CompareOptions = { tol: 1e-6, warnings: false };
const H = (t: Any): Fields => ({ statistic: t.statistic, p: t.pValue });
const c = (f: (x: number[], y: number[], o: Any) => Fields, options: CompareOptions = OPT): FuzzCall => ({ call: (i, o) => f(nums(i.x), nums(i.y), o), options });
const v = (a: ArrayLike<number> | number): Fields => ({ v: typeof a === "number" ? [a] : Array.from(a) });
const F12 = { frequency: 12 };

const CALLS: Record<string, FuzzCall> = {
  runmed: c((x, _y, o) => v(A.runmed(x, 5, o).y)),
  acf: c((x, _y, o) => v(A.acf(x, { lagMax: 10, ...o }).acf)),
  pacf: c((x, _y, o) => v(A.pacf(x, { lagMax: 10, ...o }).acf)),
  ccf: c((x, y, o) => v(A.ccf(x, y, { lagMax: 5, ...o }).acf)),
  "spec.pgram": c((x, _y, o) => v(A.specPgram(x, o).spec.flat())),
  spectrum: c((x, _y, o) => v(A.spectrum(x, o).spec.flat())),
  arima: c((x) => {
    const m = A.arima(x, { order: [1, 0, 0] });
    return { coef: m.coef, sigma2: m.sigma2, loglik: m.loglik };
  }, { ...OPT, tol: 1e-4 }),
  arima0: c((x) => {
    const m = A.arima0(x, { order: [1, 0, 0] });
    return { coef: m.coef, sigma2: m.sigma2 };
  }, { ...OPT, tol: 1e-3 }),
  ar: c((x) => ({ ar: A.ar(x, { aic: false, orderMax: 2 }).ar })),
  HoltWinters: c((x) => {
    const m = A.holtWinters(x, F12);
    return { par: [m.alpha, m.beta, m.gamma], SSE: m.SSE };
  }, { ...OPT, tol: 1e-3 }),
  decompose: c((x) => ({ figure: A.decompose(x, F12).figure })),
  stl: c((x) => ({ seasonal: A.stl(x, { ...F12, sWindow: "periodic" }).seasonal })),
  filter: c((x) => v(A.tsFilter(x, [1 / 3, 1 / 3, 1 / 3]))),
  diffinv: c((x) => v(A.diffinv(x))),
  "Box.test": c((x) => H(A.boxTest(x, { lag: 5 }))),
  "jarque.bera.test": c((x) => H(A.jarqueBeraTest(x))),
  "adf.test": c((x) => H(A.adfTest(x))),
  "kpss.test": c((x) => H(A.kpssTest(x))),
  "pp.test": c((x) => H(A.ppTest(x))),
  ndiffs: c((x) => v(A.ndiffs(x))),
  nsdiffs: c((x) => v(A.nsdiffs(x, F12))),
  "na.interp": c((x) => v(A.naInterp(x, F12))),
  tsclean: c((x) => v(A.tsclean(x, F12))),
  meanf: c((x) => ({ mean: A.meanf(x, { h: 3 }).mean })),
  naive: c((x) => ({ mean: A.naive(x, { h: 3 }).mean })),
  snaive: c((x) => ({ mean: A.snaive(x, { ...F12, h: 3 }).mean })),
  rwf: c((x) => ({ mean: A.rwf(x, { h: 3, drift: true }).mean })),
  ses: c((x) => ({ mean: A.ses(x, { h: 3 }).mean }), { ...OPT, tol: 1e-3 }),
  // (R's log-likelihood recorded for the known differences, not compared)
  holt: c((x) => ({ mean: A.holt(x, { h: 3 }).mean }), { ...OPT, tol: 1e-3, skip: ["ll"] }),
  thetaf: c((x) => ({ mean: A.thetaf(x, { h: 3 }).mean }), { ...OPT, tol: 1e-3 }),
  croston: c((x) => ({ mean: A.croston(x, { h: 3 }).mean })),
  Arima: c((x) => ({ coef: A.forecastArima(x, { order: [1, 0, 0] }).coef }), { ...OPT, tol: 1e-4 }),
  BoxCox: c((x) => v(A.boxCox(x, 0.5))),
  InvBoxCox: c((x) => v(A.invBoxCox(x, 0.5))),
  "BoxCox.lambda": c((x) => v(A.boxCoxLambda(x)), { ...OPT, tol: 1e-4 }),
  findfrequency: c((x) => v(A.findfrequency(x))),
  ma: c((x) => v(A.ma(x, 3))),
  tslm: c((x) => ({ coef: A.tslm(x, { ...F12, trend: true, season: true }).coefficients })),
  "dm.test": c((x, y) => H(A.dmTest(x.map((a) => a - 10), y.map((a) => a - 5)))),
  "terasvirta.test": c((x) => H(A.terasvirtaTest(x))),
  fft: c((x) => {
    const f = A.fft(x);
    return { re: f.re, im: f.im };
  }),
  convolve: c((x, y) => v(A.convolve(x, y))),
  "spec.taper": c((x) => v(A.specTaper(x, 0.1))),
};

const place = (c: FuzzCase): string => c.factors?.naPlace ?? "";
const series = (c: FuzzCase): number[] => nums(c.input.x);
const throwsWith = (c: FuzzCase, re: RegExp): boolean => {
  try {
    CALLS[c.fn]!.call(c.input, c.opts);
    return false;
  } catch (e) {
    return re.test((e as Error).message);
  }
};
const KNOWN: KnownFuzz[] = [
  {
    fn: "runmed",
    // the criterion: rStats.js's result is runmed of the values left with the NaN put back
    when: (c) => {
      const x = series(c);
      const kept = A.runmed(x.filter((v) => !Number.isNaN(v)), 5).y as number[];
      let k = 0;
      const expanded = x.map((v) => (Number.isNaN(v) ? NaN : kept[k++]!));
      const ours = A.runmed(x, 5, { naAction: "na.omit" }).y as number[];
      return c.opts["na.action"] === "na.omit" && ours.every((v, i) => (Number.isNaN(v) ? Number.isNaN(expanded[i]!) : v === expanded[i]));
    },
    reason: "D1440 (r-bug, suspected): R's runmed with na.omit and endrule median differs next to an end from runmed of the values left; rStats.js's is that",
  },
  { fn: "fft", when: (c) => (A.fft(series(c)).re as number[]).every(Number.isNaN), reason: "D1441 (r-bug, suspected): R's fft of data with a missing value is finite at some frequencies; rStats.js's NaN everywhere" },
  {
    fn: "dm.test",
    when: (c) => {
      const x = series(c);
      const n = x.length, k = x.filter((v) => !Number.isNaN(v)).length;
      const ours = A.dmTest(x.map((a) => a - 10), nums(c.input.y).map((a) => a - 5)).statistic as number;
      const r = nums((c.r.value as Any)?.statistic)[0]!;
      // (n, the length with the missing value, in the variance's divisor and in the small-sample correction: k / (k - 1) = (n / k) (n - 1)^2 / (n (n - 2)))
      return (place(c) === "first" || place(c) === "last") && n === k + 1 && Math.abs(r - ours * Math.sqrt(k / (k - 1))) <= 1e-9 * Math.abs(r);
    },
    reason: "D1442 (r-bug, suspected): forecast's dm.test uses the length including the missing end value in the variance's divisor and the small-sample correction: R's statistic is sqrt(k / (k - 1)) times rStats.js's (k observed)",
  },
  // (1.47.0, D1443: decompose with missing values at the ends, thetaf without a seasonal period and pp.test with one
  // at the end compute as R's)
  { fn: "thetaf", when: (c) => /No model able to be fitted/.test(c.r.error ?? ""), reason: "D1242 (r-fails): forecast's ets (under thetaf) finds no model on these series with missing values; rStats.js fits, the missing values skipped by the filter" },
  ...["ses", "holt"].map((fn): KnownFuzz => ({
    fn, when: (c) => /No model able to be fitted/.test(c.r.error ?? ""), reason: "D1242 (r-fails): forecast's ets finds no model on the series with missing values; rStats.js fits, the missing values skipped by the filter",
  })),
  {
    fn: "holt",
    when: (c) => A.holt(series(c), { h: 3 }).model.loglik >= nums((c.r.value as Any)?.ll)[0]! - 1e-8,
    reason: "D0802: R's optimiser stops at a worse point (rStats.js's log-likelihood of the same model is higher)",
  },
  ...["na.interp", "tsclean"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => {
      // checked: the regression filling is R's (the steps of experiments/w147/w1num2/02-nainterp-steps.R); R's stl on
      // it takes, at some robustness passes, a wrong order statistic as the median of |remainder| (48 values: even)
      const x = series(c);
      return x.length % 2 === 0 && x.some(Number.isNaN);
    },
    reason: "D1444 (D0800): forecast's na.interp follows the robust stl of a regression filling; R's stl takes a wrong order statistic for the robustness scale on some series of even length (R bug 19370), up to 1e-3 relative here; tsclean follows it",
  })),
];

describe("missing values in a time series against R (fuzz1351-na-ts)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});

