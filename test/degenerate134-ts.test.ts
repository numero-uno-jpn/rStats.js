// Time series functions on degenerate data against R (1.34.0, X3; experiments/degenerate134-ts.R,
// experiments/check134-X3-log.md): a constant series, a series with one value apart, an exact linear trend, one to three
// observations, all zeros.
import { describe, it } from "vitest";
import {
  acf,
  adfTest,
  ar,
  arima,
  boxTest,
  croston,
  decompose,
  ets,
  findfrequency,
  holtWinters,
  jarqueBeraTest,
  kpssTest,
  meanf,
  naive,
  ndiffs,
  pacf,
  ppTest,
  ses,
  specPgram,
  stl,
  structTS,
  thetaf,
  tsclean,
} from "../src/entries/timeseries.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134-ts";
const rep = (v: number, n: number): number[] => new Array<number>(n).fill(v);
const SERIES: Record<string, number[]> = {
  const: rep(3, 24),
  spike: rep(3, 24).map((v, i) => (i === 9 ? 5 : v)),
  linear: Array.from({ length: 24 }, (_, i) => i + 1.5),
};
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
/** R's value of a call that returns a vector (run() keeps it bare) */
const bare = (v: number[] | number, warnings: string[] = []): Fields => ({ ...(Array.isArray(v) ? v : [v]), warnings }) as never;
const tsv = (t: { statistic: number; parameter: number | number[]; pValue: number; warnings: string[] }): Fields => ({
  statistic: t.statistic, parameter: t.parameter, p: t.pValue, warnings: t.warnings,
});
const fc = (f: { mean: number[]; lower: number[][]; upper: number[][]; warnings: string[] }): Fields => ({
  mean: f.mean, lower: colMajor(f.lower), upper: colMajor(f.upper), warnings: f.warnings,
});
/** forecast's lower and upper are h x levels, R's as.vector column-major */
function colMajor(m: number[][]): number[] {
  return m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!));
}

