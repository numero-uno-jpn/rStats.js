// The faults of the third reading of 1.49.2 in the mixed models (experiments/review3/mixed1.md and mixed2.md;
// experiments/fix1492/J3/log.md). The expected values are closed forms, the same model written another way (a covariate
// moved or rescaled, the rows of weight 0 removed) or a value of R named in the comment.
import { describe, expect, it } from "vitest";
import {
  bootMerLmer, glmer, glmerPredict, lmer, lmerAnova, lmerContest, lmerPredict, lmerStep, lmerSummary, lsMeans, ranova, simulateLmer,
} from "../src/entries/mixed.js";
import { anova, lm } from "../src/entries/tests.js";

/** A reproducible stream of uniform and normal numbers (mulberry32) */
function stream(seed: number): { u: () => number; n: () => number } {
  let s = seed >>> 0;
  const u = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { u, n: () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()) };
}
const near = (a: number, b: number, tol: number): void => expect(Math.abs(a - b), `${a} for ${b}`).toBeLessThanOrEqual(tol * Math.max(1e-300, Math.abs(b)));
const nearAll = (a: readonly number[], b: readonly number[], tol: number): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => near(v, b[i]!, tol));
};
const messageOf = (f: () => unknown): string => {
  try {
    f();
  } catch (e) {
    return (e as Error).message;
  }
  return "";
};

/** (x | g) data: 60 rows in 8 groups, x whole numbers 0 to 10 */
const slopes = (seed: number): { y: number[]; x: number[]; g: string[] } => {
  const r = stream(seed);
  const b = Array.from({ length: 8 }, () => r.n());
  const s = Array.from({ length: 8 }, () => 0.3 * r.n());
  const d = { y: [] as number[], x: [] as number[], g: [] as string[] };
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(11 * r.u());
    d.x.push(x);
    d.g.push(`g${i % 8}`);
    d.y.push(1 + 0.3 * x + b[i % 8]! + s[i % 8]! * x + r.n());
  }
  return d;
};
/** Data of a covariate, a factor and a numeric factor in 9 groups */
const mixedData = (() => {
  const r = stream(41);
  const d = { y: [] as number[], x: [] as number[], a: [] as string[], n: [] as number[], c: [] as number[], g: [] as string[] };
  for (let i = 0; i < 72; i++) {
    const k = Math.floor(3 * r.u());
    d.g.push(`g${i % 9}`);
    d.x.push(0.5 + 4 * r.u());
    d.a.push("uvw"[k]!);
    d.n.push(k + 1);
    d.y.push(0.4 * d.x[i]! + (k === 1 ? 0.8 : 0) + 0.5 * Math.cos(i % 9) + r.n());
    d.c.push(Math.floor(4 * r.u()) + (i % 3));
  }
  return d;
})();

