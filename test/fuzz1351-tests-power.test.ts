// The power and sample-size functions of 1.35.0 on covering arrays of their options (1.35.1 P1,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-power.R, the arrays briefs/check-1.35.1/arrays/
// fuzz1351-tests-power.json): clinfun's ph2single and gsdesign.*, powerSurvEpi's interaction and stratified forms,
// epiR's epi.sssimpleestb/c. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  epiSssimpleestb,
  epiSssimpleestc,
  gsdesignBinomial,
  gsdesignNormal,
  gsdesignSurvival,
  ph2single,
  powerEpiInt,
  powerStratify,
  ssizeEpiInt,
  ssizeStratify,
  type EpiIntCovariates,
  type GsdesignResult,
} from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { CompareOptions, Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-power";
const n1 = (v: unknown): number => nums(v)[0]!;

const gsd = (r: GsdesignResult): Fields => ({
  efficacyBoundary: r.efficacyBoundary,
  ...(r.futilityBoundary === undefined ? {} : { futilityBoundary: r.futilityBoundary }),
  ...(r.sampleSize === undefined ? {} : { sampleSize: r.sampleSize }),
  ...(r.numEvents === undefined ? {} : { numEvents: r.numEvents }),
  warnings: r.warnings,
});
// clinfun finds each boundary and the drift with uniroot at its default tolerance (D1074; test/gsdesign.test.ts takes 5e-4
// for two looks and 3e-3 from three): with the Miwa algorithm R's values are reproducible but not the roots, which
// rStats.js solves to 1e-13. The arrays reach designs where that tolerance costs more: three or four looks, a level of
// 0.01, or a futility boundary (experiments/check1351-power-gsd3.R: R's Pocock boundary of case 34 has the type I error
// 0.009677 where 0.01 was asked, rStats.js's 0.0100000; relative differences up to 5e-3 in the boundaries and sizes).
// Those designs are compared at 1e-2 (D1074), the others at 5e-4; the futility rule of 1.35.0 that this found was off by
// up to 10% (experiments/check1351-power-gsd2.R) and is fixed
const gsdTol = (c: FuzzCase): CompareOptions => ({
  tol: nums(c.input.ifrac).length >= 3 || c.factors?.sigLevel === "<0.05" || (c.factors?.deltaFb ?? "default") !== "default" ? 1e-2 : 5e-4,
});

const covariates = (c: Record<string, unknown>): EpiIntCovariates =>
  Object.fromEntries(Object.entries(c).map(([k, v]) => [k, n1(v)])) as unknown as EpiIntCovariates;
const pilot = (p: Record<string, number> | undefined): Fields =>
  p === undefined ? {} : Object.fromEntries(["p", "q", "p0", "p1", "rho2", "G"].map((k) => [k, p[k]!]));
const strata = (i: FuzzCase["input"]) => [n1(i.timeUnit), nums(i.gVec), nums(i.PVec), n1(i.HR), nums(i.lambda0Vec)] as const;

const CALLS: Record<string, FuzzCall> = {
  ph2single: {
    call: (i, o) => {
      const d = ph2single(n1(i.pu), n1(i.pa), n1(i.ep1), n1(i.ep2), o).designs;
      return { n: d.map((x) => x.n), r: d.map((x) => x.r), typeIError: d.map((x) => x.typeIError), typeIIError: d.map((x) => x.typeIIError) };
    },
  },
  "gsdesign.normal": { call: (i, o) => gsd(gsdesignNormal(nums(i.ifrac), n1(i.delta), o)), options: gsdTol },
  "gsdesign.binomial": { call: (i, o) => gsd(gsdesignBinomial(nums(i.ifrac), n1(i.pC), n1(i.pE), o)), options: gsdTol },
  "gsdesign.survival": { call: (i, o) => gsd(gsdesignSurvival(nums(i.ifrac), n1(i.hazRatio), o)), options: gsdTol },
  powerEpiInt: {
    call: (i, o) => {
      const r = powerEpiInt(n1(i.n), n1(i.theta), n1(i.psi), covariates(i.covariates), o);
      return { value: r.power, ...pilot(r.pilot as Record<string, number> | undefined), warnings: r.warnings };
    },
  },
  ssizeEpiInt: {
    call: (i, o) => {
      const r = ssizeEpiInt(n1(i.power), n1(i.theta), n1(i.psi), covariates(i.covariates), o);
      return { value: r.n, ...pilot(r.pilot as Record<string, number> | undefined), warnings: r.warnings };
    },
  },
  // R's power.stratify is optim's point of the plateau ceiling(ssize(power)) = n (test/powerSurvEpi2.test.ts): its
  // power is not compared, only that rStats.js's sample size at R's power is R's (nBack) where optim converged
  // (optimValue 0); rStats.js's own power is checked to give back n below
  "power.stratify": {
    call: (i, o) => {
      const p = powerStratify(n1(i.n), ...strata(i), o);
      // just below the exact power the rounded-up size is n (at a power of about 1 there is no such check)
      const back = p < 1 - 1e-9 ? ssizeStratify(p * (1 - 1e-9), ...strata(i), o) : n1(i.n);
      return { power: p, optimValue: 0, nBack: back === n1(i.n) ? n1(i.n) : NaN };
    },
    options: { skip: ["power", "optimValue"] },
  },
  "ssize.stratify": { call: (i, o) => ({ value: ssizeStratify(n1(i.power), ...strata(i), o) }) },
  "epi.sssimpleestb": { call: (i, o) => ({ value: epiSssimpleestb(n1(i.Py), n1(i.epsilon), o) }) },
  "epi.sssimpleestc": { call: (i, o) => ({ value: epiSssimpleestc(n1(i.xbar), n1(i.sigma), n1(i.epsilon), o) }) },
};

const rValue = (c: FuzzCase, k: string): string | undefined => [(c.r.value as Record<string, unknown> | undefined)?.[k]].flat()[0] as string | undefined;
const KNOWN: KnownFuzz[] = [
  {
    fn: "power.stratify",
    when: (c) => rValue(c, "optimValue") !== "0",
    reason: "D1075: R's optim did not reach the plateau ceiling(ssize(power)) = n (its objective is not 0: it stopped at its start 0.8 or at a bound 0.001 or 0.999), so ssize.stratify at R's power is not n",
  },
  {
    fn: "epi.sssimpleestc",
    when: (c) => c.factors?.N === "default",
    reason: "D1077: without N epiR takes a population of 10^7 and rStats.js an infinite one (relative n / 10^7: 2e-5 in a fractional size of 179, 3 in the rounded size 5580)",
  },
  {
    fn: "ssize.stratify",
    when: (c) => c.r.value !== undefined && rValue(c, "value") === "NaN",
    reason: "D0401: a timeUnit below 1 makes the formula's fraction of events negative; R returns NaN with \"NaNs produced\", rStats.js an error (it returned a negative size before 1.35.1)",
  },
];

describe("fuzz1351-tests-power: the power and sample-size functions of 1.35.0 on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
