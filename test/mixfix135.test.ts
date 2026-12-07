// 1.35.0: the unresolved mixed-model cases of 1.34.1 and 1.35.0 explained with the outside reader's answer
// (experiments/emmixed135-chatgpt-answer.md, items 5 to 7) and R's output (briefs/features-1.35/mixfix-done.ja.md;
// test/fixtures/mixfix135.json from oracle/mixfix135.R, the copies of experiments/feat135-mixfix-*.R; the record in
// experiments/feat135-mixfix-log.md).
//
// - NEW-emmixed-3: the Kenward-Roger standard errors and df of emmeans for lmer fits with a random slope of a covariate
//   in small units. pbkrtest inverts the information of the variance parameters in the units of the data and switches
//   to a generalised inverse (MASS's ginv, its default tolerance) where the smallest absolute eigenvalue is at most
//   1e-10, an absolute threshold, so its values depend on the units of x. rStats.js works on a standardised scale and
//   keeps the exact inverse: its values are R's with x in units near 1, and R's values in the other units are
//   reproduced by applying that rule to rStats.js's information (the rule lives in this test only; R's error is not
//   imitated). Where the information is not that small but badly conditioned (x near 1000), R's solve stops with
//   "system is computationally singular" (D1033), with the ratio of the extreme eigenvalues as its condition number.
// - NEW-emmixed-4: lmer(y ~ B + (1 + B | S)) with B's second level in one group only. Once the intercept's element of
//   θ is 0, the REML criterion does not depend on the slope's elements; rStats.js's minimiser stepped along the
//   Hessian's rounding noise until its limit ("did not converge"). It now stops where the criterion is flat to the
//   accuracy of the gradient and of the Hessian, leaving those elements at the start (lme4's start too: diagonal 1,
//   off-diagonal 0), so the fit is lme4's.
// - BUG-metafor-1 (the rest): glmer with the identity link of the binomial and nAGQ > 1. R's log-likelihood is −Inf
//   wherever a node of the quadrature has a probability outside [0, 1] (and −D_K / 2 otherwise), and its nAGQ > 1
//   estimates are its nAGQ = 0 estimates, without a warning. rStats.js gives such nodes likelihood 0 (the integrand is 0
//   there), a finite log-likelihood, and the optimum of that criterion.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glmer, lmer, lmerSummary } from "../src/entries/mixed.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";
import { lmerInternals } from "../src/models/lmer.js";
import { kenwardRogerAt } from "../src/models/kenwardRoger.js";
import { symmetricEigen } from "../src/models/mixedMinimiser.js";
import { profiledDeviance } from "../src/models/mixedDeviance.js";
import { glmerStructure } from "../src/models/glmerStructure.js";
import { glmerAgqDeviance, glmerDeviance, gaussHermiteRule } from "../src/models/glmerDeviance.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { setWarningHandler } from "../src/index.js";
import { fuzzCases, nums, type FuzzCase } from "./helpers/fuzz.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fx = JSON.parse(readFileSync(new URL("./fixtures/mixfix135.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const arr = (v: unknown): number[] => ([] as unknown[]).concat(v as unknown[]).flat(3).map(num);
const rel = (a: number, b: number): number => Math.abs(a - b) / Math.abs(b);

