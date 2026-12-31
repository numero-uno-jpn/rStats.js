import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clm, clmSummary } from "../src/models/clm.js";
import { clmm, clmmSummary } from "../src/models/clmm.js";
import { factanal } from "../src/descriptive/factanal.js";
import { omega } from "../src/descriptive/omega.js";
import { geeQIC, geeglm } from "../src/models/gee.js";
import { emmSummary, emmeans } from "../src/models/emmeans.js";
import { glm } from "../src/models/glm.js";
import { lm } from "../src/models/lm.js";
import { glmnet } from "../src/models/glmnet.js";
import { multinom } from "../src/models/multinom.js";
import { polr } from "../src/models/polr.js";
import { rCode } from "../src/rcode/index.js";
import { ref } from "../src/rcode/text.js";
import { roc } from "../src/htest/roc.js";
import { smoothRoc } from "../src/htest/smoothRoc.js";
import { rlm, rlmSummary } from "../src/models/rlm.js";
import { smoothSpline } from "../src/smoothing/smoothSpline.js";
import { ets } from "../src/timeseries/ets.js";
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

describe("structTS: a ridge of the likelihood", () => {
  // (R 4.6.2's StructTS stops at -647.747; with optim.control = list(factr = 10, pgtol = 0, maxit = 1000) at -647.0657986)
  const y = [60.5, 56.2, 75.9, 60, 78.4, 53.6, 81.4, 78.3, 65.4, 73.2, 74.3, 120, 69.7, 105, 102, 80.1, 134, 96.5, 125, 140, 94.5, 139, 154, 166, 187, 200, 179, 133, 235, 170, 83.4, 162, 257, 120, 91.9, 107, 75.2, 67.1, 80.9, 104, 83.4, 66.8, 77, 45.7, 62.7, 64.1, 74.3, 65.9, 66.2, 75.6, 47.7, 43.4, 31.4, 22.8, 24.7, 27.2, 24.2, 22.7, 14.9, 24.3, 18.2, 13.7, 15.9, 13.3, 8.1, 7.9, 6.36, 6.51, 4.47, 4.18, 4.37, 2.88, 1.81, 1.85, 1.29, 1.33, 1.78, 0.801, 0.913, 0.788, 0.727, 0.754, 0.547, 0.578, 0.561, 0.472, 0.372, 0.346, 0.369, 0.336, 0.235, 0.257, 0.204, 0.16, 0.167, 0.153, 0.166, 0.105, 0.105, 0.0528, 0.0462, 0.0353, 0.0305, 0.0268, 0.0267, 0.0166, 0.0114, 0.0107, 0.0066, 0.00521, 0.00426, 0.00409, 0.00357, 0.00228, 0.00223, 0.00196, 0.000956, 0.000741, 0.00102, 0.000482, 0.000457, 0.000213, 0.000234, 0.000151, 7.62e-5, 0.000103, 4.13e-5, 1.91e-5, 2.02e-5, 7.91e-6, 7.21e-6, 3.69e-6, 2.72e-6, 2.04e-6, 1.62e-6, 4.28e-7, 2.91e-7, 2.35e-7, 1.17e-7, 8.54e-8, 5.54e-8, 2.87e-8, 2.02e-8];
  it("the search does not end on its way", () => {
    // (the maximum is -647.0657977; a point of the first search within 1e-5 of it is returned)
    expect(structTS(y, { type: "trend" }).loglik).toBeGreaterThan(-647.0657977 - 1e-5);
  });
});

describe("structTS: the likelihood without the rounding of the prior variance", () => {
  const y = Array.from({ length: 60 }, (_, i) => [1, 1.5, 0.1, 2.2][i % 4]! + 0.05 * i + 0.1 * Math.sin(i * i));
  it("is smooth in the variances", () => {
    // second differences over steps of 1e-9 of the variances: 8e-9 where the prior was subtracted from the filter's P
    const l = Array.from({ length: 30 }, (_, i) =>
      structTS(y, { type: "BSM", frequency: 4, fixed: [1e-8, 2e-4, 2e-3, NaN].map((v) => v * (1 + i * 1e-9)), init: [1, 1, 1, 1e-8], optimControl: { maxit: 0 } }).loglik);
    expect(Math.max(...l.slice(2).map((v, i) => Math.abs(v - 2 * l[i + 1]! + l[i]!)))).toBeLessThan(1e-10);
  });
});

