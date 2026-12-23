// 1.28.0 against R 4.6.2's PMCMRplus 1.9.12, irr 0.85, DescTools 0.99.60 and pROC 1.19.1: Conover's and Nemenyi's
// rank comparisons, Scheffé's test, Williams's and Shirley-Williams's trend tests, Kendall's W, DescTools's Scheffé
// intervals, pROC's partial-AUC intervals and tests, var, cov and power.roc.test (test/fixtures/tests128.json from
// oracle/tests128.R; the behaviour in experiments/tests128-log.md and oracle/tests128-behaviour.md).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  frdAllPairsConoverTest, frdAllPairsNemenyiTest, frdManyOneNemenyiTest, kwAllPairsConoverTest, kwAllPairsNemenyiTest,
  ciAuc, covRoc, kendallW, kwManyOneConoverTest, powerRocTest, roc, rocTest, scheffePostHoc, scheffeTest, shirleyWilliamsTest,
  varRoc, williamsTest,
} from "../src/entries/tests.js";
import { upwardTest } from "./helpers/shirleyUpward.js";
import { pRocCov, pRocVar } from "./helpers/procObuchowski.js";
import { pnorm, qnorm, setSeed } from "../src/entries/distributions.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/tests128.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NaN" ? NaN : Number(v));
const arr = (v: unknown): number[] => ([] as unknown[]).concat(v as unknown[]).flat(3).map(num);
/** max |a - b| / max(floor, |b|), NaN pairs and equal infinities equal */
function rel(a: number | readonly number[] | readonly (readonly number[])[], b: unknown, floor = 1e-300): number {
  const x = ([] as unknown[]).concat(a as unknown[]).flat(3) as number[], y = arr(b);
  expect(x.length).toBe(y.length);
  return Math.max(0, ...x.map((v, i) => {
    const w = y[i]!;
    if (Number.isNaN(v) && Number.isNaN(w)) return 0;
    if (v === w) return 0;
    return Math.abs(v - w) / Math.max(floor, Math.abs(w));
  }));
}
/** the lower triangle of an R matrix as rows (R's NA above the diagonal is NaN here) */
const tri = (m: any): number[][] => ((m.v ?? m) as unknown[][]).map((r) => ([] as unknown[]).concat(r).map(num));


// Obuchowski and McClish's binormal variances written out for the checks: equation 4 leaves out the A-B covariance
// term (term = false reproduces R's values from R's own binormal coefficients, the reading of experiments 9 to 11, and
// rStats.js's from 1.44.7); term = true is the delta method's full variance (1.28.0 to 1.44.6, Choice 16, withdrawn)
const qn = (p: number): number => qnorm(p);
const binFg = (A: number, B: number, t1 = 0, t2 = 1): { f: number; g: number } => {
  const s2 = 1 + B * B, s = Math.sqrt(s2), e1 = Math.exp(-A * A / (2 * s2));
  const u = (t: number): number => (t <= 0 ? -Infinity : t >= 1 ? Infinity : s * qn(t) + A * B / s);
  const ex = (v: number): number => (Number.isFinite(v) ? Math.exp(-v * v / 2) : 0);
  const e3 = pnorm(u(t2)) - pnorm(u(t1)), e4 = ex(u(t2)) - ex(u(t1));
  return { f: e1 / Math.sqrt(2 * Math.PI * s2) * e3, g: e1 / (2 * Math.PI * s2) * -e4 - A * B * e1 / Math.sqrt(2 * Math.PI * s2 ** 3) * e3 };
};
const Vref = (A: number, B: number, R: number, fg: { f: number; g: number }, term: boolean): number =>
  fg.f ** 2 * (1 + B * B / R + A * A / 2) + fg.g ** 2 * B * B * (1 + R) / (2 * R) + (term ? fg.f * fg.g * A * B : 0);
const Cref = (A1: number, B1: number, A2: number, B2: number, rn: number, ra: number, R: number, f1: { f: number; g: number }, f2: { f: number; g: number }): number =>
  f1.f * f2.f * (ra + rn * B1 * B2 / R + ra * ra * A1 * A2 / 2) + f1.g * f2.g * B1 * B2 * (ra * ra + rn * rn / R) / 2 + f1.f * f2.g * ra * ra * A1 * B2 / 2 + f2.f * f1.g * ra * ra * A2 * B1 / 2;
/** the power of a list (Obuchowski and McClish 1997) with or without the term, two-sided at 0.05 */
function listPower(p: { A1: number; B1: number; A2: number; B2: number; rn: number; ra: number; delta: number; FPR11?: number; FPR12?: number; FPR21?: number; FPR22?: number }, nctrl: number, ncase: number, term: boolean, oneSided = false): number {
  const R = nctrl / ncase, f1 = binFg(p.A1, p.B1, p.FPR12 ?? 0, p.FPR11 ?? 1), f2 = binFg(p.A2, p.B2, p.FPR22 ?? 0, p.FPR21 ?? 1);
  const V1 = Vref(p.A1, p.B1, R, f1, term), V2 = Vref(p.A2, p.B2, R, f2, term), C = Cref(p.A1, p.B1, p.A2, p.B2, p.rn, p.ra, R, f1, f2);
  const z = qnorm(oneSided ? 0.95 : 0.975);
  return pnorm((Math.sqrt(ncase) * Math.abs(p.delta) - z * Math.sqrt(2 * V1 - 2 * C)) / Math.sqrt(V1 + V2 - 2 * C));
}

const M1 = fx.mc1, M2 = fx.mc2;
const oneWay: Record<string, { x: number[]; g: string[] }> = { x1: { x: M1.x1, g: M1.g1 }, ins: M1.ins, pg: M1.pg };

