import { describe, expect, it } from "vitest";
import { clogit, concordance, coxph, survfitCoxph } from "../src/index.js";

/** a fixed uniform generator, so the data sets are the same in every run */
function gen(seed: number): { u: () => number; g: () => number } {
  let q = seed;
  const u = (): number => {
    q = (Math.imul(q, 1664525) + 1013904223) >>> 0;
    return (q + 0.5) / 2 ** 32;
  };
  return { u, g: () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()) };
}

describe("clogit exact: the unit of a column does not change the fit", () => {
  const { u, g } = gen(11);
  const s: number[] = [];
  const x: number[][] = [];
  const y = new Array<number>(125).fill(0);
  for (let i = 0; i < 125; i++) {
    s.push(Math.floor(i / 5));
    x.push([g(), u() < 0.5 ? 1 : 0]);
  }
  for (let k = 0; k < 25; k++) {
    const r = [0, 1, 2, 3, 4].map((j) => [x[5 * k + j]![0]! * 0.5 + g(), 5 * k + j] as const).sort((a, b) => b[0] - a[0]);
    y[r[0]![1]] = 1;
    y[r[1]![1]] = 1;
  }
  const base = clogit(y, x, s);
  for (const scale of [1e-7, 1e3, 1e6, 1e7, 1e12]) {
    it(`column 1 times ${scale}`, () => {
      const f = clogit(y, x.map((r) => [r[0]! * scale, r[1]!]), s);
      expect(f.coefficients[0]! * scale).toBeCloseTo(base.coefficients[0]!, 8);
      expect(f.coefficients[1]!).toBeCloseTo(base.coefficients[1]!, 8);
      expect(f.se[0]! * scale).toBeCloseTo(base.se[0]!, 8);
      expect(f.se[1]!).toBeCloseTo(base.se[1]!, 8);
      expect(f.wald).toBeCloseTo(base.wald, 7);
    });
  }
  it("a confLevel outside (0, 1) is an error for both methods", () => {
    for (const method of ["exact", "breslow"] as const) expect(() => clogit(y, x, s, { method, confLevel: 95 })).toThrow("confLevel");
  });
});

describe("concordance: the rows used", () => {
  const t = [1, 2, 2, 3, 3, 4, 5, 6];
  const st = [1, 1, 0, 1, 1, 0, 1, 1];
  const x = [5, 3, 3, 4, 6, 2, 2, 1];
  const drop = <T>(v: T[], i: number): T[] => v.filter((_, k) => k !== i);
  it("a row with a missing status is dropped", () => {
    for (const miss of [NaN, null]) {
      const got = concordance(t, st.map((v, i) => (i === 0 ? miss : v)), x);
      expect(got).toEqual(concordance(drop(t, 0), drop(st, 0), drop(x, 0)));
    }
  });
  it("a row with a NaN stratum is dropped", () => {
    const strata = [NaN, 1, 1, 1, 1, 1, 1, 1];
    expect(concordance(t, st, x, { strata }).n).toBe(7);
  });
  it("a time censored at Infinity counts as a censoring after every event", () => {
    const got = concordance([...t, Infinity], [...st, 0], [...x, 9]);
    expect(got).toEqual(concordance([...t, 100], [...st, 0], [...x, 9]));
  });
  it("times equal up to rounding are one time, as in coxph", () => {
    expect(concordance([0.1 + 0.2, 0.3, 1, 2], [1, 0, 1, 1], [1, 2, 3, 4])).toEqual(concordance([0.3, 0.3, 1, 2], [1, 0, 1, 1], [1, 2, 3, 4]));
  });
  it("negative or infinite weights are errors", () => {
    expect(() => concordance(t, st, x, { weights: [-1, 1, 1, 1, 1, 1, 1, 1] })).toThrow("weights");
    expect(() => concordance(t, st, x, { weights: [Infinity, 1, 1, 1, 1, 1, 1, 1] })).toThrow("weights");
  });
});

describe("survfitCoxph: init is in the units of the columns", () => {
  const { u, g } = gen(11);
  for (let i = 0; i < 500; i++) u();
  const t: number[] = [], st: number[] = [], X: number[][] = [];
  for (let i = 0; i < 60; i++) {
    t.push(-Math.log(u()) * 10);
    st.push(u() < 0.7 ? 1 : 0);
    X.push([g(), u() < 0.5 ? 1 : 0]);
  }
  const at = (k: number, iterMax: number) => survfitCoxph(t, st, X.map((r) => [r[0]! * k, r[1]!]), { init: [0.5 / k, 0.5], control: { iterMax }, newdata: [[k, 1]] });
  for (const k of [100, 0.001, 1e8]) {
    for (const iterMax of [0, 2]) {
      it(`column times ${k}, iterMax ${iterMax}`, () => {
        const a = at(1, iterMax);
        const b = at(k, iterMax);
        b.surv[0]!.forEach((v, j) => expect(v).toBeCloseTo(a.surv[0]![j]!, 10));
        b.stdErr[0]!.forEach((v, j) => expect(v).toBeCloseTo(a.stdErr[0]![j]!, 10));
      });
    }
  }
  it("a profile far out in the risk direction: the curve is 1 before the first event", () => {
    const time = [1, 5, 3, 8, 9, 4, 7, 2];
    const status = [0, 1, 0, 1, 0, 1, 1, 1];
    const x = [[0.3], [1.2], [-0.5], [2], [0.7], [0.1], [-1], [0.4]];
    const beta = coxph(time, status, x).coefficients[0]!;
    const c = survfitCoxph(time, status, x, { newdata: [[beta < 0 ? -1e4 : 1e4]] });
    expect(c.surv[0]![0]).toBe(1);
    expect(c.stdErr[0]![0]).toBe(0);
    expect(c.surv[0]![c.surv[0]!.length - 1]).toBe(0);
  });
});
