// 1.33.0: proj, modelTables, seContrast, replications, alias, dummyCoef against R (experiments/rest133-modeltables.json,
// rest133-proj-alias.json, rest133-log.md 1-2; Decisions 1-5).
import { describe, expect, it } from "vitest";
import { alias, dummyCoef, modelTables, proj, replications, seContrast } from "../src/models/aovTables.js";
import { lm, type LmFormulaResult } from "../src/models/lm.js";
import { aov } from "../src/htest/aov.js";
import type { ContrastName } from "../src/models/modelMatrix.js";
import { experimentR } from "./helpers/experimentFixture.js";

const load = (f: string): any => experimentR(f);
const MT = load("rest133-modeltables"), PA = load("rest133-proj-alias"), NPK = load("rest133-npk").npk;
const close = (a: number[], b0: unknown, tol = 1e-12, what = ""): void => {
  const b = [b0].flat() as number[];
  expect(a.length, what).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - b[i]!), `${what}[${i}] ${v} vs ${b[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b[i]!))));
};
const helmert: Record<string, ContrastName> = { block: "contr.helmert", N: "contr.helmert", P: "contr.helmert", K: "contr.helmert" };
const npk = NPK as Record<string, (string | number)[]>;
const fit = aov("yield ~ block + N * P * K", npk, { contrasts: helmert }) as LmFormulaResult;
const without = (rows: number[]): Record<string, (string | number)[]> => Object.fromEntries(Object.entries(npk).map(([k, v]) => [k, v.filter((_, i) => !rows.includes(i))]));
const colMajor = (rows: number[][]): number[] => rows[0]!.flatMap((_, j) => rows.map((r) => r[j]!));

describe("proj", () => {
  it("terms and onedf, coding-free, weights", () => {
    const p = proj(fit);
    expect(p.colNames).toEqual(PA.proj_aov.value.dimnames[1]);
    close(colMajor(p.values), PA.proj_aov.value.values, 1e-12, "proj");
    expect(proj(fit, { onedf: true }).colNames).toEqual(PA.proj_aov_onedf_cols);
    const pT = proj(aov("yield ~ block + N * P * K", npk) as LmFormulaResult);
    close(colMajor(pT.values), PA.proj_aov.value.values, 1e-11, "treatment");
    const wts = Array.from({ length: 24 }, (_, i) => [1, 2, 3, 0.5][i % 4]!);
    const fw = aov("yield ~ block + N + P", npk, { contrasts: helmert, weights: wts }) as LmFormulaResult;
    close(colMajor(proj(fw).values), PA.proj_w_values, 1e-11, "weighted");
    close(colMajor(proj(fw, { unweightedScale: true }).values), PA.proj_wu_values, 1e-11, "unweighted scale");
    const w0 = [...wts]; w0[1] = 0; w0[8] = 0;
    const p0 = proj(aov("yield ~ block + N + P", npk, { contrasts: helmert, weights: w0 }) as LmFormulaResult);
    expect(p0.values[1]!.every((v) => v === 0)).toBe(true);
  });
});

describe("modelTables", () => {
  const tab = (r: ReturnType<typeof modelTables>, e: any, what: string): void => {
    for (const [lab, t] of Object.entries(r.tables)) close(t.values, e.tables[lab].values, 1e-12, `${what} ${lab}`);
  };
  it("balanced: effects, means, se", () => {
    tab(modelTables(fit, npk), MT.npk_effects, "effects");
    const m = modelTables(fit, npk, { type: "means", se: true });
    tab(m, MT.npk_means_se, "means");
    expect(m.grandMean).toBeCloseTo(54.875, 12);
    const e = modelTables(fit, npk, { se: true });
    // (the standard errors as R prints them in model.tables, rounded to 3 decimals)
    expect(e.se!.N).toBeCloseTo(1.134, 3);
    expect(e.se!.block).toBeCloseTo(1.965, 3);
    expect(m.se!.N).toBeCloseTo(1.604, 3);
    expect(e.n).toEqual({ block: 4, N: 12, P: 12, K: 12, "N:P": 6, "N:K": 6, "P:K": 6 });
    expect(() => modelTables(fit, npk, { cterms: ["Z"] })).toThrow("'cterms' argument must match terms in model object");
  });
  it("unbalanced (cell means of projections), one-way, covariate, weights (Decisions 1-3)", () => {
    const d2 = without([2, 9, 16]);
    const fu = aov("yield ~ block + N * P * K", d2, { contrasts: helmert }) as LmFormulaResult;
    tab(modelTables(fu, d2), MT.unb_effects, "unb effects");
    tab(modelTables(fu, d2, { type: "means" }), MT.unb_means, "unb means");
    const s = modelTables(fu, d2, { se: true });
    expect(s.se).toBeUndefined();
    expect(s.warnings).toEqual(["Design is unbalanced - use se.contrast() for se's"]);
    const d1 = { y: [5.1, 4.8, 5.5, 5.0, 6.2, 6.8, 6.1, 7.0, 6.5, 6.6, 4.1, 3.9, 4.4], g: [..."aaaabbbbbbccc"] };
    tab(modelTables(aov("y ~ g", d1) as LmFormulaResult, d1), MT.oneway_effects_se, "oneway");
    const xs = [0.3, -0.2, 0.1, 0.4, -0.5, 0.2, 0.0, -0.1, 0.3, 0.2, -0.3, 0.1, 0].map((v, i) => i + 1 + v);
    const dc = { ...d1, x: xs };
    const c = modelTables(aov("y ~ g + x", dc) as LmFormulaResult, dc);
    expect(c.warnings).toEqual(["non-factors ignored: x"]);
    close(c.tables.g!.values, MT.cov_effects.tables.g.values, 1e-12, "cov");
    expect(() => modelTables(aov("y ~ g", d1, { weights: d1.y.map((_, i) => (i % 2) + 1) }) as LmFormulaResult, d1)).toThrow("weighted aov is not supported");
  });
});

describe("seContrast", () => {
  it("groups and columns; Kirk's three contrasts", () => {
    const f1 = aov("yield ~ block + N + K", npk, { contrasts: helmert }) as LmFormulaResult;
    const N0 = npk.N!.map((v) => v === "0"), N1 = npk.N!.map((v) => v === "1"), K1 = npk.K!.map((v) => v === "1");
    expect(seContrast(f1, [N0, N1])).toBeCloseTo(MT.sc_list.value, 12);
    expect(seContrast(f1, [N0, N1], { coef: [0.5, -0.5] })).toBeCloseTo(MT.sc_list_coef.value, 12);
    expect(seContrast(f1, [N0, N1, K1], { coef: [1, 1, -2] })).toBeCloseTo(MT.sc_three.value, 12);
    expect(seContrast(f1, npk.N!.map((v) => [v === "0" ? -1 / 12 : 1 / 12]))).toEqual([expect.closeTo(MT.sc_matrix.value, 12)]);
    expect(() => seContrast(f1, [N0, N1], { coef: [1, 1] })).toThrow("'coef' must define a contrast, i.e., sum to 0");
    const score = [12, 8, 10, 6, 8, 4, 10, 12, 8, 6, 10, 14, 9, 7, 9, 5, 11, 12, 7, 13, 9, 9, 5, 11, 8, 7, 3, 8, 12, 10, 13, 14, 19, 9, 16, 14];
    const A = score.map((_, i) => (i < 18 ? "a1" : "a2")), B = score.map((_, i) => ["b1", "b2", "b3"][Math.floor((i % 18) / 6)]!);
    const fk = aov("score ~ A * B", { score, A, B }) as LmFormulaResult;
    const sA = A.map((a) => (a === "a1" ? 1 : -1));
    const c3 = B.map((b, i) => [[1, 1, 0], [-1, 0, 1], [0, -1, -1]][["b1", "b2", "b3"].indexOf(b)]!.map((v) => v * sA[i]!));
    close(seContrast(fk, c3) as number[], MT.kirk_se3.value, 1e-12, "kirk");
  });
});

describe("replications, alias, dummyCoef", () => {
  it("replications", () => {
    const r = replications("yield ~ block + N + P + K", npk);
    expect(r.replications).toEqual({ block: 4, N: 12, P: 12, K: 12 });
    const u = replications("yield ~ block + N + P + K", without([2, 9, 16]));
    expect(u.balanced).toBe(false);
    expect(u.tables.block!.values).toEqual(PA.rep_unb.value.block.values);
    const g = { y: [1, 2, 3, 4, 5, 6, 7], a: ["x", "x", "y", "y", "y", "z", "z"] };
    const w = replications("y ~ a + y", g);
    expect(w.warnings).toEqual(["non-factors ignored: y"]);
  });
  it("alias: Complete under Helmert and treatment, Partial", () => {
    const a = alias(fit, { partial: true });
    expect(a.complete!.rowNames).toEqual(["N1:P1:K1"]);
    expect(a.complete!.colNames).toEqual(PA.alias_npk.value.Complete.dimnames[1]);
    close(a.complete!.values[0]!, PA.alias_npk.value.Complete.values, 1e-12, "helmert");
    expect(a.partial).toBeUndefined();
    const t = alias(aov("yield ~ block + N * P * K", npk) as LmFormulaResult, { partial: true });
    close(t.complete!.values[0]!, PA.alias_npk_treatment.value.Complete.values, 1e-12, "treatment");
    close(colMajor(t.partial!.values), PA.alias_npk_treatment.value.Partial.values, 1e-12, "partial");
    const d = { y: [1, 3, 2, 5, 4, 7, 6, 9], x1: [1, 2, 3, 4, 5, 6, 7, 8], x2: [2, 4, 6, 8, 10, 12, 14, 16], x3: [1, 0, 1, 0, 1, 1, 0, 0] };
    const c = alias(lm("y ~ x1 + x2 + x3", d), { partial: true });
    close(c.complete!.values[0]!, PA.alias_collinear.value.Complete.values, 1e-12, "collinear");
    close(colMajor(c.partial!.values), PA.alias_collinear.value.Partial.values, 1e-12, "collinear partial");
    expect(alias(lm("y ~ x1 + x3", d)).complete).toBeUndefined();
  });
  it("dummyCoef", () => {
    const dcv = dummyCoef(fit, npk, { contrasts: helmert });
    for (const k of ["(Intercept)", "block", "N", "N:P"]) close(dcv[k]!.values, PA.dc_npk.value[k].values, 1e-12, k);
    expect(dcv["N:P"]!.names).toEqual(["0:0", "1:0", "0:1", "1:1"]);
    const dt = dummyCoef(aov("yield ~ block + N * P * K", npk) as LmFormulaResult, npk);
    for (const k of ["(Intercept)", "block", "N", "N:P"]) close(dt[k]!.values, PA.dc_npk_treatment.value[k].values, 1e-11, `t ${k}`);
    const x = Array.from({ length: 24 }, (_, i) => i + 1 + ((i + 1) % 3));
    const dx = { ...npk, x };
    const cv = dummyCoef(lm("yield ~ N + x", dx, { contrasts: { N: "contr.helmert" } }), dx, { contrasts: { N: "contr.helmert" } });
    close(cv.x!.values, PA.dc_lm_cov.value.x.values, 1e-12, "cov");
    const ci = dummyCoef(lm("yield ~ N * x", dx, { contrasts: { N: "contr.helmert" } }), dx, { contrasts: { N: "contr.helmert" } });
    close(ci["N:x"]!.values, PA.dc_lm_covint.value["N:x"].values, 1e-12, "covint");
    const pl = dummyCoef(lm("yield ~ poly(x, 2)", dx), dx);
    close(pl["poly(x, 2)"]!.values, [PA.dc_lm_poly.value["poly(x, 2)1"].values, PA.dc_lm_poly.value["poly(x, 2)2"].values], 1e-12, "poly (Decisions 5)");
    const ni = dummyCoef(lm("yield ~ N - 1", npk), npk);
    close(ni.N!.values, PA.dc_lm_nointercept.value.N.values, 1e-12, "no intercept");
  });
});
