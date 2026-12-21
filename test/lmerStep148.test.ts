// lmerTest's ranova, ls_means and step (1.48.0 B3; src/models/lmerStep.ts) against the fixture lmerTestMore
// (oracle/lmertestmore.R: lmerTest 3.2.1 on lme4 2.0.6). lme4 stops 1e-6 to 1e-4 from the optimum (D0542): the
// log-likelihoods, which are stationary there, are compared at relative 1e-7 and the LRT at 1e-6 of the
// log-likelihood (an LRT of 0 is −2e-9 in R); the means, standard errors, df and F at relative 1e-4; p-values at 1e-3
// relative (1e-6 absolute near 1). Row names, numbers of parameters, Df and the steps of elimination exactly; the final
// formula as a set of terms (R's update() puts a dropped interaction's partner terms elsewhere).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lmer } from "../src/models/lmer.js";
import { lmerStep, lsMeans, ranova } from "../src/models/lmerStep.js";
import type { DataFrame } from "../src/models/modelFrame.js";

interface Tab { rows: string[]; cols: Record<string, (number | string | null)[]> }
const fx = JSON.parse(readFileSync(new URL("./fixtures/lmerTestMore.json", import.meta.url), "utf8")) as {
  data: DataFrame;
  ranova: { formula: string; REML: boolean; weights: boolean; reduceTerms: boolean; table: Tab }[];
  lsMeans: { formula: string; weights: boolean; which: string | null; pairwise: boolean; ddf: "Satterthwaite" | "Kenward-Roger"; table: Tab }[];
  step: { formula: string; alphaRandom: number; alphaFixed: number; reduceRandom: boolean; random: Tab; fixed: Tab; model: string }[];
};
const num = (v: readonly (number | string | null)[]): number[] => v.map((x) => (x === null ? NaN : Number(x)));
const rel = (got: readonly number[], want: readonly number[], tol: number, abs = 0): void => {
  expect(got).toHaveLength(want.length);
  got.forEach((g, i) => {
    const w = want[i]!;
    if (Number.isNaN(w)) expect(g).toBeNaN();
    else expect(Math.abs(g - w)).toBeLessThanOrEqual(tol * Math.abs(w) + abs);
  });
};
const fitOf = (formula: string, REML: boolean, weights: boolean) => lmer(formula, fx.data, { REML, ...(weights ? { weights: "w" } : {}) });
const termsOfFormula = (f: string): string[] => {
  const [lhs, rhs] = f.split("~");
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of rhs!) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "+" && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  // (a * b written out: a + b + a:b)
  const expanded = out.flatMap((t) => (/^\w+ \* \w+$/.test(t) ? (([a, b]) => [a!, b!, `${a}:${b}`])(t.split(" * ")) : [t]));
  return [lhs!.trim(), ...expanded.sort()];
};

describe("ranova (fixture lmerTestMore)", () => {
  fx.ranova.forEach((c) => {
    it(`${c.formula}, REML ${c.REML}, weights ${c.weights}, reduceTerms ${c.reduceTerms}`, () => {
      const t = ranova(fitOf(c.formula, c.REML, c.weights), { reduceTerms: c.reduceTerms });
      expect(t.terms).toEqual(c.table.rows);
      expect(t.npar).toEqual(num(c.table.cols.npar!));
      rel(t.logLik, num(c.table.cols.logLik!), 1e-7);
      rel(t.AIC, num(c.table.cols.AIC!), 1e-7);
      const top = Math.max(...t.logLik.map(Math.abs));
      rel(t.LRT, num(c.table.cols.LRT!), 0, 1e-6 * top);
      expect(t.Df).toEqual(num(c.table.cols.Df!));
      rel(t.pValue, num(c.table.cols["Pr(>Chisq)"]!), 1e-3, 1e-6);
    });
  });
});

