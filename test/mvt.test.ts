// pmvnorm, pmvt, qmvnorm and qmvt against mvtnorm 1.4.2 and high-precision references (oracle/mvt.R,
// test/fixtures/mvt.json; experiments/check134-B-log.md section 2).
//
// mvtnorm's default algorithm is randomised beyond two dimensions (abseps 1e-3), so each case carries a reference
// accurate far beyond rStats.js's tolerance: mvtnorm's own deterministic computations (two dimensions, TVPACK in three
// with lower limits -Inf, Miwa for the normal), an integral for equicorrelated matrices, or the closed form of a
// singular matrix (see the oracle's header). rStats.js is deterministic and aims at an absolute error of `abseps`
// (1e-6 by default) estimated as 3.5 standard errors over its shifts; the tests allow twice the larger of `abseps` and
// the returned error estimate (the estimate is a statistical one: in one case it is 0.7 times the actual error), and
// for R's randomised values R's own error estimate on top. The quantiles are compared with the root of the reference
// probability within 1e-4 relative to max(1, |c|) (the TSDoc: "within about 1e-4"), and with R's within 3e-3 (R
// solves to ptol = 1e-3 in the probability with probabilities of absolute error 1e-3).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { pmvnorm, pmvt, qmvnorm, qmvt } from "../src/entries/distributions.js";
import { num } from "./helpers/fixture.js";

type Matrix = string[][];
interface ProbCase {
  name: string;
  lower: string[];
  upper: string[];
  df?: string;
  corr?: Matrix;
  sigma?: Matrix;
  options?: Record<string, string>;
  r: { value: string; error: string; seed: number } | { message: string };
  reference: string;
  referenceMethod: string;
}
interface QuantCase {
  name: string;
  p: string;
  tail: "both.tails" | "lower.tail" | "upper.tail";
  df?: string;
  corr?: Matrix;
  sigma?: Matrix;
  r: { quantile: string; fQuantile: string; seed: number } | { message: string };
  reference: string;
  referenceMethod: string;
}
const F = JSON.parse(readFileSync(new URL("./fixtures/mvt.json", import.meta.url), "utf8")) as {
  pmvnorm: ProbCase[];
  pmvt: ProbCase[];
  qmvnorm: QuantCase[];
  qmvt: QuantCase[];
};
const mat = (m: Matrix): number[][] => m.map((row) => row.map(num));
const matrixOption = (c: { corr?: Matrix; sigma?: Matrix }) => (c.corr ? { corr: mat(c.corr) } : { sigma: mat(c.sigma!) });

/**
 * Inputs that R refuses: mvtnorm's pmvt and qmvt take integer degrees of freedom only ("'df' is not an integer"),
 * while rStats.js integrates over the chi distribution for any df > 0 (the references are integrals in R).
 */
function knownRefusal(c: { name: string; df?: string }, message: string): string | undefined {
  if (c.df !== undefined && !Number.isInteger(num(c.df)) && /df.* is not an integer/.test(message)) {
    return "mvtnorm takes an integer df only; rStats.js accepts any df > 0";
  }
  return undefined;
}

describe.each(["pmvnorm", "pmvt"] as const)("%s against R and high-precision references", (fn) => {
  it.each(F[fn].map((c) => [c.name, c] as const))("%s", (_name, c) => {
    const extra: { abseps?: number; maxpts?: number } = Object.fromEntries(Object.entries(c.options ?? {}).map(([k, v]) => [k, num(v)]));
    const options = { ...matrixOption(c), ...extra };
    const lower = c.lower.map(num);
    const upper = c.upper.map(num);
    const res = fn === "pmvnorm" ? pmvnorm(lower, upper, options) : pmvt(lower, upper, num(c.df!), options);
    const abseps = extra.abseps ?? 1e-6;
    const tol = 2 * Math.max(abseps, res.error);
    const ref = num(c.reference);
    expect(Math.abs(res.value - ref), `reference (${c.referenceMethod})`).toBeLessThanOrEqual(tol);
    if ("message" in c.r) {
      expect(knownRefusal(c, c.r.message), c.r.message).toBeDefined();
    } else {
      expect(Math.abs(res.value - num(c.r.value)), "R").toBeLessThanOrEqual(tol + num(c.r.error));
      // R's randomised value is never closer to the reference than its own error estimate allows
      expect(Math.abs(num(c.r.value) - ref)).toBeLessThanOrEqual(num(c.r.error) + 1e-14);
    }
    // the options are used: a coarse abseps or a small maxpts gives a larger error estimate than the default
    if (c.options?.abseps === "0.001" || c.options?.maxpts !== undefined && c.options.abseps === undefined) {
      expect(res.error).toBeGreaterThan(1e-6);
    }
  });
});

/**
 * Cases where rStats.js is wrong (reported in briefs/check-2026-12/B-done.ja.md): with `sigma`, qmvnorm and qmvt
 * standardise the matrix and return the quantile of the correlation, without the standard deviations, where R returns
 * the common c of the original scale. These cases check that the result is still that of the correlation, so that the
 * test fails once the bug is fixed and the cases join the comparison.
 */
const knownWrong = (c: QuantCase): boolean => c.sigma !== undefined;

describe.each(["qmvnorm", "qmvt"] as const)("%s against R and high-precision references", (fn) => {
  const quantile = (c: QuantCase, m: { corr?: Matrix; sigma?: Matrix }): number => {
    const options = { ...matrixOption(m), tail: c.tail };
    return fn === "qmvnorm" ? qmvnorm(num(c.p), options) : qmvt(num(c.p), num(c.df!), options);
  };
  it.each(F[fn].map((c) => [c.name, c] as const))("%s", (_name, c) => {
    const q = quantile(c, c);
    const ref = num(c.reference);
    if (knownWrong(c)) {
      const s = mat(c.sigma!);
      const corr = s.map((row, i) => row.map((v, j) => v / Math.sqrt(s[i]![i]! * s[j]![j]!)));
      expect(q).toBe(quantile(c, { corr: corr.map((row) => row.map(String)) }));
      expect(Math.abs(q - ref)).toBeGreaterThan(0.1);
      return;
    }
    expect(Math.abs(q - ref), `reference (${c.referenceMethod})`).toBeLessThanOrEqual(1e-4 * Math.max(1, Math.abs(ref)));
    if ("message" in c.r) expect(knownRefusal(c, c.r.message), c.r.message).toBeDefined();
    else expect(Math.abs(q - num(c.r.quantile)), "R").toBeLessThanOrEqual(3e-3);
  });
});

describe("qmvnorm and qmvt: the default tail", () => {
  // A known difference: mvtnorm's default is tail = "lower.tail", rStats.js's "both.tails" (reported in
  // briefs/check-2026-12/B-done.ja.md; changing it would change results of existing calls)
  it("is both.tails, where R's is lower.tail", () => {
    const c = F.qmvnorm.find((x) => x.name === "2d rho 0.5 both")!;
    expect(Math.abs(qmvnorm(0.95, { corr: mat(c.corr!) }) - num(c.reference))).toBeLessThanOrEqual(1e-4 * num(c.reference));
    const t = F.qmvt.find((x) => x.name === "2d df 20 both")!;
    expect(Math.abs(qmvt(0.95, 20, { corr: mat(t.corr!) }) - num(t.reference))).toBeLessThanOrEqual(1e-4 * num(t.reference));
  });
});