describe("third reading of 1.49.2: lmer's minimum", () => {
  it("M1: the lower minimum at a large theta of the scaled column is kept (1.49.1's; 102.24 at the other)", () => {
    const d = {
      y: [123.82, -89.21, 107.49, -132.84, 649.54, -106.62, 108.7, -106.65, 187.05, -96.07, 67.17],
      x: [234.5, 541.7, 972.8, 875.8, 995.9, 680.4, 985.1, 552.4, 324.8, 600.4, 616],
      g: Array.from({ length: 11 }, (_, i) => `g${i % 4}`),
    };
    const fit = lmer("y ~ x + (x | g)", d, { REML: false });
    expect(fit.deviance).toBeLessThan(102.24 - 11);
    // the start near that minimum ends at the same
    near(fit.deviance, lmer("y ~ x + (x | g)", d, { REML: false, start: [47, -0.006, 0.7] }).deviance, 1e-8);
    // and the unit of x does not matter
    near(lmer("y ~ x + (x | g)", { ...d, x: d.x.map((v) => v / 1000) }, { REML: false }).deviance, fit.deviance, 1e-8);
  });

  it("M4: a group standard deviation hundreds of times the residual one: the closed form of a balanced design", () => {
    const y = [93.2, 49.83, 378.81, -609.51, 457.05, 90.57, 49.08, 376.46, -611.52, 456.91, 90.84, 49.34, 378.29, -609.35, 457.68, 90.47, 47.53, 376.13, -610.28, 457.02];
    const g = y.map((_, i) => `g${i % 5}`);
    const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
    const means = [0, 1, 2, 3, 4].map((j) => mean(y.filter((_, i) => i % 5 === j)));
    const msw = y.reduce((s, v, i) => s + (v - means[i % 5]!) ** 2, 0) / 15;
    const msb = (4 * means.reduce((s, v) => s + (v - mean(means)) ** 2, 0)) / 4;
    const fit = lmer("y ~ 1 + (1 | g)", { y, g });
    near(fit.sigma, Math.sqrt(msw), 1e-7);
    near(fit.varCorr[0]!.sd[0]!, Math.sqrt((msb - msw) / 4), 1e-7);
  });

  it("M3: a random slope on a covariate far from 0 is the fit of the covariate moved", () => {
    for (const seed of [3, 18]) {
      const d = slopes(seed);
      const base = lmer("y ~ x + (x | g)", d);
      for (const c of [2018, 45292, 2461000]) {
        const moved = lmer("y ~ x + (x | g)", { ...d, x: d.x.map((v) => v + c) });
        expect(Math.abs(moved.REMLcrit - base.REMLcrit)).toBeLessThan(1e-7);
        near(moved.fixef[1]!, base.fixef[1]!, 1e-8);
        near(moved.coefTable.stdError[1]!, base.coefTable.stdError[1]!, 1e-8);
        near(moved.varCorr[0]!.sd[1]!, base.varCorr[0]!.sd[1]!, 1e-6);
        nearAll(moved.fitted, base.fitted, 1e-6);
        for (const ddf of ["Satterthwaite", "Kenward-Roger"] as const) {
          const a = lmerContest(moved, [[0, 1]], { ddf });
          const b = lmerContest(base, [[0, 1]], { ddf });
          nearAll(a.denDF, b.denDF, 1e-6);
          nearAll(a.F, b.F, 1e-6);
        }
      }
    }
  });

  it("M3: glmer likewise, its standard errors too (0.0881 for 0.1281 at x + 2020)", () => {
    const r = stream(1);
    const a = Array.from({ length: 8 }, () => 0.15 * r.n());
    const x = Array.from({ length: 64 }, () => Math.round(30 * r.u()) / 10);
    const y = x.map((v, i) => Math.exp(0.3 * r.n()) / (1 + 0.3 * v + a[i % 8]! * (1 + 0.5 * v)));
    const g = x.map((_, i) => `g${i % 8}`);
    const base = glmer("y ~ x + (x | g)", { y, x, g }, { family: "Gamma" });
    const moved = glmer("y ~ x + (x | g)", { y, g, x: x.map((v) => v + 2020) }, { family: "Gamma" });
    expect(Math.abs(moved.logLik - base.logLik)).toBeLessThan(1e-7);
    near(moved.fixef[1]!, base.fixef[1]!, 1e-6);
    near(moved.coefTable.stdError[1]!, base.coefTable.stdError[1]!, 1e-6);
    nearAll(moved.fitted, base.fitted, 1e-6);
    const at = (fit: typeof base, c: number): number[] => glmerPredict(fit, { newdata: { x: [1 + c, 2 + c], g: ["g1", "g2"] } }).fit;
    nearAll(at(moved, 2020), at(base, 0), 1e-6);
  });
});