for (const [nm, x] of Object.entries(SERIES)) {
  add(`${nm}.acf`, () => vec(acf(x, { lagMax: 5 }).acf, acf(x, { lagMax: 5 }).warnings));
  add(`${nm}.pacf`, () => vec(pacf(x, { lagMax: 5 }).acf, pacf(x, { lagMax: 5 }).warnings));
  add(`${nm}.arima100`, () => {
    const f = arima(x, { order: [1, 0, 0] });
    return { coef: f.coef, sigma2: f.sigma2, loglik: f.loglik, warnings: f.warnings };
  }, { tol: 1e-4 });
  add(`${nm}.arima010`, () => {
    const f = arima(x, { order: [0, 1, 0] });
    return { sigma2: f.sigma2, loglik: f.loglik, warnings: f.warnings };
  });
  add(`${nm}.arima011`, () => {
    const f = arima(x, { order: [0, 1, 1] });
    return { coef: f.coef, sigma2: f.sigma2, loglik: f.loglik, warnings: f.warnings };
  }, { tol: 1e-4 });
  add(`${nm}.decompose`, () => {
    const d = decompose(x, { frequency: 4 });
    return { seasonal: d.seasonal, trend: d.trend, figure: d.figure, warnings: d.warnings };
  });
  add(`${nm}.decompose_mult`, () => {
    const d = decompose(x, { frequency: 4, type: "multiplicative" });
    return { figure: d.figure, warnings: d.warnings };
  });
  add(`${nm}.hw_level`, () => {
    const h = holtWinters(x, { beta: false, gamma: false });
    return { alpha: h.alpha, SSE: h.SSE, coef: h.coefficients, warnings: h.warnings };
  }, { tol: 1e-4 });
  add(`${nm}.hw_trend`, () => {
    const h = holtWinters(x, { gamma: false });
    return { alpha: h.alpha, beta: h.beta as number, SSE: h.SSE, coef: h.coefficients, warnings: h.warnings };
  }, { tol: 1e-4 });
  add(`${nm}.hw_seasonal`, () => {
    const h = holtWinters(x, { frequency: 4 });
    return { alpha: h.alpha, beta: h.beta as number, gamma: h.gamma as number, SSE: h.SSE, warnings: h.warnings };
  }, { tol: 1e-4 });
  add(`${nm}.ets_ann`, () => {
    const f = ets(x, { model: "ANN" });
    return { par: [f.par.alpha, f.par.l], loglik: f.loglik, mse: f.mse, warnings: f.warnings };
  }, { tol: 1e-4 });
  add(`${nm}.stl`, () => {
    const s = stl(x, { frequency: 4, sWindow: "periodic" });
    return { seasonal: s.seasonal, trend: s.trend, warnings: s.warnings };
  });
  add(`${nm}.stl_robust`, () => {
    const s = stl(x, { frequency: 4, sWindow: 7, robust: true });
    return { seasonal: s.seasonal, trend: s.trend, weights: s.weights, warnings: s.warnings };
  });
  add(`${nm}.adf`, () => tsv(adfTest(x)));
  add(`${nm}.kpss`, () => tsv(kpssTest(x)));
  add(`${nm}.pp`, () => tsv(ppTest(x)));
  add(`${nm}.box`, () => {
    const b = boxTest(x, { lag: 3, type: "Ljung-Box" });
    return { statistic: b.statistic, parameter: b.parameter, p: b.pValue, warnings: b.warnings };
  });
  add(`${nm}.jb`, () => tsv(jarqueBeraTest(x)));
  add(`${nm}.ses`, () => fc(ses(x, { h: 2 })), { tol: 1e-4 });
  add(`${nm}.thetaf`, () => fc(thetaf(x, { h: 2 })), { tol: 1e-4 });
  add(`${nm}.ar`, () => {
    const a = ar(x, { orderMax: 3 });
    return { order: a.order, ar: a.ar, var: a.varPred, warnings: a.warnings };
  });
  add(`${nm}.ar_burg`, () => {
    const a = ar(x, { orderMax: 3, method: "burg" });
    return { order: a.order, ar: a.ar, var: a.varPred, warnings: a.warnings };
  });
  add(`${nm}.structts`, () => {
    const f = structTS(x, { type: "level" });
    return { coef: Object.values(f.coef), loglik: f.loglik, warnings: f.warnings };
  }, { tol: 1e-4 });
  add(`${nm}.tsclean`, () => vec(tsclean(x)));
  add(`${nm}.ndiffs`, () => vec([ndiffs(x)]));
  add(`${nm}.findfrequency`, () => vec([findfrequency(x)]));
  add(`${nm}.spec`, () => {
    const s = specPgram(x, { taper: 0.1 });
    return { spec: s.spec[0]!.slice(0, 4), warnings: s.warnings };
  });
}
/** a bare vector of R's (run() keeps it as an array): compared as the fields "0", "1", ... */
function vec(v: number[], warnings: string[] = []): Fields {
  return bare(v, warnings);
}
add("short.naive1", () => fc(naive([5], { h: 2 })));
add("short.meanf1", () => fc(meanf([5], { h: 2 })));
add("short.naive2", () => fc(naive([5, 6], { h: 2 })));
add("short.meanf2", () => fc(meanf([5, 6], { h: 2 })));
add("short.ses3", () => ({ mean: ses([5, 6, 4], { h: 2 }).mean, warnings: ses([5, 6, 4], { h: 2 }).warnings }), { tol: 1e-4 });
add("short.acf2", () => vec(acf([1, 2], { lagMax: 1 }).acf));
add("short.acf1", () => vec(acf([5], { lagMax: 0 }).acf));
add("short.arima3", () => {
  const f = arima([1, 3, 2], { order: [1, 0, 0] });
  return { coef: f.coef, sigma2: f.sigma2, warnings: f.warnings };
}, { tol: 1e-4 });
add("short.box3", () => {
  const b = boxTest([1, 3, 2], { lag: 1 });
  return { statistic: b.statistic, parameter: b.parameter, p: b.pValue, warnings: b.warnings };
});
add("short.jb3", () => tsv(jarqueBeraTest([1, 3, 2])));
add("short.croston0", () => {
  const f = croston(rep(0, 24), { h: 2 });
  return { mean: f.mean, warnings: f.warnings };
});
add("short.croston1", () => {
  const f = croston(rep(0, 24).map((v, i) => (i === 4 ? 2 : v)), { h: 2 });
  return { mean: f.mean, warnings: f.warnings };
});
add("short.ar3", () => {
  const a = ar([1, 3, 2], { orderMax: 1, aic: false });
  return { order: a.order, ar: a.ar, var: a.varPred, warnings: a.warnings };
});

const HW_FLAT = "an exactly fitted series: the SSE is 0 for every smoothing parameter; R's L-BFGS-B fails and keeps its start 0.3 with a warning, rStats.js returns a minimiser without one (proposed entry, X3)";
const KNOWN: Record<string, string> = {
  "const.hw_trend": HW_FLAT,
  "const.hw_seasonal": HW_FLAT,
  "linear.hw_trend": HW_FLAT,
  "const.ets_ann": "a constant series: ets at its starting parameters (D0814)",
  "const.stl_robust": "an exact fit: R's robustness weights come from rounding noise (D0814)",
  "linear.stl_robust": "an exact fit: R's robustness weights come from rounding noise (D0814)",
  "const.kpss": "a constant series: R's statistic is rounding noise (0.33, p 0.1), rStats.js's NaN with p NaN; both warn of the perfect fit (experiments/check134-C-log.md)",
  "linear.arima100": "AR(1) with a mean on an exact line: R's optimiser stops at log-likelihood -36.46, rStats.js reaches -32.50 (a higher maximum)",
};

describe("time series functions on degenerate data against R (experiments/degenerate134-ts.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