describe("D1084 (NEW-emmixed-3): pbkrtest's Kenward-Roger in the units of the data", () => {
  const kr = fx.kr1;
  // the data of the fuzz cases (test/fixtures/fuzz135.json), found by R's values recorded there
  const cases = fuzzCases("fuzz135-emmixed").filter((c) => c.fn === "emmeans.lmer");
  const find = (pred: (c: FuzzCase) => boolean): DataFrame => {
    const c = cases.find(pred)!;
    const d: DataFrame = {};
    for (const [k, v] of Object.entries(c.input.data as Record<string, unknown>)) d[k] = k === "A" || k === "S" ? ([v].flat() as string[]) : nums(v);
    return d;
  };
  const data = {
    c829: find((c) => JSON.stringify((c.r.value as Record<string, unknown> | null | undefined)?.SE) === JSON.stringify(kr.c829["1"].SE)),
    c830: find((c) => c.r.error?.includes("2.15317e-18") === true),
    c840: find((c) => c.r.error?.includes("2.35712e-18") === true),
  };
  const weights = { c829: "equal", c830: "cells", c840: "equal" } as const;
  const FORMULA = "y ~ A + x + (1 | S) + (0 + x | S)";
  const scaled = (d: DataFrame, c: number): DataFrame => ({ ...d, x: (d.x as number[]).map((v) => v * c) });
  const fitAt = (name: keyof typeof data, c: number) => {
    setWarningHandler(() => undefined);
    try {
      return lmer(FORMULA, scaled(data[name], c));
    } finally {
      setWarningHandler(null);
    }
  };
  /** rStats.js's means of A with the Kenward-Roger df */
  const jsMeans = (name: keyof typeof data, c: number) => {
    setWarningHandler(() => undefined);
    try {
      const s = emmSummary(emmeans(fitAt(name, c), "A", { weights: weights[name] }));
      return { SE: s.data.SE as number[], df: s.data.df as number[] };
    } finally {
      setWarningHandler(null);
    }
  };

  /**
   * pbkrtest's rule as the outside reader describes it (in this test only): the information I_E = tr(Π G_i Π G_j) of
   * the variance parameters in the units of the data; W = 2 I_E⁻¹, or 2 I_E⁺ (MASS's ginv: the singular values above
   * √eps times the largest) where the smallest absolute eigenvalue of I_E is at most 1e-10. kenwardRogerAt passes
   * ½ I_E on its standardised scale and the factors σ_i / σ_i(standardised); W is returned on that scale.
   */
  const pbkrtestRule = (info: number[][], toReal: readonly number[]): number[][] => {
    const ie = info.map((row, i) => row.map((v, j) => (2 * v) / (toReal[i]! * toReal[j]!)));
    const e = symmetricEigen(ie);
    const abs = e.values.map(Math.abs);
    const switched = Math.min(...abs) <= 1e-10;
    const inv = e.values.map((l) => (!switched || Math.abs(l) > Math.sqrt(Number.EPSILON) * Math.max(...abs) ? 1 / l : 0));
    return ie.map((row, i) => row.map((_, j) => (2 * e.vectors.reduce((s, v, k) => s + v[i]! * inv[k]! * v[j]!, 0)) / (toReal[i]! * toReal[j]!)));
  };
  /** The information I_E in the units of the data (its eigenvalues), through the same hook */
  const informationEigen = (name: keyof typeof data, c: number): number[] => {
    const f = fitAt(name, c);
    const I = lmerInternals(f);
    let values: number[] = [];
    kenwardRogerAt(I.structure, I.theta, f.sigma, undefined, (info, toReal) => {
      values = symmetricEigen(info.map((row, i) => row.map((v, j) => (2 * v) / (toReal[i]! * toReal[j]!)))).values;
      return pbkrtestRule(info, toReal);
    });
    return values;
  };
  /** The means' standard errors and df with pbkrtest's rule at R's θ (x̄ and the dummies of A as R's grid) */
  const withRule = (name: keyof typeof data, c: number, rTheta: number[]) => {
    const f = fitAt(name, c);
    const I = lmerInternals(f);
    const k = kenwardRogerAt(I.structure, rTheta, f.sigma, undefined, pbkrtestRule);
    const x = (scaled(data[name], c).x as number[]);
    const xbar = x.reduce((a, b) => a + b, 0) / x.length;
    const p = f.fixef.length;
    const rows = Array.from({ length: p - 1 }, (_, a) => [1, ...Array.from({ length: p - 2 }, (_, b) => (b + 1 === a ? 1 : 0)), xbar]);
    return {
      SE: rows.map((L) => Math.sqrt(L.reduce((s, u, i) => s + L.reduce((t, v, j) => t + u * k.vcovAdj[i]![j]! * v, 0), 0))),
      df: rows.map((L) => k.ddf([L])),
    };
  };

  it("x near 1e-4 (case 829): R's values with x × 100, × 1e4 and × 1e6 are rStats.js's (which do not depend on the units)", () => {
    const js = jsMeans("c829", 1);
    for (const c of ["100", "10000", "1e+06"]) {
      const r = kr.c829[c];
      // (up to the distance of lme4's θ from the optimum, 1e-7 relative at most here)
      arr(r.SE).forEach((v, i) => expect(rel(js.SE[i]!, v), `SE ×${c}`).toBeLessThan(1e-7));
      arr(r.df).forEach((v, i) => expect(rel(js.df[i]!, v), `df ×${c}`).toBeLessThan(1e-7));
      const own = jsMeans("c829", Number(c));
      own.SE.forEach((v, i) => expect(rel(v, js.SE[i]!)).toBeLessThan(1e-9));
      own.df.forEach((v, i) => expect(rel(v, js.df[i]!)).toBeLessThan(1e-9));
    }
    // R's in the units of the data: 4% and 2% lower standard errors
    const r1 = arr(kr.c829["1"].SE);
    expect(rel(js.SE[0]!, r1[0]!)).toBeGreaterThan(0.04);
  });

  it("R's values at x × 1 (case 829) and x × 1e-6 (cases 830, 840) are those of pbkrtest's switch to the generalised inverse", () => {
    for (const [name, c, key] of [["c829", 1, "1"], ["c830", 1e-6, "1e-06"], ["c840", 1e-6, "1e-06"]] as const) {
      const r = kr[name][key];
      // the smallest absolute eigenvalue of the information in the units of the data is below 1e-10 there
      expect(Math.min(...informationEigen(name, c).map(Math.abs))).toBeLessThan(1e-10);
      const w = withRule(name, c, arr(r.theta));
      arr(r.SE).forEach((v, i) => expect(rel(w.SE[i]!, v), `${name} SE`).toBeLessThan(1e-7));
      arr(r.df).forEach((v, i) => expect(rel(w.df[i]!, v), `${name} df`).toBeLessThan(1e-6));
      // and rStats.js's own values are not (the slope's variance is kept)
      const js = jsMeans(name, c);
      expect(rel(js.SE[0]!, arr(r.SE)[0]!)).toBeGreaterThan(1e-2);
    }
  });

  it("x near 1000 (cases 830, 840): R's solve fails with the information's ratio of extreme eigenvalues as its condition number", () => {
    for (const [name, rcond] of [["c830", 2.15317e-18], ["c840", 2.35712e-18]] as const) {
      expect(kr[name]["1"].error).toContain(`reciprocal condition number = ${rcond}`);
      const e = informationEigen(name, 1).map(Math.abs);
      // above 1e-10, so no switch: R inverts with solve, which stops below eps
      expect(Math.min(...e)).toBeGreaterThan(1e-10);
      expect(rel(Math.min(...e) / Math.max(...e), rcond)).toBeLessThan(1e-3);
      const js = jsMeans(name, 1);
      expect(js.SE.every(Number.isFinite) && js.df.every(Number.isFinite)).toBe(true);
    }
  });
});

