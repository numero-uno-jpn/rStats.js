// The edge cases of 1.24.0 (experiment 5 of experiments/emmeans124-log.md and rStats.js's invariances): nests of one
// level, missing values, kept covariates next to nested factors, exclude with labels of other nests, delta with
// responses of 1e±300 (R's SEs become Inf, NaN or 0), non-estimable rows with delta, weights of 1e±300 with nesting
// (sums and products of frequencies), large nests, boolean and numeric grouping factors, nuisance factors.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, lm } from "../src/index.js";
import { glmer } from "../src/entries/mixed.js";
import { manova } from "../src/entries/multivariate.js";
import { contrast, emmeans, emmSummary, emmTest, jointTests, pairs, refGrid, regrid, type EmmSummary } from "../src/entries/emmeans.js";
import { expectWithin } from "./helpers/timing.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/emmeans124.json", import.meta.url), "utf8")) as Record<string, any>;
const o = fx.edge;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
function expectRows(s: EmmSummary, rows: any[], tol = 1e-12, pTol = 1e-12): void {
  const cols = Object.keys(rows[0]).filter((c) => c !== ".wgt.");
  for (const c of cols) {
    expect(s.data[c], c).toBeDefined();
    expect(s.data[c]!.length, `rows of ${c}`).toBe(rows.length);
    rows.forEach((r, i) => {
      const e = r[c];
      const v = s.data[c]![i];
      if (typeof e === "string" && !["NA", "Inf", "-Inf", "NaN"].includes(e)) return void expect(String(v)).toBe(e);
      const ev = num(e);
      if (Number.isNaN(ev)) return void expect(Number(v), `${c}[${i}]`).toBeNaN();
      if (!Number.isFinite(ev)) return void expect(v).toBe(ev);
      const t = c === "p.value" ? pTol : tol;
      expect(Math.abs(Number(v) - ev) / (c === "p.value" ? 1 : Math.max(1, Math.abs(ev))), `${c}[${i}] ${v} vs ${ev}`).toBeLessThanOrEqual(t);
    });
  }
}
const relErr = (a: number, b: number): number => Math.abs(a - b) / Math.max(Math.abs(b), Number.MIN_VALUE);

const route = [...Array(5).fill("injection"), ...Array(9).fill("oral"), ...Array(3).fill("topical")] as string[];
const drug = ["Bovineumab", "Charloisazepam", "Angustatin", "Herefordmycin", "Mollycoddle", "Salvia"].flatMap((v, i) => Array([3, 2, 4, 2, 3, 3][i]!).fill(v)) as string[];
const resp = [34, 35, 34, 44, 43, 36, 33, 36, 32, 26, 25, 25, 24, 24, 30, 31, 29];
const d = { route, drug, resp };

describe("nests of one level (log124 5.1)", () => {
  const f = lm("resp ~ route + drug", d);
  it("the grid, the means, the overall mean", () => {
    expectRows(emmSummary(refGrid(f)), o.one_rg.value.table);
    expectRows(emmSummary(emmeans(f, "route")), o.one_route.value.table);
    expect(emmSummary(emmeans(f, "route")).messages).toEqual(o.one_route.value.mesg);
    expectRows(emmSummary(emmeans(f, "~ 1")), o.one_overall.value.table);
  });
  it("pairs within the nests: no row for the nest of one level (R: a row \"(nothing)\" with NA)", () => {
    const s = emmSummary(pairs(emmeans(f, "drug", { by: "route" })));
    expectRows(s, o.one_pairs_by.value.table.slice(0, 4), 1e-10, 3e-8);
    expect(s.messages).toEqual([o.one_pairs_by.value.mesg]);
    expectRows(emmSummary(pairs(emmeans(f, "drug"))), o.one_pairs.value.table, 1e-10, 3e-8);
  });
  it("joint tests: the nest of one level contributes nothing (R notes it \"e\")", () => {
    const j = jointTests(f);
    const r = o.one_joint.value.table;
    expect(j.data["model term"]).toEqual(r.map((x: any) => x["model term"]));
    expect(j.data.df1).toEqual(r.map((x: any) => x.df1));
    (j.data["F.ratio"] as number[]).forEach((v, i) => expect(Math.abs(v - r[i]["F.ratio"])).toBeLessThan(6e-4));
  });
  it("exclude by a label of another nest applies to its own nest only", () => {
    const s = emmSummary(pairs(emmeans(f, "drug", { by: "route" }), { exclude: "Mollycoddle" }));
    expectRows(s, o.one_excl_other.value.table.slice(0, 2), 1e-10, 1e-12);
    expect(s.messages).toEqual([]);
    expect(() => pairs(emmeans(f, "drug", { by: "route" }), { exclude: "Nonesuch" })).toThrow(/not one of the levels/);
  });
});