describe("clmm with the cauchit link: no peak that only the Laplace approximation has", () => {
  for (const { case: name, terms, data } of fx.cauchit) {
    const formula = `y ~ ${terms.join(" + ")} + (1 | id)`;
    const reversed = Object.fromEntries(Object.entries(data as Record<string, unknown[]>).map(([k, v]) => [k, [...v].reverse()])) as typeof data;
    it(`${name}: near the likelihood by quadrature, in any order of the rows`, () => {
      const f = clmm(formula, data, { link: "cauchit" });
      expect(f.convergence.code).toBe(0);
      // (800000259 has an ordinary maximum beside the peak, -44.1561, which the search from the fit with the expected
      // information finds: the sum over the random effect gives -44.1561 there too)
      expect(f.warnings.some((w) => w.includes("fitted with the expected information"))).toBe(name !== "clmm#800000259");
      expect(Math.abs(f.logLik - clmm(formula, data, { link: "cauchit", nAGQ: 15 }).logLik)).toBeLessThan(0.5);
      expect(clmm(formula, reversed, { link: "cauchit" }).logLik).toBeCloseTo(f.logLik, 5);
    });
  }
  it("an ordinary maximum beside the peak is the fit, in any order of the rows", () => {
    const { data, order } = fx.cauchitOrder as { data: Record<string, (string | number)[]>; order: number[] };
    const moved = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, order.map((i) => v[i]!)]));
    for (const d of [data, moved]) {
      const f = clmm("y ~ x1 + x2 + (1 | id)", d, { link: "cauchit" });
      expect(f.logLik).toBeCloseTo(-68.1435996, 5);
      expect(f.warnings.some((w) => w.includes("expected information"))).toBe(false);
    }
  });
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

describe("rlm: a product of covariates far from 0", () => {
  const n = 40, z1 = Array.from({ length: n }, (_, i) => ((i * 17) % 41) / 8 - 2.5), z2 = Array.from({ length: n }, (_, i) => ((i * 29) % 43) / 8 - 2.5);
  const y = z1.map((v, i) => 1 + v - z2[i]! / 2 + (v * z2[i]!) / 4 + (((i * 13) % 11) - 5) / 4 + (i === 7 ? 30 : 0));
  const se = (m: number, order = y.map((_, i) => i)): number => {
    const s = rlmSummary(rlm("y ~ x1 * x2", { y: order.map((i) => y[i]!), x1: order.map((i) => z1[i]! + m), x2: order.map((i) => z2[i]! + m) }, { acc: 1e-12, maxit: 200 }));
    return s.values.at(-1)![1]!;
  };
  // the coefficient of the product is the same model's at every origin
  it("has the standard error of the covariates at the origin", () => {
    for (const m of [1000, 10000, 100000]) expect(Math.abs(se(m) / se(0) - 1), String(m)).toBeLessThan(1e-5);
  });
  it("does not depend on the order of the rows", () => {
    expect(Math.abs(se(100000, y.map((_, i) => (i * 7) % n)) / se(100000) - 1)).toBeLessThan(1e-5);
  });
});

describe("multinom: whether the maximum exists is decided from the data", () => {
  const n = 60, g = Array.from({ length: n }, (_, i) => "abc"[i % 3]!), x = Array.from({ length: n }, (_, i) => ((i * 23) % 31) / 10);
  const y = Array.from({ length: n }, (_, i) => "uvw"[(i * i + Math.floor(i / 3)) % 3]!);
  const says = (data: Record<string, (string | number)[]>, formula: string, options = {}): boolean => {
    const f = multinom(formula, data, options), told = f.warnings.some((w) => w.includes("separated data"));
    expect(f.converged).toBe(!told);
    return told;
  };
  it("a category that does not occur in a group: no maximum", () => {
    expect(says({ y: y.map((v, i) => (g[i] === "b" && v === "w" ? "u" : v)), x, g }, "y ~ x + g")).toBe(true);
  });
  it("every category in every group: a maximum", () => {
    expect(new Set(y.map((v, i) => v + g[i])).size).toBe(9);
    expect(says({ y, x, g }, "y ~ x + g")).toBe(false);
  });
  it("a far outlier, with a fitted probability of 0, is not separation", () => {
    expect(says({ y, x: x.map((v, i) => (i === 4 ? 1e5 : v)), g }, "y ~ g + x")).toBe(false);
  });
  it("a penalty bounds the estimates", () => {
    expect(says({ y: x.map((v) => (v < 1 ? "u" : v < 2 ? "v" : "w")), x }, "y ~ x")).toBe(true);
    expect(says({ y: x.map((v) => (v < 1 ? "u" : v < 2 ? "v" : "w")), x }, "y ~ x", { decay: 0.1 })).toBe(false);
  });
});

