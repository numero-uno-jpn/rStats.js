// lmer's prior weights and offset (1.48.0 B3; src/models/lmer.ts, weightedStructure) against the fixture lmerWeights
// (oracle/lmerweights.R: lme4 2.0.6, lmerTest 3.2.1, pbkrtest, emmeans) and against the identities that define them.
//
// The identities are exact (to rounding): a weighted fit is the unweighted fit of the whitened data, written as a
// formula of its own (y' = √w (y − o), the columns of X and of the random-effects terms times √w, no intercept): the
// same θ, β, σ, Satterthwaite df and Kenward-Roger quantities, its criteria less Σ log w. A row of weight 0 gives the
// fit without that row. Doubling every weight leaves the log-likelihood and the fixed effects unchanged.
//
// Against lme4: the criterion of the fit's structure at lme4's θ equals lme4's REMLcrit (REML) or deviance (ML) to
// 1e-9 relative (the likelihood's constant ½ Σ log w included), and rStats.js's criterion at its own θ is not above
// it. The estimates are compared at lme4's stopping accuracy (relative 1e-4 of the largest absolute value of each
// vector: lme4's θ is typically 1e-6 to 1e-4 from the exact optimum, oracle/lmermore.R and D0542; case 7's θ is 4e-5
// off), lmerTest's df and F at lme4's θ to 1e-6 (its numerical derivatives are accurate to about 2e-8), except case 6,
// where lme4 did not converge ("Model failed to converge with max|grad| = 0.00996"): there rStats.js's criterion must
// be below lme4's. Kenward-Roger against pbkrtest only for the fits
// without weights: pbkrtest's values of weighted fits are not those of the weighted model (D1570); the weighted fits'
// Kenward-Roger quantities are checked by the identity instead.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lmer, lmerInternals, type LmerOptions, type LmerResult } from "../src/models/lmer.js";
import { profiledDeviance } from "../src/models/mixedDeviance.js";
import { lmerSummary, lmerContest, satterthwaiteAt, tTestOf } from "../src/models/lmerTest.js";
import { anovaHypotheses, anovaRowsOf, lmerAnova } from "../src/models/lmerAnova.js";
import { Warnings } from "../src/internal/warnings.js";
import { lmerPredict } from "../src/models/mixedPredict.js";
import { confintLmer } from "../src/models/mixedConfint.js";
import { simulateLmer } from "../src/models/mixedSimulate.js";
import { kenwardRoger } from "../src/models/kenwardRoger.js";
import { emmeans, emmSummary } from "../src/models/emmeans.js";
import type { DataFrame } from "../src/models/modelFrame.js";

interface Case {
  formula: string;
  data: "d1" | "d2";
  REML: boolean;
  weights: string | null;
  offset: string | null;
  [k: string]: unknown;
}
const fixture = JSON.parse(readFileSync(new URL("./fixtures/lmerWeights.json", import.meta.url), "utf8")) as {
  data: Record<string, DataFrame>;
  newdata: Record<string, DataFrame>;
  cases: Case[];
};
const arr = (v: unknown): number[] => (Array.isArray(v) ? (v as number[]) : [v as number]);
const near = (got: readonly number[], want: unknown, tol: number): void => {
  const w = arr(want);
  expect(got.length).toBe(w.length);
  const top = Math.max(...w.map(Math.abs), Number.MIN_VALUE);
  got.forEach((g, i) => expect(Math.abs(g - w[i]!)).toBeLessThanOrEqual(tol * top));
};
const optionsOf = (c: Case): LmerOptions => ({
  REML: c.REML,
  ...(c.weights === null ? {} : { weights: c.weights }),
  ...(c.offset === null ? {} : { offset: c.offset }),
});
const LME4 = 1e-4;
const NOT_CONVERGED = 6;

/** The criterion of a fit's structure at θ, with the weights' term (as lmer forms REMLcrit and the ML deviance) */
function criterionAt(fit: LmerResult, theta: readonly number[], reml: boolean): number {
  const internals = lmerInternals(fit);
  const logW = (internals.weights ?? []).reduce((a, w) => (w > 0 ? a + Math.log(w) : a), 0);
  return profiledDeviance(internals.structure, theta, reml).deviance - logW;
}