describe("missing values, kept covariates (log124 5.2-5.3)", () => {
  it("missing values in the nesting factor and the response", () => {
    const d2 = { route, drug: drug.map((v, i) => (i === 1 || i === 6 ? null : v)), resp: resp.map((v, i) => (i === 9 ? null : v)) };
    const f2 = lm("resp ~ route + drug", d2 as any);
    expectRows(emmSummary(emmeans(f2, "route")), o.na_route.value.table);
    expectRows(emmSummary(emmeans(f2, "drug")), o.na_drug.value.table);
  });
  it("a two-valued covariate kept as a factor is crossed with the nests", () => {
    const sex = [0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0];
    const f3 = lm("resp ~ route + drug + sex", { ...d, sex });
    expect(refGrid(f3).nesting).toEqual({ drug: ["route"] });
    expectRows(emmSummary(refGrid(f3)), o.keep_rg.value.table);
    const s = emmSummary(emmeans(f3, "route"));
    expectRows(s, o.keep_route.value.table);
    expect(s.messages).toEqual(o.keep_route.value.mesg);
  });
});

describe("delta at extreme scales (log124 5.4-5.5)", () => {
  const G = ["g1", "g2", "g3", "g4"].flatMap((g, i) => Array([4, 5, 3, 6][i]!).fill(g)) as string[];
  const y = [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9];
  const base = o["scale_1"].value.table;
  for (const sc of [1, 1e300, 1e-300, 2 ** 1000, 2 ** -1000]) {
    it(`response × ${sc}: t and p unchanged (R: SE Inf, NaN or 0 at 1e±300)`, () => {
      const f = lm("ys ~ G", { G, ys: y.map((v) => v * sc) });
      const pw = pairs(emmeans(f, "G"));
      for (const side of [0, 1, -1] as const) {
        const s = emmTest(pw, { delta: sc, adjust: "none", side });
        const s1 = emmTest(pairs(emmeans(lm("ys ~ G", { G, ys: y }), "G")), { delta: 1, adjust: "none", side });
        (s.data["t.ratio"] as number[]).forEach((t, i) => expect(relErr(t, s1.data["t.ratio"]![i] as number), `t ${i}`).toBeLessThan(1e-10));
        (s.data["p.value"] as number[]).forEach((p, i) => expect(relErr(p, s1.data["p.value"]![i] as number), `p ${i}`).toBeLessThan(1e-9));
        (s.data.SE as number[]).forEach((se, i) => expect(relErr(se, (s1.data.SE![i] as number) * sc)).toBeLessThan(1e-12));
      }
      if (sc === 1) expectRows(emmTest(pw, { delta: 1, adjust: "none" }), base);
    });
  }
  it("a threshold beyond the range of the estimates: no overflow to NaN", () => {
    const pw = pairs(emmeans(lm("y ~ G", { G, y }), "G"));
    for (const side of [0, 1, -1] as const) {
      const s = emmTest(pw, { delta: Number.MAX_VALUE, adjust: "none", side });
      for (const p of s.data["p.value"] as number[]) expect(p).toBe(0);
      const t = emmTest(pw, { delta: Number.MIN_VALUE, adjust: "none", side });
      for (const p of t.data["p.value"] as number[]) expect(Number.isFinite(p)).toBe(true);
    }
  });
  it("a non-estimable mean: NaN with delta", () => {
    const A = [...Array(9).fill("a1"), ...Array(9).fill("a2")] as string[];
    const B = Array.from({ length: 18 }, (_, i) => ["b1", "b2", "b3"][i % 3]!);
    const keep = A.map((a, i) => !(a === "a2" && B[i] === "b3"));
    const de = { A: A.filter((_, i) => keep[i]), B: B.filter((_, i) => keep[i]), y: y.filter((_, i) => keep[i]) };
    expectRows(emmTest(emmeans(lm("y ~ A * B", de), "~ A * B"), { null: 8, delta: 0.5 }), o.nonest_delta.value.table, 1e-12, 1e-13);
  });
  it("mvt for equivalence with several signs, nulls and one-sided tests stays in [raw p, 1]", () => {
    const emm = emmeans(lm("y ~ G", { G, y }), "G");
    for (const side of [0, 1, -1] as const) {
      for (const nul of [0, -2, 2]) {
        const a = emmTest(pairs(emm), { delta: 0.7, side, null: nul, adjust: "mvt" }).data["p.value"] as number[];
        const r = emmTest(pairs(emm), { delta: 0.7, side, null: nul, adjust: "none" }).data["p.value"] as number[];
        a.forEach((p, i) => {
          expect(p).toBeGreaterThanOrEqual(r[i]! - 1e-12);
          expect(p).toBeLessThanOrEqual(1);
        });
      }
    }
  });
});