describe("geeglm: a product of covariates far from 0", () => {
  const n = 80, z1 = Array.from({ length: n }, (_, i) => ((i * 17) % 41) / 8 - 2.5), z2 = Array.from({ length: n }, (_, i) => ((i * 29) % 43) / 8 - 2.5), id = z1.map((_, i) => i % 16);
  const eta = z1.map((v, i) => v / 2 - z2[i]! / 3 + (((i * 13) % 11) - 5) / 3);
  // the coefficient of the product, its standard errors and the CIC are the same model's at every origin
  for (const family of ["gaussian", "binomial"] as const) for (const corstr of ["independence", "exchangeable", "ar1"] as const) for (const stdErr of ["san.se", "jack", "fij"] as const) {
    it(`${family}, ${corstr}, ${stdErr}: as with the covariates at the origin`, () => {
      const at = (m1: number, m2: number): number[] => {
        const f = geeglm("y ~ x1 * x2", { y: family === "binomial" ? eta.map((v) => (v > 0 ? 1 : 0)).map((v, i) => (i % 5 === 0 ? 1 - v : v)) : eta, x1: z1.map((v) => v + m1), x2: z2.map((v) => v + m2), id },
          { id: "id", family, corstr, "std.err": stdErr, epsilon: 1e-9, maxit: 100 });
        return [f.coefficients[3]!, f.covariance[3]![3]!, f.modelCovariance[3]![3]!, geeQIC(f).CIC];
      };
      const origin = at(0, 0);
      for (const m of [[2000, 1000], [100000, 10000]] as const) at(m[0], m[1]).forEach((v, k) => expect(Math.abs(v / origin[k]! - 1), `${m} ${k}`).toBeLessThan(1e-6));
    });
  }
});

describe("smoothRoc: a class whose values are all equal", () => {
  it("is an error also where their logarithms differ by rounding", () => {
    for (const density of ["normal", "lognormal"] as const)
      expect(() => smoothRoc(roc([0, 1, 1, 0, 1, 1, 1, 1], [1, 3, 3, 2, 3, 3, 3, 3]), { method: "fitdistr", density })).toThrow("the observations are all equal");
  });
});