/** The whitened data and formula of a case (see the header) */
function whitened(c: Case): { formula: string; data: DataFrame; logW: number } {
  const d = fixture.data[c.data]! as Record<string, number[] & string[]>;
  const y = d.y!;
  const n = y.length;
  const w = c.weights === null ? new Array<number>(n).fill(1) : (d[c.weights] as number[]);
  const o = c.offset === null ? (c.formula.includes("offset(o)") ? (d.o as number[]) : new Array<number>(n).fill(0)) : (d[c.offset] as number[]);
  const r = w.map(Math.sqrt);
  const ys = (y as number[]).map((y, i) => r[i]! * (y - o[i]!));
  if (c.data === "d1") {
    const x = d.x as number[];
    const q = (d.A as string[]).map((a) => (a === "q" ? 1 : 0));
    return {
      formula: "ys ~ 0 + c1 + cx + cq + cxq + (0 + c1 | g)",
      data: { ys, c1: r, cx: x.map((v, i) => r[i]! * v), cq: q.map((v, i) => r[i]! * v), cxq: x.map((v, i) => r[i]! * v * q[i]!), g: d.g! },
      logW: w.reduce((a, v) => a + Math.log(v), 0),
    };
  }
  const t = d.t as number[];
  return {
    formula: "ys ~ 0 + c1 + ct + (0 + c1 + ct | g)",
    data: { ys, c1: r, ct: t.map((v, i) => r[i]! * v), g: d.g! },
    logW: w.reduce((a, v) => a + Math.log(v), 0),
  };
}

describe("lmer weights and offset: against lme4 and lmerTest (fixture lmerWeights)", () => {
  fixture.cases.forEach((c, k) => {
    it(`case ${k}: ${c.formula}, REML ${c.REML}, weights ${c.weights}, offset ${c.offset}`, () => {
      const data = fixture.data[c.data]!;
      const fit = lmer(c.formula, data, optionsOf(c));
      // the criterion at lme4's θ is lme4's
      const atR = criterionAt(fit, arr(c.theta), c.REML);
      expect(Math.abs(atR - (c.REML ? (c.REMLcrit as number) : (c.devML as number)))).toBeLessThanOrEqual(1e-9 * Math.abs(atR));
      expect(c.REML ? fit.REMLcrit : fit.deviance).toBeLessThanOrEqual(atR + 1e-12 * Math.abs(atR));
      if (k === NOT_CONVERGED) {
        // lme4 stopped before the optimum: the exact optimum is lower
        expect(c.REML ? fit.REMLcrit : fit.deviance).toBeLessThan(atR);
        return;
      }
      near(fit.theta, c.theta, LME4);
      near(fit.fixef, c.fixef, LME4);
      near(fit.coefTable.stdError, c.stdError, LME4);
      near([fit.sigma], c.sigma, LME4);
      near([fit.logLik], c.logLik, LME4);
      near([fit.REMLcrit], c.REMLcrit, LME4);
      near([fit.deviance], c.devML, LME4);
      near(fit.fitted, c.fitted, LME4);
      near(fit.residuals, c.residuals, LME4);
      // ranef: R's unlist(ranef()) is by column (all intercepts, then all slopes)
      const re = fit.ranef[0]!;
      near(re.columns.flatMap((_, j) => re.values.map((v) => v[j]!)), c.ranef, LME4);
      // lmerTest's df at lme4's θ (where it computed them; its numerical derivatives are accurate to about 2e-8)
      const internals = lmerInternals(fit);
      const sat = satterthwaiteAt(internals.structure, arr(c.theta), c.REML, internals.beta0);
      const p = fit.fixef.length;
      near(fit.fixef.map((_, i) => tTestOf(sat, Array.from({ length: p }, (_, j) => (j === i ? 1 : 0)), 0).df), c.satDf, 1e-6);
      const { hypotheses, termLabels } = anovaHypotheses(fit, "III");
      const rows = anovaRowsOf(sat, hypotheses, termLabels, new Warnings()).rows;
      near(rows.map((r) => r.F), c.anovaF, 1e-6);
      near(rows.map((r) => r.denDF), c.anovaDenDF, 1e-6);
      near(lmerSummary(fit).df!, c.satDf, 1e-4);
      // (an offset given as a column name is read from newdata; R ignores the offset argument there: D0565)
      const nd = fixture.newdata[c.data]!;
      const newOffset = c.offset === null ? [0, 0] : (nd[c.offset] as number[]);
      near(lmerPredict(fit, { newdata: nd, allowNewLevels: true }).fit.map((v, i) => v - newOffset[i]!), c.predictNew, LME4);
      near(lmerPredict(fit, { seFit: true }).seFit!, c.predictSe, LME4);
      const wald = confintLmer(fit, { method: "Wald" });
      const nv = fit.theta.length + 1;
      near(wald.lower.slice(nv), c.waldLower, LME4);
      near(wald.upper.slice(nv), c.waldUpper, LME4);
      if (c.emmean !== undefined) near(emmSummary(emmeans(fit, ["A"])).data.emmean as number[], c.emmean, LME4);
      if (c.REML && c.weights === null) {
        const kr = lmerSummary(fit, { ddf: "Kenward-Roger" });
        near(kr.stdError, c.krStdError, LME4);
        near(kr.df!, c.krDf, LME4);
      }
    });
  });
});

