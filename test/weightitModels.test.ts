import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  weightit, trimWeights, lmWeightit, glmWeightit, coxphWeightit, type WeightitEstimand, type WeightitMethod, type WeightitResult,
} from "../src/entries/causal.js";
import { coxph, glm } from "../src/entries/tests.js";

// R's values: oracle/weightitModels.R (WeightIt 2.1.0), the behaviour in oracle/weightit-models-behaviour.md
const fixture = JSON.parse(readFileSync(new URL("./fixtures/weightitModels.json", import.meta.url), "utf8")) as Record<string, any>;
const rows = fixture.data as Record<string, number | string>[];
const num = (k: string): number[] => rows.map((r) => r[k] as number);
const tr = num("treat"), n = tr.length, months = num("months"), died = num("died"), pressure = num("pressure"), relapse = num("relapse");
const cov = { age: num("age"), sex: rows.map((r) => r.sex as string), bmi: num("bmi"), diabetes: rows.map((r) => r.diabetes as string), systolic: num("systolic") };
const x3 = tr.map((t, i) => [t, cov.age[i]!, cov.bmi[i]!]);
const m5 = months.map((m) => Math.ceil(m / 5));
const rel = (a: number, b: number): number => (a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b)));
const worst = (a: readonly number[], b: readonly number[]): number => (a.length === b.length ? Math.max(0, ...a.map((v, i) => rel(v, b[i]!))) : Infinity);
const weights = new Map<string, WeightitResult>();
const w = (method: WeightitMethod, estimand: WeightitEstimand): WeightitResult => {
  const k = `${method}_${estimand}`;
  if (!weights.has(k)) weights.set(k, weightit(tr, cov, { method, estimand }));
  return weights.get(k)!;
};

describe("the values asked for (R 4.5.2, WeightIt 2.1.0)", () => {
  type Row = [WeightitMethod, WeightitEstimand, "gaussian" | "binomial" | "quasipoisson", number, number, number?];
  const table: Row[] = [
    ["glm", "ATE", "gaussian", -3.3715092, 0.84918489, 1.0152527], ["glm", "ATT", "gaussian", -3.5170455, 0.84322064, 0.97997813],
    ["glm", "ATC", "gaussian", -3.3152445, 0.91971624, 1.063926], ["glm", "ATO", "gaussian", -3.5187624, 0.8164265, 0.96600161],
    ["glm", "ATE", "binomial", -0.39258528, 0.2924517], ["glm", "ATT", "binomial", -0.31657681, 0.31436566],
    ["glm", "ATC", "binomial", -0.42507556, 0.30542247], ["glm", "ATO", "binomial", -0.34237657, 0.29468074],
    ["glm", "ATE", "quasipoisson", -0.20493889, 0.15926126], ["glm", "ATT", "quasipoisson", -0.15725328, 0.15940737],
    ["glm", "ATC", "quasipoisson", -0.22634726, 0.1708815], ["glm", "ATO", "quasipoisson", -0.17333805, 0.15380937],
    ["cbps", "ATE", "gaussian", -3.5712484, 0.82284983], ["cbps", "ATT", "gaussian", -3.4041413, 0.84456524],
    ["cbps", "ATC", "gaussian", -3.7250608, 0.8742442], ["cbps", "ATO", "gaussian", -3.5187624, 0.8164265],
    ["ipt", "ATE", "gaussian", -3.6327965, 0.82536357], ["ipt", "ATT", "gaussian", -3.4041413, 0.84456524],
    ["ipt", "ATC", "gaussian", -3.7250608, 0.8742442], ["ebal", "ATE", "gaussian", -3.6539249, 0.82629392],
    ["ebal", "ATT", "gaussian", -3.4041413, 0.84456525], ["ebal", "ATC", "gaussian", -3.7250608, 0.8742442],
  ];
  it("lmWeightit and glmWeightit give every row (8 digits)", () => {
    for (const [method, estimand, family, beta, asympt, hc0] of table) {
      const y = family === "gaussian" ? pressure : relapse;
      const fit = glmWeightit(tr, y, { weightit: w(method, estimand), family });
      const key = `${method} ${estimand} ${family}`;
      expect(rel(fit.coefficients[1]!, beta), key).toBeLessThan(2e-8);
      expect(rel(fit.se[1]!, asympt), key).toBeLessThan(5e-8);
      if (hc0 !== undefined) expect(rel(glmWeightit(tr, y, { weightit: w(method, estimand), family, vcov: "HC0" }).se[1]!, hc0), key).toBeLessThan(6e-8);
    }
    const fit = lmWeightit(tr, pressure, { weightit: w("glm", "ATE") });
    expect(fit.lower[1]).toBeCloseTo(-5.03588097, 7);
    expect(fit.upper[1]).toBeCloseTo(-1.70713739, 7);
    expect(fit.zValue[1]).toBeCloseTo(-3.97028872, 7);
    expect(rel(fit.pValue[1]!, 7.17855877e-5)).toBeLessThan(1e-7);
  });
  it("coxphWeightit gives the coefficients and HC0 (asympt is another value: see below)", () => {
    for (const [estimand, beta, hc0] of [["ATE", -0.52676952, 0.20128987], ["ATT", -0.62328625, 0.19867766]] as const) {
      const fit = coxphWeightit(months, died, tr, { weightit: w("glm", estimand), vcov: "HC0" });
      expect(rel(fit.coefficients[0]!, beta)).toBeLessThan(2e-8);
      expect(rel(fit.se[0]!, hc0)).toBeLessThan(3e-8);
    }
  });
});

