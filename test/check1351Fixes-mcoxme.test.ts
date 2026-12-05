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