describe("lmer weights and offset: the identities (exact to rounding)", () => {
  fixture.cases.forEach((c, k) => {
    it(`case ${k}: the fit of the whitened data`, () => {
      const fit = lmer(c.formula, fixture.data[c.data]!, optionsOf(c));
      const wd = whitened(c);
      const ref = lmer(wd.formula, wd.data, { REML: c.REML });
      near(fit.theta, ref.theta, 1e-7);
      near(fit.fixef, ref.fixef, 1e-9);
      near([fit.sigma], [ref.sigma], 1e-9);
      near(fit.coefTable.stdError, ref.coefTable.stdError, 1e-8);
      expect(fit.REMLcrit).toBeCloseTo(ref.REMLcrit - wd.logW, 9);
      expect(fit.deviance).toBeCloseTo(ref.deviance - wd.logW, 9);
      near(lmerSummary(fit).df!, lmerSummary(ref).df!, 1e-6);
      if (c.REML) {
        const a = kenwardRoger(fit);
        const b = kenwardRoger(ref);
        near(a.vcovAdj.flat(), b.vcovAdj.flat(), 1e-6);
        const p = fit.fixef.length;
        for (let i = 0; i < p; i++) {
          const l = Array.from({ length: p }, (_, j) => (j === i ? 1 : 0));
          near([a.ddf([l])], [b.ddf([l])], 1e-6);
        }
        near(lmerContest(fit, [[0, 1, 0, 0].slice(0, p), [0, 0, 1, 0].slice(0, p)].filter((r) => r.some((v) => v !== 0)), { ddf: "Kenward-Roger" }).F,
          lmerContest(ref, [[0, 1, 0, 0].slice(0, p), [0, 0, 1, 0].slice(0, p)].filter((r) => r.some((v) => v !== 0)), { ddf: "Kenward-Roger" }).F, 1e-6);
      }
    });
  });

  const d1 = fixture.data.d1! as Record<string, number[]>;
  it("a row of weight 0 gives the fit without the row; its fitted value and residual are given", () => {
    for (const REML of [true, false]) {
      const w = d1.w!.map((v, i) => (i === 1 ? 0 : v));
      const fit = lmer("y ~ x * A + (1 | g)", { ...fixture.data.d1!, w }, { weights: "w", REML });
      const drop = (col: readonly unknown[]): unknown[] => col.filter((_, i) => i !== 1);
      const without = lmer("y ~ x * A + (1 | g)", Object.fromEntries(Object.entries(fixture.data.d1!).map(([key, v]) => [key, drop(v as unknown[])])) as DataFrame, { weights: "w", REML });
      near(fit.theta, without.theta, 1e-7);
      near(fit.fixef, without.fixef, 1e-9);
      near([fit.sigma, fit.logLik, fit.REMLcrit, fit.deviance], [without.sigma, without.logLik, without.REMLcrit, without.deviance], 1e-9);
      near(lmerSummary(fit).df!, lmerSummary(without).df!, 1e-6);
      expect(fit.nObs).toBe(15);
      expect(fit.rows).toHaveLength(16);
      expect(fit.fitted).toHaveLength(16);
      const at = lmerPredict(without, { newdata: { x: [d1.x![1]!], A: [(fixture.data.d1!.A as string[])[1]!], g: [(fixture.data.d1!.g as string[])[1]!] } }).fit[0]!;
      expect(fit.fitted[1]).toBeCloseTo(at, 9);
      expect(fit.residuals[1]).toBeCloseTo(d1.y![1]! - at, 9);
      expect(fit.dataUsage?.dropped.map((x) => x.reason)).toEqual(["zeroWeight"]);
      if (REML) near(lmerSummary(fit, { ddf: "Kenward-Roger" }).df!, lmerSummary(without, { ddf: "Kenward-Roger" }).df!, 1e-6);
      // its simulated responses are NaN (no distribution), the others are drawn as without the zero weight
      const sim = simulateLmer(fit, { seed: 5 })[0]!;
      expect(sim[1]).toBeNaN();
    }
  });

  it("doubling every weight leaves the log-likelihood and the fixed effects unchanged (σ times √2, θ over √2)", () => {
    const a = lmer("y ~ x * A + (1 | g)", fixture.data.d1!, { weights: "w" });
    const b = lmer("y ~ x * A + (1 | g)", fixture.data.d1!, { weights: d1.w!.map((v) => 2 * v) });
    expect(b.logLik).toBeCloseTo(a.logLik, 9);
    near(b.fixef, a.fixef, 1e-9);
    expect(b.sigma).toBeCloseTo(a.sigma * Math.SQRT2, 9);
    expect(b.theta[0]).toBeCloseTo(a.theta[0]! / Math.SQRT2, 7);
  });

  it("weights all 1 and no offset give the unweighted fit bit for bit", () => {
    const a = lmer("y ~ x * A + (1 | g)", fixture.data.d1!);
    const b = lmer("y ~ x * A + (1 | g)", fixture.data.d1!, { weights: new Array<number>(16).fill(1) });
    expect(b.theta).toEqual(a.theta);
    expect(b.fixef).toEqual(a.fixef);
    expect(b.logLik).toEqual(a.logLik);
  });

  it("simulate draws σ / √w for the fit's rows (lme4 draws σ: D1568), in R's stream", () => {
    const c = fixture.cases[0]!;
    const fit = lmer(c.formula, fixture.data.d1!, optionsOf(c));
    const sim = simulateLmer(fit, { seed: 2, useU: true })[0]!;
    const r = arr(c.simU);
    // R's draws are fitted + σ z: z = (R − fitted) / σ, and rStats.js's fitted + σ z / √w
    sim.forEach((v, i) => {
      const z = (r[i]! - (c.fitted as number[])[i]!) / (c.sigma as number);
      expect(v).toBeCloseTo(fit.fitted[i]! + (fit.sigma * z) / Math.sqrt(d1.w![i]!), 5);
    });
  });
});