describe("lmWeightit, glmWeightit and coxphWeightit against WeightIt", () => {
  it("give R's coefficients, variances, intervals and p-values for every method, estimand and model", () => {
    const bad: string[] = [];
    let count = 0, cox = 0;
    for (const [id, v] of Object.entries(fixture)) {
      const m = /^(glm|cbps|ipt|ebal|stab)_(?:(AT[ECTO])_)?([a-z]+)(3?)_(asympt|HC0)$/.exec(id);
      if (m === null) continue;
      count++;
      const [, method, est, model, three, vcov] = m as unknown as string[];
      const wt = method === "stab" ? weightit(tr, cov, { stabilize: true }) : w(method as WeightitMethod, est as WeightitEstimand);
      const o = { weightit: wt, vcov: vcov as "asympt" }, x = three === "3" ? x3 : tr;
      const fit = model === "gaussian" ? lmWeightit(x, pressure, o) : model!.startsWith("cox") ? coxphWeightit(model === "cox" ? months : m5, died, x, o)
        : glmWeightit(x, relapse, { ...o, family: model as "binomial" });
      const t = v.value.table as number[][], check = (name: string, a: number[], b: number[], tolerance: number): void => {
        const d = worst(a, b);
        if (!(d < tolerance)) bad.push(`${id}.${name} ${d.toExponential(2)}`);
      };
      check("coef", fit.coefficients, t.map((r) => r[0]!), 1e-7);
      // the Cox model's asympt: R's derivative of the score in the weights is another one, but not for ebal (below)
      if (model!.startsWith("cox") && vcov === "asympt" && method !== "ebal") { cox++; continue; }
      check("se", fit.se, t.map((r) => r[1]!), 1e-7);
      check("vcov", fit.vcov.flat(), (v.value.vcov as number[][]).flat(), 1e-6);
      check("z", fit.zValue, t.map((r) => r[2]!), 1e-7);
      check("limits", [...fit.lower, ...fit.upper], [...t.map((r) => r[4]!), ...t.map((r) => r[5]!)], 1e-6);
      const p = Math.max(...fit.pValue.map((a, i) => (t[i]![3]! < 1e-300 ? 0 : rel(a, t[i]![3]!))));
      if (!(p < 1e-5)) bad.push(`${id}.p ${p}`);
    }
    expect(bad).toEqual([]);
    expect(count).toBe(286);
    expect(cox).toBe(45);
  });
  it("an aliased column has no estimate, as R", () => {
    const fit = lmWeightit(tr.map((t, i) => [t, cov.age[i]!, 2 * cov.age[i]!]), pressure, { weightit: w("glm", "ATE") });
    expect(fit.coefficients[3]).toBeNaN();
    expect(fit.se[3]).toBeNaN();
    expect(worst(fit.se.slice(0, 3), fixture.alias.value.table.map((r: number[]) => r[1]))).toBeLessThan(1e-9);
  });
  it("trimmed weights are an error for asympt, as R, and give HC0", () => {
    const trimmed = trimWeights(w("glm", "ATE"), { at: 0.95 });
    expect(fixture.trim_asympt.error).toMatch(/should be one of/);
    expect(() => lmWeightit(tr, pressure, { weightit: trimmed })).toThrow(/trimmed .* use vcov: "HC0"/s);
    expect(worst(lmWeightit(tr, pressure, { weightit: trimmed, vcov: "HC0" }).se, fixture.trim_HC0.value.table.map((r: number[]) => r[1]))).toBeLessThan(1e-9);
  });
});

