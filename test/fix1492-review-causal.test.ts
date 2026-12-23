// The findings of the independent review of 1.49.2 on the causal, survival and Bradley-Terry functions
// (experiments/fix1492/R/log.md)
import { describe, expect, it } from "vitest";
import { mediate } from "../src/causal/mediate.js";
import { mediationMonteCarlo, moderatedMediation, sobelTest } from "../src/causal/mediationProcedures.js";
import { simSlopes } from "../src/causal/moderation.js";
import { coxph } from "../src/models/coxph.js";
import { coxphResiduals } from "../src/models/coxphResiduals.js";
import { btm } from "../src/models/bradleyterry.js";
import { glm } from "../src/models/glm.js";
import { lm } from "../src/models/lm.js";
import { survregPredict } from "../src/models/survreg.js";
import { tobit } from "../src/models/tobit.js";
import { setSeed } from "../src/random/rng.js";

let state = 5;
const uniform = (): number => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return (state + 0.5) / 2 ** 32;
};
const normal = (): number => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
const N = 60;
const X = Array.from({ length: N }, (_, i) => i % 2);
const W = X.map(() => normal()), C = X.map(() => 5 + 2 * normal()), Z = X.map(() => 1 + 4 * uniform());
const M = X.map((x, i) => 3 + 0.8 * x + 0.3 * x * W[i]! + 0.2 * C[i]! + normal());
const Y = X.map((x, i) => 0.5 * x + 0.7 * M[i]! + 0.1 * C[i]! + normal());
const YB = Y.map((v) => (v > 3 ? 1 : 0));
const data = { X, W, C, Z, M, Y, YB };
const close = (a: readonly number[], b: readonly number[], tolerance = 1e-8): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - b[i]!)).toBeLessThan(tolerance * Math.max(1, Math.abs(b[i]!))));
};

describe("review of 1.49.2: causal", () => {
  it("B1: the bootstrap replicates of scale(M), poly(M, 1) and scale(C) are those of M and C", () => {
    const m = lm("M ~ X + C", data);
    const run = (fm: Parameters<typeof mediate>[0], fy: Parameters<typeof mediate>[1]): number[] => {
      setSeed(3);
      return mediate(fm, fy, data, { treat: "X", mediator: "M", boot: true, sims: 30 }).dAvg.sims;
    };
    const reference = run(m, lm("Y ~ X + M + C", data));
    close(run(m, lm("Y ~ X + scale(M) + C", data)), reference);
    close(run(m, lm("Y ~ X + poly(M, 1) + C", data)), reference);
    close(run(m, glm("YB ~ X + M + scale(C)", data, { family: "binomial" })), run(m, glm("YB ~ X + M + C", data, { family: "binomial" })), 1e-6);
    close(run(m, lm("Y ~ X + poly(M, 2) + C", data)), run(m, lm("Y ~ X + M + I(M^2) + C", data)), 1e-6);
  });

  it("B2, B3, B10: the terms of moderatedMediation by their variables", () => {
    const o = { treat: "X", mediator: "M", moderator: "W", nmc: 200 };
    const run = (d: typeof data & Record<string, unknown>, fm: string, fy: string, more = {}): number => {
      setSeed(1);
      return moderatedMediation(lm(fm, d as never), lm(fy, d as never), d as never, { ...o, ...more }).indirectLow.estimate;
    };
    const B = X.map((v) => v === 1), S = X.map(String);
    for (const treat of [X, B, S]) {
      const d = { ...data, X: treat as never };
      expect(() => run(d, "M ~ X * W", "Y ~ X + M + X:C")).toThrow("does not take the term 'X:C'");
      expect(run(d, "M ~ X * W", "Y ~ X + M")).toBeCloseTo(run(data, "M ~ X * W", "Y ~ X + M"), 10);
    }
    expect(() => run(data, "M ~ X * W", "Y ~ X + M + I(M^2)")).toThrow("does not take the term 'I(M^2)'");
    const site = X.map((_, i) => ["Hospital X", "Hospital R", "Hospital M"][i % 3]!);
    const other = site.map((s) => s.replace(/X$/, "A").replace(/M$/, "Z"));
    const f = ["M ~ X * W + site", "Y ~ X + M + site"] as const;
    expect(Math.abs(run({ ...data, site }, ...f) - run({ ...data, site: other }, ...f))).toBeLessThan(1e-10);
    // a boolean moderator of neither model: the same effect at both values
    const WB = W.map((v) => v > 0);
    setSeed(1);
    const r = moderatedMediation(lm("M ~ X", data), lm("Y ~ X + M", data), { ...data, WB } as never, { ...o, moderator: "WB" });
    expect(r.index.estimate).toBe(0);
  });

  it("B4, B5, B6: what an interaction with the predictor is held at", () => {
    const w3 = X.map((_, i) => 1 + (i % 3)), s = X.map((_, i) => "uv"[i % 2]!);
    const d = { ...data, w3, s } as never;
    const slopes = (f: string): number[] => { const r = simSlopes(lm(f, d), d, { pred: "X", modx: "W" }); return [...r.estimate, ...r.se]; };
    expect(() => slopes("Y ~ X * W + X * sqrt(Z)")).toThrow("cannot hold 'sqrt(Z)'");
    expect(slopes("Y ~ X * W + X * as.factor(w3)")).toEqual(slopes("Y ~ X * W + X * factor(w3)"));
    close(slopes("Y ~ X * W + X * scale(Z)"), slopes("Y ~ X * W + X * Z"), 1e-8);
    expect(slopes("Y ~ X * W + X * s")).toBeDefined();
  });
});