describe("cauchit link: the highest of several maxima", () => {
  it("a small table with a factor, where no half of the rows leads there (glm#2300003555)", () => {
    // R's glm: a deviance of 31.14374523; Nelder-Mead from 600 random starts finds two minima, 31.143745 and 40.401
    const x1 = [265, 249, 156, 191, 284, 233, 214, 275, 204, 243, 1199, 221, 221, 213], y = [0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1];
    const g = "ppp22222333ddd".split(""), w = [1, 2, 3, 1, 3, 4, 1, 3, 4, 4, 1, 1, 2, 3], order = [13, 2, 7, 0, 11, 5, 9, 1, 12, 4, 8, 3, 10, 6];
    const of = <T>(v: T[]): T[] => order.map((i) => v[i]!), fit = (d: { x1: number[]; y: number[]; g: string[] }, weights: number[]) =>
      glm("y ~ x1 + g", d, { family: "binomial", link: "cauchit", weights }).deviance;
    expect(fit({ x1, y, g }, w)).toBeCloseTo(31.143745, 5);
    expect(fit({ x1: of(x1), y: of(y), g: of(g) }, of(w))).toBeCloseTo(31.143745, 5);
  });
  // 60 rows, one of them far out. R's clm ends at -62.41, and from a start near these estimates at the same ones
  const x: number[] = [], y: string[] = [], id: string[] = [];
  for (let i = 0; i < 60; i++) {
    const v = ((i * 2) % 61) / 10 - 3, z = (i === 5 ? 0 : v) + (((i * i * 3 + 7 * i) % 53) / 53) * 6 - 3;
    x.push(i === 5 ? 300 : v);
    y.push(z < -1.5 ? "a" : z < 1.5 ? "b" : "c");
    id.push(`g${i % 6}`);
  }
  it("clm, polr and clmm come to it", () => {
    const f = clm("y ~ x", { x, y }, { link: "cauchit" });
    expect(f.logLik).toBeCloseTo(-50.114958, 6);
    [-2.7995, 1.5444, 1.3085].forEach((v, i) => expect(Math.abs(clmSummary(f).values[i]![0]! / v - 1)).toBeLessThan(1e-3));
    expect(-polr("y ~ x", { x, y }, { method: "cauchit" }).deviance / 2).toBeCloseTo(-50.114958, 6);
    expect(clmm("y ~ x + (1 | id)", { x, y, id }, { link: "cauchit" }).logLik).toBeCloseTo(-50.114958, 5);
  });
  it("a given start is searched from alone, as in R", () => {
    expect(clm("y ~ x", { x, y }, { link: "cauchit", start: [-1.3, 0.56, -0.009] }).logLik).toBeCloseTo(-62.405146, 5);
  });
  it("binomial glm comes to it", () => {
    // R's glm: a deviance of 82.1350714, and from start = c(0, 1) 78.757427308 at (0.22921657, 0.51635649)
    const u = x.map((_, i) => ((i * 3) % 61) / 10 - 3), b = u.map((v, i) => ((i === 5 ? 0 : v) + (((i * i * 3 + 7 * i) % 53) / 53) * 6 - 3 > 0 ? 1 : 0));
    u[5] = 300;
    const f = glm("b ~ u", { u, b }, { family: "binomial", link: "cauchit" });
    expect(f.deviance).toBeCloseTo(78.757427308, 7);
    [0.22921657, 0.51635649].forEach((v, i) => expect(f.coefficients[i]).toBeCloseTo(v, 4));
    expect(glm("b ~ u", { u, b }, { family: "binomial", link: "cauchit", start: [0.2, -0.003] }).deviance).toBeCloseTo(82.135, 2);
  });
});

describe("smoothSpline: nearly equal x are one value by bins about the mean", () => {
  const x = [3, 1.24, 1.01, 5, 1.26, 4.9, 2.1, 1.49, 1.51, 7, 2.6, 5.3], y = [3, 1, 2, 4, 2, 5, 3, 1, 2, 6, 4, 5], w = [1, 2, 1, 1, 3, 1, 1, 2, 1, 1, 1, 1];
  // R's x and yin
  for (const [tol, ux, yin] of [
    [0.05, [1.01, 1.24, 1.26, 1.49, 1.51, 2.1, 2.6, 3, 4.9, 5, 5.3, 7], [2, 1, 2, 1, 2, 3, 4, 3, 5, 4, 5, 6]],
    [0.1, [1.01, 1.24, 1.49, 2.1, 2.6, 3, 4.9, 5, 5.3, 7], [2, 1.6, 4 / 3, 3, 4, 3, 5, 4, 5, 6]],
    [0.5, [1.01, 1.49, 2.1, 2.6, 3, 4.9, 5.3, 7], [5 / 3, 4 / 3, 3, 4, 3, 4.5, 5, 6]],
    [0.7, [1.01, 1.49, 2.1, 3, 4.9, 7], [5 / 3, 4 / 3, 3.5, 3, 14 / 3, 6]],
  ] as const) {
    it(`tol ${tol}`, () => {
      const f = smoothSpline(x, y, { w, tol });
      expect(f.x).toEqual(ux);
      yin.forEach((v, i) => expect(f.yin[i]).toBeCloseTo(v, 12));
    });
  }
});

describe("omega: the general factor of nearly uncorrelated factors", () => {
  it("is fitted to the minimum, not to an absolute tolerance", () => {
    const between = [[1, -0.106725, -0.000975], [-0.106725, 1, 0.005121], [-0.000975, 0.005121, 1]], l = [0.9, 0.8, 0.7, 0.85, 0.75, 0.65, 0.8, 0.7, 0.6];
    const covmat = l.map((a, i) => l.map((b, j) => (i === j ? 1 : a * b * between[Math.floor(i / 3)]![Math.floor(j / 3)]!)));
    const { phi, gloading } = omega(null, { covmat, nfactors: 3 });
    // one factor reproduces three correlations exactly: g1^2 = r12 r13 / r23 (0.1422; 0.1669 where the search stopped)
    const [r12, r13, r23] = [phi![0]![1]!, phi![0]![2]!, phi![1]![2]!];
    expect(Math.abs(gloading[0]!)).toBeCloseTo(Math.sqrt((r12 * r13) / r23), 5);
    expect(Math.abs(gloading[1]!)).toBeCloseTo(Math.sqrt((r12 * r23) / r13), 5);
  });
});