describe("weights of 1e±300 with nesting (log124 5.6)", () => {
  for (const wv of [1e300, 1e-300, 1]) {
    it(`weights ${wv}`, () => {
      const f = lm("resp ~ route + drug", d, { weights: Array(17).fill(wv) });
      for (const [k, spec, w] of [["w300_overall_prop", "~ 1", "proportional"], ["w300_overall_outer", "~ 1", "outer"], ["w300_route_cells", "route", "cells"]] as const) {
        expectRows(emmSummary(emmeans(f, spec, { weights: w })), o[k].value.table, 1e-12);
      }
    });
  }
  it("outer weights of two crossed averaged factors at 1e±200: the product of margins in range", () => {
    const A = Array.from({ length: 24 }, (_, i) => ["a1", "a2"][i % 2]!);
    const B = Array.from({ length: 24 }, (_, i) => ["b1", "b2", "b3"][Math.floor(i / 2) % 3]!);
    const C = Array.from({ length: 24 }, (_, i) => ["c1", "c2"][Math.floor(i / 6) % 2]!);
    const y = A.map((_, i) => 5 + (i % 7) * 0.3 + (i % 5) * 0.2);
    const ref = emmSummary(emmeans(lm("y ~ A + B + C", { A, B, C, y }), "A", { weights: "outer" }));
    for (const wv of [1e200, 1e-200]) {
      const s = emmSummary(emmeans(lm("y ~ A + B + C", { A, B, C, y }, { weights: Array(24).fill(wv) }), "A", { weights: "outer" }));
      (s.data.emmean as number[]).forEach((v, i) => expect(relErr(v, ref.data.emmean![i] as number)).toBeLessThan(1e-13));
    }
  });
});