describe("lsMeans (fixture lmerTestMore)", () => {
  fx.lsMeans.forEach((c) => {
    it(`${c.formula}, which ${c.which}, pairwise ${c.pairwise}, ${c.ddf}`, () => {
      const m = lsMeans(fitOf(c.formula, true, c.weights), { ...(c.which === null ? {} : { which: c.which }), pairwise: c.pairwise, ddf: c.ddf });
      expect(m.terms).toEqual(c.table.rows);
      rel(m.estimate, num(c.table.cols.Estimate!), 1e-4);
      rel(m.stdError, num(c.table.cols["Std. Error"]!), 1e-4);
      rel(m.df, num(c.table.cols.df!), 1e-4);
      rel(m.tValue, num(c.table.cols["t value"]!), 1e-4);
      rel(m.lower, num(c.table.cols.lower!), 1e-4);
      rel(m.upper, num(c.table.cols.upper!), 1e-4);
      rel(m.pValue, num(c.table.cols["Pr(>|t|)"]!), 1e-3);
    });
  });
  it("options and errors", () => {
    const fit = fitOf("y ~ A * B + x + (1 | g)", true, false);
    expect(() => lsMeans(fit, { which: "x" })).toThrow("which: 'x' is not a factor term of the fixed part (A, B, A:B)");
    expect(() => lsMeans(fitOf("y ~ A + x + (1 | g)", false, false), { ddf: "Kenward-Roger" })).toThrow("Kenward-Roger's method is only available for REML model fits");
    expect(() => lsMeans(fit, { foo: 1 } as never)).toThrow(RangeError);
    expect(lsMeans(fit, { which: ["A"], level: 0.9 }).level).toBe(0.9);
  });
});

describe("lmerStep (fixture lmerTestMore)", () => {
  fx.step.forEach((c) => {
    it(`${c.formula}, alpha ${c.alphaRandom}/${c.alphaFixed}, reduceRandom ${c.reduceRandom}`, () => {
      const s = lmerStep(fitOf(c.formula, true, false), { alphaRandom: c.alphaRandom, alphaFixed: c.alphaFixed, reduceRandom: c.reduceRandom });
      // random
      expect(s.random.terms).toEqual(c.random.rows);
      expect(s.random.eliminated.slice(1)).toEqual(num(c.random.cols.Eliminated!).slice(1));
      expect(s.random.npar).toEqual(num(c.random.cols.npar!));
      rel(s.random.logLik, num(c.random.cols.logLik!), 1e-7);
      rel(s.random.LRT, num(c.random.cols.LRT!), 0, 1e-6 * Math.max(...s.random.logLik.map(Math.abs)));
      rel(s.random.pValue, num(c.random.cols["Pr(>Chisq)"]!), 1e-3, 1e-6);
      // fixed
      expect(s.fixed.terms).toEqual(c.fixed.rows);
      expect(s.fixed.eliminated).toEqual(num(c.fixed.cols.Eliminated!));
      if (s.fixed.kind === "lmer") {
        rel(s.fixed.sumSq, num(c.fixed.cols["Sum Sq"]!), 1e-4);
        rel(s.fixed.meanSq, num(c.fixed.cols["Mean Sq"]!), 1e-4);
        expect(s.fixed.numDF).toEqual(num(c.fixed.cols.NumDF!));
        rel(s.fixed.denDF, num(c.fixed.cols.DenDF!), 1e-4);
        rel(s.fixed.F, num(c.fixed.cols["F value"]!), 1e-4);
        rel(s.fixed.pValue, num(c.fixed.cols["Pr(>F)"]!), 1e-3);
        expect(s.model).toBeDefined();
      } else {
        // no random effects left: lm's drop1 (exact, no optimiser)
        expect(s.fixed.numDF).toEqual(num(c.fixed.cols.Df!));
        rel(s.fixed.sumSq, num(c.fixed.cols["Sum of Sq"]!), 1e-10);
        rel(s.fixed.RSS, num(c.fixed.cols.RSS!), 1e-12);
        rel(s.fixed.AIC, num(c.fixed.cols.AIC!), 1e-12);
        rel(s.fixed.F, num(c.fixed.cols["F value"]!), 1e-10);
        rel(s.fixed.pValue, num(c.fixed.cols["Pr(>F)"]!), 1e-9);
        expect(s.model).toBeUndefined();
      }
      expect(termsOfFormula(s.formula)).toEqual(termsOfFormula(c.model));
    });
  });
  it("keep and the options", () => {
    const fit = fitOf("y ~ A * B + x + (x | g) + (1 | h)", true, false);
    const s = lmerStep(fit, { keep: ["A:B"] });
    expect(s.fixed.terms).not.toContain("A");
    expect(termsOfFormula(s.formula)).toEqual(termsOfFormula("y ~ A + B + x + A:B + (1 | g)"));
    expect(() => lmerStep(fit, { alphaFixed: 2 })).toThrow(RangeError);
    expect(() => lmerStep(fit, { "alpha.fixed": 0.1 } as never)).toThrow("lmerStep: argument 'alpha.fixed' is not supported");
    const noFixed = lmerStep(fit, { reduceFixed: false });
    expect(noFixed.fixed.eliminated.every((e) => e === 0)).toBe(true);
  });
});