describe("review of 1.49.2: survival and paired contests", () => {
  it("B7: the residuals of a robust Cox fit in any unit of the covariate", () => {
    const time = X.map(() => 1 + 9 * uniform()), event = X.map((_, i) => (i % 4 ? 1 : 0)), w = X.map(() => 0.5 + uniform());
    const at = (k: number, type: "dfbetas" | "scaledsch"): number[] => {
      const d = { time, event, z: W.map((v) => v * k), w };
      const f = coxph("Surv(time, event) ~ z", d as never, { weights: "w", robust: true } as never);
      const v = coxphResiduals(f, { type, weighted: false }).flat();
      return type === "scaledsch" ? v.map((x) => x * k) : v;
    };
    for (const type of ["dfbetas", "scaledsch"] as const) for (const k of [1e200, 1e-200]) close(at(k, type), at(1, type), 1e-6);
  });

  it("B8: the standard error of a tobit prediction follows the response's unit", () => {
    const y = X.map((_, i) => Math.max(0, 1 + W[i]! + 0.5 * normal()));
    const se = (k: number): number => {
      const f = tobit("y ~ W", { y: y.map((v) => v * k), W });
      return (survregPredict(f, { newX: [[1]], type: "quantile", p: 0.3, seFit: true } as never) as unknown as { seFit: number[] | number[][] }).seFit.flat()[0]! / k;
    };
    const one = se(1);
    expect(one).toBeGreaterThan(0);
    for (const k of [1e60, 1e100, 1e200, 1e-60, 1e-200]) expect(se(k) / one).toBeCloseTo(1, 5);
  });

  it("B11: sobelTest and mediationMonteCarlo refuse an outcome model with treatment by mediator", () => {
    const n = 40, t = Array.from({ length: n }, (_, i) => i % 2), g = t.map((v) => (v ? "b" : "a"));
    const m = t.map((v) => 0.5 * v + normal()), w = t.map(() => normal()), y = m.map((v, i) => v + t[i]! + normal());
    const d = { t, g, m, w, y };
    for (const f of [sobelTest, mediationMonteCarlo]) {
      const run = (rhs: string, treat = "t"): unknown => f(lm(`m ~ ${treat === "t" ? "t" : "g"}`, d), lm(`y ~ ${rhs}`, d), { treat, mediator: "m" });
      for (const rhs of ["t * m", "t + m + I(t * m)", "t * m * w"]) expect(() => run(rhs)).toThrow("use mediate");
      expect(() => run("g * m", "gb")).toThrow("use mediate");
      for (const rhs of ["t + m", "t + m + w", "t + m + I(m^2)"]) expect(() => run(rhs)).not.toThrow();
    }
  });

  it("B9: btm refuses contest covariates of another length", () => {
    const p = ["a", "b", "c"], K = 30;
    const contests = {
      p1: Array.from({ length: K }, (_, i) => p[i % 3]!), p2: Array.from({ length: K }, (_, i) => p[(i + 1 + (i % 2)) % 3]!),
      win: Array.from({ length: K }, (_, i) => (i * 7) % 3 ? 1 : 0), h1: Array.from({ length: K }, (_, i) => i % 2), h2: Array.from({ length: 20 }, () => 0),
    };
    expect(() => btm(contests as never, { outcome: "win", player1: "p1", player2: "p2", formula: "~ .. + home", contestCovariates: { home: ["h1", "h2"] } } as never)).toThrow("one value per contest (30)");
  });
});
