// 1.49.2, review htest-3 (ROC curves) and htest-5 H5-2, H5-3 (the densities of smoothRoc)
import { describe, expect, it } from "vitest";
import { roc } from "../src/htest/roc.js";
import { rocTest } from "../src/htest/rocTest.js";
import { covRoc, powerRocTest, varRoc } from "../src/htest/rocVar.js";
import { smoothRoc } from "../src/htest/smoothRoc.js";
import { timeROC, timeROCCompare } from "../src/htest/timeROC.js";

const y = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1];
const a = [NaN, 2, 3, 4, 6, 3.5, 5, 7, 8, 9, 6.5];
const b = [2, NaN, 4, 3, 5, 6, 4.5, 8, 9, 7, 3];

describe("curves from formulas are paired by the rows of the data", () => {
  it("each marker missing at another row", () => {
    const [fa, fb] = [roc("y ~ a", { y, a, b }), roc("y ~ b", { y, a, b })];
    const [va, vb] = [roc(y, a), roc(y, b)];
    expect(rocTest(fa, fb).pValue).toBe(rocTest(va, vb).pValue);
    expect(rocTest(fa, fb).estimate).toEqual(rocTest(va, vb).estimate);
    expect(covRoc(fa, fb).value).toBe(covRoc(va, vb).value);
    expect(powerRocTest(fa, fb).power).toBe(powerRocTest(va, vb).power);
    // and a formula curve with a vector one
    expect(rocTest(fa, vb).pValue).toBe(rocTest(va, vb).pValue);
  });
  it("one marker missing: still the paired test", () => {
    const full = b.map((v, i) => (i === 1 ? 2.5 : v));
    const data = { y, a, full };
    expect(rocTest(roc("y ~ a", data), roc("y ~ full", data)).method).toContain("correlated");
  });
  it("naRm false", () => {
    expect(() => roc("y ~ p", { y: [0, 0, 1, 1], p: [1, NaN, 3, 4] }, { naRm: false })).toThrow(/missing values/);
  });
});

describe("powerRocTest", () => {
  const curve = roc([0, 0, 0, 0, 0, 1, 1, 1, 1, 1], [1, 2, 3, 4, 6, 3.5, 5, 7, 8, 9]);
  it("takes the sizes given with a curve", () => {
    const r = powerRocTest(curve, { ncases: 200, ncontrols: 200 });
    expect([r.ncases, r.ncontrols]).toEqual([200, 200]);
    expect(r.power).toBeCloseTo(powerRocTest({ auc: curve.auc, ncases: 200, ncontrols: 200 }).power, 12);
  });
  it("needs a power to solve for the level", () => {
    expect(() => powerRocTest({ auc: 0.8, ncases: 20, ncontrols: 20, sigLevel: null })).toThrow(/'power' must be given/);
  });
  it("two curves: more controls per case need fewer cases", () => {
    const other = roc([0, 0, 0, 0, 0, 1, 1, 1, 1, 1], [2, 1, 4, 3, 5, 6, 4.5, 8, 9, 7]);
    const one = powerRocTest(curve, other, { power: 0.9, kappa: 1 });
    const four = powerRocTest(curve, other, { power: 0.9, kappa: 4 });
    expect(four.ncases).toBeLessThan(one.ncases);
    expect(four.ncontrols).toBeCloseTo(4 * four.ncases, 10);
    // with the curves' ratio nothing changes, and copies of the controls (kappa 4) leave S01 as it is up to its divisor
    expect(powerRocTest(curve, other, { power: 0.9 }).ncases).toBeCloseTo(one.ncases, 12);
    expect(varRoc(curve).value).toBeGreaterThan(0);
  });
});

describe("timeROCCompare with a time without an AUC", () => {
  it("does not depend on the order of the times", () => {
    const n = 40;
    const time = Array.from({ length: n }, (_, i) => 1 + ((i * 7) % 12));
    const delta = time.map((_, i) => (i % 4 === 0 ? 0 : 1));
    const m1 = time.map((t, i) => -t + ((i * 13) % 9));
    const m2 = time.map((t, i) => -t + ((i * 5) % 11));
    const run = (times: number[]) => {
      const fit = (marker: number[]) => timeROC(time, delta, marker, { cause: 1, times, iid: true });
      return timeROCCompare(fit(m1), fit(m2), { adjusted: true }).auc!.adjusted!;
    };
    const first = run([3, 5, 8, 20]);
    const last = run([20, 3, 5, 8]);
    expect(first[3]).toBeNaN();
    expect(last[0]).toBeNaN();
    last.slice(1).forEach((p, i) => expect(p).toBeCloseTo(first[i]!, 12));
  });
});

describe("smoothRoc's fitted densities", () => {
  const ctr = [1.2, 2.5, 3.1, 3.3, 4, 4.4, 5.2, 6.1, 7.5, 9];
  const cas = [3.5, 4.8, 5.5, 6.6, 7, 7.9, 8.8, 9.9, 11, 14.5];
  const auc = (s: number, density: string): number =>
    smoothRoc(roc([...ctr.map(() => 0), ...cas.map(() => 1)], [...ctr, ...cas].map((v) => v * s)), { method: "fitdistr", densityControls: density, densityCases: density }).auc;
  it("logistic and Cauchy do not depend on the units", () => {
    for (const d of ["logistic", "cauchy"]) {
      const base = auc(1, d);
      for (const s of [1e-12, 1e-9, 1e-4, 100, 1e4]) expect(auc(s, d)).toBeCloseTo(base, 6);
    }
  });
  it("constant observations are an error", () => {
    const r = roc({ controls: [3, 3, 3], cases: [4, 5, 7] });
    for (const d of ["logistic", "cauchy"]) expect(() => smoothRoc(r, { method: "fitdistr", densityControls: d })).toThrow(/all equal/);
  });
  it("poisson and geometric are evaluated on the integers", () => {
    const r = roc({ controls: [1, 2, 2, 3, 5, 7], cases: [2, 4, 5, 5, 8, 9, 10] });
    for (const density of ["poisson", "geometric"]) {
      expect(smoothRoc(r, { method: "fitdistr", density }).auc).toBe(smoothRoc(r, { method: "fitdistr", density, n: 10 }).auc);
    }
    expect(smoothRoc(r, { method: "fitdistr", density: "poisson" }).auc).toBeCloseTo(0.80474, 5);
    expect(() => smoothRoc(r, { method: "fitdistr", densityControls: "poisson" })).toThrow(/cannot be combined/);
  });
});
