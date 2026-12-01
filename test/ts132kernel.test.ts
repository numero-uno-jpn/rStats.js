// 1.32.0: kernel, kernelValue, dfKernel, bandwidthKernel, kernapply against R (experiments/ts132-kernel.json,
// ts132-kernel2.json, ts132-log.md 2; Decisions 5 and 6).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bandwidthKernel, dfKernel, kernapply, kernel, kernelCoefficients, kernelValue } from "../src/timeseries/kernel.js";

const R = JSON.parse(readFileSync(new URL("../experiments/ts132-kernel.json", import.meta.url), "utf8"));
const R2 = JSON.parse(readFileSync(new URL("../experiments/ts132-kernel2.json", import.meta.url), "utf8"));
const arr = (v: unknown): number[] => (Array.isArray(v) ? v : [v]).map((t) => (t === "NA" || t === "NaN" ? NaN : (t as number)));
const close = (a: number[], b: unknown, tol = 1e-13): void => {
  const e = arr(b);
  expect(a.length).toBe(e.length);
  a.forEach((v, i) => (Number.isNaN(e[i]!) ? expect(v).toBeNaN() : expect(Math.abs(v - e[i]!), `${i}: ${v} vs ${e[i]}`).toBeLessThanOrEqual(tol)));
};
const x = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9];

describe("kernel", () => {
  it("Daniell and modified Daniell, vector m: coefficients, names, df, bandwidth", () => {
    const cases: [string, string, number | number[]][] = [
      ["daniell_0", "daniell", 0], ["daniell_1", "daniell", 1], ["modified.daniell_1", "modified.daniell", 1], ["daniell_3", "daniell", 3],
      ["modified.daniell_5", "modified.daniell", 5], ["daniell_1_1", "daniell", [1, 1]], ["daniell_3_3", "daniell", [3, 3]],
      ["daniell_2_3", "daniell", [2, 3]], ["daniell_3_2", "daniell", [3, 2]], ["daniell_7_5_3", "daniell", [7, 5, 3]],
      ["daniell_0_2", "daniell", [0, 2]], ["mod_1_1", "modified.daniell", [1, 1]], ["mod_3_3", "modified.daniell", [3, 3]],
      ["mod_5_7", "modified.daniell", [5, 7]], ["mod_7_5_3", "modified.daniell", [7, 5, 3]],
    ];
    for (const [key, name, m] of cases) {
      const k = kernel(name, { m });
      close(k.coef, R[key].coef);
      expect(k.m, key).toBe(R[key].m);
      expect(k.name, key).toBe(R[key].name);
      expect(Math.abs(dfKernel(k) - R[key].df) / R[key].df, key).toBeLessThan(1e-12);
      expect(Math.abs(bandwidthKernel(k) - R[key].bw), key).toBeLessThan(1e-12);
    }
    expect(kernel("daniell").name).toBe(R.daniell_default_m.name);
    const big = kernel("modified.daniell", { m: [500, 300, 200] });
    expect(big.m).toBe(R.big_m_vec.m);
    expect(Math.abs(dfKernel(big) - R.big_m_vec.df) / R.big_m_vec.df).toBeLessThan(1e-10);
    expect(Math.abs(bandwidthKernel(big) - R.big_m_vec.bw) / R.big_m_vec.bw).toBeLessThan(1e-10);
  });
  it("Dirichlet and Fejer", () => {
    for (const [key, name, m, r] of [["dirichlet_3_2", "dirichlet", 3, 2], ["dirichlet_5_0", "dirichlet", 5, 0], ["dirichlet_5_2_5", "dirichlet", 5, 2.5], ["fejer_2_1", "fejer", 2, 1], ["fejer_3_2", "fejer", 3, 2], ["fejer_5_3", "fejer", 5, 3]] as const) {
      const k = kernel(name, { m, r });
      close(k.coef, R[key].coef, 1e-15);
      expect(k.name).toBe(R[key].name);
      expect(Math.abs(dfKernel(k) - R[key].df) / R[key].df).toBeLessThan(1e-12);
    }
    for (const [key, m, r] of [["dirichlet_2_1", 2, 1], ["dirichlet_3_1", 3, 1], ["dirichlet_4_2", 4, 2], ["dirichlet_10_3", 10, 3], ["dirichlet_10_5", 10, 5], ["dirichlet_5_5", 5, 5]] as const) {
      close(kernel("dirichlet", { m, r }).coef, R2[key].value, 1e-15);
    }
    // a negative sum in the bandwidth: NaN (R also warns)
    expect(bandwidthKernel(kernel("dirichlet", { m: 2, r: 1 }))).toBeNaN();
    expect(bandwidthKernel(kernel([0.6, 0.3, -0.1]))).toBeNaN();
  });
  it("coefficients, values, errors", () => {
    const k = kernel([0.4, 0.2, 0.1]);
    expect(Math.abs(dfKernel(k) - R.handmade.df)).toBeLessThan(1e-12);
    expect(Math.abs(bandwidthKernel(k) - R.handmade.bw)).toBeLessThan(1e-12);
    expect(kernel([0.5, 0.25], { name: "mine" }).name).toBe("mine");
    const kd = kernel("daniell", { m: [3, 3] });
    close(kernelCoefficients(kd), R.index_kd);
    close([kernelValue(kd, 0), kernelValue(kd, 3), kernelValue(kd, -3), kernelValue(kd, 7)], R.index_scalar.slice(0, 4));
    expect(kernelValue(kd, 0.5)).toBeCloseTo(R.index_noninteger, 14);
    close(kernelCoefficients(kernel("modified.daniell", { m: 2 })), R.index_modified.slice(0, 5));
    expect(() => kernel("modified.daniell", { m: 0 })).toThrow("coefficients do not add to 1");
    expect(() => kernel([0.5, 0.3])).toThrow("coefficients do not add to 1");
    expect(() => kernel([])).toThrow("'coef' does not have the correct length");
    expect(() => kernel("dan")).toThrow("unknown named kernel");
    expect(() => kernel("daniell", { m: 2.5 })).toThrow("'m' must be numeric with non-negative integers");
    expect(() => kernel("dirichlet", { m: 5, r: -1 })).toThrow("'r' is less than 0");
    expect(() => kernel("fejer", { m: 5, r: 0 })).toThrow("'r' is less than 1");
    expect(() => kernel("dirichlet", { m: 0, r: 1 })).toThrow("'m' is less than 1");
    expect(() => kernel("dirichlet", { m: 3 })).toThrow("argument \"r\" is missing");
  });
});