describe("NEW-emmixed-4: lmer(y ~ B + (1 + B | S)), B's second level in one group only", () => {
  const D = {
    y: [6.987, 5.768, 5.837, 5.351, 6.394, 6.577, 5.379, 6.836, 7.228, 4.896, 4.498, 5.947, 5.765, 5.421, 7.172, 7.683, 6.075, 3.779],
    B: ["b2", "b2", "b2", ...Array<string>(15).fill("b1")],
    S: [...Array<string>(9).fill("s01"), ...Array<string>(7).fill("s02"), "s03", "s03"],
  };
  const R = fx.slope1;

  it("REML: fitted as lme4 (theta (0, 0, 1), the criterion, the fixed effects, their standard errors and Satterthwaite's df)", () => {
    for (const k of ["remlDefault", "remlTight"]) expect(arr(R[k].theta)).toEqual([0, 0, 1]);
    const r = R.remlTight;
    const fit = lmer("y ~ B + (1 + B | S)", D);
    // (the slope's elements stay at the start; the off-diagonal one moved by 5e-11 in the first steps)
    fit.theta.forEach((t, j) => expect(Math.abs(t - arr(r.theta)[j]!)).toBeLessThan(1e-9));
    expect(rel(fit.REMLcrit, num(r.REMLcrit[0]))).toBeLessThan(1e-14);
    expect(rel(fit.deviance, num(r.deviance[0]))).toBeLessThan(1e-11);
    expect(rel(fit.sigma, num(r.sigma[0]))).toBeLessThan(1e-11);
    fit.fixef.forEach((v, j) => expect(rel(v, arr(r.fixef)[j]!)).toBeLessThan(1e-12));
    expect(fit.singular).toBe(true);
    expect(fit.messages).toContain("boundary (singular) fit: see help('isSingular')");
    const s = lmerSummary(fit);
    s.stdError.forEach((v, j) => expect(rel(v, arr(r.se)[j]!)).toBeLessThan(1e-11));
    expect(s.df).toBeDefined();
    s.df!.forEach((v, j) => expect(rel(v, arr(r.df)[j]!)).toBeLessThan(1e-9));
  });

  it("the REML criterion does not depend on the slope's element there: R's fits started at 0.5 and 2 stay near there, with the same criterion", () => {
    const fit = lmer("y ~ B + (1 + B | S)", D);
    const I = lmerInternals(fit);
    for (const [k, s3] of [["remlStart0.5", 0.5], ["remlStart2", 2]] as const) {
      expect(Math.abs(arr(R[k].theta)[2]! - s3)).toBeLessThan(1e-4);
      expect(rel(num(R[k].REMLcrit[0]), fit.REMLcrit)).toBeLessThan(1e-14);
      expect(rel(profiledDeviance(I.structure, [0, 0, s3], true).deviance, fit.REMLcrit)).toBeLessThan(1e-14);
    }
    // (so the estimate of the slope's variance, and the standard error of Bb2 with it, is the start's: 1 for lme4 and
    // rStats.js; R's standard errors with the other starts differ)
    expect(num(R["remlStart2"].se[1])).toBeGreaterThan(1.5 * num(R.remlTight.se[1]));
  });

  it("ML: theta 0 and lme4's deviance", () => {
    const fit = lmer("y ~ B + (1 + B | S)", D, { REML: false });
    fit.theta.forEach((t) => expect(Math.abs(t)).toBeLessThan(1e-9));
    for (const k of ["mlDefault", "mlTight"]) {
      arr(R[k].theta).forEach((t) => expect(Math.abs(t)).toBeLessThan(1e-9));
      expect(rel(fit.deviance, num(R[k].deviance[0]))).toBeLessThan(1e-13);
    }
  });
});

