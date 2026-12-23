// 1.49.2, review 3 htest5 H5-6, H5-7, H5-9, H5-10, H5-11: fitted Weibull densities, constant paired differences, the
// tie of Grubbs' test, kappa with a constant rater, ICC with a perfect agreement
import { describe, expect, it } from "vitest";
import { cohensD, grubbsTest, icc, kappa2 } from "../src/index.js";
import { fittedDensity } from "../src/htest/fitDensity.js";

describe("fittedDensity weibull (H5-6)", () => {
  /** The log-likelihood of shape c with its best scale */
  const profile = (x: number[], c: number): number => {
    const m = Math.max(...x);
    const mean = x.reduce((s, v) => s + (v / m) ** c, 0) / x.length;
    return x.length * (Math.log(c) - c * Math.log(m) - Math.log(mean)) + (c - 1) * x.reduce((s, v) => s + Math.log(v), 0);
  };
  it("the optimum of the likelihood for any origin and unit", () => {
    const base = [2.1, 3.4, 2.8, 5.1, 4.4, 3.9, 2.2, 3.3, 6.1, 4.0];
    for (const shift of [0, 10, 200, 1000, 1e4]) {
      const x = base.map((v) => v + shift);
      // golden sections of the profile likelihood over log c
      let [lo, hi] = [-2, 12];
      const s = (Math.sqrt(5) - 1) / 2;
      while (hi - lo > 1e-9) {
        const [u, v] = [hi - s * (hi - lo), lo + s * (hi - lo)];
        if (profile(x, Math.exp(u)) > profile(x, Math.exp(v))) hi = v;
        else lo = u;
      }
      const c = Math.exp((lo + hi) / 2);
      const m = Math.max(...x);
      const b = m * (x.reduce((t, v) => t + (v / m) ** c, 0) / x.length) ** (1 / c);
      const got = fittedDensity("weibull", x)(x);
      x.forEach((t, i) => {
        const want = (c / b) * (t / b) ** (c - 1) * Math.exp(-((t / b) ** c));
        expect(Math.abs(got[i]! / want - 1), `${shift}`).toBeLessThan(2e-5);
      });
      const tiny = fittedDensity("weibull", x.map((v) => v * 2 ** -40))(x.map((v) => v * 2 ** -40));
      tiny.forEach((v, i) => expect(Math.abs((v * 2 ** -40) / got[i]! - 1)).toBeLessThan(1e-9));
    }
  });
});

describe("cohensD, paired differences constant up to rounding (H5-7)", () => {
  it("as in whole units, also at mu", () => {
    const [x, y] = [[53, 61, 74, 82], [51, 59, 72, 80]];
    const pick = (r: ReturnType<typeof cohensD>): unknown[] => [r.value, r.ciLow, r.ciHigh];
    const tenth = (v: number[]): number[] => v.map((u) => u / 10);
    for (const [mu, part] of [[0, 0], [2, 0.2], [3, 0.3]] as const) {
      expect(pick(cohensD(tenth(x), tenth(y), { paired: true, mu: part }))).toEqual(pick(cohensD(x, y, { paired: true, mu })));
    }
    expect(cohensD(tenth(x), tenth(y), { paired: true, mu: 0.2 }).value).toBeNaN();
  });
});

describe("grubbsTest: both ends equally far from the mean (H5-9)", () => {
  it("names the highest in every unit", () => {
    const x = [-4, 4, 2, -1, 2, 3, 7, 3, -1, 0];
    for (const d of [1, 10, 100, 7]) {
      expect(grubbsTest(x.map((v) => v / d)).alternative).toMatch(/^highest/);
      expect(grubbsTest(x.map((v) => v / d), { opposite: true }).alternative).toMatch(/^lowest/);
    }
    expect(grubbsTest([-4, 4, 2, -1, 2, 3, 7, 3, -1, -1].map((v) => v / 10)).alternative).toMatch(/^highest/);
    expect(grubbsTest([-4, 4, 2, -1, 2, 3, 7, 3, -1, 1].map((v) => v / 10)).alternative).toMatch(/^lowest/);
  });
});

describe("kappa2 with one rater constant (H5-10)", () => {
  it("kappa 0 and no test", () => {
    for (const v of [[1, 2, 1, 1, 2, 2, 1], [1, 2, 3, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3], [1, 2, 3, 1, 2, 3, 3, 3, 2, 1, 1]]) {
      for (const weight of ["unweighted", "equal", "squared"]) {
        for (const pairs of [v.map((x) => [x, 1]), v.map((x) => [1, x])]) {
          const r = kappa2(pairs, { weight });
          expect([r.value, r.statistic, r.pValue]).toEqual([0, NaN, NaN]);
        }
      }
    }
  });
});

describe("icc without residual variation (H5-11)", () => {
  it("F Infinity, p 0 on the residual's degrees of freedom; bounds 1 where the raters agree", () => {
    const r = icc([[1, 2], [2, 3], [3, 4]], { model: "twoway", type: "agreement" });
    expect([r.Fvalue, r.df1, r.df2, r.pValue]).toEqual([Infinity, 2, 2, 0]);
    for (const model of ["oneway", "twoway"]) for (const type of ["consistency", "agreement"]) for (const unit of ["single", "average"]) {
      const s = icc([[1, 1], [2, 2], [3, 3]], { model, type, unit });
      expect([s.value, s.pValue, s.lbound, s.ubound], `${model} ${type} ${unit}`).toEqual([1, 0, 1, 1]);
    }
  });
});
