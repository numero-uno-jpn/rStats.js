// The bugs found in the debugging stage after 1.44.0 (experiments/debug144-log.md), each with the input that showed it.
import { describe, expect, it } from "vitest";
import { coxme } from "../src/entries/mixed.js";
import { regtest } from "../src/entries/tests.js";

describe("F3: coxme checks the lengths of the variables it uses (the contract audit)", () => {
  const time = [5, 8, 3, 9, 12, 4, 7, 10, 6, 11, 2, 13];
  const status = [1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0];
  const x = [0.5, 1.2, -0.3, 0.8, 1.9, -1, 0.2, 1.1, 0.4, 1.5, -0.8, 2];
  const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"];
  const f = "Surv(time, status) ~ x + (1 | g)";
  it("a time, status, covariate or group one short is an error, as coxph's (it was fitted on 11 rows)", () => {
    expect(() => coxme(f, { time: time.slice(0, 11), status, x, g })).toThrow(/variable lengths differ \(found for 'status'\)/);
    expect(() => coxme(f, { time, status: status.slice(0, 11), x, g })).toThrow(/variable lengths differ \(found for 'status'\)/);
    expect(() => coxme(f, { time, status, x: x.slice(0, 11), g })).toThrow(/variable lengths differ \(found for 'x'\)/);
    expect(() => coxme(f, { time, status, x, g: g.slice(0, 11) })).toThrow(/variable lengths differ \(found for 'g'\)/);
    expect(() => coxme(f, { time, status, x, g }, { weights: time.slice(0, 11).map(() => 1) })).toThrow(/found for '\(weights\)'/);
  });
  it("a column the formula does not use may have another length (as lm's), and the fit is unchanged", () => {
    const a = coxme(f, { time, status, x, g });
    const b = coxme(f, { other: [1, 2], time, status, x, g });
    expect(b.coefficients).toEqual(a.coefficients);
  });
});

describe("F2: regtest's lm model with a missing study is an error, as rma's (D1335)", () => {
  const yi = [-1634, 557, 320.5, 227.9, 12, -40, 300, 150, -80, 60];
  const vi = [527500, 31890, 526.9, 32080, 4000, 9000, 25000, 700, 15000, 3000];
  it("NaN in yi or vi (it counted the study: dfs 9 and zval NaN)", () => {
    expect(regtest(yi, vi, { model: "lm" }).dfs).toBe(8);
    expect(() => regtest([...yi, NaN], [...vi, 100], { model: "lm" })).toThrow(/NA\/NaN\/Inf/);
    expect(() => regtest([...yi, 1], [...vi, NaN], { model: "lm" })).toThrow(/NA\/NaN\/Inf/);
    expect(() => regtest([...yi, NaN], [...vi, NaN])).toThrow(/NA\/NaN\/Inf/);
  });
});