describe("third reading of 1.49.2: calls in the random terms, weights, units", () => {
  const formulas = ["(log(x) | g)", "(log(x) || g)", "(poly(x, 2) || g)", "(factor(n) || g)", "(I(x - 2) || g)", "(log(x + 1) || g / a)"];
  it("M2: lmerAnova and predictions with newdata evaluate them", () => {
    const at = [5, 6, 7, 40];
    const newdata = Object.fromEntries(Object.entries(mixedData).map(([k, v]) => [k, at.map((i) => v[i]!)])) as unknown as typeof mixedData;
    for (const t of formulas) {
      const fit = lmer(`y ~ x + ${t}`, mixedData);
      nearAll(lmerPredict(fit, { newdata }).fit, at.map((i) => fit.fitted[i]!), 1e-10);
      const counts = glmer(`c ~ x + ${t}`, mixedData, { family: "poisson" });
      nearAll(glmerPredict(counts, { newdata }).fit, at.map((i) => counts.linearPredictor[i]!), 1e-10);
      // one coefficient of x: the F of each type is t²
      for (const type of ["I", "II", "III"] as const) near(lmerAnova(fit, { type }).F[0]!, lmerSummary(fit).tValue[1]! ** 2, 1e-8);
    }
  });

  it("M5: the unit of a random slope's covariate changes neither glmer's standard errors nor singular", () => {
    const r = stream(1);
    const a = Array.from({ length: 8 }, () => 0.5 * r.n());
    const x = Array.from({ length: 64 }, () => Math.round(30 * r.u()) / 10);
    const y = x.map((v, i) => Math.floor(Math.exp(0.5 + 0.3 * v + a[i % 8]! + 0.35 * v * Math.sin(3 * (i % 8) + 1)) * (0.4 + 1.2 * r.u()) + r.u()));
    const g = x.map((_, i) => `g${i % 8}`);
    const fit = glmer("y ~ x + (x || g)", { y, x, g }, { family: "poisson" });
    const scaled = glmer("y ~ x + (x || g)", { y, g, x: x.map((v) => v * 1e4) }, { family: "poisson" });
    expect(fit.singular).toBe(false);
    expect(scaled.singular).toBe(false);
    expect(scaled.messages).toEqual(fit.messages);
    expect(scaled.vcovFrom).toBe("hessian");
    near(scaled.coefTable.stdError[1]! * 1e4, fit.coefTable.stdError[1]!, 1e-7);
    const d = slopes(3);
    const l = lmer("y ~ x + (x || g)", { ...d, x: d.x.map((v) => v * 1e6) });
    expect(l.singular).toBe(lmer("y ~ x + (x || g)", d).singular);
  });

  it("M6: a start is used where the penalised IRLS of a Gamma fit fails at theta 1: the fit of (0 + two | g)", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = stream(seed);
      const b = Array.from({ length: 6 }, () => 0.15 * r.n());
      const x = Array.from({ length: 36 }, () => 3 * r.u());
      const y = x.map((v, i) => Math.max(0.05, (1 + 0.25 * r.n()) / Math.max(0.12, 0.4 + 0.3 * v + b[i % 6]!)));
      const d = { y, x, g: x.map((_, i) => `g${i % 6}`), two: x.map(() => 2) };
      const fit = glmer("y ~ x + (1 | g)", d, { family: "Gamma", start: { theta: [0.1] } });
      const other = glmer("y ~ x + (0 + two | g)", d, { family: "Gamma" });
      expect(Math.abs(fit.logLik - other.logLik)).toBeLessThan(1e-6);
      expect(Math.abs(glmer("y ~ x + (1 | g)", d, { family: "Gamma" }).logLik - other.logLik)).toBeLessThan(1e-6);
    }
  });

  it("M7, M8: rows of weight 0 do not count: sigma, BIC and the standard errors, and a level that occurs only there", () => {
    const w = mixedData.y.map((_, i) => (i % 7 === 0 ? 0 : 1 + (i % 3)));
    const keep = w.flatMap((v, i) => (v > 0 ? [i] : []));
    const p = mixedData.x.map((v, i) => Math.exp(0.2 * v + 0.2 * Math.cos(i % 9)) * (0.7 + 0.6 * ((i * 37) % 11) / 11));
    // the level "z" of f in rows of weight 0 only
    const all = { ...mixedData, p, w, f: mixedData.a.map((v, i) => (w[i] === 0 ? "z" : v)) };
    const part = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, keep.map((i) => v[i]!)])) as unknown as typeof all;
    for (const family of ["Gamma", "inverse.gaussian", "gaussian"] as const) {
      for (const nAGQ of [0, 1]) {
        const a = glmer("p ~ x + (1 | g)", all, { family, link: "log", weights: "w", nAGQ });
        const b = glmer("p ~ x + (1 | g)", part, { family, link: "log", weights: "w", nAGQ });
        near(a.sigma, b.sigma, 1e-7);
        near(a.BIC, b.BIC, 1e-9);
        nearAll(a.coefTable.stdError, b.coefTable.stdError, 1e-6);
      }
    }
    const a = lmer("y ~ f + x + (1 | g)", all, { weights: "w" });
    const b = lmer("y ~ f + x + (1 | g)", part, { weights: "w" });
    expect(a.fixefNames).toEqual(b.fixefNames);
    nearAll(a.fixef, b.fixef, 1e-8);
    const c = glmer("c ~ f + x + (1 | g)", all, { family: "poisson", weights: "w" });
    nearAll(c.fixef, glmer("c ~ f + x + (1 | g)", part, { family: "poisson", weights: "w" }).fixef, 1e-6);
    // X3: the hypotheses of the types too
    for (const type of ["I", "II", "III"] as const) {
      const s = lmerAnova(a, { type });
      const t = lmerAnova(b, { type });
      expect(s.terms).toEqual(t.terms);
      nearAll(s.F, t.F, 1e-7);
      nearAll(s.denDF, t.denDF, 1e-6);
    }
  });

  it("X4: simulations for newdata have the variance sigma^2 / w of its weights column", () => {
    const w = mixedData.y.map((_, i) => (i % 2 === 0 ? 1 : 100));
    const fit = lmer("y ~ x + (1 | g)", { ...mixedData, w }, { weights: "w" });
    const newdata = { ...mixedData, w };
    expect(simulateLmer(fit, { nsim: 3, seed: 1, newdata, reForm: "~0" })[2]).toEqual(simulateLmer(fit, { nsim: 3, seed: 1, reForm: "~0" })[2]);
    expect(messageOf(() => simulateLmer(fit, { seed: 1, newdata: mixedData }))).toMatch(/newdata must have the column 'w'/);
  });
});

