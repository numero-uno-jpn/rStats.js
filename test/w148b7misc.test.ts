import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rlm } from "../src/models/rlm.js";
import { svyglm } from "../src/models/svyglm.js";
import { weightit } from "../src/causal/weightit.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/w148b7misc.json", import.meta.url), "utf8"));
const rel = (a: number, b: number) => Math.abs(a / b - 1);

describe("weightit cbps with cauchit and cloglog (1.48.0 B7)", () => {
  const d = fx.weightit.data;
  const tr = d.map((r: { a: number }) => r.a), covs = { x1: d.map((r: { x1: number }) => r.x1), x2: d.map((r: { x2: number }) => r.x2) };
  for (const link of ["cauchit", "cloglog"] as const) for (const estimand of ["ATE", "ATT", "ATC"] as const) {
    it(`${link} ${estimand}`, () => {
      const ref = fx.weightit[`${link} ${estimand}`];
      const w = weightit(tr, covs, { method: "cbps", link, estimand });
      w.weights.forEach((v: number, i: number) => expect(rel(v, ref.weights[i])).toBeLessThan(1e-6));
      w.ps!.forEach((v: number, i: number) => { if (estimand !== "ATT") expect(rel(v, ref.ps[i])).toBeLessThan(1e-6); });
    });
  }
  it("ipt still takes logit only", () => {
    expect(() => weightit([1, 0, 1, 0, 1, 0], { x: [1, 2, 3, 4, 5, 7] }, { method: "ipt", link: "cloglog" })).toThrow(RangeError);
  });
});

describe("svyglm with the negative binomial and quasi families (1.48.0 B7)", () => {
  const d = fx.svyglm.data;
  const x = d.map((r: { x: number }) => [r.x]), weights = d.map((r: { w: number }) => r.w);
  const cases: [string, Parameters<typeof svyglm>[2]["family"]][] = [
    ["nb", { family: "negative.binomial", theta: 3 }],
    ["quasiMu", { family: "quasi", link: "log", variance: "mu" }],
    ["quasiMu2", { family: "quasi", link: "log", variance: "mu^2" }],
    ["quasiConst", { family: "quasi", link: "identity", variance: "constant" }],
  ];
  for (const [key, family] of cases) {
    it(key, () => {
      const ref = fx.svyglm[key];
      const y = d.map((r: { y: number; y2: number }) => (key === "quasiMu2" ? r.y2 : r.y));
      const f = svyglm(x, y, { weights, family });
      f.coefficients.forEach((v, j) => expect(rel(v, ref.coef[j])).toBeLessThan(1e-6));
      f.se.forEach((v, j) => expect(rel(v, ref.se[j])).toBeLessThan(1e-6));
      expect(rel(f.dispersion, ref.dispersion)).toBeLessThan(1e-6);
      expect(f.dfResidual).toBe(ref.df);
      expect(rel(f.deviance, ref.deviance)).toBeLessThan(1e-6);
    });
  }
});

describe("rlm method MM ignores init, as R (1.48.0 B7)", () => {
  const data = { y: fx.rlm.data.map((r: { y: number }) => r.y), x: fx.rlm.data.map((r: { x: number }) => r.x) };
  for (const [key, init] of [["mm", undefined], ["mmLs", "ls"], ["mmVec", [0.5, 1.5]]] as const) {
    it(key, () => {
      const f = rlm("y ~ x", data, { method: "MM", ...(init === undefined ? {} : { init }) });
      const ref = fx.rlm[key];
      Object.values(f.coefficients).forEach((v, j) => expect(rel(v as number, ref.coef[j])).toBeLessThan(1e-4));
      expect(rel(f.scale, ref.scale)).toBeLessThan(1e-4);
    });
  }
});

describe("regtest model lm with retFit (1.48.0 B7)", () => {
  it("returns R's lm fit: the weighted regression of yi on sei", async () => {
    const { regtest } = await import("../src/models/metaAnalysis.js");
    const ref = fx.regtest;
    const r = regtest(ref.yi, ref.vi, { model: "lm", retFit: true });
    expect(rel(r.zval, ref.zval)).toBeLessThan(1e-9);
    const fit = r.fit as unknown as { coefficients: Record<string, number> | number[]; residuals: number[]; weights?: number[] };
    const coefs = Array.isArray(fit.coefficients) ? fit.coefficients : Object.values(fit.coefficients);
    coefs.forEach((v, j) => expect(rel(v, ref.fit.coef[j])).toBeLessThan(1e-9));
    fit.residuals.forEach((v, i) => expect(Math.abs(v - ref.fit.residuals[i])).toBeLessThan(1e-9));
    expect(regtest(ref.yi, ref.vi, { model: "lm" }).fit).toBeUndefined();
  });
});