describe("lmer weights and offset: options and errors", () => {
  const d = fixture.data.d1!;
  it("a missing weight or offset drops its row (naAction exclude pads the outputs)", () => {
    const w = (d.w as number[]).map((v, i) => (i === 3 ? NaN : v));
    const fit = lmer("y ~ x + (1 | g)", { ...d, w }, { weights: "w", naAction: "exclude" });
    expect(fit.nObs).toBe(15);
    expect(fit.naAction?.omitted).toEqual([3]);
    const o = (d.o as number[]).map((v, i) => (i === 4 ? null : v));
    expect(lmer("y ~ x + (1 | g)", d, { offset: o }).rows).not.toContain(4);
  });
  it("negative and infinite weights, an infinite offset, and lengths that differ are errors", () => {
    const w = [...(d.w as number[])];
    w[2] = -1;
    expect(() => lmer("y ~ x + (1 | g)", d, { weights: w })).toThrow("all(weights >= 0) is not TRUE");
    w[2] = Infinity;
    expect(() => lmer("y ~ x + (1 | g)", d, { weights: w })).toThrow("non-finite weights not allowed");
    const o = [...(d.o as number[])];
    o[0] = Infinity;
    expect(() => lmer("y ~ x + (1 | g)", d, { offset: o })).toThrow("the offset must be finite");
    expect(() => lmer("y ~ x + (1 | g)", d, { weights: [1, 2] })).toThrow("variable lengths differ (found for '(weights)')");
    expect(() => lmer("y ~ x + (1 | g)", d, { offset: "nope" })).toThrow("object 'nope' not found");
  });
  it("the offset argument is not read from newdata (R's rule: 0, or newoffset); a column name is", () => {
    const byValues = lmer("y ~ x + (1 | g)", d, { offset: d.o as number[] });
    const byName = lmer("y ~ x + (1 | g)", d, { offset: "o" });
    const nd = { x: [2], g: ["a"], o: [1] };
    const plain = lmerPredict(byValues, { newdata: nd }).fit[0]!;
    expect(lmerPredict(byValues, { newdata: nd, newoffset: [1] }).fit[0]).toBeCloseTo(plain + 1, 12);
    expect(lmerPredict(byName, { newdata: nd }).fit[0]).toBeCloseTo(plain + 1, 12);
    expect(() => lmerPredict(byName, { newdata: nd, newoffset: [1] })).toThrow("newoffset cannot be given");
  });
  it("lmerTest's Kenward-Roger needs a REML fit, as lmerTest", () => {
    const ml = lmer("y ~ x + (1 | g)", d, { REML: false });
    const message = "Kenward-Roger's method is only available for REML model fits";
    expect(() => lmerSummary(ml, { ddf: "Kenward-Roger" })).toThrow(message);
    expect(() => lmerAnova(ml, { ddf: "Kenward-Roger" })).toThrow(message);
    expect(() => lmerContest(ml, [0, 1], { ddf: "Kenward-Roger" })).toThrow(message);
  });
});

