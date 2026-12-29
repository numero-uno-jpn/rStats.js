import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clm, clmSummary } from "../src/models/clm.js";
import { clmm, clmmSummary } from "../src/models/clmm.js";
import { factanal } from "../src/descriptive/factanal.js";
import { glmnet } from "../src/models/glmnet.js";
import { multinom } from "../src/models/multinom.js";
import { structTS } from "../src/timeseries/structTS.js";
import { experimentR } from "./helpers/experimentFixture.js";

// Faults found by the differential fuzzing after 1.52.0; the values are R 4.6.2's
const fx = JSON.parse(readFileSync(new URL("./fixtures/fuzz-1521.json", import.meta.url), "utf8"));

describe("glmnet: where the path ends", () => {
  for (const c of fx.glmnet)
    it(`${c.case} (${c.family}): as many lambdas as R`, () => {
      const f = glmnet(c.x, c.y, { family: c.family, alpha: c.alpha, standardize: c.standardize });
      expect(f.lambda.length).toBe(c.length);
      expect(f.devRatio.at(-1)).toBeCloseTo(c.devRatioEnd, 6);
    });
});

describe("structTS: a line search through variances of 0", () => {
  it("goes on, as R does", () => {
    expect(structTS(fx.structTS.y, { type: "trend" }).loglik).toBeGreaterThan(fx.structTS.loglik - 1e-4);
  });
});

describe("clm and clmm: covariates with a far observation (10003 typed for 3)", () => {
  const { data, loglik, se } = fx.clm;
  it("clm gives R's standard errors", () => {
    const f = clm("y ~ x1 + x2", data);
    expect(f.convergence.code).toBe(0);
    expect(f.logLik).toBeCloseTo(loglik, 5);
    clmSummary(f).values.forEach((r, i) => expect(r[1]! / se[i]).toBeCloseTo(1, 6));
  });
  it("clmm with a variance of 0 gives those of clm", () => {
    const f = clmm("y ~ x1 + x2 + (1 | id)", data);
    expect(f.convergence.code).toBe(0);
    expect(f.varCorr[0]!.stdDev[0]).toBe(0);
    clmmSummary(f).values.forEach((r, i) => expect(r[1]! / se[i]).toBeCloseTo(1, 5));
  });
  it("in any units of the covariates", () => {
    const f = clmm("y ~ x1 + x2 + (1 | id)", { ...data, x1: data.x1.map((v: number) => v * 1000) });
    expect(clmmSummary(f).values[3]![1]! * 1000 / se[3]).toBeCloseTo(1, 5);
  });
});

describe("structTS: to the maximum where the likelihood is level", () => {
  // (R's own search stops below it, by 0.001 and 0.002; with finer steps of its derivatives it comes here)
  const series: any = experimentR("ts132-data");
  for (const [name, type] of [["JohnsonJohnson", "BSM"], ["UKgas", "trend"]] as const)
    it(name, () => {
      const f = structTS(series[name].map(Math.log10), { type, frequency: 4 }), { loglik, coef } = fx.structTSFine[name];
      expect(Math.abs(f.loglik - loglik)).toBeLessThan(1e-5);
      Object.values(f.coef).forEach((v, i) => expect(Math.abs(v - coef[i])).toBeLessThan(3e-3 * Math.max(...coef)));
    });
});

describe("clmm with the cauchit link: no peak that only the Laplace approximation has", () => {
  for (const { case: name, terms, data } of fx.cauchit) {
    const formula = `y ~ ${terms.join(" + ")} + (1 | id)`;
    const reversed = Object.fromEntries(Object.entries(data as Record<string, unknown[]>).map(([k, v]) => [k, [...v].reverse()])) as typeof data;
    it(`${name}: near the likelihood by quadrature, in any order of the rows`, () => {
      const f = clmm(formula, data, { link: "cauchit" });
      expect(f.convergence.code).toBe(0);
      expect(f.warnings.some((w) => w.includes("fitted with the expected information"))).toBe(true);
      expect(Math.abs(f.logLik - clmm(formula, data, { link: "cauchit", nAGQ: 15 }).logLik)).toBeLessThan(0.5);
      expect(clmm(formula, reversed, { link: "cauchit" }).logLik).toBeCloseTo(f.logLik, 5);
    });
  }
  it("ordinary fits are not changed: no warning", () => {
    const f = clmm("y ~ x1 + x2 + (1 | id)", fx.clm.data);
    expect(f.warnings.some((w) => w.includes("expected information"))).toBe(false);
  });
});

describe("multinom: x and x^2 with a far outlier", () => {
  const { terms, data, deviance } = fx.multinom, f = multinom(`y ~ ${terms.join(" + ")}`, data);
  it("goes on to the maximum (the deviance was 104.45)", () => {
    expect(f.converged).toBe(true);
    expect(f.warnings).toEqual([]);
    expect(Math.abs(f.deviance - deviance)).toBeLessThan(1e-6);
    expect(f.se.flat().every((v) => v > 0 && Number.isFinite(v))).toBe(true);
  });
  it("the same with x in other units", () => {
    const g = multinom(`y ~ ${terms.join(" + ")}`, { ...data, x1: data.x1.map((v: number | null) => (v === null ? null : v * 1024)) });
    expect(g.deviance).toBeCloseTo(f.deviance, 6);
    f.se.forEach((row, k) => row.forEach((v, j) => expect(Math.abs((g.se[k]![j]! * (f.columnNames[j] === "x1" ? 1024 : f.columnNames[j] === "I(x1^2)" ? 1024 ** 2 : 1)) / v - 1)).toBeLessThan(1e-4)));
  });
});

describe("factanal: where the search from the default start breaks off", () => {
  for (const { case: name, k, x, objective } of fx.factanal)
    it(`${name}: another start`, () => {
      const f = factanal(x, k);
      expect(f.converged).toBe(true);
      expect(Math.abs(f.objective - objective)).toBeLessThan(1e-4);
    });
});

describe("factanal: to the maximum where the likelihood is level", () => {
  const { case: name, k, x, objective, uniquenesses } = fx.factanalLevel;
  it(`${name}: as R with a tighter tolerance`, () => {
    const f = factanal(x, k);
    expect(Math.abs(f.objective - objective)).toBeLessThan(1e-7);
    f.uniquenesses.forEach((v, i) => expect(Math.abs(v - uniquenesses[i])).toBeLessThan(5e-4));
  });
});

describe("glmnet: columns of any units with standardize = FALSE", () => {
  for (const { case: name, family, alpha, lambda, at, x, y, coef } of fx.glmnetSlow)
    it(`${name}: converges, to R's coefficients`, () => {
      const f = glmnet(x, y, { family, alpha, lambda, standardize: false });
      expect(f.converged.every(Boolean)).toBe(true);
      // (millions of passes in 1.52.0)
      expect(f.npasses).toBeLessThan(5000);
      const spread = x[0].map((_: number, j: number) => {
        const v = x.map((r: number[]) => r[j]!), m = v.reduce((a: number, b: number) => a + b, 0) / v.length;
        return Math.sqrt(v.reduce((a: number, b: number) => a + (b - m) ** 2, 0) / v.length);
      });
      const unit = family === "gaussian" ? Math.sqrt(f.nullDev / y.length) : 1;
      at.forEach((k: number, i: number) => (f.beta[k - 1] as number[]).forEach((b, j) =>
        expect(Math.abs(b - coef[i][j + 1]) * spread[j]! / unit).toBeLessThan(1e-3)));
    });
});