describe("Conover and Nemenyi after Kruskal-Wallis (experiment 1)", () => {
  it("kwAllPairsConoverTest: single-step and p.adjust methods", () => {
    for (const [nm, d] of Object.entries(oneWay)) for (const adj of ["single-step", "none", "holm", "bonferroni", "BH"]) {
      const r = M1[`kwCon_${nm}_${adj}`];
      const f = kwAllPairsConoverTest(d.x, d.g, { pAdjustMethod: adj });
      expect(rel(f.statistic, tri(r.statistic), 1), `${nm} ${adj} statistic`).toBeLessThan(1e-13);
      // R's ptukey loses the far tail (0 for 5.6e-13): absolute 1e-10 there
      expect(rel(f.pValue, tri(r["p.value"]), adj === "single-step" ? 1e-4 : 1), `${nm} ${adj} p`).toBeLessThan(adj === "single-step" ? 2e-6 : 1e-12);
      expect(f.rowNames).toEqual(r.statistic.rn);
      expect(f.colNames).toEqual(r.statistic.cn);
      expect(f.dist).toBe(r.dist.v);
      expect(rel(f.parameter!, r.parameter.v)).toBe(0);
      expect(f.method).toBe(r.method.v);
    }
    expect(kwAllPairsConoverTest(M1.ins.x, M1.ins.g).warnings).toEqual(["Ties are present. Quantiles were corrected for ties."]);
    expect(kwAllPairsConoverTest(M1.x1, M1.g1).warnings).toEqual([]);
  });
  it("kwManyOneConoverTest: the alternatives, single-step exact (R's pmvt within its error)", () => {
    for (const [nm, d] of Object.entries(oneWay)) for (const adj of ["single-step", "none", "holm", "bonferroni", "BH"]) for (const alt of ["two.sided", "greater", "less"] as const) {
      const r = M1[`kwMOCon_${nm}_${adj}_${alt}`];
      const f = kwManyOneConoverTest(d.x, d.g, { pAdjustMethod: adj, alternative: alt });
      expect(rel(f.statistic, tri(r.statistic), 1), `${nm} ${adj} ${alt}`).toBeLessThan(1e-13);
      if (adj === "single-step") {
        // three groups: R's two-dimensional pmvt is exact; otherwise R's randomised error (about 1e-5 absolute)
        const ap = arr(tri(r["p.value"])), fp = f.pValue.flat();
        const tol = d.g.length === 30 ? 1e-12 : 2e-4;
        for (let i = 0; i < ap.length; i++) expect(Math.abs(fp[i]! - ap[i]!), `${nm} ${alt} ${i}`).toBeLessThan(tol * Math.max(ap[i]!, d.g.length === 30 ? 1 : 1e-3));
      } else expect(rel(f.pValue, tri(r["p.value"]), 1), `${nm} ${adj} ${alt} p`).toBeLessThan(1e-12);
      expect(f.alternative).toBe(alt);
      expect(f.colNames).toEqual([r.statistic.cn].flat());
    }
  }, 300_000);
  it("kwAllPairsNemenyiTest: Tukey and Chisquare, ties", () => {
    for (const [nm, d] of Object.entries(oneWay)) for (const di of ["Tukey", "Chisquare"] as const) {
      const r = M1[`kwNem_${nm}_${di}`];
      const f = kwAllPairsNemenyiTest(d.x, d.g, { dist: di });
      expect(rel(f.statistic, tri(r.statistic), 1), `${nm} ${di}`).toBeLessThan(1e-13);
      expect(rel(f.pValue, tri(r["p.value"]), di === "Tukey" ? 1e-4 : 1), `${nm} ${di} p`).toBeLessThan(di === "Tukey" ? 2e-6 : 1e-12);
      expect(f.method).toBe(r.method.v);
      expect(f.warnings).toEqual(r.warnings === undefined ? [] : [r.warnings].flat());
    }
  });
});

describe("Conover and Nemenyi after Friedman (experiments 1 and 6)", () => {
  const y: number[][] = M1.y;
  it("frdAllPairsConoverTest: Sachs's diuretics", () => {
    for (const adj of ["single-step", "none", "holm", "bonferroni"]) {
      const r = M1[`frdCon_y_${adj}`];
      const f = frdAllPairsConoverTest(y, { pAdjustMethod: adj });
      expect(rel(f.statistic, tri(r.statistic), 1), adj).toBeLessThan(1e-13);
      expect(rel(f.pValue, tri(r["p.value"]), adj === "single-step" ? 1e-6 : 1), `${adj} p`).toBeLessThan(adj === "single-step" ? 5e-2 : 1e-12);
      expect(rel(f.parameter!, r.parameter.v)).toBe(0);
    }
  });
  it("frdAllPairsNemenyiTest, long data in another order", () => {
    const f = frdAllPairsNemenyiTest(y);
    expect(rel(f.statistic, tri(M1.frdNem_y.statistic), 1)).toBeLessThan(1e-13);
    // (R's ptukey for six means: 7e-11 relative at 0.0016)
    expect(rel(f.pValue, tri(M1.frdNem_y["p.value"]), 1)).toBeLessThan(1e-9);
    const x = y[0]!.map((_, j) => y.map((row) => row[j]!)).flat();
    const g = y[0]!.map((_, j) => y.map(() => "ABCDEF"[j]!)).flat();
    const b = y[0]!.map(() => y.map((_, i) => String(i + 1))).flat();
    const o = x.map((_, i) => i).sort((i, j) => x[i]! - x[j]!);
    const fl = frdAllPairsNemenyiTest(o.map((i) => x[i]!), o.map((i) => g[i]!), o.map((i) => b[i]!));
    expect(fl.pValue).toEqual(f.pValue);
    expect(fl.rowNames).toEqual(["B", "C", "D", "E", "F"]);
    const fc = frdAllPairsConoverTest(o.map((i) => x[i]!), o.map((i) => g[i]!), o.map((i) => b[i]!));
    expect(rel(fc.statistic, tri(M1.frdConLong.statistic), 1)).toBeLessThan(1e-13);
  });
  it("frdManyOneNemenyiTest: exact; R's pmvnorm within 1e-3 absolute (exact for three groups)", () => {
    for (const alt of ["two.sided", "greater", "less"] as const) {
      const r = M1[`frdMONem_y_${alt}`];
      const f = frdManyOneNemenyiTest(y, { alternative: alt });
      expect(rel(f.statistic, tri(r.statistic), 1)).toBeLessThan(1e-13);
      const ap = arr(tri(r["p.value"]));
      f.pValue.flat().forEach((p, i) => expect(Math.abs(p - ap[i]!)).toBeLessThan(1e-3));
      const r3 = M2[`frdMO_k3_${alt}`];
      const f3 = frdManyOneNemenyiTest(M2.y3, { alternative: alt });
      expect(rel(f3.statistic, tri(r3.statistic), 1)).toBeLessThan(1e-13);
      expect(rel(f3.pValue, tri(r3.p), 1e-300), alt).toBeLessThan(1e-9);
    }
  });
  it("three groups, ties within blocks, two groups, perfect and constant blocks (experiment 6)", () => {
    expect(rel(frdAllPairsNemenyiTest(M2.y3).pValue, tri(M2.frdNem_k3.p), 1)).toBeLessThan(1e-12);
    expect(rel(frdAllPairsConoverTest(M2.y3).statistic, tri(M2.frdCon_k3.statistic), 1)).toBeLessThan(1e-13);
    expect(rel(frdAllPairsConoverTest(M2.y3, { pAdjustMethod: "hommel" }).pValue, tri(M2.frdCon_k3h.p), 1)).toBeLessThan(1e-12);
    expect(rel(frdAllPairsNemenyiTest(M2.yt).pValue, tri(M2.frdNem_ties.p), 1)).toBeLessThan(1e-9);
    expect(rel(frdAllPairsConoverTest(M2.yt, { pAdjustMethod: "none" }).pValue, tri(M2.frdCon_ties.p), 1)).toBeLessThan(1e-12);
    expect(rel(frdManyOneNemenyiTest(M2.yt).statistic, tri(M2.frdMO_ties.statistic), 1)).toBeLessThan(1e-13);
    const y2 = (M2.y3 as number[][]).map((r) => r.slice(0, 2));
    expect(rel(frdAllPairsNemenyiTest(y2).pValue, tri(M2.frdNem_k2.p), 1)).toBeLessThan(1e-12);
    expect(frdAllPairsConoverTest(y2).statistic).toEqual([[-Infinity]]);
    expect(frdAllPairsConoverTest(y2).pValue).toEqual([[0]]);
    // R stops ("'sigma' not specified"): the single comparison's normal p-value here
    expect(rel(frdManyOneNemenyiTest(y2).pValue, tri(M2.frdNem_k2.p), 1)).toBeLessThan(1e-12);
    const yc = [[1, 2, 3], [1, 2, 3], [1, 2, 3]];
    expect(frdAllPairsConoverTest(yc).statistic.flat().filter((v) => !Number.isNaN(v))).toEqual([-Infinity, -Infinity, -Infinity]);
    expect(rel(frdAllPairsNemenyiTest(yc).pValue, tri(M2.frdNem_perfect.p), 1)).toBeLessThan(1e-12);
    const k0 = [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]];
    expect(frdAllPairsConoverTest(k0).statistic.flat().every(Number.isNaN)).toBe(true);
    expect(frdAllPairsNemenyiTest(k0).pValue.flat().filter((v) => !Number.isNaN(v))).toEqual([1, 1, 1]);
    expect(() => frdAllPairsNemenyiTest([[1, NaN, 2], [2, 3, 4]])).toThrow(/missing values/);
  });
});

