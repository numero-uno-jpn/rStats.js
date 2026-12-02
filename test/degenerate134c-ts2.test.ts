// The remaining time series functions on degenerate data against R (1.34.0, X3c; experiments/degenerate134c-ts2.R,
// experiments/check134-X3c-log.md): arima0 and predict on constant, spiked, linear and three-point series; Box-Cox at
// 0 and negative values and its lambda for constant series; diffinv of empty or short series; stlm and its forecast
// and seasadj on constant and exactly seasonal series; HoltWinters predictions; the runs test on one value; and the
// forecasting helpers (rwf, naive, snaive, holt, hw, stlf, ma, fourier, naInterp) at their edges.
import { describe, it } from "vitest";
import {
  arima,
  arima0,
  boxCox,
  boxCoxLambda,
  diffinv,
  fourier,
  forecastStlm,
  holt,
  holtWinters,
  hw,
  invBoxCox,
  ma,
  mstl,
  naInterp,
  naive,
  predictArima,
  predictHoltWinters,
  runsTest,
  rwf,
  seasadj,
  snaive,
  stlf,
  stlm,
} from "../src/entries/timeseries.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134c-ts2";
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
const NOW = { warnings: false } as const;
const vec = (v: number[] | number): Fields => [v].flat() as unknown as Fields;
const rep = (v: number, n: number): number[] => new Array<number>(n).fill(v);
const CST = rep(3, 24);
const SPIKE = CST.map((v, i) => (i === 9 ? 5 : v));
const LIN = Array.from({ length: 24 }, (_, i) => i + 1);
const SEAS = Array.from({ length: 24 }, (_, i) => [1, 2, 3, 2][i % 4]!);

