// R's warnings in the results that had no `warnings` before 1.34.0 (briefs/check-2026-12/1-src.ja.md, S2): the warnings
// R gives under the same conditions (experiments/check134-C-log.md), an empty array otherwise, and each passed to
// setWarningHandler under the name of the function called (only the outer one when a function calls another).
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { lm, setWarningHandler, type WarningHandler } from "../src/index.js";
import {
  discomb, metabias, metabin, metacont, metacor, metacum, metagen, metainc, metainf, metamean, metaprop, metarate, metaSubgroup,
  netcomb, netmeta, trimfill,
} from "../src/entries/tests.js";
import {
  acf, adfTest, ar, arima, arima0, boxTest, ccf, decompose, ets, forecastArima, holt, holtWinters, jarqueBeraTest,
  kpssTest, mstl, pacf, poTest, ppTest, ses, stl, stlf, structTS, tslm,
} from "../src/entries/timeseries.js";
import { betareg, betaregConfint, betaregSummary, multinom, multinomAnova, multinomConfint, multinomSummary, multinomVcov, tobit, tobitSummary } from "../src/entries/regression.js";
import { ca, caSummary, cancor, dist, isoMDS, manova, manovaSummary, mjca, princomp, princompSummary, sammon } from "../src/entries/multivariate.js";

afterEach(() => {
  setWarningHandler(null);
});

const PERFECT_FIT = "essentially perfect fit: summary may be unreliable";
const SMALLER = "p-value smaller than printed p-value";
const GREATER = "p-value greater than printed p-value";

/** The deterministic series of experiments/check134-C-ts.R: a white-noise-like series and its cumulative sum */
const series = JSON.parse(readFileSync(new URL("../experiments/check134-C-ts.json", import.meta.url), "utf8")) as { series: { wn: number[]; rw: number[] } };
const { wn, rw } = series.series;
const line = Array.from({ length: 60 }, (_, i) => i + 1);

describe("lm with a matrix (summary.lm's warning, as the formula form)", () => {
  it("warns of an essentially perfect fit, and passes it to the handler", () => {
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    expect(lm([1, 2, 3, 4, 5], [2, 4, 6, 8, 10]).warnings).toEqual([PERFECT_FIT]);
    expect(handler.mock.calls).toEqual([[PERFECT_FIT, "lm"]]);
    expect(lm([1, 2, 3, 4, 5], [2.1, 3.9, 6.2, 7.8, 10.1]).warnings).toEqual([]);
    expect(lm([[1, 2], [2, 1], [3, 5], [4, 3]], [1, 2, 4, 3], { intercept: false }).warnings).toEqual([]);
  });
});