describe("lmerTest's ddf \"Kenward-Roger\" (fixture lmerWeights, kr: experiments/w148/b3/03-lmertest-kr-f.R)", () => {
  const kr = (fixture as unknown as { kr: Record<string, number[] & number> }).kr;
  const d3 = fixture.data.d3!;
  const fit = lmer(kr.formula as unknown as string, d3);
  it("summary: the adjusted standard errors and Kenward and Roger's df", () => {
    const s = lmerSummary(fit, { ddf: "Kenward-Roger" });
    expect(s.ddf).toBe("Kenward-Roger");
    near(s.stdError, kr.krStdError, LME4);
    near(s.df!, kr.krDf, LME4);
    near(s.pValue!, kr.krP, LME4);
  });
  it("anova: pbkrtest's scaled F (F.scaling times the Wald F of vcovAdj), Mean Sq F σ²", () => {
    const a = lmerAnova(fit, { ddf: "Kenward-Roger" });
    near(a.F, kr.anovaF, LME4);
    near(a.denDF, kr.anovaDenDF, LME4);
    near(a.meanSq, kr.anovaMeanSq, LME4);
    const b = lmerAnova(fit, { ddf: "Kenward-Roger", type: "I" });
    near(b.F, kr.anovaIF, LME4);
    near(b.denDF, kr.anovaIDenDF, LME4);
    near([kenwardRoger(fit).fScaling([[0, 0, 1, 0], [0, 0, 0, 1]])], [kr.fScaling], LME4);
  });
  it("contest: a joint test with a right-hand side", () => {
    const c = lmerContest(fit, [[0, 0, 1, 0], [0, 0, 0, 1]], { ddf: "Kenward-Roger", rhs: [0.2, -0.1] });
    near(c.F, [kr.contestF], LME4);
    near(c.denDF, [kr.contestDenDF], LME4);
  });
});
