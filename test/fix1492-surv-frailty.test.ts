// theta = 0 is the model without the frailty term, and a covariate that is aliased in coxph is aliased with a frailty
// term too: the expected values are those of coxph on the same data.
import { describe, expect, it } from "vitest";
import { coxph } from "../src/index.js";

let q = 11;
const u = (): number => {
  q = (Math.imul(q, 1664525) + 1013904223) >>> 0;
  return (q + 0.5) / 2 ** 32;
};
const g = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const d = { time: [] as number[], status: [] as number[], x: [] as number[], z: [] as number[], c: [] as number[], g: [] as number[] };
for (let i = 0; i < 60; i++) {
  d.time.push(-Math.log(u()) * 10);
  d.status.push(u() < 0.7 ? 1 : 0);
  const x = g();
  d.x.push(x);
  d.z.push(2 * x);
  d.c.push(2);
  d.g.push(i % 6);
}

describe("coxph frailty: theta = 0", () => {
  const plain = coxph("Surv(time,status) ~ x", d);
  for (const dist of ["gamma", "gaussian"] as const) {
    for (const sparse of ["", ", sparse=TRUE", ", sparse=FALSE"]) {
      it(`has the standard errors and tests of the model without the term (${dist}${sparse})`, () => {
        const f = coxph(`Surv(time,status) ~ x + frailty(g, theta=0, distribution='${dist}'${sparse})`, d) as ReturnType<typeof coxph> & { coefDf: number[] };
        expect(f.coefficients[0]).toBeCloseTo(plain.coefficients[0]!, 8);
        expect(f.se[0]).toBeCloseTo(plain.se[0]!, 8);
        expect(f.coefDf[0]).toBeCloseTo(1, 10);
        expect(f.logtest.df).toBeCloseTo(1, 10);
        expect(f.logtest.pValue).toBeCloseTo(plain.logtest.pValue, 8);
      });
    }
  }
});

describe("coxph frailty: aliased covariates", () => {
  const one = coxph("Surv(time,status) ~ x + frailty(g, theta=0.5)", d);
  for (const [term, at] of [["x + z", 1], ["x + c", 1], ["c + x", 0]] as const) {
    it(`${term}: the aliased coefficient is NaN and the rest is the fit without it`, () => {
      const f = coxph(`Surv(time,status) ~ ${term} + frailty(g, theta=0.5)`, d);
      const k = 1 - at;
      expect(f.coefficients[at]).toBeNaN();
      expect(f.se[at]).toBe(0);
      expect(f.coefficients[k]).toBeCloseTo(one.coefficients[0]!, 10);
      expect(f.se[k]).toBeCloseTo(one.se[0]!, 10);
      expect(f.logtest.statistic).toBeCloseTo(one.logtest.statistic, 8);
      expect(f.logtest.df).toBeCloseTo(one.logtest.df, 8);
      expect(f.linearPredictors[3]).toBeCloseTo(one.linearPredictors[3]!, 10);
    });
  }
  it("a single constant covariate", () => {
    const f = coxph("Surv(time,status) ~ c + frailty(g, theta=0.5)", d);
    expect(f.coefficients).toEqual([NaN]);
    expect(f.se).toEqual([0]);
    expect(f.logtest.df).toBeGreaterThan(0);
  });
});

describe("coxph frailty: the options and checks of coxph", () => {
  const call = (options: object, extra = "") => coxph(`Surv(time,status) ~ x + frailty(g)${extra}`, d, options);
  it("confLevel is checked", () => expect(() => call({ confLevel: 95 })).toThrow("confLevel"));
  it("init, control and cluster() are not supported, not ignored", () => {
    expect(() => call({ init: [3] })).toThrow("not supported");
    expect(() => call({ control: { iterMax: 0 } })).toThrow("not supported");
    expect(() => call({}, " + cluster(g)")).toThrow();
  });
  it("an interval with start >= stop, and an event at Infinity, are errors", () => {
    expect(() => coxph("Surv(start,time,status) ~ x + frailty(g)", { ...d, start: d.time.map((t) => t + 3) })).toThrow("stop time");
    expect(() => coxph("Surv(time,status) ~ x + frailty(g)", { ...d, time: d.time.map((t, i) => (i === 0 ? Infinity : t)), status: d.status.map((s, i) => (i === 0 ? 1 : s)) })).toThrow("finite");
  });
});