describe("the one-way edges (experiment 6)", () => {
  const x3: number[] = M2.x3;
  const g3 = ["a", "a", "a", "b", "b", "b", "b", "c", "c", "c"];
  it("two groups, a group of one, missing and infinite values, ties, constant data", () => {
    const cases: [string, number[], string[]][] = [
      ["k2", [1.1, 2.3, 0.7, 3.1, 4.2, 2.8, 3.9], ["a", "a", "a", "b", "b", "b", "b"]], ["k3", x3, g3],
      ["k3z", x3, ["z", "z", "z", "b", "b", "b", "b", "c", "c", "c"]], ["one", [...x3, 9], [...g3, "d"]],
      ["na", [...x3.slice(0, 4), NaN, ...x3.slice(5)], g3], ["inf", [...x3.slice(0, 9), Infinity], g3],
      ["ties", [1, 2, 2, 3, 3, 3, 4, 4, 5, 5], g3],
    ];
    for (const [nm, x, g] of cases) {
      // (R's ptukey with 7 df: 3e-7 absolute)
      expect(rel(kwAllPairsConoverTest(x, g).pValue, tri(M2[`kwCon_${nm}`].p), 1), `kwCon ${nm}`).toBeLessThan(1e-6);
      expect(rel(kwAllPairsNemenyiTest(x, g).pValue, tri(M2[`kwNem_${nm}`].p), 1), `kwNem ${nm}`).toBeLessThan(1e-7);
      if (nm !== "k2") expect(rel(kwManyOneConoverTest(x, g).statistic, tri(M2[`kwMOCon_${nm}`].statistic), 1), `kwMOCon ${nm}`).toBeLessThan(1e-13);
    }
    // R stops ("subscript out of bounds") with two groups: the single comparison's t test here
    const k2 = kwManyOneConoverTest(cases[0]![1], cases[0]![2]);
    const c2 = kwAllPairsConoverTest(cases[0]![1], cases[0]![2], { pAdjustMethod: "none" });
    expect(k2.statistic[0]![0]).toBeCloseTo(c2.statistic[0]![0]!, 14);
    expect(k2.pValue[0]![0]).toBeCloseTo(c2.pValue[0]![0]!, 12);
    // constant data: NaN; constant within groups: infinite statistics (R: 1.4e8 from rounding) with p 0
    expect(kwAllPairsConoverTest(new Array(10).fill(2), g3).statistic.flat().every(Number.isNaN)).toBe(true);
    const cg = kwAllPairsConoverTest([1, 1, 1, 2, 2, 2, 2, 3, 3, 3], g3);
    expect(cg.statistic.flat().filter((v) => !Number.isNaN(v))).toEqual([Infinity, Infinity, Infinity]);
    expect(cg.pValue.flat().filter((v) => !Number.isNaN(v))).toEqual([0, 0, 0]);
    expect(kwManyOneConoverTest([1, 1, 1, 2, 2, 2, 2, 3, 3, 3], g3).pValue.flat()).toEqual([0, 0]);
    expect(rel(kwAllPairsNemenyiTest(new Array(10).fill(2), g3).pValue, tri(M2.kwNem_const.p), 1)).toBe(0);
    expect(() => kwAllPairsConoverTest([1, 2, 3], ["a", "a", "a"])).toThrow();
    expect(rel(kwAllPairsConoverTest(x3, g3, { pAdjustMethod: "bonferroni" }).pValue, tri(M2.kwCon_k3bonf.p), 1)).toBeLessThan(1e-12);
    expect(rel(kwManyOneConoverTest(x3, g3, { pAdjustMethod: "bonferroni" }).pValue, tri(M2.kwMOCon_k3bonf.p), 1)).toBeLessThan(1e-12);
    for (const alt of ["less", "greater"] as const) {
      expect(rel(kwManyOneConoverTest(x3, g3, { alternative: alt }).pValue, tri(M2[`kwMOCon_k3_${alt}`].p), 1e-300), alt).toBeLessThan(1e-11);
    }
  });
});

