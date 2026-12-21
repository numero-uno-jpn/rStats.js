// The examples of the analysis guide's eleventh chapter (docs/guide/11-splines-anova-free1way.md and its Japanese
// version, 1.33.0) against R (test/fixtures/guide11.json from oracle/guide11.R): every number the chapter shows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { aov, free1way, free1waySummary, free1wayConfint, lm, powerFree1wayTest, rfree1way, wilcoxTest } from "../src/entries/tests.js";
import { backSpline, interpSpline, ns, ppr, predictSpline } from "../src/entries/smoothing.js";
import { line, modelTables, replications, seContrast } from "../src/entries/regression.js";
import { medpolish } from "../src/entries/descriptive.js";
import { predict } from "../src/entries/tests.js";
import { setSeed } from "../src/entries/distributions.js";
import type { LmFormulaResult } from "../src/models/lm.js";
import type { AovStrataFit } from "../src/models/aovStrata.js";

const r = JSON.parse(readFileSync(new URL("./fixtures/guide11.json", import.meta.url), "utf8")) as Record<string, any>;
const flat = (m: unknown): number[] => ([] as unknown[]).concat(m as unknown[]).flat(3).map(Number);
const close = (a: readonly number[], b: unknown, tol: number): void => {
  const e = flat(b);
  expect(a.length).toBe(e.length);
  a.forEach((v, i) => expect(Math.abs(v - e[i]!) / Math.max(1e-12, Math.abs(e[i]!)), `[${i}] ${v} vs ${e[i]}`).toBeLessThan(tol));
};

describe("analysis guide 11: splines, ANOVA tables, free1way and resistant methods", () => {
  it("1. splines (women)", () => {
    const fit = lm("weight ~ ns(height, df = 3)", r.women);
    close(fit.coefficients, r.nsfit.coef, 1e-10);
    close([fit.sigma], [r.nsfit.sigma], 1e-10);
    close(predict(fit, { height: [60.5, 75] }).fit, r.nsfit.pred, 1e-10);
    close(ns(r.women.height, { df: 3 }).knots, r.nsknots, 1e-14);
    const isp = interpSpline(r.women.height, r.women.weight);
    close(predictSpline(isp, [60.5, 66.25]).y, r.isp, 1e-12);
    close(predictSpline(backSpline(isp), [120, 150]).y, r.bsp, 1e-12);
  });
  it("2. ANOVA tables (npk)", () => {
    const f = aov("yield ~ block + N * P * K", r.npk) as LmFormulaResult;
    const mt = modelTables(f, r.npk, { type: "means", se: true });
    close(mt.tables.N!.values, r.means.N, 1e-12);
    close(mt.tables["N:P"]!.values, r.means.NP, 1e-12);
    close([mt.se!.N!, mt.se!["N:P"]!], [r.means.seN, r.means.seNP], 1e-12);
    const isN = (v: string) => r.npk.N.map((x: string) => x === v);
    close([seContrast(f, [isN("0"), isN("1")]) as number], [r.secN], 1e-12);
    const fe = aov("yield ~ N * P * K + Error(block)", r.npk) as AovStrataFit;
    const me = modelTables(fe, r.npk, { se: true });
    close(me.tables.N!.values, r.strata.effN, 1e-12);
    close([me.se!.N!, me.se!["N:P:K"]!], [r.strata.seN, r.strata.seNPK], 1e-12);
    const rep = replications("~ block + N + P + K", r.npk);
    close(["block", "N", "P", "K"].map((t) => rep.replications![t]!), r.replications, 1e-15);
  });
  it("3. free1way: a Wilcoxon test as a model, data and power", () => {
    setSeed(29);
    const x = rfree1way(15, { delta: Math.log(3), allocRatio: 2 });
    close(x.y as number[], r.rf.y, 1e-14);
    const g = x.groups.map((v) => (v === "Control" ? 1 : 2));
    const fw = free1way(x.y as number[], g);
    close(fw.coefficients, r.fw.coef, 1e-6);
    close([free1waySummary(fw, { test: "Permutation" }).test!.pValue], [r.fw.perm], 1e-8);
    close([wilcoxTest(x.y.slice(0, 15) as number[], x.y.slice(15) as number[], { exact: false, correct: false }).pValue], [r.fw.wilcox], 1e-8);
    close(free1wayConfint(fw, { test: "Wald" })[0]!, r.fw.wald, 1e-5);
    // (R's power is a simulation: 5.7e-4 observed)
    close([powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2 }).power], [r.power], 1e-3);
    expect(powerFree1wayTest(null, { delta: Math.log(3), power: 0.8 }).n).toBe(r.powerN);
  });
  it("4. resistant methods: medpolish (deaths) and line (cars)", () => {
    const mp = medpolish([[14, 15, 14], [7, 4, 7], [8, 2, 10], [15, 9, 10], [0, 2, 0]]);
    close([mp.overall], [r.medpolish.overall], 1e-15);
    close(mp.row, r.medpolish.row, 1e-14);
    close(mp.col.map((v) => v + 0), r.medpolish.col, 1e-14);
    close(line(r.cars.speed, r.cars.dist).coefficients, r.line, 1e-12);
    close(lm("dist ~ speed", r.cars).coefficients, r.lm, 1e-12);
  });
  it("5. ppr on a surface of two ridge functions (R's fit matched to about 1 %)", () => {
    const xx = Array.from({ length: 80 }, (_, i) => [Math.sin(i + 1), Math.cos(1.7 * (i + 1))]);
    const yy = xx.map(([a, b]) => (a! + b!) ** 2 + 0.5 * Math.sin(3 * (a! - b!)));
    const f = ppr(xx, yy, { nterms: 2, maxTerms: 3 });
    close([f.yb, f.ys], [r.ppr.yb, r.ppr.ys], 1e-12);
    // (SMART's fit depends on the order of its steps: 1.2e-2 observed)
    close([f.gof], [r.ppr.gof], 0.03);
    // the directions up to sign and order: (1, 1) / sqrt 2 and (1, -1) / sqrt 2
    const dirs = [0, 1].map((k) => [f.alpha[0]![k]!, f.alpha[1]![k]!]).map(([a, b]) => Math.abs(a! * b!) / (a! * a! + b! * b!));
    dirs.forEach((v) => expect(Math.abs(v - 0.5)).toBeLessThan(0.01));
  });
});