describe("meta (experiments/check134-C-log.md, 1-2)", () => {
  const e1 = [5, 0, 3, 10, 0], n1 = [50, 40, 30, 60, 20], e2 = [8, 2, 0, 15, 0], n2 = [50, 40, 30, 60, 20];
  it("metabin: the note on Peto's method with allstudies when a study has a zero cell", () => {
    const peto = 'Note, no continuity correction considered for method = "Peto".';
    expect(metabin(e1, n1, e2, n2, { sm: "OR", method: "Peto", allstudies: true }).warnings).toEqual([peto]);
    expect(metabin(e1, n1, e2, n2, { sm: "OR", method: "Peto" }).warnings).toEqual([]);
    expect(metabin([5, 3], [50, 30], [8, 4], [50, 30], { sm: "OR", method: "Peto", allstudies: true }).warnings).toEqual([]);
    expect(metabin(e1, n1, e2, n2).warnings).toEqual([]);
  });
  it("metacont (ROM) and metamean (MLN): the log of a negative value; metamean: an sd of 0", () => {
    const n = [20, 30, 25, 3], s1 = [1, 1.5, 1.2, 0.8], s2 = [1.1, 1.4, 1, 0.9], m2 = [4.5, 5, 5.4, 6];
    expect(metacont(n, [-5, 6, 5.5, 7], s1, n, m2, s2, { sm: "ROM" }).warnings).toEqual(["NaNs produced"]);
    expect(metacont(n, [-5, 6, 5.5, 7], s1, n, [-4.5, 5, 5.4, 6], s2, { sm: "ROM" }).warnings).toEqual([]);
    expect(metacont(n, [5, 6, 5.5, 7], s1, n, m2, s2).warnings).toEqual([]);
    const sd0 = "Studies with non-positive standard deviation get no weight in meta-analysis.";
    expect(metamean([20, 30, 25], [5, 6, 5.5], [0, 1.5, 1.2]).warnings).toEqual([sd0]);
    expect(metamean([20, 30, 25], [5, 6, 5.5], [0, 1.5, 1.2], { sm: "MLN" }).warnings).toEqual([sd0]);
    expect(metamean([20, 30, 25], [-5, 6, 5.5], [1, 1.5, 1.2], { sm: "MLN" }).warnings).toEqual(["NaNs produced"]);
    expect(metamean([20, 30, 25], [-5, 6, 5.5], [1, 1.5, 1.2]).warnings).toEqual([]);
  });
  it("the other functions give none of their own; those on a meta-analysis keep its warnings", () => {
    const te = [0.1, 0.4, -0.2, 0.5, 0.3, 0.25], se = [0.1, 0.2, 0.15, 0.3, 0.22, 0.12];
    const m = metagen(te, se);
    expect(m.warnings).toEqual([]);
    for (const r of [metainc([5, 0, 3], [100, 80, 90], [8, 2, 1], [100, 80, 90]), metacor([0.3, 0.5, 0.1], [20, 30, 15]),
      metarate([5, 0, 3], [100, 80, 90]), metaprop([5, 0, 3], [50, 40, 30]), metabias(m), metainf(m), metacum(m), trimfill(m)]) {
      expect(r.warnings).toEqual([]);
    }
    expect(metaSubgroup(m, ["a", "a", "b", "b", "c", "c"], (rows) => metagen(rows.map((i) => te[i]!), rows.map((i) => se[i]!))).warnings).toEqual([]);
    const mm = metamean([20, 30, 25, 40], [5, 6, 5.5, 5.8], [0, 1.5, 1.2, 1.1]);
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    expect(metainf(mm).warnings).toEqual(mm.warnings);
    // trimfill's own note on the study left out (experiments/check134-meta-log.md, 3; test/meta134.test.ts)
    const dropped = "1 observation(s) dropped due to missing values";
    expect(trimfill(mm).warnings).toEqual([...mm.warnings, dropped]);
    expect(handler.mock.calls).toEqual([[dropped, "trimfill"]]);
  });
});

describe("netmeta (experiments/check134-C-log.md, 6)", () => {
  it("discomb warns of components the comparisons do not identify; netmeta and netcomb give none here", () => {
    expect(discomb([-0.8, -0.4, -0.3], [0.2, 0.2, 0.2], ["A+B", "A", "C"], ["P", "P", "D"], ["x1", "x2", "x3"], { inactive: "P" }).warnings)
      .toEqual(["The following components are not uniquely identifiable: 'C', 'D'"]);
    const fit = netmeta([-0.3, -0.5, -0.15, -0.2, 0.25, 0.1], [0.1, 0.12, 0.15, 0.11, 0.14, 0.13], ["A", "A", "B", "A", "C", "B"], ["B", "C", "C", "D", "D", "D"],
      ["s1", "s2", "s3", "s4", "s5", "s6"], { referenceGroup: "A" });
    expect(fit.warnings).toEqual([]);
    // the network of experiments/check134-C-net.R (R: no warning from netcomb and discomb)
    const t1 = ["A+B", "A+B", "A", "B", "A+C", "C", "A+C", "B+C", "A"], t2 = ["P", "A", "P", "P", "P", "P", "A", "P", "B"];
    const te = [-0.8, -0.35, -0.4, -0.45, -0.95, -0.25, -0.3, -0.2, 0.3], se = [0.2, 0.22, 0.18, 0.25, 0.21, 0.19, 0.24, 0.2, 0.23];
    const st = t1.map((_, i) => `c${i + 1}`);
    expect(discomb(te, se, t1, t2, st, { inactive: "P" }).warnings).toEqual([]);
    expect(netcomb(netmeta(te, se, t1, t2, st, { referenceGroup: "P" }), { inactive: "P" }).warnings).toEqual([]);
  });
});