// ---- Calculations of their own, from the definitions: small dense algebra, numerical derivatives ----
const dot = (a: readonly number[], b: readonly number[]): number => a.reduce((s, v, i) => s + v * b[i]!, 0);
const transpose = (A: number[][]): number[][] => A[0]!.map((_, j) => A.map((r) => r[j]!));
function solve(A: number[][], B: number[][]): number[][] {
  const p = A.length, M = A.map((r, i) => [...r, ...B[i]!]);
  for (let k = 0; k < p; k++) {
    let v = k;
    for (let i = k; i < p; i++) if (Math.abs(M[i]![k]!) > Math.abs(M[v]![k]!)) v = i;
    [M[k], M[v]] = [M[v]!, M[k]!];
    const q = M[k]![k]!;
    M[k] = M[k]!.map((a) => a / q);
    for (let i = 0; i < p; i++) if (i !== k) { const f = M[i]![k]!; M[i] = M[i]!.map((a, j) => a - f * M[k]![j]!); }
  }
  return M.map((r) => r.slice(p));
}
const std = (c: number[]): number[] => {
  const m = c.reduce((a, v) => a + v, 0) / c.length, s = Math.sqrt(c.reduce((a, v) => a + (v - m) ** 2, 0) / c.length);
  return c.map((v) => (v - m) / s);
};
const Z = [cov.age, cov.sex.map((v) => +(v === "male")), cov.bmi, cov.diabetes.map((v) => +(v === "yes")), cov.systolic].map(std);
const X = tr.map((_, i) => [1, ...Z.map((c) => c[i]!)]);
/** The derivative matrix of f at z by central differences of the fourth order */
function jacobian(f: (z: number[]) => number[], z: number[], h = 1e-3): number[][] {
  return transpose(z.map((_, j) => {
    const at = (e: number): number[] => { const u = z.slice(); u[j]! += e; return f(u); };
    const [a, b, c, d] = [at(2 * h), at(h), at(-h), at(-2 * h)];
    return a!.map((v, i) => (-v + 8 * b![i]! - 8 * c![i]! + d![i]!) / (12 * h));
  }));
}
/** Newton's method with a numerical derivative */
function root(f: (z: number[]) => number[], z: number[]): number[] {
  for (let k = 0; k < 60; k++) {
    const g = f(z), step = solve(jacobian(f, z), g.map((v) => [v])).map((r) => r[0]!);
    let t = 1;
    const size = Math.max(...g.map(Math.abs));
    while (t > 1e-6 && !(Math.max(...f(z.map((v, i) => v - t * step[i]!)).map(Math.abs)) <= size)) t /= 2;
    z = z.map((v, i) => v - t * step[i]!);
    if (Math.max(...step.map(Math.abs)) < 1e-12) break;
  }
  return z;
}
/** The equations of the weights from their definition: psi_i(g) and w_i(g) */
function weightEquations(method: string, est: string): { size: number; psi: (g: number[], i: number) => number[]; weight: (g: number[], i: number) => number } {
  if (method === "glm" || method === "cbps") {
    const p = (g: number[], i: number): number => 1 / (1 + Math.exp(-dot(X[i]!, g)));
    const weight = (g: number[], i: number): number => {
      const q = p(g, i), t = tr[i]!;
      return est === "ATE" ? (t ? 1 / q : 1 / (1 - q)) : est === "ATT" ? (t ? 1 : q / (1 - q)) : est === "ATC" ? (t ? (1 - q) / q : 1) : t ? 1 - q : q;
    };
    return { size: 6, weight, psi: (g, i) => X[i]!.map((v) => v * (method === "glm" ? tr[i]! - p(g, i) : (2 * tr[i]! - 1) * weight(g, i))) };
  }
  const groups = est === "ATE" ? [0, 1] : est === "ATT" ? [0] : [1];
  const block = (g: number[], k: number): number[] => g.slice(6 * k, 6 * k + 6);
  const weight = (g: number[], i: number): number => {
    const k = groups.indexOf(tr[i]!);
    return k < 0 ? 1 : (method === "ipt" && est === "ATE" ? 1 : 0) + Math.exp(dot(X[i]!, block(g, k)));
  };
  // the weighted sum of the group equals the target's sum: the whole sample (ATE), or the group of the estimand
  return { size: 6 * groups.length, weight, psi: (g, i) => groups.flatMap((k) => X[i]!.map((v) => v * ((tr[i] === k ? weight(g, i) : 0) - (est === "ATE" || tr[i] !== k ? 1 : 0)))) };
}
/** Breslow's partial likelihood: the score, and the terms of Lin and Wei */
function coxScore(time: readonly number[], x: number[][], wt: number[], b: number[]): { U: number[]; terms: number[][] } {
  const r = x.map((v) => Math.exp(dot(v, b))), U = b.map(() => 0), terms = x.map(() => b.map(() => 0));
  time.forEach((t, k) => {
    if (!died[k]) return;
    let S0 = 0;
    const S1 = b.map(() => 0);
    time.forEach((s, j) => { if (s >= t) { S0 += wt[j]! * r[j]!; b.forEach((_, a) => (S1[a]! += wt[j]! * r[j]! * x[j]![a]!)); } });
    b.forEach((_, a) => { U[a]! += wt[k]! * (x[k]![a]! - S1[a]! / S0); terms[k]![a]! += x[k]![a]! - S1[a]! / S0; });
    time.forEach((s, j) => { if (s >= t) b.forEach((_, a) => (terms[j]![a]! -= (wt[k]! * r[j]! * (x[j]![a]! - S1[a]! / S0)) / S0)); });
  });
  return { U, terms };
}
const designs = [["glm", "ATE"], ["glm", "ATT"], ["glm", "ATC"], ["glm", "ATO"], ["cbps", "ATE"], ["cbps", "ATT"], ["cbps", "ATC"], ["cbps", "ATO"], ["ipt", "ATE"],
  ["ipt", "ATT"], ["ipt", "ATC"], ["ebal", "ATE"], ["ebal", "ATT"], ["ebal", "ATC"]] as [WeightitMethod, WeightitEstimand][];