describe("Scheffé (experiments 1, 5 and 6)", () => {
  it("scheffeTest: three data sets and the edges", () => {
    for (const [nm, d] of Object.entries(oneWay)) {
      const r = M1[`scheffe_${nm}`];
      const f = scheffeTest(d.x, d.g);
      expect(rel(f.statistic, tri(r.statistic), 1), nm).toBeLessThan(1e-12);
      expect(rel(f.pValue, tri(r["p.value"]), 1e-300), nm).toBeLessThan(1e-11);
      expect(f.method).toBe("Scheffe's test");
    }
    const x3: number[] = M2.x3, g3 = ["a", "a", "a", "b", "b", "b", "b", "c", "c", "c"];
    expect(rel(scheffeTest(x3, g3).pValue, tri(M2.sch_k3.p), 1e-300)).toBeLessThan(1e-12);
    expect(rel(scheffeTest([...x3.slice(0, 4), NaN, ...x3.slice(5)], g3).pValue, tri(M2.sch_na.p), 1e-300)).toBeLessThan(1e-12);
    // a group of one (R: NA) adds no degrees of freedom; constant groups have no residual variance (an error, as tukeyTest)
    expect(scheffeTest([...x3, 9], [...g3, "d"]).pValue.flat().filter((v) => !Number.isNaN(v)).every((p) => p > 0 && p < 1)).toBe(true);
    expect(() => scheffeTest([1, 1, 1, 2, 2, 2, 2, 3, 3, 3], g3)).toThrow(/variance is 0/);
  });
  it("scheffePostHoc (DescTools's ScheffeTest): pairs, levels, contrasts, unequal groups", () => {
    const K = fx.kw1;
    const g = (K.sy as number[]).map((_, i) => String(Math.floor(i / 8) + 1));
    const check = (f: ReturnType<typeof scheffePostHoc>, r: any): void => {
      const v = (r.v as unknown[][]).map((row) => ([] as unknown[]).concat(row).map(num));
      const cols = v[0]!.length;
      expect(rel(f.diff, v.map((row) => row[0]!), 1)).toBeLessThan(1e-12);
      if (cols === 4) {
        expect(rel(f.lower, v.map((row) => row[1]!), 1)).toBeLessThan(1e-12);
        expect(rel(f.upper, v.map((row) => row[2]!), 1)).toBeLessThan(1e-12);
        expect(rel(f.pValue, v.map((row) => row[3]!), 1e-300)).toBeLessThan(1e-11);
      }
      if (r.rn !== undefined) expect(f.names).toEqual([r.rn].flat());
    };
    check(scheffePostHoc(K.sy, g), K.sPair.g);
    check(scheffePostHoc(K.sy, g, { confLevel: 0.9 }), K.sPair90.g);
    const cm = [[1, 0], [-0.5, 0], [-0.5, 0], [0, 1], [0, -0.5], [0, -0.5]];
    check(scheffePostHoc(K.sy, g, { contrasts: cm }), K.sConDef.g);
    check(scheffePostHoc(K.sy, g, { contrasts: [[1], [1], [-1], [-1], [0], [0]] }), K.sCon2.g);
    check(scheffePostHoc(K.sy, g, { contrasts: [[1], [1], [0], [0], [0], [0]] }), K.sConBad.g);
    const keep = (K.sy as number[]).map((_, i) => ![0, 1, 19].includes(i));
    check(scheffePostHoc((K.sy as number[]).filter((_, i) => keep[i]), g.filter((_, i) => keep[i])), K.sUneq.g);
    // conf.level NA: p-values only (R's lower-triangle matrix, column by column)
    const f = scheffePostHoc(K.sy, g, { confLevel: null });
    expect(f.lower.every(Number.isNaN)).toBe(true);
    const pm = tri(K.sNA.g);
    const lowerByColumn: number[] = [];
    for (let j = 0; j < 5; j++) for (let i = j; i < 5; i++) lowerByColumn.push(pm[i]![j]!);
    expect(rel(f.pValue, lowerByColumn, 1e-300)).toBeLessThan(1e-11);
  });
});

describe("Kendall's W (experiment 5)", () => {
  const K = fx.kw1;
  const cases: [string, number[][], boolean][] = [
    ["anxF", K.anxiety, false], ["anxT", K.anxiety, true], ["ntF", K.noties, false], ["ntT", K.noties, true],
    ["tworaters", (K.anxiety as number[][]).map((r) => r.slice(0, 2)), true], ["one", (K.anxiety as number[][]).map((r) => r.slice(0, 1)), false],
    ["perfect", [1, 2, 3, 4, 5, 6].map((v) => [v, v, v]), false], ["constF", [1, 2, 3, 4, 5].map(() => [1, 1, 1]), false],
    ["const", [1, 2, 3, 4, 5].map(() => [1, 1, 1]), true],
  ];
  it("W, its test, the tie correction, missing values listwise", () => {
    const na = (K.anxiety as number[][]).map((r) => r.slice());
    na[1]![0] = NaN;
    na[4]![2] = NaN;
    cases.push(["naF", na, false], ["naT", na, true]);
    for (const [nm, m, correct] of cases) {
      const r = K[nm], f = kendallW(m, { correct });
      expect(rel([f.value, f.statistic, f.pValue], [num(r.value), num(r.statistic), num(r["p.value"])], 1e-300), nm).toBeLessThan(1e-13);
      expect(f.subjects).toBe(r.subjects);
      expect(f.raters).toBe(r.raters);
      expect(f.method).toBe(r.method);
      expect(`Chisq(${f.df})`).toBe(r["stat.name"]);
      expect(f.warnings).toEqual(r.error === undefined ? [] : [r.error]);
    }
    expect(() => kendallW([[1, 2, 3]])).toThrow();
  });
});

