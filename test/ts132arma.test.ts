// 1.32.0: armaAcf, armaToMa, acf2Ar, arimaSim against R (experiments/ts132-arma.json, ts132-arimasim1.json,
// ts132-arimasim2.json, ts132-log.md 9-10; Decisions 16-17).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { acf2Ar, arimaSim, armaAcf, armaToMa } from "../src/timeseries/armaTools.js";
import { rnorm, runif } from "../src/random/continuous.js";
import { setSeed } from "../src/random/rng.js";

const load = (f: string): any => JSON.parse(readFileSync(new URL(`../experiments/${f}.json`, import.meta.url), "utf8"));
const RA = load("ts132-arma"), S1 = load("ts132-arimasim1"), S2 = load("ts132-arimasim2");
const close = (a: number[], b0: unknown, tol = 1e-13, what = ""): void => {
  const b = [b0].flat() as number[];
  expect(a.length, what).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - b[i]!), `${what}[${i}] ${v} vs ${b[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b[i]!))));
};

describe("armaAcf, armaToMa, acf2Ar", () => {
  it("autocorrelations and partial autocorrelations as R", () => {
    const cases: [string, number[], number[], number | undefined, boolean][] = [
      ["b_d_example", [1, -0.25], [1], 10, false], ["b_d_example_pacf", [1, -0.25], [1], 10, true], ["ar1", [0.8], [], 7, false],
      ["ar1_default_lag", [0.8], [], undefined, false], ["ar1_pacf", [0.8], [], 5, true], ["ar1_pacf_default", [0.8], [], undefined, true],
      ["ar2", [0.5, -0.3], [], 8, false], ["ar2_pacf", [0.5, -0.3], [], 8, true], ["ar3", [0.6, 0.3, -0.2], [], undefined, false],
      ["ar3_lag2", [0.6, 0.3, -0.2], [], 2, false], ["ar3_lag1", [0.6, 0.3, -0.2], [], 1, false], ["ar3_lagfrac", [0.6, 0.3, -0.2], [], 4.7, false],
      ["ma1", [], [0.5], undefined, false], ["ma1_lag5", [], [0.5], 5, false], ["ma1_pacf", [], [0.5], 5, true], ["ma2", [], [0.5, 0.3], 6, false],
      ["ma3", [], [0.5, 0.3, 0.2], 6, false], ["ma_noninv", [], [2], 3, false], ["arma11", [0.6], [0.3], 8, false], ["arma11_pacf", [0.6], [0.3], 8, true],
      ["arma21", [0.5, -0.2], [0.4], 6, false], ["arma12", [0.7], [0.3, 0.1], 6, false], ["arma_ma_longer", [0.3], [0.5, 0.4, 0.3, 0.2], 8, false],
      ["arma_ma_longer_default", [0.3], [0.5, 0.4, 0.3, 0.2], undefined, false], ["near_unit", [0.999999], [], 3, false], ["ar_zero", [0], [], 3, false],
      ["ar_trailing_zero", [0.5, 0], [], 4, false], ["ar_leading_zero", [0, 0.5], [], 4, false], ["ar_seasonal", [...new Array<number>(11).fill(0), 0.7], [], 14, false],
      ["pacf_lag1", [0.8], [], 1, true], ["pacf_ma_noninv", [], [2], 4, true], ["big_ma_ar_mix", [0.2, 0.1, 0.05, 0.02, 0.01], [0.5, 0.4, 0.3], 10, false],
      ["double_root", [1.8, -0.81], [], 6, false], ["ar2_near_unit", [1.99, -0.9901], [], 6, false],
    ];
    for (const [key, ar, ma, lagMax, pacf] of cases) {
      const r = armaAcf(ar, ma, { ...(lagMax !== undefined ? { lagMax } : {}), pacf });
      close(r, RA[key].v, key === "ar2_near_unit" ? 1e-9 : 1e-12, key);
    }
  });
  it("Decisions 17: non-stationary errors, lagMax 0, empty model", () => {
    expect(RA.nonstat_ar.v).toEqual([1, 1.1, 1.21, 1.331]);
    expect(() => armaAcf([1.1], [], { lagMax: 3 })).toThrow("'ar' part of model is not stationary");
    expect(() => armaAcf([1])).toThrow("'ar' part of model is not stationary");
    expect(armaAcf([0.6, 0.3, -0.2], [], { lagMax: 0 })).toEqual([1]);
    expect(armaAcf([0.8], [], { lagMax: 0, pacf: true })).toEqual([]);
    expect(() => armaAcf()).toThrow("empty model supplied");
    expect(() => armaAcf([NaN])).toThrow("missing or infinite coefficients");
  });
  it("armaToMa", () => {
    for (const [key, ar, ma, lag] of [["tma_example", [1, -0.25], [1], 10], ["tma_ar1", [0.5], [], 6], ["tma_ma2", [], [0.5, 0.3], 6], ["tma_empty", [], [], 4],
      ["tma_lag1", [0.5], [0.3], 1], ["tma_lagfrac", [0.5], [0.3], 3.9], ["tma_nonstat", [1.2], [], 8], ["tma_unit", [1], [], 5],
      ["tma_ma_longer", [0.5], [0.1, 0.2, 0.3, 0.4], 8], ["tma_ar_longer", [0.1, 0.2, 0.3, 0.1], [0.5], 8]] as const) {
      close(armaToMa(ar, ma, lag), RA[key].v, 1e-13, key);
    }
    expect(() => armaToMa([0.5], [0.3], 0)).toThrow("invalid value of lag.max");
  });
  it("acf2Ar", () => {
    const fromR = (e: { dim: number[]; v: number[] }): number[][] => Array.from({ length: e.dim[0]! }, (_, i) => Array.from({ length: e.dim[1]! }, (_, j) => e.v[j * e.dim[0]! + i]!));
    expect(acf2Ar(armaAcf([0.6, 0.3, -0.2]))).toEqual(fromR(RA.a2ar_docs).map((r) => r.map((v) => expect.closeTo(v, 13))));
    expect(acf2Ar([1, 0.5, 0.2])).toEqual(fromR(RA.a2ar_vec).map((r) => r.map((v) => expect.closeTo(v, 14))));
    expect(acf2Ar([4, 2, 0.8, 0.1])).toEqual(fromR(RA.a2ar_cov).map((r) => r.map((v) => expect.closeTo(v, 14))));
    expect(acf2Ar([1, 0.5])).toEqual([[0.5]]);
    const pc = RA.a2ar_pacf_check;
    const m = acf2Ar(armaAcf([0.5, -0.3, 0.2], [0.4], { lagMax: 8 }));
    close(m.map((r, i) => r[i]!), pc.pacf, 1e-12, "diag");
    expect(() => acf2Ar([1])).toThrow("'acf' must be of length two or more");
    expect(() => acf2Ar([1, 0.9, 0.1])).toThrow("'acf' is not positive definite");
    expect(() => acf2Ar([1, 1.2])).toThrow("'acf' is not positive definite");
    expect(() => acf2Ar([0, 0, 0])).toThrow("'acf' is not positive definite");
  });
});

describe("arimaSim", () => {
  it("R's burn-in lengths", () => {
    const models: Record<string, object> = { ar05: { ar: [0.5] }, ar09: { ar: [0.9] }, ar099: { ar: [0.99] }, arm09: { ar: [-0.9] }, ar0: { ar: [0.01] }, ar2: { ar: [0.5, -0.3] },
      ar2cx: { ar: [0.8, -0.7] }, ar3: { ar: [0.5, 0.2, -0.1] }, ma1: { ma: [0.5] }, ma2: { ma: [0.5, 0.3] }, ma3: { ma: [0.5, 0.3, 0.2] }, arma11: { ar: [0.6], ma: [0.3] },
      arma21: { ar: [0.5, -0.2], ma: [0.4] }, arma12: { ar: [0.7], ma: [0.3, 0.1] }, ar0_9999: { ar: [0.9999] }, ar_tiny: { ar: [1e-6] }, ar2_near: { ar: [1.9, -0.9005] },
      ar1_ma_big: { ar: [0.3], ma: [1, 1, 1, 1, 1] }, ar_order: { order: [1, 0, 0], ar: [0.5] }, int1: { order: [1, 1, 0], ar: [0.7] }, int2: { order: [0, 2, 1], ma: [0.4] },
      arima111: { order: [1, 1, 1], ar: [0.5], ma: [0.3] } };
    for (const [k, mdl] of Object.entries(models)) {
      expect(() => arimaSim(mdl, 10, { innov: new Array<number>(10).fill(0), startInnov: [] }), k).toThrow(S1.nstart_msgs[k].replace("error: ", ""));
    }
  });
  it("R's values after set.seed(42) and the stream order (burn-in first)", () => {
    const fx: [string, object, number, object][] = [["fixture_ar1_n20", { ar: [0.7] }, 20, {}], ["fixture_ma2_n20", { ma: [0.6, -0.3] }, 20, {}],
      ["fixture_arma11_n20", { ar: [0.6], ma: [0.4] }, 20, {}], ["fixture_arima110_n20", { order: [1, 1, 0], ar: [0.5] }, 20, {}],
      ["fixture_ar2_sd3_n20", { ar: [0.5, -0.3] }, 20, { sd: 3 }], ["fixture_white_n10", {}, 10, {}], ["fixture_arima011_n20", { order: [0, 1, 1], ma: [0.5] }, 20, {}],
      ["fixture_arima022_n10", { order: [0, 2, 2], ma: [0.5, 0.2] }, 10, {}], ["fixture_ar_near", { ar: [0.99] }, 10, {}]];
    for (const [key, mdl, n, o] of fx) {
      setSeed(42);
      close(arimaSim(mdl, n, o), S2[key], 1e-12, key);
    }
    for (const [key, mdl, n] of [["ar05", { ar: [0.5] }, 10], ["ar09", { ar: [0.9] }, 20], ["ma2", { ma: [0.5, 0.3] }, 10], ["arma11", { ar: [0.6], ma: [0.3] }, 15],
      ["ar2", { ar: [0.5, -0.3] }, 12], ["white", {}, 8]] as const) {
      setSeed(1);
      close(arimaSim(mdl, n).slice(0, 3), S2[key].def, 1e-12, key);
    }
    setSeed(1);
    const u = arimaSim({ ar: [0.5] }, 10, { randGen: (k) => runif(k, { min: -1, max: 2 }) });
    setSeed(1);
    const st = runif(10, { min: -1, max: 2 }), inn = runif(10, { min: -1, max: 2 });
    expect(arimaSim({ ar: [0.5] }, 10, { innov: inn, startInnov: st })).toEqual(u);
    // with innov given, the burn-in still consumes the stream
    setSeed(3);
    arimaSim({ ar: [0.5] }, 10, { innov: new Array<number>(10).fill(0) });
    const after = rnorm(1)[0];
    setSeed(3);
    rnorm(10);
    expect(rnorm(1)[0]).toBe(after);
  });
  it("errors (Decisions 16)", () => {
    expect(() => arimaSim({ ar: [1.1] }, 10)).toThrow("'ar' part of model is not stationary");
    expect(() => arimaSim({ order: [2, 0, 0], ar: [0.5] }, 10)).toThrow("inconsistent specification of 'ar' order");
    expect(() => arimaSim({ order: [0, 0, 1] }, 10)).toThrow("inconsistent specification of 'ma' order");
    expect(() => arimaSim({ order: [1, 0] as unknown as [number, number, number], ar: [0.5] }, 10)).toThrow("'model$order' must be of length 3");
    expect(() => arimaSim({ ar: [0.5] }, 0)).toThrow("'n' must be a positive integer");
    expect(() => arimaSim({ ar: [0.5] }, 5.7)).toThrow("'n' must be a positive integer");
    expect(() => arimaSim({ phi: [0.5] } as object, 10)).toThrow("unknown model element 'phi'");
    expect(() => arimaSim({ ar: [0.5] }, 10, { innov: [1, 2, 3] })).toThrow("'innov' is too short");
    expect(() => arimaSim({ ar: [0.5, 0.2] }, 10, { nStart: 1 })).toThrow("burn-in 'n.start' must be as long as 'ar + ma'");
  });
});