describe("the stacked estimating equations, computed apart with a numerical derivative of the whole system", () => {
  const variance = (J: number[][], psi: number[][]): number[][] => {
    // J^-1 (sum psi psi') J^-T
    const infl = transpose(solve(J, transpose(psi)));
    return J.map((_, a) => J.map((__, b) => infl.reduce((s, r) => s + r[a]! * r[b]!, 0)));
  };
  it("glm models: all methods and estimands", () => {
    for (const [method, est] of designs) for (const family of ["gaussian", "binomial", "quasipoisson"] as const) {
      const e = weightEquations(method, est);
      const g = root((z) => tr.reduce((s, _, i) => e.psi(z, i).map((v, j) => v + s[j]!), new Array<number>(e.size).fill(0)), new Array<number>(e.size).fill(0));
      const y = family === "gaussian" ? pressure.map((v) => (v - 130) / 10) : relapse;
      const mean = (eta: number): number => (family === "gaussian" ? eta : family === "binomial" ? 1 / (1 + Math.exp(-eta)) : Math.exp(eta));
      const row = (i: number): number[] => [1, ...(family === "gaussian" ? [tr[i]!, Z[0]![i]!] : [tr[i]!])];
      const q = row(0).length;
      const psi = (z: number[], i: number): number[] => {
        const a = z.slice(0, e.size), b = z.slice(e.size);
        return [...e.psi(a, i), ...row(i).map((v) => v * e.weight(a, i) * (y[i]! - mean(dot(row(i), b))))];
      };
      const total = (z: number[]): number[] => tr.reduce((s, _, i) => psi(z, i).map((v, j) => v + s[j]!), new Array<number>(z.length).fill(0));
      const b = root((z) => total([...g, ...z]).slice(e.size), new Array<number>(q).fill(0));
      const z = [...g, ...b], V = variance(jacobian(total, z), tr.map((_, i) => psi(z, i))).slice(e.size).map((r) => r.slice(e.size));
      const fit = glmWeightit(tr.map((_, i) => row(i).slice(1)), y, { weightit: w(method, est), family });
      expect(Math.max(...fit.vcov.flatMap((r, a) => r.map((v, c) => Math.abs(v - V[a]![c]!) / Math.sqrt(V[a]![a]! * V[c]![c]!)))), `${method} ${est} ${family}`).toBeLessThan(1e-7);
    }
  }, 60_000);

  it("the Cox model: all methods and estimands; R's asympt is this with the residuals of unit weights in the derivative", () => {
    for (const [method, est] of designs) {
      const e = weightEquations(method, est);
      const g = root((z) => tr.reduce((s, _, i) => e.psi(z, i).map((v, j) => v + s[j]!), new Array<number>(e.size).fill(0)), new Array<number>(e.size).fill(0));
      const x = tr.map((t) => [t]), all = (z: number[]): number[] => tr.map((_, i) => e.weight(z, i));
      const b = coxphWeightit(months, died, tr, { weightit: w(method, est) }).coefficients;
      const total = (z: number[]): number[] => [
        ...tr.reduce((s, _, i) => e.psi(z.slice(0, e.size), i).map((v, j) => v + s[j]!), new Array<number>(e.size).fill(0)),
        ...coxScore(months, x, all(z.slice(0, e.size)), z.slice(e.size)).U];
      const wt = all(g), { terms, U } = coxScore(months, x, wt, b);
      expect(Math.abs(U[0]!)).toBeLessThan(1e-6);
      const J = jacobian(total, [...g, ...b]), psi = tr.map((_, i) => [...e.psi(g, i), wt[i]! * terms[i]![0]!]);
      const se = Math.sqrt(variance(J, psi)[e.size]![e.size]!);
      const key = `${method} ${est}`, R = fixture[`${method}_${est}_cox_asympt`].value.table[0][1] as number;
      expect(rel(coxphWeightit(months, died, tr, { weightit: w(method, est) }).se[0]!, se), key).toBeLessThan(1e-7);
      if (method === "ebal") { expect(rel(R, se), key).toBeLessThan(1e-6); continue; }
      // WeightIt 2.1.0 (2.2.0 is corrected and gives se: experiments/weightit-asympt/log.md 9), but not for ebal: dU/dg from the residuals of the data with every weight 1. For ATT and ATC, cbps,
      // ipt and ebal have the same weights and equations, yet R's standard errors for ebal are the others
      expect(rel(R, se), key).toBeGreaterThan(1e-3);
      const unit = coxScore(months, x, tr.map(() => 1), b).terms, dw = jacobian(all, g);
      const wrong = J.map((r) => r.slice());
      for (let j = 0; j < e.size; j++) wrong[e.size]![j] = unit.reduce((s, r, i) => s + r[0]! * dw[i]![j]!, 0);
      expect(rel(Math.sqrt(variance(wrong, psi)[e.size]![e.size]!), R), key).toBeLessThan(1e-6);
    }
  }, 60_000);

  it("the influence of each unit is the derivative of the whole procedure in its case weight (glm weights; both ties)", () => {
    // refitted with the unit counted 1 + h and 1 - h times in the propensity score model and in the outcome model
    const Xr = X.map((r) => r.slice(1));
    const procedure = (c: number[], outcome: (wt: number[]) => number[], est: string): number[] => {
      const ps = glm(Xr, tr, { family: "quasibinomial", weights: c, epsilon: 1e-14, maxit: 100 }).fittedValues;
      return outcome(tr.map((t, i) => c[i]! * (est === "ATE" ? (t ? 1 / ps[i]! : 1 / (1 - ps[i]!)) : t ? 1 : ps[i]! / (1 - ps[i]!))));
    };
    const cox = (time: number[], ties: "efron" | "breslow") => (wt: number[]): number[] =>
      coxph(time, died, tr.map((t) => [t]), { weights: wt, ties, robust: false, control: { eps: 1e-14, iterMax: 100 } }).coefficients;
    const lm = (wt: number[]): number[] => glm(tr.map((t) => [t]), pressure, { weights: wt }).coefficients.slice(1);
    const h = 1e-3;
    for (const est of ["ATE", "ATT"] as const) {
      const o = { weightit: w("glm", est) };
      for (const [name, f, se] of [["lm", lm, lmWeightit(tr, pressure, o).se[1]!], ["efron", cox(m5, "efron"), coxphWeightit(m5, died, tr, { ...o, ties: "efron" }).se[0]!],
        ["breslow", cox(m5, "breslow"), coxphWeightit(m5, died, tr, o).se[0]!]] as const) {
        let sum = 0;
        for (let i = 0; i < n; i++) {
          const [up, down] = [1 + h, 1 - h].map((v) => procedure(tr.map((_, j) => (j === i ? v : 1)), f, est)[0]!);
          sum += ((up! - down!) / (2 * h)) ** 2;
        }
        expect(rel(Math.sqrt(sum), se), `${est} ${name}`).toBeLessThan(1e-5);
      }
    }
  }, 120_000);
});