describe("Williams and Shirley-Williams (experiments 1 to 4 and 6)", () => {
  const sachs = { x: M1.xw as number[], g: ["0", "0", "0", "0", "0", "I", "I", "I", "I", "I", "II", "II", "II", "II", "II"] };
  it("williamsTest: statistics and critical values", () => {
    const cases: [string, { x: number[]; g: string[] }, "greater" | "less"][] = [
      ["will_sachs", sachs, "greater"], ["will_sachsL", sachs, "less"], ["will_x1", oneWay.x1!, "greater"], ["will_x1L", oneWay.x1!, "less"], ["will_pg", oneWay.pg!, "greater"],
    ];
    for (const [nm, d, alt] of cases) {
      const r = M1[nm], f = williamsTest(d.x, d.g, { alternative: alt });
      expect(rel(f.statistic, arr(r.statistic.v), 1), nm).toBeLessThan(1e-13);
      expect(rel(f.critValue!, arr(r["crit.value"].v), 1), nm).toBeLessThan(1e-14);
      expect(f.df).toBe(r.parameter.v);
    }
  });
  it("the table: df 5 to 1e5 with n0/ni 1 and 2, other ratios, warnings (experiments 2 and 3)", () => {
    const W = fx.will2;
    const run = (sizes: number[]) => {
      const g = sizes.flatMap((n, i) => new Array(n).fill(String(i).padStart(2, "0")) as string[]);
      const x = g.map((_, i) => Math.sin(i * 1.7) + i / 50);
      return williamsTest(x, g);
    };
    W.dfs.forEach((v: number, r: number) => {
      const a = run([1, v + 1, ...new Array(9).fill(1)]);
      expect(rel(a.critValue!, (W.w1[r] as number[]).slice(1), 1), `w1 df ${v}`).toBeLessThan(2e-14);
      const b = run([2, v, ...new Array(9).fill(1)]);
      expect(rel(b.critValue!, (W.w2[r] as number[]).slice(1), 1), `w2 df ${v}`).toBeLessThan(2e-14);
    });
    W.few.forEach((v: number, r: number) => {
      expect(rel(run([3, v - 1, ...new Array(9).fill(1)]).critValue!, (W.w3[r] as number[]).slice(1), 1)).toBeLessThan(2e-14);
      expect(rel(run([4, v - 2, ...new Array(9).fill(1)]).critValue!, (W.w4[r] as number[]).slice(1), 1)).toBeLessThan(2e-14);
      expect(rel(run([6, v - 4, ...new Array(9).fill(1)]).critValue!, (W.w6[r] as number[]).slice(1), 1)).toBeLessThan(2e-14);
    });
    (W.few as number[]).filter((v) => v > 11).forEach((v, r) => {
      expect(rel(run([3, v - 10, ...new Array(9).fill(2)]).critValue!, (W.w15[r] as number[]).slice(1), 1)).toBeLessThan(2e-14);
    });
    const E = fx.will1;
    for (const nm of ["w7m2", "w7m3", "w0.5m4"]) {
      const m = Number(nm.slice(-1)), w = Number(nm.slice(1, -2));
      const f = run([4 * w, ...new Array(m).fill(4)]);
      expect(rel(f.critValue!, E[nm].crit, 1), nm).toBeLessThan(2e-14);
      expect(f.warnings).toEqual([E[nm].warnings].flat());
    }
    // df below 5: NaN (R's NA) from the second dose; more than ten doses: R's error
    expect(Number.isNaN(run([2, 2, 2]).critValue![1]!)).toBe(true);
    expect(() => run(new Array(12).fill(2))).toThrow("Critical t-values are only available for up to 10 dose levels.");
  });
  // R's permutation p-values are those of the upward statistic (1.49.2, htest6 H5: x and -x differ there). rStats.js's
  // statistic is the larger of the upward and the downward one: where that is the upward one, its p-value is not below R's
  const upwardP = (seed: number, d: { x: readonly number[]; g: readonly unknown[] }, nperm: number, fromR: unknown, f: { statistic: number[]; pValue: number[] | null }): void => {
    const p = arr(fromR);
    setSeed(seed);
    const groups = [...new Set(d.g)].sort().map((name) => d.x.filter((_, i) => d.g[i] === name));
    const up = upwardTest(groups.flat(), groups.map((v) => v.length), nperm);
    expect(rel(up.p, p.slice(1), 1), `seed ${seed}`).toBeLessThan(1e-15);
    expect(f.pValue![0]!).toBeCloseTo(p[0]!, 14);
    up.statistic.forEach((t, k) => {
      if (Math.abs(f.statistic[k]! - t) > 1e-12) expect(f.statistic[k]!).toBeLessThan(-Math.abs(t));
      else if (k > 0) expect(f.pValue![k]!).toBeGreaterThanOrEqual(p[k]!);
    });
  };
  it("shirleyWilliamsTest: look-up, the ratio correction at infinite df, boot with R's stream", () => {
    for (const alt of ["greater", "less"] as const) {
      for (const [nm, d] of [["sachs", sachs], ["x1", oneWay.x1!]] as const) {
        const r = M1[`shw_${nm}_${alt}`], f = shirleyWilliamsTest(d.x, d.g, { alternative: alt });
        expect(rel(f.statistic, arr(r.statistic.v), 1), `${nm} ${alt}`).toBeLessThan(1e-13);
        expect(rel(f.critValue!, arr(r["crit.value"].v), 1)).toBeLessThan(1e-14);
      }
    }
    const sw = fx.will2.sw;
    const run = (sizes: number[]) => {
      const g = sizes.flatMap((n, i) => new Array(n).fill(String(i).padStart(2, "0")) as string[]);
      return shirleyWilliamsTest(g.map((_, i) => Math.cos(i)), g, { alternative: "greater" }).critValue!;
    };
    expect(rel(run([2, ...new Array(10).fill(2)]), sw.w1, 1)).toBeLessThan(2e-14);
    expect(rel(run([4, ...new Array(10).fill(2)]), sw.w2, 1)).toBeLessThan(2e-14);
    expect(rel(run([6, ...new Array(10).fill(2)]), sw.w3, 1)).toBeLessThan(2e-14);
    expect(rel(run([3, ...new Array(10).fill(2)]), sw.w15, 1)).toBeLessThan(2e-14);
    expect(rel(run([1, ...new Array(10).fill(2)]), sw.w05, 1)).toBeLessThan(2e-14);
    // boot: one permutation of all the data per replicate (experiment 4)
    const S = fx.shw1;
    for (const seed of [7, 11]) {
      setSeed(seed);
      const f = shirleyWilliamsTest(oneWay.x1!.x, oneWay.x1!.g, { method: "boot", nperm: 200 });
      upwardP(seed, oneWay.x1!, 200, S[`R${seed}`], f);
    }
    setSeed(7);
    const two = shirleyWilliamsTest(oneWay.x1!.x, oneWay.x1!.g, { nperm: 200 });
    expect(two.warnings).toEqual(["As alternative is 'two.sided', method was set to 'boot'."]);
    upwardP(7, oneWay.x1!, 200, M1["shwBoot_x1_two.sided"]["p.value"].v, two);
    setSeed(7);
    const g3 = ["a", "a", "a", "b", "b", "b", "b", "c", "c", "c"];
    setSeed(5);
    const dflt = shirleyWilliamsTest([1, 2, 2, 3, 3, 3, 4, 4, 5, 5], g3);
    upwardP(5, { x: [1, 2, 2, 3, 3, 3, 4, 4, 5, 5], g: g3 }, 10000, M2.shw_bootDefault.p, dflt);
    setSeed(5);
    const ties2 = shirleyWilliamsTest([1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 4, 6], [...g3, "d", "d"], { method: "boot", nperm: 500 });
    upwardP(5, { x: [1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 4, 6], g: [...g3, "d", "d"] }, 500, M2.shw_bootTies2.p, ties2);
    expect(rel(shirleyWilliamsTest([1, 2, 2, 3, 3, 3, 4, 4, 5, 5], g3, { alternative: "greater" }).statistic, M2.shw_ties.statistic, 1)).toBeLessThan(1e-13);
  });
  it("one dose (R: an error) and a group of one (R: NA)", () => {
    const f = williamsTest([1.1, 2.3, 0.7, 3.1, 4.2, 2.8, 3.9], ["a", "a", "a", "b", "b", "b", "b"]);
    expect(f.statistic.length).toBe(1);
    expect(f.critValue![0]).toBeCloseTo(2.015048373333024, 13);
    expect(Number.isFinite(williamsTest([...M2.x3, 9], ["a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "d"]).statistic[2]!)).toBe(true);
  });
});

describe("pROC, the rest (experiments 7 to 11)", () => {
  const D = fx.roc1.d;
  const resp = [...new Array(30).fill(0), ...new Array(25).fill(1)];
  const r1 = roc(resp, [...D.ctrl, ...D.cas]);
  const r2 = roc(resp, [...D.ctrl2, ...D.cas2]);
  const specs: Record<string, { partialAuc: number[]; focus: "specificity" | "sensitivity"; correct: boolean }> = {
    sp: { partialAuc: [1, 0.8], focus: "specificity", correct: false }, spc: { partialAuc: [1, 0.8], focus: "specificity", correct: true },
    se: { partialAuc: [0.9, 1], focus: "sensitivity", correct: false }, sec: { partialAuc: [0.9, 0.7], focus: "sensitivity", correct: true },
  };
  const E = fx.roc1;
  // R's binormal coefficients of the two curves (smooth()'s lm, experiment 10): A the intercept, B minus the slope
  const K4 = fx.roc4;
  const [a1, b1] = [K4.coef1[0] as number, -K4.coef1[1]], [a2, b2] = [K4.coef2[0] as number, -K4.coef2[1]];
  const R0 = 30 / 25;
  it("ciAuc of partial AUCs (bootstrap, R's stream), the median, roc.test of partial AUCs, var and cov", () => {
    for (const [nm, sp] of Object.entries(specs)) {
      setSeed(1);
      const c = ciAuc(r1, { ...sp, bootN: 300 });
      expect(c.method).toBe("bootstrap");
      const v = arr(E[`ci_${nm}`].v);
      expect(rel([c.confInt[0], c.median!, c.confInt[1]], v, 1e-300), `ci ${nm}`).toBeLessThan(1e-13);
      expect(rel(c.estimate, E[`pauc_${nm}`][0], 1e-300)).toBeLessThan(1e-14);
      setSeed(1);
      const cb = ciAuc(r1, { ...sp, method: "bootstrap", bootN: 300, confLevel: 0.9 });
      expect(rel([cb.confInt[0], cb.median!, cb.confInt[1]], arr(E[`ciB_${nm}`].v), 1e-300), `ciB ${nm}`).toBeLessThan(1e-13);
      setSeed(1);
      const cn = ciAuc(r1, { ...sp, method: "bootstrap", bootN: 300, bootStratified: false });
      expect(rel([cn.confInt[0], cn.median!, cn.confInt[1]], arr(E[`ciNS_${nm}`].v), 1e-300), `ciNS ${nm}`).toBeLessThan(1e-13);
      setSeed(1);
      const t = rocTest(r1, r2, { ...sp, bootN: 300 });
      expect(rel([t.statistic, t.pValue], [E[`test_${nm}`].statistic, E[`test_${nm}`].p], 1e-300), `test ${nm}`).toBeLessThan(1e-12);
      expect(rel(t.estimate, E[`test_${nm}`].est, 1e-300)).toBeLessThan(1e-14);
      setSeed(1);
      const tu = rocTest(r1, r2, { ...sp, bootN: 300, paired: false });
      expect(rel([tu.statistic, tu.pValue], [E[`testU_${nm}`].value.statistic, E[`testU_${nm}`].value.p], 1e-300), `testU ${nm}`).toBeLessThan(1e-12);
      expect(tu.method).toBe(E[`testU_${nm}`].value.method);
      setSeed(1);
      expect(rel(varRoc(r1, { ...sp, bootN: 300 }).value, E[`var_${nm}`], 1e-300), `var ${nm}`).toBeLessThan(1e-12);
      setSeed(1);
      expect(rel(covRoc(r1, r2, { ...sp, bootN: 300 }).value, E[`cov_${nm}`], 1e-300), `cov ${nm}`).toBeLessThan(1e-12);
    }
    expect(() => ciAuc(r1, { partialAuc: [1, 0.8], method: "delong" })).toThrow('DeLong method is not supported for partial AUC. Use method="bootstrap" instead.');
    expect(() => rocTest(r1, r2, { partialAuc: [1, 0.8], method: "delong" })).toThrow("DeLong's test is not supported for partial AUC.");
    // the full-AUC bootstrap's middle value is the median too (experiment 8)
    setSeed(1);
    const cf = ciAuc(r1, { method: "bootstrap", bootN: 300 });
    expect(rel([cf.confInt[0], cf.median!, cf.confInt[1]], fx.roc2.ciFullBoot, 1e-300)).toBeLessThan(1e-13);
  });
  it("var and cov: DeLong, bootstrap, Obuchowski; unpaired", () => {
    expect(rel(varRoc(r1).value, E.varD)).toBeLessThan(1e-13);
    // Obuchowski: Obuchowski and McClish's equation 4, without the A-B covariance term, as R (1.44.7; 1.28.0 to 1.44.6
    // added the term, Choice 16, withdrawn: experiments/r005-obuchowski-paper.md); R's values are the formula without
    // the term on R's binormal coefficients
    expect(rel(Vref(a1, b1, R0, binFg(a1, b1), false) / 25, E.varO)).toBeLessThan(1e-13);
    expect(rel(Vref(a2, b2, R0, binFg(a2, b2), false) / 25, E.varO2)).toBeLessThan(1e-13);
    // recorded difference (1.49.2, U3): equation 4 with McClish's A = difference / sd of the cases, B = sd of the
    // controls / sd of the cases; pROC (R's values) exchanges the standard deviations
    expect(rel(pRocVar(r1), E.varO)).toBeLessThan(1e-13);
    expect(rel(varRoc(r1, { method: "obuchowski" }).value, Vref(a1 / b1, 1 / b1, R0, binFg(a1 / b1, 1 / b1), false) / 25)).toBeLessThan(1e-12);
    expect(rel(varRoc(r2, { method: "obuchowski" }).value, Vref(a2 / b2, 1 / b2, R0, binFg(a2 / b2, 1 / b2), false) / 25)).toBeLessThan(1e-12);
    // the variance leaves out the term the covariance keeps, so it is larger than the covariance of the curve with itself
    expect(varRoc(r1, { method: "obuchowski" }).value).toBeGreaterThan(covRoc(r1, r1, { method: "obuchowski" }).value);
    setSeed(1);
    expect(rel(varRoc(r1, { method: "bootstrap", bootN: 300 }).value, E.varB)).toBeLessThan(1e-12);
    setSeed(1);
    expect(rel(varRoc(r1, { method: "bootstrap", bootN: 300, bootStratified: false }).value, E.varBNS)).toBeLessThan(1e-12);
    expect(rel(covRoc(r1, r2).value, E.covD)).toBeLessThan(1e-13);
    expect(rel(pRocCov(r1, r2), E.covO)).toBeLessThan(1e-13);
    setSeed(1);
    expect(rel(covRoc(r1, r2, { method: "bootstrap", bootN: 300 }).value, E.covB)).toBeLessThan(1e-12);
    const r3 = roc({ controls: D.ctrl.slice(0, 20), cases: D.cas.slice(0, 15) });
    const u = covRoc(r1, r3);
    expect(u.value).toBe(0);
    expect(u.warnings).toEqual(["ROC curves are unpaired."]);
    const rg = roc(resp, [...D.ctrl, ...D.cas], { direction: ">" });
    expect(rel(varRoc(rg).value, E.varDgt)).toBeLessThan(1e-13);
    // R's var is the same for the two directions (E.varOgt = E.varO); so is rStats.js's
    expect(E.varOgt).toBe(E.varO);
    expect(rel(varRoc(rg, { method: "obuchowski" }).value, varRoc(r1, { method: "obuchowski" }).value)).toBeLessThan(1e-14);
    // the self-covariance of experiment 8 (with the A-B cross terms of equation 5, as R)
    expect(rel(pRocCov(r1, r1), fx.roc2.covOself)).toBeLessThan(1e-13);
    // partial Obuchowski (experiment 11); corrected: scaled by the correction here (pROC: uncorrected)
    const R5 = fx.roc5;
    expect(rel(Vref(a1, b1, R0, binFg(a1, b1, 0.8, 1), false) / 25, R5.varO_sp)).toBeLessThan(1e-12);
    // (and pROC passes the specificity limits as false positive fractions)
    expect(rel(varRoc(r1, { method: "obuchowski", partialAuc: [1, 0.8] }).value, Vref(a1 / b1, 1 / b1, R0, binFg(a1 / b1, 1 / b1, 1 - 1, 1 - 0.8), false) / 25)).toBeLessThan(1e-12);
    expect(rel(pRocCov(r1, r2, [0.8, 1]), R5.covO_sp)).toBeLessThan(1e-12);
    expect(rel(Vref(a1, b1, R0, binFg(a1, b1, 0.6, 0.9), false) / 25, R5.varO_sp2)).toBeLessThan(1e-12);
    // (and pROC passes the specificity limits as false positive fractions)
    expect(rel(varRoc(r1, { method: "obuchowski", partialAuc: [0.9, 0.6] }).value, Vref(a1 / b1, 1 / b1, R0, binFg(a1 / b1, 1 / b1, 1 - 0.9, 1 - 0.6), false) / 25)).toBeLessThan(1e-12);
    expect(rel(pRocCov(r1, r2, [0.6, 0.9]), R5.covO_sp2)).toBeLessThan(1e-12);
    const sc = (1 / (2 * (0.2 - 0.02))) ** 2;
    expect(R5.varO_spc).toBe(R5.varO_sp); // pROC: not scaled by the correction
    expect(rel(varRoc(r1, { method: "obuchowski", partialAuc: [1, 0.8], correct: true }).value, varRoc(r1, { method: "obuchowski", partialAuc: [1, 0.8] }).value * sc)).toBeLessThan(1e-13);
    expect(() => varRoc(r1, { method: "obuchowski", partialAuc: [1, 0.8], focus: "sensitivity" })).toThrow(/sensitivity region/);
    expect(() => varRoc(roc({ controls: [1, 2, 3], cases: [2.5, 4, 5] }), { method: "obuchowski" })).toThrow("ROC curve not smoothable (not enough points).");
  });
  it("roc.test's specificity and sensitivity methods", () => {
    for (const v of [0.9, 0.75, 0.5]) {
      setSeed(1);
      const a = rocTest(r1, r2, { method: "specificity", specificity: v, bootN: 300 });
      const ra = E[`tsp_${v}`];
      expect(rel([a.statistic, a.pValue], [ra.statistic, ra.p], 1e-300), `sp ${v}`).toBeLessThan(1e-12);
      expect(a.method).toBe(ra.method);
      expect(rel(a.estimate, ra.est)).toBeLessThan(1e-14);
      setSeed(1);
      const b = rocTest(r1, r2, { method: "sensitivity", sensitivity: v, bootN: 300 });
      const rb = E[`tse_${v}`];
      expect(rel([b.statistic, b.pValue], [rb.statistic, rb.p], 1e-300), `se ${v}`).toBeLessThan(1e-12);
      expect(b.method).toBe(rb.method);
    }
    setSeed(1);
    const u = rocTest(r1, r2, { method: "specificity", specificity: 0.8, bootN: 300, paired: false });
    expect(rel([u.statistic, u.pValue], [E.tspU.value.statistic, E.tspU.value.p], 1e-300)).toBeLessThan(1e-12);
    expect(u.method).toBe(E.tspU.value.method);
    setSeed(1);
    const ns = rocTest(r1, r2, { method: "specificity", specificity: 0.8, bootN: 300, bootStratified: false });
    expect(rel([ns.statistic, ns.pValue], [E.tspNS.statistic, E.tspNS.p], 1e-300)).toBeLessThan(1e-12);
    setSeed(1);
    const l = rocTest(r1, r2, { method: "specificity", specificity: 0.8, bootN: 300, alternative: "less" });
    expect(rel([l.statistic, l.pValue], [E.tspL.statistic, E.tspL.p], 1e-300)).toBeLessThan(1e-12);
    expect(() => rocTest(r1, r2, { method: "specificity" })).toThrow(E.tspNoValue.error);
    expect(() => rocTest(r1, r2, { method: "specificity", specificity: 1.5 })).toThrow(E.tspBad.error);
  });
  it("powerRocTest: one curve, two curves from roc objects and from parameters", () => {
    const P = fx.roc2;
    const chk = (f: ReturnType<typeof powerRocTest>, r: any, tol = 1e-13): void => {
      for (const [a, b] of [["ncases", "ncases"], ["ncontrols", "ncontrols"], ["sigLevel", "sig.level"], ["power", "power"]] as const) {
        expect(rel(f[a], r[b], 1e-300), `${a}`).toBeLessThan(tol);
      }
      expect(f.method).toBe(r.method);
    };
    chk(powerRocTest({ auc: 0.8, ncontrols: 30, ncases: 25 }), P.p1power);
    chk(powerRocTest({ auc: 0.8, ncontrols: 30, ncases: 25, alternative: "one.sided" }), P.p1powerOne);
    chk(powerRocTest({ auc: 0.8, power: 0.9 }), P.p1n);
    chk(powerRocTest({ auc: 0.8, power: 0.9, kappa: 2 }), P.p1nk);
    chk(powerRocTest({ auc: 0.8, ncontrols: 30, ncases: 25, sigLevel: null, power: 0.9 }), P.p1sig);
    // the AUC: exact root (R's uniroot stops at about 1e-4)
    const a = powerRocTest({ ncontrols: 30, ncases: 25, power: 0.9 });
    expect(Math.abs(a.auc! - P.p1auc.auc)).toBeLessThan(1e-4);
    expect(powerRocTest({ auc: a.auc!, ncontrols: 30, ncases: 25 }).power).toBeCloseTo(0.9, 14);
    chk(powerRocTest(r1), P.p1roc);
    chk(powerRocTest(r1, { power: 0.9 }), P.p1rocN);
    chk(powerRocTest(r1, r2), P.p2roc, 1e-12);
    chk(powerRocTest(r1, r2, { power: 0.9 }), P.p2rocN, 1e-12);
    // Obuchowski's variances (equation 4, without the A-B term, as R from 1.44.7): R's power from those variances
    const pRoc = (v1: number, v2: number, c: number): number => pnorm((Math.abs(r1.auc - r2.auc) - qnorm(0.975) * Math.sqrt(2 * v1 - 2 * c)) / Math.sqrt(v1 + v2 - 2 * c));
    const vNo = (A: number, B: number, t1 = 0, t2 = 1): number => Vref(A, B, R0, binFg(A, B, t1, t2), false) / 25;
    expect(rel(pRoc(vNo(a1, b1), vNo(a2, b2), E.covO), P.p2rocO.power, 1e-300)).toBeLessThan(1e-12);
    const vo = (r: typeof r1) => varRoc(r, { method: "obuchowski" }).value;
    expect(rel(powerRocTest(r1, r2, { method: "obuchowski" }).power, pRoc(vo(r1), vo(r2), covRoc(r1, r2, { method: "obuchowski" }).value), 1e-300)).toBeLessThan(1e-13);
    chk(powerRocTest(r1, r2, { power: 0.9, sigLevel: null }), P.p2rocSig, 1e-12);
    const pl = { A1: 1.2, B1: 1, A2: 0.8, B2: 1.1, rn: 0.3, ra: 0.4, delta: 0.1 };
    // a list: R's powers are the formula without the A-B term (equation 4), as rStats.js's from 1.44.7
    const pp1 = { ...pl, FPR11: 0.2, FPR12: 0, FPR21: 0.2, FPR22: 0 }, pp2 = { ...pl, FPR11: 0.3, FPR12: 0.1, FPR21: 0.4, FPR22: 0.05 };
    for (const [q, rv, one] of [[pl, P.p2power, false], [pl, P.p2one, true], [pp1, P.p2partial, false], [pp2, P.p2partial2, false]] as const) {
      expect(rel(listPower(q, 60, 50, false, one), rv.power, 1e-300)).toBeLessThan(1e-13);
      expect(rel(powerRocTest(q, { ncontrols: 60, ncases: 50, alternative: one ? "one.sided" : "two.sided" }).power, rv.power, 1e-300)).toBeLessThan(1e-13);
    }
    // the sample size and the level are the inverses of the power
    const n2 = powerRocTest(pl, { power: 0.8 });
    expect(n2.ncontrols).toBe(n2.ncases);
    expect(listPower(pl, n2.ncases, n2.ncases, false)).toBeCloseTo(0.8, 12);
    const n3 = powerRocTest(pl, { power: 0.8, kappa: 0.5 });
    expect(listPower(pl, n3.ncontrols, n3.ncases, false)).toBeCloseTo(0.8, 12);
    const sg = powerRocTest(pl, { ncontrols: 60, ncases: 50, sigLevel: null, power: 0.8 });
    expect(powerRocTest(pl, { ncontrols: 60, ncases: 50, sigLevel: sg.sigLevel }).power).toBeCloseTo(0.8, 12);
    const R5 = fx.roc5;
    chk(powerRocTest(r1, r2, { alternative: "one.sided" }), R5.pOneSided, 1e-12);
    // recorded difference (1.49.2, review htest-3 S1): pROC takes the variances at the curves' own ratio whatever kappa
    // is, so that its ncases is that without kappa; here they are at kappa controls per case
    chk({ ...powerRocTest(r1, r2, { power: 0.9 }), ncontrols: 2 * powerRocTest(r1, r2, { power: 0.9 }).ncases }, R5.pKappa, 1e-12);
    chk(powerRocTest({ auc: 0.8, ncontrols: 30 }), R5.p1none);
    chk(powerRocTest({ auc: 0.4, ncontrols: 30, ncases: 25 }), R5.p1low);
    chk(powerRocTest({ auc: 0.5, ncontrols: 30, ncases: 25 }), R5.p1half);
    chk(powerRocTest({ auc: 0.99, ncontrols: 30, ncases: 25 }), R5.p1one);
    chk(powerRocTest({ auc: 0.8, power: 0.9, alternative: "one.sided", kappa: 0.5 }), R5.p1nOne);
    chk(powerRocTest({ auc: 0.8, ncontrols: 30, ncases: 25, sigLevel: null, power: 0.9, alternative: "one.sided" }), R5.p1sigOne);
    expect(Math.abs(powerRocTest({ ncontrols: 30, ncases: 25, power: 0.9, alternative: "one.sided" }).auc! - R5.p1aucOne.auc)).toBeLessThan(1e-4);
    for (const [lim, rv, cv] of [[[0.8, 1], R5.powO_sp, R5.covO_sp], [[0.6, 0.9], R5.powO_sp2, R5.covO_sp2]] as const) {
      const pa = R5[`pauc_${lim[0] === 0.8 ? "sp" : "sp2"}`] as number[];
      const pr = (v1: number, v2: number, c: number): number => pnorm((Math.abs(pa[0]! - pa[1]!) - qnorm(0.975) * Math.sqrt(2 * v1 - 2 * c)) / Math.sqrt(v1 + v2 - 2 * c));
      expect(rel(pr(vNo(a1, b1, lim[0], lim[1]), vNo(a2, b2, lim[0], lim[1]), cv), rv.power, 1e-300)).toBeLessThan(1e-11);
      const o = { method: "obuchowski", partialAuc: [lim[1], lim[0]] } as const;
      expect(rel(powerRocTest(r1, r2, o).power, pr(varRoc(r1, o).value, varRoc(r2, o).value, covRoc(r1, r2, o).value), 1e-300)).toBeLessThan(1e-13);
    }
    expect(powerRocTest({ ...pl, delta: -0.1 }, { ncontrols: 60, ncases: 50 }).power).toBe(powerRocTest(pl, { ncontrols: 60, ncases: 50 }).power);
    expect(R5.p2neg.power).toBe(P.p2power.power);
    const dots = powerRocTest(pl, { ncontrols: 60, ncases: 50, method: "delong" });
    expect(dots.warnings).toEqual([R5.p2dots.warnings]);
    expect(() => powerRocTest({ A1: 1, B1: 1 } as never, { ncontrols: 60, ncases: 50 })).toThrow(R5.p2missing.error);
    expect(() => powerRocTest(r1, r2, { partialAuc: [1, 0.8], correct: true })).toThrow(R5.pow_spc.error);
    // R: a level of 1.68 and "AUC could not be solved"; here errors; a perfect curve: an error (R: NaN; 1.34.0, the
    // variance under the alternative is 0)
    expect(() => powerRocTest({ auc: 0.6, ncontrols: 30, ncases: 25, sigLevel: null, power: 0.99 })).toThrow(/no significance level/);
    expect(() => powerRocTest({ ncontrols: 3, ncases: 2, power: 0.99 })).toThrow(/AUC could not be solved/);
    expect(() => powerRocTest(roc({ controls: [1, 2, 3], cases: [4, 5, 6] }))).toThrow(/variance under the alternative is 0/);
  });
});
