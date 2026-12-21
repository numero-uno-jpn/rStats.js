// The fix of 1.35.1 P3 in coxme's control.iterMax (the mixed area, fuzz1351-mixed-coxme), against R's values in
// experiments/check1351-mcoxme-probe1.txt (the .R file beside it, x86_64 R by standard input; coxme 2.2-22) on the
// data of case 72 of experiments/fuzz1351-mixed-coxme.json. See experiments/check1351-mcoxme-log.md.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { coxme } from "../src/entries/mixed.js";
import { nums } from "./helpers/fuzz.js";

const c = JSON.parse(readFileSync("experiments/fuzz1351-mixed-coxme.json", "utf8")).cases[72];
const data = { S: [c.input.data.S].flat() as string[], x: nums(c.input.data.x), time: nums(c.input.data.time), status: nums(c.input.data.status) };
const F = "Surv(time, status) ~ x + (1 | S)";
const fit = (iterMax: number) => coxme(F, data, { control: { iterMax } });

describe("check1351 coxme control.iterMax fix", () => {
  it("is R's iter.max: an error below 0, truncated, the final fit's iterations from 0 only (it limited the search too)", () => {
    // R: "Invalid value for iterations" at -1
    expect(() => fit(-1)).toThrow(/Invalid value for iterations/);
    // R at 0 and 0.5: beta 0, PPL -44.27331073 (the variance still the search's, 0.2218 in R, 0.2230 here: D0864)
    for (const it of [0, 0.5]) {
      const f = fit(it);
      expect(f.coefficients[0]).toBe(0);
      expect(f.loglik[2]).toBeCloseTo(-44.27331073, 7);
      expect(f.varCorr[0]!.variance[0]).toBeCloseTo(0.2229652457, 8);
      expect(f.warnings).toEqual([]);
    }
    // R at 1: "Ran out of iterations and did not converge"
    expect(fit(1).warnings).toEqual(["Ran out of iterations and did not converge"]);
    // converged from 5 on, as without the option (R's beta 0.2249109124: D0864)
    for (const it of [5, 20, 100]) {
      const f = fit(it);
      expect(f.coefficients[0]).toBeCloseTo(0.225106332, 8);
      expect(f.warnings).toEqual([]);
    }
    expect(coxme(F, data).coefficients[0]).toBeCloseTo(0.225106332, 8);
  });
});

// 1.35.1 P4 (NEW-mcoxme-3): a partial likelihood monotone in a fixed effect was "the penalized information is
// numerically singular" (the Newton steps ran on to β̃ near 100); R's values in experiments/check1351-mcoxme-probe2.txt
describe("check1351 coxme where a coefficient tends to infinity", () => {
  const n = 24;
  const time = Array.from({ length: n }, (_, i) => i + 1);
  const sep = { time, status: time.map((t) => (t % 5 === 0 ? 0 : 1)), x: time.map((t) => (t <= 8 ? 1 : 0)), S: time.map((_, i) => ["a", "b", "c", "d"][i % 4]!) };
  const WARN = "Loglik converged before variable  1 ; coefficient may be infinite. ";
  it("returns the fit with R's warning (a binary x whose x = 1 subjects all fail first)", () => {
    const f = coxme("Surv(time, status) ~ x + (1 | S)", sep);
    expect(f.warnings).toEqual([WARN]);
    // R: beta 24.13 (where it stopped), IPL -33.26917761; rStats.js stops elsewhere, its IPL at least R's
    expect(f.coefficients[0]).toBeGreaterThan(15);
    expect(f.loglik[1]).toBeGreaterThanOrEqual(-33.26917761);
    expect(f.loglik[1]).toBeCloseTo(-33.26917761, 4);
    expect(f.loglik[0]).toBeCloseTo(-45.16892392, 7);
  });
  it("is the same on x times 1e-300 (R: beta 2.4e301, the same warning)", () => {
    const f = coxme("Surv(time, status) ~ x + (1 | S)", { ...sep, x: sep.x.map((v) => v * 1e-300) });
    expect(f.warnings).toEqual([WARN]);
    expect(f.coefficients[0]).toBeGreaterThan(1.5e301);
  });
  it("keeps R's other coefficient on case 57 of the experiment (x constant but for one outlier, near 6e-306)", () => {
    const k = JSON.parse(readFileSync("experiments/fuzz1351-mixed-coxme.json", "utf8")).cases[57];
    const d = k.input.data;
    const f = coxme(k.input.formula, { time: nums(d.time), status: nums(d.status), x: nums(d.x), A: [d.A].flat() as string[], S: [d.S].flat() as string[] }, { weights: nums(k.opts.weights), contrasts: k.opts.contrasts, sparse: false });
    expect(f.warnings).toEqual(["Loglik converged before variable  2 ; coefficient may be infinite. "]);
    // R: A1 -0.44202741832316966, IPL -112.28085730066623
    expect(f.coefficients[0]).toBeCloseTo(-0.44202741832316966, 8);
    expect(f.loglik[1]).toBeCloseTo(-112.28085730066623, 5);
  });
});