describe("what must not change the results", () => {
  const outcomes = (t: number[], c: typeof cov, order: number[], method: WeightitMethod, estimand: WeightitEstimand): number[][] => {
    const at = <T,>(v: readonly T[]): T[] => order.map((i) => v[i]!);
    const o = { weightit: weightit(at(t), Object.fromEntries(Object.entries(c).map(([k, v]) => [k, at(v as number[])])), { method, estimand }) };
    const l = lmWeightit(at(t), at(pressure), o), b = glmWeightit(at(t), at(relapse), { ...o, family: "binomial" }), s = coxphWeightit(at(m5), at(died), at(t), { ...o, ties: "efron" });
    return [[l.coefficients[1]!, b.coefficients[1]!, s.coefficients[0]!], [l.se[1]!, b.se[1]!, s.se[0]!]];
  };
  const own = tr.map((_, i) => i);
  it("the order of the units, the units and origins of the covariates, and the coding of the treatment", () => {
    for (const [method, est] of designs) {
      const [b, se] = outcomes(tr, cov, own, method, est);
      const [b1, se1] = outcomes(tr, cov, own.map((i) => (i * 77) % n), method, est);
      expect(worst(b1!, b!)).toBeLessThan(1e-7);
      expect(worst(se1!, se!)).toBeLessThan(1e-7);
      const [b2, se2] = outcomes(tr, { ...cov, age: cov.age.map((v) => 1e6 + v), bmi: cov.bmi.map((v) => v * 1e150), systolic: cov.systolic.map((v) => v * 1e-150) }, own, method, est);
      expect(worst(b2!, b!)).toBeLessThan(1e-7);
      expect(worst(se2!, se!)).toBeLessThan(1e-7);
      const [b3, se3] = outcomes(tr.map((t) => 1 - t), cov, own, method, est === "ATT" ? "ATC" : est === "ATC" ? "ATT" : est);
      expect(worst(b3!.map((v) => -v), b!)).toBeLessThan(1e-7);
      expect(worst(se3!, se!)).toBeLessThan(1e-7);
    }
  });
  it("a collinear covariate in the model of the weights; the scale of the outcome and of its covariates", () => {
    const o = { weightit: weightit(tr, { ...cov, twice: cov.age.map((v) => 2 * v - 3) }) }, a = lmWeightit(x3, pressure, { weightit: w("glm", "ATE") });
    expect(worst(lmWeightit(x3, pressure, o).se, a.se)).toBeLessThan(1e-9);
    const y200 = lmWeightit(x3.map((r) => [r[0]!, r[1]! * 1e200, r[2]! * 1e-200]), pressure.map((v) => v * 1e-200), { weightit: w("glm", "ATE") });
    expect(worst(y200.zValue, a.zValue)).toBeLessThan(1e-9);
    expect(worst(y200.pValue, a.pValue)).toBeLessThan(1e-8);
    const c = coxphWeightit(months, died, x3, { weightit: w("glm", "ATE") }), c2 = coxphWeightit(months, died, x3.map((r) => [r[0]!, r[1]! * 1e200, r[2]! * 1e-200]), { weightit: w("glm", "ATE") });
    expect(worst(c2.zValue, c.zValue)).toBeLessThan(1e-9);
  });
});