describe("BUG-metafor-1, the rest: glmer's identity link of the binomial with nodes outside [0, 1] (nAGQ 7)", () => {
  const R = fx.agq1;
  const k = [1, 2, 3, 5, 2, 1, 6, 4, 0, 1, 3, 2];
  const D = { y: k.map((v) => v / 20), n: k.map(() => 20), g: k.map((_, i) => `g${Math.floor(i / 2) + 1}`) };
  const opts = (q: number) => ({ family: "binomial", link: "identity", weights: "n", nAGQ: q }) as const;
  const FORMULA = "y ~ 1 + (1 | g)";

  it("R's logLik is -Inf exactly where a node's probability is outside [0, 1], and -D_K / 2 (rStats.js's) elsewhere", () => {
    const s = glmerStructure(FORMULA, D, opts(7));
    const nodes = gaussHermiteRule(7).nodes;
    let finite = 0;
    let infinite = 0;
    for (const a of R.at7) {
      const [th, b] = arr(a.par) as [number, number];
      const r = glmerAgqDeviance(s, [th], [b], 7);
      let outside = 0;
      s.z.forEach((col, j) => col.rows.forEach((i, m) => nodes.forEach((z) => {
        const p = r.eta[i]! + col.values[m]! * th * z * r.condSd[j]!;
        if (p < 0 || p > 1) outside++;
      })));
      const ll = num(a.logLik[0]);
      if (outside > 0) {
        expect(ll).toBe(-Infinity);
        infinite++;
        // rStats.js's criterion is finite there (those nodes add nothing to the integral)
        expect(Number.isFinite(r.deviance)).toBe(true);
      } else {
        expect(rel(ll, -r.deviance / 2)).toBeLessThan(1e-10);
        finite++;
      }
    }
    expect([finite, infinite]).toEqual([2, 4]);
  });

  it("R's nAGQ 7 estimates are its nAGQ 0 estimates (here and on rma.glmm's PR data), with logLik -Inf and no warning; rStats.js's fit is the optimum of its criterion", () => {
    expect(R.fit.agq7.theta).toEqual(R.fit.agq0.theta);
    expect(R.fit.agq7.fixef).toEqual(R.fit.agq0.fixef);
    expect(R.pr7.theta).toEqual(R.pr0.theta);
    expect(R.pr7.fixef).toEqual(R.pr0.fixef);
    for (const f of [R.fit.agq7, R.pr7]) {
      expect(num(f.logLik[0])).toBe(-Infinity);
      expect(f.warnings).toEqual([]);
    }
    const fit = glmer(FORMULA, D, opts(7));
    expect(Number.isFinite(fit.logLik)).toBe(true);
    const s = glmerStructure(FORMULA, D, opts(7));
    const start = glmerDeviance(s, arr(R.fit.agq7.theta), undefined, 0).u;
    const atR = glmerAgqDeviance(s, arr(R.fit.agq7.theta), arr(R.fit.agq7.fixef), 7, { uStart: start }).deviance;
    const atJs = glmerAgqDeviance(s, fit.theta, fit.fixef, 7, { uStart: start }).deviance;
    expect(atJs).toBeLessThan(atR - 0.1);
  });
});