describe("third reading of 1.49.2: lmerTest's tables", () => {
  const years = (() => {
    const r = stream(5);
    const d = { y: [] as number[], year: [] as number[], dose: [] as number[], g: [] as string[] };
    for (let g = 0; g < 12; g++) {
      const b = r.n();
      for (let t = 0; t < 5; t++) {
        const dose = 0.8 * t + r.n();
        d.g.push(`g${g}`);
        d.year.push(t);
        d.dose.push(dose);
        d.y.push(b + 0.3 * t + 0.5 * dose + r.n());
      }
    }
    return d;
  })();

  it("X1: the type I and II tests of a year are those of the year less 2018 (R: 158.4906 and 158.4902 at 0 and 2020)", () => {
    for (const f of ["y ~ year + dose + (1 | g)", "y ~ year * dose + (1 | g)"]) {
      for (const type of ["I", "II"] as const) {
        const base = lmerAnova(lmer(f, years), { type });
        for (const c of [2018, 45292]) {
          // (the main effects of a type II table with an interaction are tested at the origin: the interaction only)
          const moved = lmerAnova(lmer(f, { ...years, year: years.year.map((v) => v + c) }), { type });
          near(moved.F.at(-1)!, base.F.at(-1)!, 1e-5);
          near(moved.F[0]!, base.F[0]!, 1e-5);
        }
      }
    }
  });

  it("X5: a joint test does not lose a degree of freedom to the units of its rows", () => {
    const fit = lmer("y ~ year + dose + (1 | g)", years);
    const scaled = lmer("y ~ year + dose + (1 | g)", { ...years, dose: years.dose.map((v) => v * 50000) });
    const L = [[0, 1, 0], [0, 0, 1]];
    for (const ddf of ["Satterthwaite", "Kenward-Roger"] as const) {
      const a = lmerContest(fit, L, { ddf });
      const b = lmerContest(scaled, L, { ddf });
      expect(b.numDF).toEqual([2]);
      nearAll(b.F, a.F, 1e-7);
      // (Satterthwaite's joint df depend on the directions the rows are turned to)
      nearAll(b.denDF, a.denDF, 0.05);
    }
  });

  it("X6: a time in seconds, constant in one level of a factor: the interaction's test is that at t + 0 (NaN before)", () => {
    const t = mixedData.x.map((v, i) => 1e5 * (mixedData.a[i] === "w" ? 2 : v));
    const f = (c: number, type: "I" | "II" | "III") => lmerAnova(lmer("y ~ t * a + (1 | g)", { ...mixedData, t: t.map((v) => v + c) }), { type });
    for (const c of [1e6, 1.7e9]) {
      const table = f(c, "III");
      expect(table.F.every(Number.isFinite)).toBe(true);
      near(table.F[2]!, f(0, "III").F[2]!, 1e-5);
      // (t before the interaction, adjusted for a: the origin does not matter)
      near(f(c, "II").F[0]!, f(0, "II").F[0]!, 1e-5);
      near(f(c, "I").F[0]!, f(0, "I").F[0]!, 1e-5);
    }
  });

  it("the type III tests keep a factor level apart from a covariate of the joined name (G2)", () => {
    const d = { ...mixedData, G: mixedData.n.map(String), G2: mixedData.x };
    const renamed = { ...mixedData, G: d.G, other: mixedData.x };
    const a = lmerAnova(lmer("y ~ G + G2 + (1 | g)", d));
    const b = lmerAnova(lmer("y ~ G + other + (1 | g)", renamed));
    nearAll(a.F, b.F, 1e-12);
  });

  it("X2: the reductions of a REML fit with scale() or poly() and a dropped row use the fit's columns", () => {
    // no group effect: theta 0, so the reduced model has the same likelihood
    const mean = (i: number): number => mixedData.y.filter((_, j) => j % 9 === i % 9).reduce((s, v) => s + v, 0) / 8;
    const flat = { ...mixedData, y: mixedData.y.map((v, i) => v - mean(i)), z: mixedData.x.map((v) => 1000 * v) } as unknown as typeof mixedData & { y: (number | null)[]; z: number[] };
    flat.y[3] = null as never;
    flat.z[3] = 2e4;
    for (const f of ["scale(z)", "poly(z, 2)", "z"]) {
      const fit = lmer(`y ~ ${f} + (1 | g)`, flat);
      expect(fit.theta).toEqual([0]);
      expect(Math.abs(ranova(fit).LRT[1]!)).toBeLessThan(1e-8);
      expect(lmerStep(fit).random.eliminated[1]).toBe(1);
    }
  });

  it("X7: the means of factor(n) are those of the factor", () => {
    const a = lsMeans(lmer("y ~ factor(n) + x + (1 | g)", mixedData));
    const b = lsMeans(lmer("y ~ a + x + (1 | g)", mixedData));
    expect(a.terms).toEqual(["factor(n)1", "factor(n)2", "factor(n)3"]);
    nearAll(a.estimate, b.estimate, 1e-9);
    nearAll(a.stdError, b.stdError, 1e-9);
  });

  it("weighted type I at theta 0: lmerTest's hypotheses (of the unweighted columns), the last row lm's", () => {
    const r = stream(9);
    const w = mixedData.y.map(() => 0.3 + 4 * r.u());
    const sums = Array.from({ length: 9 }, (_, g) => mixedData.y.reduce((s, v, i) => (i % 9 === g ? [s[0]! + w[i]! * v, s[1]! + w[i]!] : s), [0, 0]));
    const d = { ...mixedData, y: mixedData.y.map((v, i) => v - sums[i % 9]![0]! / sums[i % 9]![1]!) };
    const fit = lmer("y ~ x + a + (1 | g)", d, { weights: w });
    expect(fit.theta).toEqual([0]);
    const F = lmerAnova(fit, { type: "I" }).F;
    near(F[1]!, (anova(lm("y ~ x + a", d, { weights: w })) as unknown as { table: number[][] }).table[1]![3]!, 1e-9);
  });

  it("a bootstrap refit whose minimum is at a group standard deviation 1e4 times sigma (lme4: 0.0071589)", () => {
    const d = { y: [5.866, 106.256, 4.917, 6.385, 6.908], x: [0.00000762939453125, 0.000003814697265625, 0.000003814697265625, 0.000003814697265625, 0.000005722045898437501], S: ["s01", "s01", "s02", "s02", "s03"] };
    expect(bootMerLmer(lmer("y ~ x + (1 | S)", d), (f) => [f.sigma], { nsim: 2, seed: 0 }).failures).toBe(0);
  });
});