describe("edge cases", () => {
  const W = w("glm", "ATE");
  it("a missing outcome or covariate of the outcome model is left out of it, not of the estimation of the weights", () => {
    const y: (number | null)[] = pressure.slice(), out = [2, 39, 76];
    for (const i of out) y[i] = i === 39 ? null : NaN;
    const fit = lmWeightit(tr, y as number[], { weightit: W });
    expect(fit.n).toBe(n - 3);
    expect(fit.dataUsage).toEqual({ unit: "row", nInput: n, nUsed: n - 3, dropped: [{ reason: "missing", variable: "y", count: 3, rows: out }] });
    // the same by hand: b_i = w_i d_i + (sum d_j dw_j') g_i over all the units, d_j = 0 for those without the outcome
    const e = weightEquations("glm", "ATE"), sum = (f: (i: number) => number[]): number[] => tr.reduce((s, _, i) => f(i).map((v, j) => v + s[j]!), new Array<number>(8).fill(0));
    const g = root((z) => sum((i) => [...e.psi(z, i), 0, 0]).slice(0, 6), new Array<number>(6).fill(0));
    const psi = (z: number[], i: number): number[] => [...e.psi(z.slice(0, 6), i), ...[1, tr[i]!].map((v) => (out.includes(i) ? 0 : v * e.weight(z.slice(0, 6), i) * (pressure[i]! - z[6]! - z[7]! * tr[i]!)))];
    const z = [...g, ...fit.coefficients], infl = transpose(solve(jacobian((q) => sum((i) => psi(q, i)), z), transpose(tr.map((_, i) => psi(z, i)))));
    expect(rel(fit.se[1]!, Math.sqrt(infl.reduce((s, r) => s + r[7]! ** 2, 0)))).toBeLessThan(1e-7);
    // the Cox model and the binomial one count them too; naAction: "fail" is R's error
    expect(coxphWeightit(months.map((m, i) => (i === 5 ? NaN : m)), died, tr, { weightit: W }).dataUsage!.dropped).toEqual([{ reason: "missing", variable: "time", count: 1, rows: [5] }]);
    expect(glmWeightit(tr, relapse.map((v, i) => (i === 5 ? null : v)), { weightit: W, family: "binomial" }).n).toBe(n - 1);
    expect(() => lmWeightit(tr, y as number[], { weightit: W, naAction: "fail" })).toThrow("missing values in object");
    // (the propensity score side: weightit takes no missing covariate)
    expect(() => weightit(tr, { age: cov.age.map((v, i) => (i === 3 ? NaN : v)) })).toThrow(/missing/);
  });
  it("events coded 1/2 are read on all the units, before those with a missing value are left out", () => {
    const t = months.slice(), s = died.map((d) => d + 1);
    s.forEach((v, i) => { if (v === 2 && i > 20) t[i] = NaN; });
    const a = coxphWeightit(t, s, tr, { weightit: W }), b = coxphWeightit(t, died, tr, { weightit: W });
    expect(a).toEqual(b);
    expect(coxphWeightit(months, died.map((d) => (d ? "dead" : "alive")), tr, { weightit: W, levels: { status: ["alive", "dead"] } }).se).toEqual(coxphWeightit(months, died, tr, { weightit: W }).se);
    expect(glmWeightit(tr, relapse.map((d) => (d ? "yes" : "no")), { weightit: W, family: "binomial", levels: { y: ["no", "yes"] } }).se).toEqual(glmWeightit(tr, relapse, { weightit: W, family: "binomial" }).se);
    expect(() => glmWeightit(tr, relapse.map(String), { weightit: W, family: "binomial" })).toThrow(/levels\.y/);
  });
  it("weights that asympt is not available for are errors that name HC0, and HC0 works", () => {
    const changed = { ...W, weights: W.weights.map((v, i) => (i === 0 ? v * 1.01 : v)) };
    const probit = weightit(tr, cov, { link: "probit" });
    const byHand = { weights: W.weights, treat: tr, method: "glm", estimand: "ATE", link: "logit", converged: true } as unknown as WeightitResult;
    const separated = weightit([0, 0, 0, 0, 1, 1, 1, 1], { x: [1, 2, 3, 4, 5, 6, 7, 8] });
    for (const wt of [changed, probit, byHand]) {
      expect(() => lmWeightit(tr, pressure, { weightit: wt })).toThrow(/HC0/);
      expect(lmWeightit(tr, pressure, { weightit: wt, vcov: "HC0" }).se.every((v) => v > 0)).toBe(true);
    }
    expect(() => lmWeightit([0, 0, 0, 0, 1, 1, 1, 1], [3, 1, 4, 1, 5, 9, 2, 6], { weightit: separated })).toThrow(/HC0/);
    // a copy through JSON works
    expect(lmWeightit(tr, pressure, { weightit: JSON.parse(JSON.stringify(W)) })).toEqual(lmWeightit(tr, pressure, { weightit: W }));
  });
  it("arguments out of range", () => {
    expect(() => lmWeightit(tr.slice(1), pressure, { weightit: W })).toThrow(/one row per unit/);
    expect(() => lmWeightit(tr, pressure.slice(1), { weightit: W })).toThrow(/one row per unit/);
    expect(() => lmWeightit(tr, pressure, { weightit: W, vcov: "BS" as never })).toThrow(/"asympt" or "HC0"/);
    expect(() => lmWeightit(tr, pressure, { weightit: W, sWeights: [1] } as never)).toThrow(/sWeights/);
    expect(() => lmWeightit(tr, pressure, {} as never)).toThrow(/result of weightit/);
    expect(() => glmWeightit(tr, pressure, { weightit: W, family: "Gamma" as never })).toThrow(/family/);
    expect(() => coxphWeightit(months, died, tr, { weightit: W, ties: "exact" as never })).toThrow(/ties/);
    expect(() => lmWeightit(tr, pressure, { weightit: W, confLevel: 95 })).toThrow(/confLevel/);
    expect(() => lmWeightit(tr, pressure.map((v, i) => (i === 0 ? Infinity : v)), { weightit: W })).toThrow(/infinite/);
    expect(() => lmWeightit(tr, pressure, { weightit: { ...W, treat: tr.map((t) => t * 2.5) } })).toThrow(/binary/);
  });
  it("one group only, no event, an outcome that separates", () => {
    expect(() => lmWeightit(tr, pressure.map((v, i) => (tr[i] ? NaN : v)), { weightit: W })).toThrow(/control group only/);
    const none = coxphWeightit(months, died.map(() => 0), tr, { weightit: W });
    expect(none.nevent).toBe(0);
    expect(none.coefficients[0]).toBeNaN();
    expect(none.se[0]).toBeNaN();
    expect(none.warnings).toEqual(["No events were observed, so no coefficients could be estimated."]);
    const one = coxphWeightit(months, died.map((d, i) => (tr[i] ? 0 : d)), tr, { weightit: W });
    expect(one.warnings[0]).toMatch(/coefficient may be infinite/);
    const separated = glmWeightit(tr, relapse.map((d, i) => (tr[i] ? 0 : d)), { weightit: W, family: "binomial" });
    expect(separated.warnings[0]).toMatch(/may be separated/);
    expect(glmWeightit(tr, relapse.map((d, i) => (tr[i] ? 0 : d)), { weightit: W, family: "quasipoisson" }).warnings[0]).toMatch(/may be separated/);
    expect(glmWeightit(tr, relapse, { weightit: W, family: "binomial" }).warnings).toEqual([]);
  });
  it("a weight of 0 has no part in the outcome model", () => {
    // entropy balancing with a control far from the treated: its weight underflows to 0
    const t = [1, 1, 1, 0, 0, 0, 0, 0], x = [1, 0.5, 1.5, 0, 1, 2, 4, 1e4], y = [3, 5, 4, 2, 3, 1, 4, 77], time = [5, 3, 8, 6, 7, 2, 9, 4];
    const e = weightit(t, { x }, { method: "ebal", estimand: "ATT" }), kept = weightit(t.slice(0, 7), { x: x.slice(0, 7) }, { method: "ebal", estimand: "ATT" });
    expect(e.weights[7]).toBe(0);
    const a = lmWeightit(t, y, { weightit: e }), b = lmWeightit(t.slice(0, 7), y.slice(0, 7), { weightit: kept });
    expect(a.n).toBe(7);
    expect(worst(a.se, b.se)).toBeLessThan(1e-7);
    expect(worst(coxphWeightit(time, t.map(() => 1), t, { weightit: e }).se, coxphWeightit(time.slice(0, 7), t.slice(0, 7).map(() => 1), t.slice(0, 7), { weightit: kept }).se)).toBeLessThan(1e-7);
  });
});
