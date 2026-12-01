// 1.33.0: proj, modelTables and seContrast of aov fits with Error() strata against R (experiments/rest133-modeltables*.json,
// rest133-proj-alias.json, rest133-secontrast-strata*.json; the rules in src/models/aovStrataTables.ts, session 52).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { aov } from "../src/entries/tests.js";
import { modelTables, proj, seContrast, type ProjStrataResult } from "../src/entries/regression.js";
import type { AovStrataFit } from "../src/models/aovStrata.js";

const load = (name: string): Record<string, any> => {
  const s = readFileSync(new URL(`../experiments/${name}.json`, import.meta.url), "utf8");
  try { return JSON.parse(s); } catch { return JSON.parse(s.split("\n")[0]!); }
};
const MT = load("rest133-modeltables"), MT2 = load("rest133-modeltables2"), MT3 = load("rest133-modeltables3"), PA = load("rest133-proj-alias");
const S1 = load("rest133-secontrast-strata"), S2 = load("rest133-secontrast-strata2");
const npk = load("rest133-npk").npk as Record<string, (string | number)[]>;
const close = (a: number, b: number, tol = 1e-12): void => expect(Math.abs(a - b) / Math.max(1, Math.abs(b)), `${a} vs ${b}`).toBeLessThan(tol);
const isLevel = (col: (string | number)[], l: string): boolean[] => col.map((v) => String(v) === l);

describe("Error(block) on npk", () => {
  const f = aov("yield ~ N * P * K + Error(block)", npk) as AovStrataFit;
  it("proj: one table per stratum, R's columns and values", () => {
    const p = proj(f) as ProjStrataResult;
    expect(p.strata.map((s) => s.stratum)).toEqual(["(Intercept)", "block", "Within"]);
    for (const s of p.strata) {
      const r = PA.proj_E[s.stratum];
      expect(s.colNames).toEqual([r.colnames].flat());
      s.colNames.forEach((_, j) => s.values.forEach((row, i) => close(row[j]!, r.values[j * s.values.length + i], 1e-12)));
    }
    // the columns of all strata add up to y
    const y = npk.yield as number[];
    y.forEach((v, i) => close(p.strata.reduce((a, s) => a + s.values[i]!.reduce((b, c) => b + c, 0), 0), v, 1e-13));
    expect((proj(f, { onedf: true }) as ProjStrataResult).strata.map((s) => s.colNames)).toEqual(Object.values(PA.proj_E_onedf_cols).map((c) => [c].flat()));
  });
  it("modelTables: effects with the se of each term's stratum; means without se (R's warning)", () => {
    const m = modelTables(f, npk, { se: true });
    for (const [lab, t] of Object.entries(MT.npkE_effects_se.tables) as [string, any][]) m.tables[lab]!.values.forEach((v, i) => close(v, t.values[i]));
    for (const [lab, s] of Object.entries(MT.npkE_effects_se.se) as [string, any][]) close(m.se![lab]!, s.values);
    const mm = modelTables(f, npk, { type: "means", se: true });
    for (const [lab, t] of Object.entries(MT.npkE_means_se.tables) as [string, any][]) {
      if (lab === "Grand mean") close(mm.grandMean!, t.values);
      else mm.tables[lab]!.values.forEach((v, i) => close(v, t.values[i]));
    }
    expect(mm.se).toBeUndefined();
    expect(mm.warnings).toContain("SEs for type 'means' are not yet implemented");
  });
});

describe("Error(block / (N + K)): terms in their own strata", () => {
  const f = aov("yield ~ N + K + Error(block / (N + K))", npk) as AovStrataFit;
  it("the se of effects and se.contrast with each term's stratum", () => {
    const m = modelTables(f, npk, { se: true });
    close(m.se!.N!, MT.npkE2_effects_se.se.N.values);
    close(m.se!.K!, MT.npkE2_effects_se.se.K.values);
    close(seContrast(f, [isLevel(npk.N!, "0"), isLevel(npk.N!, "1")]) as number, MT2.E2_R);
    close(seContrast(f, [isLevel(npk.K!, "0"), isLevel(npk.K!, "1")]) as number, MT2.E2_R_K);
  });
});

describe("partly confounded designs: se.contrast in the last stratum with the contrast", () => {
  const Block = Array.from({ length: 32 }, (_, i) => String(Math.floor(i / 4) + 1));
  const A = "01010101010101010101010101010101".split("");
  const B = "00110011010110100011001100110011".split("");
  const C = "01101001001100110101101000111100".split("");
  const Yield = [101, 373, 398, 291, 312, 106, 265, 450, 106, 306, 324, 449, 272, 89, 407, 338, 87, 324, 279, 471, 323, 128, 423, 334, 131, 103, 445, 437, 324, 361, 302, 272];
  const pm = (v: string): number => (v === "0" ? -1 : 1);
  it("Yates: A (within only) and B:C (1/4 between blocks), and a pure block contrast added (ignored, as R)", () => {
    const f = aov("Yield ~ A + B * C + Error(Block)", { Block, A, B, C, Yield }) as AovStrataFit;
    const se = seContrast(f, A.map((a, i) => [pm(a) / 32, (pm(B[i]!) * pm(C[i]!)) / 32])) as number[];
    close(se[0]!, MT2.yates_R[0]);
    close(se[1]!, MT2.yates_R[1]);
    const blk = Block.map((b) => (Number(b) > 4 ? 1 : -1) / 32);
    for (const k of [0, 0.5, 1, 2, 4]) close((seContrast(f, A.map((_, i) => [(pm(B[i]!) * pm(C[i]!)) / 32 + k * blk[i]!])) as number[])[0]!, S1[`k${k}`].R);
    // B:C lives in two strata: R's error
    expect(() => modelTables(f, { Block, A, B, C, Yield })).toThrow("design is unbalanced so cannot proceed");
  });
  it("B:C with efficiency 3/4 between blocks: still the within stratum's sigma", () => {
    const d = { y: S2.y as number[], A: S2.A as string[], B: S2.B as string[], C: S2.C as string[], Block: S2.Block as string[] };
    const f = aov("y ~ A + B * C + Error(Block)", d) as AovStrataFit;
    const se = seContrast(f, d.A.map((a, i) => [pm(a) / 32, (pm(d.B[i]!) * pm(d.C[i]!)) / 32, pm(d.B[i]!) / 32])) as number[];
    close(se[0]!, S2.se.A.R);
    close(se[1]!, S2.se.BC.R);
    close(se[2]!, S2.se.B.R);
  });
  it("a 2^2 in 3 replicates of blocks of 2 (efficiency 2/3 within)", () => {
    const a = [0, 1, 0, 1], b = [0, 0, 1, 1];
    const blk = [1, 2, 2, 1, 3, 3, 4, 4, 5, 6, 5, 6].map(String);
    const d = {
      A: [...a, ...a, ...a].map(String), B: [...b, ...b, ...b].map(String), Blk: blk,
      y: [10, 14, 12, 19, 11, 15, 13, 18, 9, 16, 12, 20].map((v, i) => v + [0.5, -0.3, 0.2, 0.1, -0.4, 0.6, -0.2, 0.3, 0.2, -0.1, 0.4, -0.5][i]!),
    };
    const f = aov("y ~ A * B + Error(Blk)", d) as AovStrataFit;
    const xa = d.A.map((v) => pm(v)), xb = d.B.map((v) => pm(v));
    const se = seContrast(f, xa.map((v, i) => [v / 12, xb[i]! / 12, (v * xb[i]!) / 12])) as number[];
    se.forEach((v, i) => close(v, MT3.e3_R[i]));
  });
});