const a0 = (f: ReturnType<typeof arima0>): Fields => ({ coef: f.coef, sigma2: f.sigma2, loglik: f.loglik, aic: f.aic, warnings: f.warnings });
// arima0's optimiser stops at R's tolerance: its estimates agree to about 1e-4 (test/statsTs.test.ts)
const A0 = { tol: 2e-4 } as const;
add("arima0.const_ar1", () => a0(arima0(CST, { order: [1, 0, 0] })));
add("arima0.const_mean", () => a0(arima0(CST, { order: [0, 0, 0] })));
add("arima0.spike_ar1", () => a0(arima0(SPIKE, { order: [1, 0, 0] })), A0);
add("arima0.line_d1", () => a0(arima0(LIN, { order: [0, 1, 0] })));
add("arima0.line_ar1", () => a0(arima0(LIN, { order: [1, 0, 0] })), A0);
add("arima0.three", () => a0(arima0([1, 3, 2], { order: [1, 0, 0] })), A0);
add("arima0.spike_ma1", () => a0(arima0(SPIKE, { order: [0, 0, 1] })), A0);
const pa = (p: ReturnType<typeof predictArima>): Fields => ({ pred: p.pred, se: p.se, warnings: p.warnings });
add("predict.arima_spike_ar1", () => pa(predictArima(arima(SPIKE, { order: [1, 0, 0] }), 3)), { tol: 1e-5 });
add("predict.arima_const_mean", () => pa(predictArima(arima(CST, { order: [0, 0, 0] }), 2)));
add("predict.arima_line_d1", () => pa(predictArima(arima(LIN, { order: [0, 1, 0] }), 2)), { tol: 1e-9 });
add("predict.arima0_spike_ar1", () => pa(predictArima(arima0(SPIKE, { order: [1, 0, 0] }), 3)), A0);
add("predict.hw_const", () => vec(predictHoltWinters(holtWinters(CST, { frequency: 4, alpha: 0.5, beta: false, gamma: false }), { nAhead: 3 }).fit), NOW);
add("predict.hw_spike_pi", () => {
  const p = predictHoltWinters(holtWinters(SPIKE, { alpha: 0.3, beta: false, gamma: false }), { nAhead: 2, predictionInterval: true });
  return { fit: p.fit, upr: p.upr, lwr: p.lwr };
}, NOW);
add("boxcox.zero_lambda0", () => vec(boxCox([0, 1, 2], 0)), NOW);
add("boxcox.neg_lambda0", () => vec(boxCox([-1, 1, 2], 0)), NOW);
add("boxcox.neg_lambda_half", () => vec(boxCox([-1, 1, 2], 0.5)), NOW);
add("boxcox.lambda1", () => vec(boxCox([-1, 0, 2], 1)), NOW);
add("boxcox.inv_lambda0", () => vec(invBoxCox([-Infinity, 0, 1], 0)), NOW);
add("boxcox.inv_out_of_range", () => vec(invBoxCox([-3, 0, 1], 0.5)), NOW);
add("boxcox.lambda_const_guerrero", () => vec(boxCoxLambda(CST, { frequency: 4 })), NOW);
add("boxcox.lambda_const_loglik", () => vec(boxCoxLambda(CST, { frequency: 4, method: "loglik" })), NOW);
add("boxcox.lambda_zero_value", () => vec(boxCoxLambda([0, 1, 2, 3, 2, 1, 2, 3], { frequency: 4 })), NOW);
add("boxcox.lambda_short", () => vec(boxCoxLambda([1, 2, 3])), NOW);
add("boxcox.lambda_two", () => vec(boxCoxLambda([1, 2])), NOW);
add("boxcox.lambda_two_periods_loglik", () => vec(boxCoxLambda([0.5, 1, 2, 3, 2, 1, 2, 3], { frequency: 4, method: "loglik" })), NOW);
add("boxcox.lambda_nine_m4", () => vec(boxCoxLambda([0.5, 1, 2, 3, 2, 1, 2, 3, 4], { frequency: 4 })), { warnings: false, tol: 1e-4 });
add("diffinv.empty", () => vec(diffinv([])), NOW);
add("diffinv.empty_xi", () => vec(diffinv([], { xi: [5] })), NOW);
add("diffinv.lag_gt_n", () => vec(diffinv([1, 2], { lag: 3 })), NOW);
add("diffinv.two_diff_one", () => vec(diffinv([1], { differences: 2 })), NOW);
add("diffinv.two_diff_xi", () => vec(diffinv([1, 2], { differences: 2, xi: [3, 4] })), NOW);
/** R's matrices of limits (horizon by level) read by columns */
const cm = (m: number[][]): number[] => (m.length === 0 ? [] : m[0]!.map((_, j) => m.map((r) => r[j]!)).flat());
const fc = (f: { mean: number[]; lower: number[][]; upper: number[][]; warnings: string[] }): Fields => ({ mean: f.mean, lower: cm(f.lower), upper: cm(f.upper), warnings: f.warnings });
add("stlm.const", () => fc(forecastStlm(stlm(CST, { frequency: 4 }), { h: 3 })));
add("stlm.seasonal_exact", () => fc(forecastStlm(stlm(SEAS, { frequency: 4 }), { h: 3 })));
add("stlm.const_arima", () => fc(forecastStlm(stlm(CST, { frequency: 4, method: "arima" }), { h: 3 })));
add("stlm.seasadj_const", () => vec(seasadj(mstl(CST, { frequency: 4 }))), NOW);
add("stlm.seasadj_seasonal", () => vec(seasadj(mstl(SEAS, { frequency: 4 }))), NOW);
const rt = (t: ReturnType<typeof runsTest>): Fields => ({ statistic: t.statistic, p: t.pValue, warnings: t.warnings });
add("runs.one_value", () => rt(runsTest(rep(0, 6).map(() => "a"))));
add("runs.alternating", () => rt(runsTest(["a", "b", "a", "b", "a", "b", "a", "b"])));
add("runs.two_runs", () => rt(runsTest(["a", "a", "a", "a", "b", "b", "b", "b"])));
add("runs.two_obs", () => rt(runsTest(["a", "b"])));
add("helpers.rwf_drift_two", () => fc(rwf([1, 3], { h: 2, drift: true })));
add("helpers.rwf_drift_const", () => fc(rwf(CST, { h: 2, drift: true })));
add("helpers.naive_const", () => fc(naive(CST, { h: 2 })));
add("helpers.snaive_short", () => fc(snaive([1, 2, 3], { frequency: 4, h: 2 })));
add("helpers.holt_const", () => fc(holt(CST, { h: 2 })));
add("helpers.hw_const", () => fc(hw(rep(3, 16), { frequency: 4, h: 2 })));
add("helpers.stlf_const", () => fc(stlf(CST, { frequency: 4, h: 2 })));
add("helpers.ma_gt_n", () => vec(ma([1, 2, 3], 5)), NOW);
add("helpers.ma_eq_n", () => vec(ma([1, 2, 3], 3)), NOW);
add("helpers.ma_even_two", () => vec(ma([1, 2, 3, 4], 2)), NOW);
// R's matrix of n rows by 2K columns, read by columns (rStats.js's columns one after the other)
add("helpers.fourier_half", () => vec(fourier({ frequency: 4, K: 2, n: 8 }).columns.flat()), NOW);
add("helpers.fourier_too_big", () => vec(fourier({ frequency: 4, K: 3, n: 8 }).columns.flat()), NOW);
add("helpers.nainterp_one", () => vec(naInterp([NaN, 2, NaN, NaN])), NOW);
add("helpers.nainterp_none", () => vec(naInterp([1, 2, 3])), NOW);
add("helpers.nainterp_seasonal_short", () => vec(naInterp([1, NaN, 3, 4, 5, NaN, 7], { frequency: 4 })), NOW);

const known: Record<string, string> = {
  "arima0.line_d1": "ARIMA(0, 1, 0) without a mean has no parameter to estimate: R's arima0 fails ('all parameters were fixed'), rStats.js returns the fit (sigma2 and the log-likelihood, as arima) (proposed difference)",
  "boxcox.lambda_const_loglik": "a constant series: the residual sums of squares are rounding residue, and the grid's maximum is an accident (R -0.6, rStats.js -0.8; the Guerrero method agrees with R's warning case) (proposed difference)",
  "runs.one_value": "one value: rStats.js has no factor levels and the test needs two values (an error, design rule 1); R's factor with an unused level gives NaN",
};

describe("the remaining time series functions on degenerate data against R (degenerate134c-ts2)", () => {
  it("agrees with R or differs only where listed", () => {
    checkDegenerate(EXP, cases, known);
  });
});