describe("kernapply", () => {
  it("series, circular, columns, kernels", () => {
    const k1 = kernel("daniell", { m: 1 }), k2 = kernel("modified.daniell", { m: 2 }), k22 = kernel("daniell", { m: [1, 2] });
    close(kernapply(x, k1), R.kapply_k1);
    close(kernapply(x, k1, { circular: true }), R.kapply_k1_circ);
    close(kernapply(x, k2), R.kapply_k2);
    close(kernapply(x, k2, { circular: true }), R.kapply_k2_circ);
    close(kernapply(x, k22), R.kapply_k22);
    close(kernapply(x, k22, { circular: true }), R.kapply_k22_circ);
    close(kernapply(x, kernel([0.4, 0.3, 0.0])), R.kapply_asym);
    close(kernapply(x, kernel("dirichlet", { m: 3, r: 2 })), R.kapply_dirichlet);
    close(kernapply(x, kernel("daniell", { m: 0 })), R.kapply_m0);
    close(kernapply(x.slice(0, 5), kernel("daniell", { m: 2 })), R.kapply_len_eq);
    expect(kernapply([x, x.map((v) => 2 * v)], k1)[1]).toEqual(kernapply(x, k1).map((v) => 2 * v));
    const kk = kernapply(k1, k1);
    close(kk.coef, R.kapply_kernel.coef);
    expect([kk.m, kk.name]).toEqual([R.kapply_kernel.m, R.kapply_kernel.name]);
    const kk2 = kernapply(k2, kernel("daniell", { m: 3 }));
    close(kk2.coef, R.kapply_kernel2.coef);
    expect(Math.abs(dfKernel(kk2) - R.kapply_kernel2.df)).toBeLessThan(1e-12);
    close(kernapply(kernel("daniell", { m: [1, 1] }), k1).coef, R.kapply_kernel3.coef);
  });
  it("missing values only where a window holds them (R: everywhere: Decisions 5); too short", () => {
    expect(R.kapply_NA).toEqual(["NA", "NA", "NA", "NA"]);
    const r = kernapply([1, 2, NaN, 4, 5, 6], kernel("daniell", { m: 1 }));
    expect(r.slice(0, 2).every(Number.isNaN)).toBe(true);
    expect(r[2]).toBeNaN();
    expect(r[3]).toBe(5);
    expect(() => kernapply([1, 2], kernel("daniell", { m: 2 }))).toThrow("'x' is shorter than kernel 'k'");
    expect(() => kernapply([1, 2], kernel("daniell", { m: 2 }), { circular: true })).toThrow("'x' is shorter than kernel 'k'");
  });
});