describe("ets: points of the grid that are one and the same take one place", () => {
  // R 4.6.2, forecast 9.1.0: -16.81336732, -64.2114906 and -35.08979363. The search ended at -17.0676, -64.6661 and
  // -35.4283, all smoothing parameters at their lower bounds (ets#1800069519p, ets#1800094842, ets#1800073006)
  it("AAN with beta = alpha", () => {
    const f = ets([7.6, 7.6, 6.3, 7.1, 6.9, 6.1, 7.3, 6.5, 5.8, 5.6, 4.7, 5.4, 3.4, 4.2, 3.9, 2.2, 1.9], { model: "AAN", damped: false });
    expect(f.loglik).toBeGreaterThan(-16.81336732 - 1e-6);
    expect(f.par.alpha).toBeCloseTo(0.16147, 3);
  });
  it("AAN, damped, with beta at its lower bound", () => {
    const f = ets([...new Array<number>(10).fill(2), 3, 3, 3, 2, ...new Array<number>(144).fill(3)], { model: "AAN", damped: true });
    expect(f.loglik).toBeGreaterThan(-64.2114906 - 1e-6);
  });
  it("MAA with beta = alpha", () => {
    const f = ets([9, 4, 4, 3, 9, 3, 4, 2, 8, 3, 4, 2, 7, 5, 4, 3, 9, 4, 6, 4, 9, 4, 4, 2, 7], { frequency: 4, model: "MAA", damped: false });
    expect(f.loglik).toBeGreaterThan(-34.984);
  });
  it("AAN, damped: two tops along phi, at 0.856 and 0.98", () => {
    // ets#1900074961, without its origin of 1e6; R -78.6996, the search ended at -78.7311
    const y = [4, 5, 5, 4, 3, 2, 3, 3, 3, 2, 2, 1, 2, 1, 1, 2, 2, 4, 5, 4, 4, 4, 3, 4, 4, 3, 5, 6, 6, ...new Array<number>(20).fill(7)];
    expect(ets(y, { model: "AAN", damped: true }).loglik).toBeGreaterThan(-78.6961);
  });
  it("AAN, damped: a narrow top at the least alpha, the eighth minimum of the grid", () => {
    // ets#960001799; R stops at -161.5274, the search ended at -160.7048
    const y = [27.1, 28, 31.7, 30.7, 30.3, 28.9, 32.7, 29, 28.6, 31.1, 38.1, 37.3, 36.6, 40.5, 38.2, 39.5, 47.3, 43.2, 46.6, 42.1, 41.4, 45, 47, 47.1, 47.6, 50.1, 52, 50.2, 51.2, 50.8, 49.3, 53.2,
      50.7, 50.3, 54, 55.6, 54.5, 54.7, 53.4, 52, 57.5, 57.1, 57.3, 53.9, 54.8, 60.5, 57.7, 58.7, 56.6, 55.1, 57, 57.7, 57.4, 54.2, 56.3, 56.3];
    expect(ets(y, { model: "AAN", damped: true }).loglik).toBeGreaterThan(-160.1978);
  });
});

describe("omega: a better minimum found is taken where the gain is small in absolute terms", () => {
  // omega#940003310p, an ordinary series: the residual sum of squares ended at 8.12e-7 (omegaH 0.4582), and a start of the
  // search had reached 7e-11
  const covmat = [
    [1, -0.0119267, -0.055755, 0.601854, -0.186415, 0.0558038],
    [-0.0119267, 1, 0.387826, 0.205962, 0.486614, 0.267936],
    [-0.055755, 0.387826, 1, 0.0608165, 0.0310301, 0.352161],
    [0.601854, 0.205962, 0.0608165, 1, -0.134832, 0.17748],
    [-0.186415, 0.486614, 0.0310301, -0.134832, 1, -0.157021],
    [0.0558038, 0.267936, 0.352161, 0.17748, -0.157021, 1],
  ];
  it("three factors", () => {
    const { omegaH, orthog } = omega(null, { covmat, nfactors: 3 });
    let rss = 0;
    covmat.forEach((r, i) => r.forEach((v, j) => { if (i !== j) rss += (v - orthog[i]!.reduce((a, l, k) => a + l * orthog[j]![k]!, 0)) ** 2; }));
    expect(rss).toBeLessThan(1e-9);
    expect(omegaH).toBeCloseTo(0.449, 3);
  });
});