describe("other edges", () => {
  it("large nests (60 drugs in 6 routes): the route means are the means of their drugs", () => {
    const n = 360;
    const rt = Array.from({ length: n }, (_, i) => `r${Math.floor(i / 60)}`);
    const dg = Array.from({ length: n }, (_, i) => `d${String(Math.floor(i / 6)).padStart(2, "0")}`);
    const yy = Array.from({ length: n }, (_, i) => 10 + Math.sin(i) + Math.floor(i / 60));
    const f = lm("y ~ r + dd", { r: rt, dd: dg, y: yy });
    // (about 0.1 s; the limit is a guard, test/helpers/timing.ts)
    const [er, ed] = expectWithin(5000, () => [emmSummary(emmeans(f, "r")), emmSummary(emmeans(f, "dd"))], "nests");
    expect(ed.data.dd!.length).toBe(60);
    for (let k = 0; k < 6; k++) {
      const m = (ed.data.emmean as number[]).filter((_, i) => ed.data.r![i] === `r${k}`);
      expect(Math.abs(m.reduce((a, b) => a + b, 0) / m.length - (er.data.emmean![k] as number))).toBeLessThan(1e-11);
    }
    expect(jointTests(f).data.df1).toEqual([5, 54]);
  });
  it("boolean and numeric grouping factors", () => {
    const g = route.map((r) => r === "oral");
    const f = lm("resp ~ g + drug", { g, drug, resp });
    expect(refGrid(f).nesting).toEqual({ drug: ["g"] });
    expect(emmSummary(emmeans(f, "drug")).data.g!.length).toBe(6);
    const code = route.map((r) => (r === "injection" ? 1 : r === "oral" ? 2 : 3));
    const fc = lm("resp ~ factor(code) + drug", { code, drug, resp });
    expect(refGrid(fc).nesting).toEqual({ drug: ["code"] });
    const s = emmSummary(emmeans(fc, "code"));
    expect(s.data.emmean!.map((v) => Number((v as number).toFixed(10)))).toEqual(o.one_route.value.table.map((r: any) => Number(r.emmean.toFixed(10))));
  });
  it("nuisance: a crossed factor with nesting; a nested or grouping factor is an error", () => {
    const tr = Array.from({ length: 17 }, (_, i) => (i % 2 === 0 ? "x" : "y"));
    const f = lm("resp ~ route + drug + tr", { ...d, tr });
    const a = emmSummary(emmeans(f, "route", { nuisance: ["tr"] }));
    const b = emmSummary(emmeans(f, "route"));
    (a.data.emmean as number[]).forEach((v, i) => expect(Math.abs(v - (b.data.emmean![i] as number))).toBeLessThan(1e-12));
    expect(() => emmeans(f, "route", { nuisance: ["drug"] })).toThrow(/nuisance/);
    expect(() => emmeans(f, "drug", { nuisance: ["route"] })).toThrow(/nuisance/);
  });
  it("a contrast of a grid with a single nest, exclude in each nest", () => {
    const f = lm("resp ~ route + drug", d);
    const c = contrast(emmeans(f, "drug", { by: "route" }), "eff", { exclude: "Mollycoddle" });
    expect(emmSummary(c).data.route).toEqual(["injection", "injection", "oral", "oral", "topical"]);
  });
});

describe("nesting with scales and a hierarchy", () => {
  const d3 = {
    country: [...Array(12).fill("C1"), ...Array(12).fill("C2")] as string[],
    state: ["S1", "S2", "S3", "S4"].flatMap((v) => Array(6).fill(v)) as string[],
    city: ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"].flatMap((v) => Array(3).fill(v)) as string[],
    trt: Array.from({ length: 24 }, (_, i) => ["x", "y", "x", "y", "x", "y"][i % 6]!),
    x: [1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3, 0.5, 1.7, 2.1, 1.3, 0.6, 2.4],
    yy: [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9, 7.7, 8.1, 9.9, 8.4, 7.2, 10.1],
  };
  it("joint tests of a three-level hierarchy: each nested term within its nests", () => {
    const j = jointTests(lm("yy ~ country + state + city + trt + x", d3));
    // (R's order: the effects by their number of variables with the grouping factors, then in the grid's order;
    // experiments/feat135-emmfix-3.json, h3_joint, 1.35.0. 1.24.0 ordered them by the model's terms)
    expect(j.data["model term"]).toEqual(["country", "trt", "x", "country:state", "country:state:city"]);
    expect(j.data.df1).toEqual([1, 1, 1, 2, 4]);
  });
  // (the response and the covariate scaled separately: both at once would make the slope 1e±600)
  for (const [sc, xs] of [[1e300, 1], [1e-300, 1], [1, 1e300], [1, 1e-300]] as const) {
    it(`response × ${sc}, covariate × ${xs}: means scale, tests unchanged`, () => {
      const f0 = lm("yy ~ country + state + city + trt + x", d3);
      const f1 = lm("yy ~ country + state + city + trt + x", { ...d3, yy: d3.yy.map((v) => v * sc), x: d3.x.map((v) => v * xs) });
      for (const spec of ["country", "state", "city", "~ 1"]) {
        const a = emmSummary(emmeans(f0, spec));
        const b = emmSummary(emmeans(f1, spec));
        (b.data.emmean as number[]).forEach((v, i) => expect(relErr(v, (a.data.emmean![i] as number) * sc)).toBeLessThan(1e-11));
        (b.data.SE as number[]).forEach((v, i) => expect(relErr(v, (a.data.SE![i] as number) * sc)).toBeLessThan(1e-11));
      }
      const pa = emmTest(pairs(emmeans(f0, "city", { by: "state" })), { delta: 0.3 });
      const pb = emmTest(pairs(emmeans(f1, "city", { by: "state" })), { delta: 0.3 * sc });
      (pb.data["t.ratio"] as number[]).forEach((v, i) => expect(relErr(v, pa.data["t.ratio"]![i] as number)).toBeLessThan(1e-10));
      const ja = jointTests(f0);
      const jb = jointTests(f1);
      // (by term: with x × 1e300 its points x̄ ± 1 are one number and x has no test, before 1.35.0 too)
      const fOf = (j: typeof ja, t: string): number => (j.data["F.ratio"] as number[])[(j.data["model term"] as string[]).indexOf(t)]!;
      for (const t of jb.data["model term"] as string[]) expect(relErr(fOf(jb, t), fOf(ja, t))).toBeLessThan(1e-9);
      expect((jb.data["model term"] as string[]).length).toBe(xs === 1e300 ? 4 : 5);
    });
  }
});

