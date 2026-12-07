// The fixes of 1.35.1 P3 in the robust covariances (the tests area's group B, fuzz1351-tests-Bsw), against R's values
// in experiments/check1351-bsw-probe{1,2}.json and experiments/fuzz1351-tests-Bsw.json (the .R files beside them,
// x86_64 R by standard input; sandwich 3.1-1, lmtest 0.9-40). See experiments/check1351-bsw-log.md.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { glm } from "../src/models/glm.js";
import { lm } from "../src/models/lm.js";
import { coefci, coeftest, vcovCL, vcovHC } from "../src/entries/tests.js";
import { nums } from "./helpers/fuzz.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const probe = (n: number): Any => JSON.parse(readFileSync(`experiments/check1351-bsw-probe${n}.json`, "utf8"));
const p1 = probe(1);
const p2 = probe(2);
const close = (a: readonly number[], e: readonly number[], digits = 10): void => {
  expect(a.length).toBe(e.length);
  a.forEach((v, i) => expect(v).toBeCloseTo(e[i]!, digits));
};

const d1 = {
  y: [2.1, 5.3, 1.2, 7.4, 4.1, 3.3, 6.2, 9.1, 2.4, 5.5, 8.3, 6.1],
  x1: [0.3, 1.2, -0.5, 2.1, 0.8, -0.2, 1.5, 2.4, -1.1, 0.9, 1.7, 1.1],
  x2: [1.4, -0.3, 0.6, 0.2, -1.2, 0.9, 0.4, -0.8, 1.1, -0.1, 0.7, -0.6],
  cl: ["a", "b", "c", "a", "b", "c", "a", "b", "c", "a", "b", "c"],
  cl2: ["u", "v", "u", "v", "u", "v", "w", "w", "u", "v", "w", "u"],
};

describe("check1351 robust-covariance fixes", () => {
  it("vcovCL's multi0 with one clustering dimension drops G / (G - 1) and HC1's factor, as R (it was ignored)", () => {
    const f = lm("y ~ x1 + x2", d1);
    const fp = glm("y ~ x1 + x2", { ...d1, y: d1.y.map(Math.round) }, { family: "poisson" });
    for (const m0 of [false, true])
      for (const ca of [true, false]) {
        const tag = `m${Number(m0)}_c${Number(ca)}`;
        close(vcovCL(f, { multi0: m0, cadjust: ca }).vcov.flat(), nums(p1[`lm_default_${tag}`].value));
        close(vcovCL(f, { cluster: d1.cl, multi0: m0, cadjust: ca }).vcov.flat(), nums(p1[`lm_oneway_${tag}`].value));
        close(vcovCL(f, { cluster: [d1.cl, d1.cl2], multi0: m0, cadjust: ca }).vcov.flat(), nums(p1[`lm_twoway_${tag}`].value));
        close(vcovCL(fp, { multi0: m0, cadjust: ca }).vcov.flat(), nums(p1[`p_default_${tag}`].value), 9);
        close(vcovCL(fp, { cluster: d1.cl, multi0: m0, cadjust: ca }).vcov.flat(), nums(p1[`p_oneway_${tag}`].value), 9);
      }
    // the types HC0 to HC3 of an unweighted lm (probe 2, four clusters)
    const cl4 = ["a", "b", "c", "d", "a", "b", "c", "d", "a", "b", "c", "d"];
    for (const type of ["HC0", "HC1", "HC2", "HC3"] as const)
      for (const m0 of [false, true])
        for (const ca of [true, false]) close(vcovCL(f, { cluster: cl4, type, multi0: m0, cadjust: ca }).vcov.flat(), nums(p2[`${type}_m${Number(m0)}_c${Number(ca)}`]));
  });

  it("vcovHC, vcovCL, coeftest and coefci of an essentially perfect lm fit carry summary.lm's warning, as R (not the meat alone)", () => {
    // fuzz1351-tests-Bsw: R warns in each of these calls with a sandwich (cases 287, 476, 543, 671: a constant
    // response), not with sandwich = FALSE (case 240)
    const cases = JSON.parse(readFileSync("experiments/fuzz1351-tests-Bsw.json", "utf8")).cases;
    const W = "essentially perfect fit: summary may be unreliable";
    const c = cases[287];
    expect(c.r.warnings).toContain(W);
    for (const i of [476, 543, 671]) expect(cases[i].r.warnings).toEqual([W]);
    expect(cases[240].opts.sandwich).toBe(false);
    expect(cases[240].r.warnings).toEqual([]);
    const data = { y: nums(c.input.data.y), x1: nums(c.input.data.x1), x2: nums(c.input.data.x2) };
    const f = lm("y ~ x1 + x2", data);
    expect(f.warnings).toContain(W);
    expect(vcovHC(f).warnings).toEqual([W]);
    expect(vcovHC(f, { sandwich: false }).warnings).toEqual([]);
    expect(vcovCL(f).warnings).toEqual([W]);
    expect(vcovCL(f, { sandwich: false }).warnings).toEqual([]);
    expect(coeftest(f).warnings).toEqual([W]);
    expect(coefci(f).warnings).toEqual([W]);
    expect(coeftest(f, { vcov: vcovHC(f) }).warnings).toEqual([W]);
  });
});