describe("factanal: a model with no degrees of freedom has several maxima too", () => {
  // factanal#960000197p, an ordinary series of 6 variables: the search from the default start alone ended at 0.15523, as R's
  const covmat = [
    [1, 0.382654, 0.086629, 0.742503, 0.356453, -0.229592],
    [0.382654, 1, 0.01219, 0.303526, 0.819324, -0.045627],
    [0.086629, 0.01219, 1, -0.061878, -0.085267, 0.525975],
    [0.742503, 0.303526, -0.061878, 1, 0.212709, -0.075255],
    [0.356453, 0.819324, -0.085267, 0.212709, 1, -0.141808],
    [-0.229592, -0.045627, 0.525975, -0.075255, -0.141808, 1],
  ];
  it("the highest is taken", () => {
    const fit = factanal(null, 3, { covmat });
    expect(fit.dof).toBe(0);
    expect(fit.objective).toBeCloseTo(0.145145, 6);
  });
  it("a search that has used up its 100 iterations goes on", () => {
    // factanal#2000264081: "unable to optimize from this starting value"
    const correlations = [
      [1, -0.050957, 0.142013, -0.019844, 0.640171, -0.100286, 0.004765, -0.09202],
      [-0.050957, 1, -0.029859, -0.00589, -0.12108, 0.142339, 0.979817, -0.001473],
      [0.142013, -0.029859, 1, -0.10491, 0.123833, -0.011793, -0.018933, -0.006709],
      [-0.019844, -0.00589, -0.10491, 1, 0.137047, 0.232315, -0.039267, 0.226333],
      [0.640171, -0.12108, 0.123833, 0.137047, 1, 0.070854, -0.093633, 0.017842],
      [-0.100286, 0.142339, -0.011793, 0.232315, 0.070854, 1, 0.064074, -0.122838],
      [0.004765, 0.979817, -0.018933, -0.039267, -0.093633, 0.064074, 1, -0.004314],
      [-0.09202, -0.001473, -0.006709, 0.226333, 0.017842, -0.122838, -0.004314, 1],
    ];
    const fit = factanal(null, 4, { covmat: correlations, control: { start: new Array<number>(8).fill(0.4) } });
    expect(fit.objective).toBeCloseTo(0.0103164, 6);
  });
});

describe("glm: small weights do not raise the rank", () => {
  // glm#1700028136: x2:gC is a combination of the other columns; on separated data the weights fall to 1e-7, and the
  // rounding of that column passed for a direction (rank 6, coefficients of 1e10, not converged). R 4.6.2: rank 5
  const counts: [string, number, number, number][] = [
    ["C", 1, 0, 1], ["C", 3, 3, 0], ["B", 1, 4, 6], ["B", 2, 8, 28], ["B", 3, 30, 36], ["B", 4, 43, 47], ["B", 5, 46, 33], ["B", 6, 24, 11], ["B", 7, 10, 3], ["A", 4, 1, 0],
  ];
  const rows = counts.flatMap(([g, x, zeros, ones]) => Array.from({ length: zeros + ones }, (_, i) => ({ g, x, y: i < zeros ? 0 : 1 })));
  // (the rounding depends on the order of the rows: every 9th, where the fit ended at a deviance of 487.03, and every 63rd)
  it.each([9, 63])("cloglog, two factor levels with too few values, rows by steps of %i", (step) => {
    const turned = rows.map((_, i) => rows[(i * step) % rows.length]!);
    const fit = glm("y ~ x2 + g + g:x2", { x2: turned.map((r) => r.x), g: turned.map((r) => r.g), y: turned.map((r) => r.y) }, { family: "binomial", link: "cloglog" });
    expect([fit.rank, fit.dfResidual, fit.converged]).toEqual([5, 329, true]);
    expect(fit.deviance).toBeCloseTo(436.16492, 4);
    expect(Math.max(...fit.coefficients.filter(Number.isFinite).map(Math.abs))).toBeLessThan(100);
  });
});