describe("tseries' tests: a statistic beyond the table (experiments/check134-C-log.md, 3-4)", () => {
  it("gives R's warning on the side of the p-value's bound, also for the explosive alternative", () => {
    expect(adfTest(wn).warnings).toEqual([SMALLER]);
    expect(adfTest(wn, { alternative: "explosive" }).warnings).toEqual([SMALLER]);
    expect(adfTest(rw).warnings).toEqual([]);
    expect(kpssTest(wn).warnings).toEqual([GREATER]);
    expect(kpssTest(rw, { null: "Trend" }).warnings).toEqual([SMALLER]);
    expect(kpssTest(rw).warnings).toEqual([]);
    expect(ppTest(wn).warnings).toEqual([SMALLER]);
    expect(ppTest(wn, { type: "Z(t_alpha)" }).warnings).toEqual([SMALLER]);
    expect(ppTest(rw).warnings).toEqual([]);
    expect(poTest(rw.map((v, i) => [v, 2 * v + wn[i]!])).warnings).toEqual([SMALLER]);
    expect(jarqueBeraTest(wn).warnings).toEqual([]);
  });
  it("gives the warning of an essentially perfect fit instead for a line or a constant", () => {
    expect(adfTest(line).warnings).toEqual([PERFECT_FIT]);
    expect(kpssTest(new Array<number>(40).fill(3)).warnings).toEqual(["essentially perfect fit: test may be unreliable"]);
    expect(kpssTest(line, { null: "Trend" }).warnings).toEqual(["essentially perfect fit: test may be unreliable"]);
    expect(kpssTest(new Array<number>(40).fill(0)).warnings).toEqual([]);
    expect(kpssTest(line).warnings).toEqual([SMALLER]);
  });
  it("passes them under the test's name only", () => {
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    adfTest(line);
    expect(handler.mock.calls).toEqual([[PERFECT_FIT, "adfTest"]]);
  });
});

describe("time series fits (experiments/check134-C-log.md, 3-4)", () => {
  const lh = [2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2.0, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9, 1.8, 2.7, 3.0,
    2.3, 2.0, 2.0, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1, 3.4, 3.0, 2.9];
  it("arima: fixed AR coefficients with transform.pars (also for CSS and seasonal AR), not MA or the mean", () => {
    const fixedAr = "some AR parameters were fixed: setting transform.pars = FALSE";
    expect(arima(lh, { order: [1, 0, 1], fixed: [0.5, NaN, NaN] }).warnings).toEqual([fixedAr]);
    expect(arima(lh, { order: [1, 0, 1], fixed: [0.5, NaN, NaN], method: "CSS" }).warnings).toEqual([fixedAr]);
    expect(arima(lh, { order: [1, 0, 0], seasonal: { order: [1, 0, 0], period: 4 }, fixed: [NaN, 0.1, NaN] }).warnings).toEqual([fixedAr]);
    expect(arima(lh, { order: [1, 0, 1], fixed: [0.5, NaN, NaN], transformPars: false }).warnings).toEqual([]);
    expect(arima(lh, { order: [1, 0, 1], fixed: [NaN, 0.2, NaN] }).warnings).toEqual([]);
    expect(arima(lh, { order: [1, 0, 0] }).warnings).toEqual([]);
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    arima(lh, { order: [1, 0, 1], fixed: [0.5, NaN, NaN] });
    expect(handler.mock.calls).toEqual([[fixedAr, "arima"]]);
    handler.mockClear();
    expect(forecastArima(lh, { order: [1, 0, 0] }).warnings).toEqual([]);
    expect(handler).not.toHaveBeenCalled();
  });
  it("ets: a seasonal letter Z at a frequency above 24, also through ses, holt and stlf", () => {
    const freq = "Seasonal models are not supported for data with frequency greater than 24, fitting a non-seasonal model. Try `stlf()` for seasonal forecasts.";
    const y = Array.from({ length: 70 }, (_, i) => 10 + Math.sin(i / 3) + (i % 7) / 10);
    expect(ets(y, { frequency: 52 }).warnings).toEqual([freq]);
    expect(ets(y, { frequency: 25 }).warnings).toEqual([freq]);
    expect(ets(y, { frequency: 52, model: "ANN" }).warnings).toEqual([]);
    expect(ets(y, { frequency: 52, model: "ZZN" }).warnings).toEqual([]);
    expect(ets(y, { frequency: 24 }).warnings).toEqual([]);
    expect(ses(y).warnings).toEqual([]);
    expect(holt(y).warnings).toEqual([]);
    expect(stlf(y, { frequency: 12 }).warnings).toEqual([]);
  });
  it("the others give none on ordinary series, and an empty array", () => {
    const usa = [9007, 8106, 8928, 9137, 10017, 10826, 11317, 10744, 9713, 9938, 9161, 8927, 7750, 6981, 8038, 8422, 8714, 9512,
      10120, 9823, 8743, 9129, 8710, 8680, 8162, 7306, 8124, 7870, 9387, 9556, 10093, 9620, 8285, 8466, 8160, 8034];
    const fits = [acf(wn), pacf(wn), ccf(wn, rw), ar(wn), ar(wn, { method: "mle" }), arima0(lh, { order: [1, 0, 1] }), boxTest(wn, { lag: 5 }),
      decompose(usa, { frequency: 12 }), stl(usa, { frequency: 12, sWindow: "periodic" }), mstl(usa, { frequency: 12 }),
      holtWinters(usa, { frequency: 12 }), structTS(lh, { type: "level" }), tslm(usa, { frequency: 12 })];
    for (const f of fits) expect(f.warnings).toEqual([]);
  });
});