describe("nesting with other fits and regrid", () => {
  const cnt = [2, 5, 3, 8, 6, 4, 9, 12, 7, 10, 3, 4, 6, 15, 8, 9, 7];
  const S = Array.from({ length: 17 }, (_, i) => ["s1", "s2", "s3", "s4"][i % 4]!);
  it("regrid of nested means: the route rate is the mean of its drugs' rates", () => {
    const f = glm("cnt ~ route + drug", { ...d, cnt }, { family: "poisson" });
    const drugs = emmSummary(regrid(emmeans(f, "drug")));
    const routes = emmSummary(emmeans(regrid(emmeans(f, "drug")), "route"));
    for (const r of ["injection", "oral", "topical"]) {
      const m = (drugs.data.rate as number[]).filter((_, i) => drugs.data.route![i] === r);
      const k = (routes.data.route as string[]).indexOf(r);
      expect(Math.abs(m.reduce((a, b) => a + b, 0) / m.length - (routes.data.rate![k] as number))).toBeLessThan(1e-12);
    }
    expect(emmSummary(pairs(regrid(emmeans(f, "drug", { by: "route" })))).data.route).toEqual(["injection", "oral", "oral", "oral"]);
  });
  it("glmer: nesting detected, route means on the response scale", () => {
    const b = [0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1];
    const f = glmer("b ~ route + drug + (1 | S)", { ...d, b, S }, { family: "binomial" });
    expect(refGrid(f).nesting).toEqual({ drug: ["route"] });
    const s = emmSummary(emmeans(f, "route"), { type: "response" });
    expect(s.data.route).toEqual(["injection", "oral", "topical"]);
    for (const p of s.data.prob as number[]) expect(p > 0 && p < 1).toBe(true);
  });
  it("manova: a multivariate response with nesting", () => {
    const y2 = resp.map((v, i) => v * 0.5 + (i % 3));
    const f = manova("cbind(resp, y2) ~ route + drug", { ...d, y2 });
    const g = refGrid(f);
    expect(g.nesting).toEqual({ drug: ["route"] });
    const s = emmSummary(emmeans(f, "route", { by: "rep.meas" }));
    expect(s.data.route).toEqual(["injection", "oral", "topical", "injection", "oral", "topical"]);
    // the first response's route means are those of the univariate lm
    const u = emmSummary(emmeans(lm("resp ~ route + drug", d), "route"));
    (u.data.emmean as number[]).forEach((v, i) => expect(Math.abs(v - (s.data.emmean![i] as number))).toBeLessThan(1e-11));
  });
});