describe("glm: a first cauchit fit that ran off does not keep a better one out", () => {
  it("four groups, two of them all 0", () => {
    // glm#990446531: not converged at 23.157 with a column lost. The groups' own proportions give the least deviance
    const counts: [string, number, number][] = [["no", 4, 0], ["yes", 2, 4], ["unknown", 4, 0], ["other", 3, 2]];
    const g = counts.flatMap(([level, zeros, ones]) => new Array<string>(zeros + ones).fill(level));
    const y = [0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0];
    const fit = glm("y ~ g", { g, y }, { family: "binomial", link: "cauchit" });
    const least = -2 * (4 * Math.log(4 / 6) + 2 * Math.log(2 / 6) + 2 * Math.log(2 / 5) + 3 * Math.log(3 / 5));
    expect([fit.rank, fit.converged]).toEqual([4, true]);
    expect(fit.deviance).toBeCloseTo(least, 5);
  });
});

describe("ets: one point does not take all the places of the halved grid either", () => {
  it("AAN, 101 values, a narrow maximum at beta = alpha", () => {
    // ets#2100001071: ended at -387.5100, alpha and beta at their lower bounds; R 4.6.2, forecast 9.1.0: -387.46366
    const f = ets([121, 117, 117, 122, 130, 121, 123, 119, 127, 120, 120, 128, 123, 121, 125, 116, 117, 125, 119, 127, 123, 120, 124, 122, 111, 115, 116, 119, 121, 125, 109, 123, 124, 121, 109, 116, 110, 122, 128, 121, 120, 117, 124, 116, 117, 123, 120, 112, 127, 121, 116, 114, 118, 117, 116, 116, 122, 126, 121, 123, 123, 121, 119, 119, 125, 113, 119, 118, 124, 119, 114, 123, 122, 122, 122, 115, 122, 117, 124, 123, 120, 120, 116, 117, 123, 108, 113, 121, 121, 116, 127, 125, 124, 128, 119, 118, 120, 121, 123, 133, 122], { model: "AAN", damped: false });
    expect(f.loglik).toBeGreaterThan(-387.3593);
    expect(f.par.alpha).toBeCloseTo(0.003925, 4);
  });
});

describe("smoothRoc: a fitted density that falls on one point of the curve", () => {
  // smoothRoc#2100016450: an area of 0.0009 here and of 0.5 in pROC, where the two normal distributions give 0.24
  it("one far observation gives a warning", () => {
    const s = smoothRoc(roc([1, 1, 0, 1, 0], [10000, 1.4, 2.5, 1.2, 1.7]), { method: "fitdistr", density: "normal" });
    expect(s.warnings).toHaveLength(1);
    expect(s.warnings[0]).toMatch(/normal density fitted to the controls falls on one of the 512 points/);
  });
  it("ordinary values give none", () => {
    const s = smoothRoc(roc({ controls: [1, 2, 2, 3, 5, 7], cases: [2, 4, 5, 5, 8, 9, 10] }), { method: "fitdistr", density: "normal" });
    expect(s.warnings).toEqual([]);
  });
});

describe("emmeans: one value in `at` without a list, as R takes it", () => {
  const d = { y: [1, 3, 2, 5, 4, 7, 5, 9], x: [1, 2, 3, 4, 5, 6, 7, 8], g: ["a", "b", "a", "b", "a", "b", "a", "b"] };
  it("rCode writes it too", () => {
    expect(rCode("emmeans", [ref("fit"), "g", { at: { x: 0.5 } }]).call).toContain("at = list(x = c(0.5))");
  });
  it("a covariate and a level (R 4.6.2, emmeans)", () => {
    const fit = lm("y ~ x + g", d);
    const s = emmSummary(emmeans(fit, "g", { at: { x: 0.5 } }));
    [0.025, 2.175].forEach((v, i) => expect((s.data.emmean as number[])[i]).toBeCloseTo(v, 3));
    expect(emmSummary(emmeans(fit, "g", { at: { g: "b" } })).data.g).toEqual(["b"]);
  });
});