describe("summaries keep the fit's warnings and pass only their own", () => {
  it("multinom, betareg, tobit", () => {
    const d = { y: ["a", "b", "c", "a", "b", "c", "a", "c", "b", "a"], x: [1, 2, 3, 1.5, 2.2, 3.1, 0.8, 2.9, 2.5, 1.2] };
    const m = multinom("y ~ x", d);
    const m0 = multinom("y ~ 1", d);
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    for (const r of [multinomSummary(m), multinomVcov(m), multinomConfint(m)]) expect(r.warnings).toEqual(m.warnings);
    expect(multinomAnova(m0, m).warnings).toEqual([...new Set([...m0.warnings, ...m.warnings])]);
    const b = betareg("y ~ x", { y: [0.21, 0.35, 0.3, 0.52, 0.48, 0.66, 0.6, 0.81], x: [1, 2, 3, 4, 5, 6, 7, 8] });
    expect(betaregSummary(b).warnings).toEqual(b.warnings);
    expect(betaregConfint(b).warnings).toEqual(b.warnings);
    const t = tobit("y ~ x", { y: [0, 0, 1.2, 0.4, 2.5, 0, 3.1, 1.8], x: [1, 2, 3, 2, 5, 1, 6, 4] });
    expect(tobitSummary(t).warnings).toEqual(t.warnings);
    expect(handler).not.toHaveBeenCalled();
  });
});

describe("multivariate fits (experiments/check134-C-log.md, 5)", () => {
  it("give an empty array where R gives no warning", () => {
    const x = [[5.1, 3.5, 1.4], [4.9, 3, 1.4], [4.7, 3.2, 1.3], [4.6, 3.1, 1.5], [5, 3.6, 1.4], [5.4, 3.9, 1.7], [4.6, 3.4, 1.4], [5, 3.4, 1.5]];
    const y = x.map((r) => [r[0]! * 2 + r[1]!, r[2]! - r[1]! / 3]);
    const p = princomp(x);
    const d = dist(x);
    const c = ca([[10, 2, 9], [5, 8, 7], [3, 6, 2], [2, 1, 3]]);
    const fit = manova("cbind(a, b) ~ g", { a: [1, 2, 3, 4, 5, 6, 7, 9], b: [2, 1, 4, 3, 6, 5, 8, 7], g: ["u", "u", "u", "v", "v", "v", "w", "w"] });
    for (const r of [cancor(x, y), p, princompSummary(p), sammon(d), isoMDS(d), c, caSummary(c),
      mjca({ rows: null, cols: ["a", "b"], values: [["x", "p"], ["y", "q"], ["x", "p"], ["z", "q"], ["y", "q"], ["x", "p"]] }), manovaSummary(fit)]) {
      expect(r.warnings).toEqual([]);
    }
  });
});
