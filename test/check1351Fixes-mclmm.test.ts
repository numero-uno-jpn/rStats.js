// The fixes of 1.35.1 P3 in clmm (the mixed area, fuzz1351-mixed-clmm), against R's values in
// experiments/check1351-mclmm-probe{1,4}.txt and experiments/fuzz1351-mixed-clmm.json (the .R files beside them, x86_64
// R by standard input; ordinal 2026.7.26). See experiments/check1351-mclmm-log.md.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clmm } from "../src/entries/mixed.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { nums } from "./helpers/fuzz.js";
import { noteTime } from "./helpers/timing.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const cases = JSON.parse(readFileSync("experiments/fuzz1351-mixed-clmm.json", "utf8")).cases as any[];
const FACTORS = new Set(["A", "S", "I", "r"]);
const frame = (cols: Record<string, unknown>): DataFrame =>
  Object.fromEntries(Object.entries(cols).map(([k, v]) => [k, FACTORS.has(k) ? ([v].flat() as string[]).map((s) => (s === "NA" ? null : s)) : nums(v)]));

describe("check1351 clmm fixes", () => {
  it("rounds nAGQ as R (half to even) and takes 0 as the Laplace approximation; -1 stays an error", () => {
    // probe 1: R's logLik at nAGQ 1, 0.5 and 0 is the same (-41.45158453), 1.7 is 2's; -1 is a fit whose variance
    // stays at its start (an error here)
    const c = cases[122];
    const d = frame(c.input.data);
    const at = (nAGQ: number) => clmm(c.input.formula, d, { nAGQ }).logLik;
    expect(at(0)).toBe(at(1));
    expect(at(0.5)).toBe(at(1));
    expect(at(1.7)).toBe(at(2));
    expect(at(2.5)).toBe(at(2));
    expect(() => at(-1)).toThrow(/'nAGQ' must be/);
  });

  it("fits where L-BFGS-B met a point without the approximation (it stopped: \"L-BFGS-B needs finite values of 'fn'\")", () => {
    // case 264 (6 rows in groups of two; R's vcov exists) and case 320's smaller model r ~ (1 | S) (R's logLik in the
    // anova table; R's clmm with one scalar term takes "loglog" as cloglog, NEW-mclmm-1: the same
    // value here for this model of thresholds only)
    const c264 = cases[264];
    expect(Number.isFinite(clmm(c264.input.formula, frame(c264.input.data), {}).logLik)).toBe(true);
    const c320 = cases[320];
    const small = clmm(c320.input.small, frame(c320.input.data), { link: "cloglog" });
    expect(small.logLik).toBeCloseTo(nums(c320.r.value.table)[2]!, 7);
  });

  it("does not stop at a variance of 0 where a small one is better (case 323: R's sd 0.0568, 6.4e-4 above)", () => {
    // probe 4: R's logLik -77.7842420715 at sd 0.0567711; rStats.js's likelihood at R's estimates -77.7842420713;
    // before the fix rStats.js stopped at sd 1.2e-6 with clm's -77.7848855432
    const c = cases[323];
    const f = clmm(c.input.formula, frame(c.input.data), { link: "probit" });
    expect(f.logLik).toBeCloseTo(-77.7842420713, 9);
    expect(f.stDev[0]).toBeCloseTo(0.05677, 4);
  });
});

// 1.35.1 P4: the conditional modes' Newton where H is not positive definite (the cauchit link): a gradient step took
// case 60 33 s and the search ended at the boundary (log-likelihood -13876.5); R fails there (nlminb). See
// experiments/check1351-mclmm-log.md (P4)
describe("check1351 clmm's regularised inner Newton step", () => {
  it("fits case 60 (cauchit, two terms, a weight of 1e8) quickly and inside the boundary", () => {
    const c = cases[60];
    const t0 = Date.now();
    const f = clmm(c.input.formula, frame(c.input.data), { link: "cauchit", threshold: "symmetric", weights: "w", contrasts: { A: "contr.sum" }, levels: { r: ["c3", "c2", "c1"], A: ["a2", "a1"] } } as any);
    noteTime(Date.now() - t0, 10000);
    expect(f.logLik).toBeGreaterThan(-1800);
    // (no variance at its bound; since 1.49.2 a convergence code 1 is in the warnings too)
    expect(f.warnings.filter((w) => !/\(convergence code 1;/.test(w))).toEqual([]);
  });
});
