// 1.24.0 against R's emmeans 2.0.4: summary's delta (equivalence, non-inferiority and non-superiority tests), nested
// factors (detection, grids, staged averaging, contrasts, joint tests) and exclude/include of the contrast methods
// (test/fixtures/emmeans124.json from oracle/emmeans124.R; the behaviour in experiments/emmeans124-log.md and
// oracle/emmeans-behaviour.md, "1.24.0").
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, lm } from "../src/index.js";
import { lmer } from "../src/entries/mixed.js";
import {
  contrast, emmConfint, emmeans, emmSummary, emmTest, emtrends, jointTests, pairs, refGrid, type EmmSummary,
} from "../src/entries/emmeans.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/emmeans124.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));

/**
 * Compares a summary with R's rows (the table of a result of the experiments): every numeric column within `tol`
 * relative to max(|R|, 1) (`pTol` for p values, absolute), every label column equal, R's annotations ("mesg") when
 * `messages` is set.
 */
function expectTable(s: EmmSummary, ref: any, tol = 1e-12, opts: { pTol?: number; skip?: string[]; messages?: boolean; columns?: boolean } = {}): void {
  expect(ref.error, "R's result is not an error").toBeUndefined();
  const rows = ref.value?.table ?? ref.value ?? ref;
  expect(Array.isArray(rows), "reference rows").toBe(true);
  const cols = Object.keys(rows[0]).filter((c) => !(opts.skip ?? []).includes(c) && c !== ".wgt.");
  if (opts.columns === true) expect(s.columns.filter((c) => !(opts.skip ?? []).includes(c))).toEqual(cols);
  for (const c of cols) {
    const ours = s.data[c];
    expect(ours, `column ${c}`).toBeDefined();
    expect(ours!.length, `rows of ${c}`).toBe(rows.length);
    rows.forEach((r: any, i: number) => {
      const e = r[c];
      const o = ours![i];
      if (typeof e === "number" || e === "Inf" || e === "-Inf" || e === null || e === "NA" || e === "NaN") {
        const ev = num(e);
        const ov = Number(o);
        if (Number.isNaN(ev)) expect(ov, `${c}[${i}]`).toBeNaN();
        else if (!Number.isFinite(ev)) expect(ov, `${c}[${i}]`).toBe(ev);
        else if (c === "p.value" && opts.pTol !== undefined) expect(Math.abs(ov - ev), `${c}[${i}] ${ov} vs ${ev}`).toBeLessThanOrEqual(opts.pTol);
        else expect(Math.abs(ov - ev) / Math.max(Math.abs(ev), 1), `${c}[${i}] ${ov} vs ${ev}`).toBeLessThanOrEqual(tol);
      } else expect(String(o).trim(), `${c}[${i}]`).toBe(String(e).trim());
    });
  }
  if (opts.messages === true) {
    const m = ref.value?.mesg;
    expect(s.messages).toEqual(m === undefined || m === null ? [] : [m].flat());
  }
}

// the data of experiments 1 and 1b
const G = ["g1", "g1", "g1", "g1", "g2", "g2", "g2", "g2", "g2", "g3", "g3", "g3", "g4", "g4", "g4", "g4", "g4", "g4"];
const H = ["h1", "h2", "h1", "h2", "h1", "h1", "h2", "h2", "h1", "h1", "h2", "h2", "h1", "h2", "h1", "h2", "h1", "h2"];
const z = [1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3];
const y = [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9];
const cnt = [2, 5, 3, 8, 6, 4, 9, 12, 7, 10, 3, 4, 6, 15, 11, 9, 5, 13];
const d1 = { G, H, z, y, cnt };

describe("delta: equivalence, non-inferiority, non-superiority (log124 1)", () => {
  const o = fx.delta;
  const fit = lm("y ~ G + H + z", d1);
  const emm = emmeans(fit, "G");
  const pw = pairs(emm);
  const sides: [string, number | string][] = [["0", 0], ["2", 2], ["!=", "!="], ["two-sided", "two-sided"], ["both", "both"], ["equivalence", "equivalence"], ["=", "="], ["-1", -1], ["-", "-"], ["<", "<"], ["left", "left"], ["nonsuperiority", "nonsuperiority"], ["1", 1], ["+", "+"], [">", ">"], ["right", "right"], ["noninferiority", "noninferiority"]];
  for (const [k, s] of sides) {
    it(`side ${k}`, () => expectTable(emmTest(pw, { delta: 1, side: s as any }), o[`pw_delta_side_${k}`], 1e-12, { pTol: 1e-14, messages: true, columns: true }));
  }
  it("no side: equivalence", () => expectTable(emmTest(pw, { delta: 1 }), o.pw_delta_noside, 1e-12, { pTol: 1e-14, messages: true }));
  for (const a of ["tukey", "sidak", "bonferroni", "holm", "hochberg", "hommel", "BH", "BY", "fdr", "scheffe", "dunnettx", "none"]) {
    it(`adjust ${a}`, () => {
      expectTable(emmTest(pw, { delta: 1, adjust: a }), o[`eq_${a}`], 1e-12, { pTol: 1e-13, messages: true });
      expectTable(emmTest(pw, { delta: 1, side: ">", adjust: a }), o[`ni_${a}`], 1e-12, { pTol: 1e-13, messages: true });
      expectTable(emmTest(pw, { delta: 1, side: "<", adjust: a }), o[`ns_${a}`], 1e-12, { pTol: 1e-13, messages: true });
    });
  }
  it("adjust mvt (R's Monte Carlo)", () => {
    expectTable(emmTest(pw, { delta: 1, adjust: "mvt" }), o.eq_mvt, 1e-12, { pTol: 3e-3, messages: true });
    expectTable(emmTest(pw, { delta: 1, side: ">", adjust: "mvt" }), o.ni_mvt, 1e-12, { pTol: 3e-3, messages: true });
    expectTable(emmTest(contrast(emm, "consec"), { delta: 1 }), o.consec_eq_mvt, 1e-12, { pTol: 3e-3, messages: true });
  });
  it("means with null and delta, intervals unaffected", () => {
    expectTable(emmTest(emm, { null: 8, delta: 0.5 }), o.emm_null_delta_eq, 1e-12, { pTol: 1e-14, messages: true, columns: true });
    expectTable(emmTest(emm, { null: 8, delta: 0.5, side: ">" }), o.emm_null_delta_ni, 1e-12, { pTol: 1e-14, messages: true });
    expectTable(emmTest(emm, { null: 8, delta: 0.5, side: "<" }), o.emm_null_delta_ns, 1e-12, { pTol: 1e-14, messages: true });
    expectTable(emmTest(emm, { null: [6, 7, 8, 9], delta: 0.5 }), o.emm_null_vec_delta, 1e-12, { pTol: 1e-14, messages: true });
    expectTable(emmSummary(emm, { infer: [true, true], null: 8, delta: 0.5 }), o.emm_both_delta, 1e-12, { pTol: 1e-14, messages: true, columns: true });
    expectTable(emmSummary(emm, { infer: [true, true], null: 8, delta: 0.5, side: ">" }), o.emm_both_delta_ni, 1e-12, { pTol: 1e-14, messages: true });
    // (tukey's intervals: R's qtukey to about 1e-10)
    expectTable(emmSummary(pw, { infer: [true, true], delta: 1 }), o.pw_both_delta, 1e-9, { pTol: 1e-14, messages: true });
    expectTable(emmConfint(pw, { delta: 1 } as any), o.pw_confint_delta, 1e-9, { messages: true });
  });
  it("delta 0, negative, huge, tiny, Inf; vectors and NaN are errors", () => {
    expectTable(emmTest(pw, { delta: 0 }), o.pw_delta0, 1e-12, { pTol: 1e-9, messages: true }); // (tukey: R's ptukey loses relative accuracy below 1e-4, 1.23.0 log 2.3)
    expectTable(emmTest(pw, { delta: 0, side: ">" }), o.pw_delta0_side, 1e-12, { pTol: 1e-14, messages: true });
    expectTable(emmTest(pw, { delta: -1 }), o.pw_delta_neg, 1e-12, { pTol: 1e-14, messages: true });
    expectTable(emmTest(pw, { delta: 1e300, adjust: "none" }), o.pw_delta_huge, 1e-12, { messages: true });
    expectTable(emmTest(pw, { delta: 1e300, side: ">", adjust: "none" }), o.pw_delta_huge_ni, 1e-12, { messages: true });
    expectTable(emmTest(pw, { delta: 1e-300, adjust: "none" }), o.pw_delta_tiny, 1e-12, { pTol: 1e-14, messages: true });
    expectTable(emmTest(pw, { delta: Infinity, adjust: "none" }), o.pw_delta_inf, 1e-12, { messages: true });
    expect(o.pw_delta_vec.error).toBeDefined();
    expect(() => emmTest(pw, { delta: [1, 2] as any })).toThrow(/delta/);
    expect(() => emmTest(pw, { delta: NaN })).toThrow(/delta/);
  });
  it("joint tests ignore delta", () => {
    const t = emmTest(pw, { joint: true, delta: 1 });
    const r = o.joint_delta.value.table[0];
    expect(t.data.df1).toEqual([r.df1]);
    // (R's table rounds F to three decimals: 121.836)
    expect(Math.abs((t.data["F.ratio"]![0] as number) - r["F.ratio"])).toBeLessThan(1e-3);
  });
  it("glm: z tests, the response scale", () => {
    const g = pairs(emmeans(glm("cnt ~ G + H", d1, { family: "poisson" }), "G"));
    expectTable(emmTest(g, { delta: Math.log(1.25) }), o.glm_eq, 1e-10, { pTol: 1e-12, messages: true, columns: true });
    expectTable(emmTest(g, { delta: Math.log(1.25), type: "response" }), o.glm_eq_resp, 1e-10, { pTol: 1e-12, messages: true, columns: true });
    expectTable(emmTest(g, { delta: Math.log(1.25), side: ">", type: "response" }), o.glm_ni_resp, 1e-10, { pTol: 1e-12, messages: true });
    const ge = emmeans(glm("cnt ~ G + H", d1, { family: "poisson" }), "G");
    expectTable(emmTest(ge, { null: Math.log(6), delta: Math.log(1.25), type: "response" }), o.glm_emm_resp, 1e-10, { pTol: 1e-12, messages: true });
    expectTable(emmSummary(ge, { infer: [true, true], null: Math.log(6), delta: Math.log(1.25), type: "response" }), o.glm_emm_resp_both, 1e-10, { pTol: 1e-12, messages: true, columns: true });
  });
  it("trt.vs.ctrl with delta", () => {
    const t = contrast(emm, "trt.vs.ctrl");
    expectTable(emmTest(t, { delta: 1 }), o.trt_eq, 1e-12, { pTol: 1e-13, messages: true });
    expectTable(emmTest(t, { delta: 1, side: ">" }), o.trt_ni, 1e-12, { pTol: 1e-13, messages: true });
  });
});

describe("delta, follow-up (log124 1b)", () => {
  const o = fx.delta2;
  it("the order of the annotations without delta (fix of 1.23.0)", () => {
    const g = pairs(emmeans(glm("cnt ~ G + H", d1, { family: "poisson" }), "G"));
    expectTable(emmTest(g, { side: ">", type: "response" }), o.order_nodelta, 1e-10, { pTol: 1e-12, messages: true });
    expectTable(emmTest(g, { side: ">", delta: 0.1, type: "response" }), o.order_delta, 1e-10, { pTol: 1e-12, messages: true });
    expectTable(emmSummary(g, { infer: [true, true], side: ">", type: "response" }), o.order_both_nodelta, 1e-10, { pTol: 1e-12, messages: true });
  });
  it("mvt for equivalence: the correlation of the statistics (Choice 15; R's error not imitated), R's for estimates of one sign", () => {
    const emm = emmeans(lm("y ~ G + H + z", d1), "G");
    const cc = contrast(emm, { a: [-1, 1, 0, 0], b: [1, 0, -1, 0] }, { adjust: "mvt" });
    const s = emmTest(cc, { delta: 1.6, adjust: "mvt" });
    const p = s.data["p.value"] as number[];
    // R: the correlation of the estimates (candidate 1, R's result equals it); rStats.js: the signs flipped (candidate 2,
    // computed in R with pmvt)
    expect(Math.abs(p[0]! - o.cand_corrAbsQ[0])).toBeLessThan(2e-5);
    expect(Math.abs(p[1]! - o.cand_corrAbsQ[1])).toBeLessThan(2e-5);
    expect(Math.abs(o.cc_eq_mvt_seed1.value.table[1]["p.value"] - o.cand_corrQ[1])).toBeLessThan(1e-12);
  });
  it("by groups, cross adjustment, side as numbers with intervals", () => {
    const pw2 = pairs(emmeans(lm("y ~ G * H + z", d1), "G", { by: "H" }));
    expectTable(emmTest(pw2, { delta: 1, adjust: "none" }), o.by_eq, 1e-12, { pTol: 1e-13, messages: true, columns: true });
    expectTable(emmTest(pw2, { delta: 1, adjust: "sidak" }), o.by_eq_sidak, 1e-12, { pTol: 1e-13, messages: true });
    expectTable(emmTest(pw2, { delta: 1, adjust: "sidak", crossAdjust: "bonferroni" }), o.by_eq_cross, 1e-12, { pTol: 1e-13, messages: true });
    expectTable(emmTest(emmeans(lm("y ~ G * H + z", d1), "G", { by: "H" }), { null: 8, delta: 1, side: 1 }), o.by_ni_null, 1e-12, { pTol: 1e-13, messages: true });
    expectTable(emmSummary(pw2, { infer: true, delta: 1, side: -1, adjust: "none" }), o.side_m1_both, 1e-12, { pTol: 1e-13, messages: true });
    expectTable(emmSummary(pw2, { infer: true, delta: 1, side: 2, adjust: "none" }), o.side_2_both, 1e-12, { pTol: 1e-13, messages: true });
    expectTable(emmSummary(pw2, { infer: true, delta: 1, side: "equivalence", adjust: "bonferroni", level: 0.9 }), o.side_eq_level, 1e-12, { pTol: 1e-13, messages: true });
  });
});

// the cows data of emmeans' vignette "messy-data" (drug nested in route)
const cows = {
  route: [...Array(5).fill("injection"), ...Array(9).fill("oral")] as string[],
  drug: [...Array(3).fill("Bovineumab"), ...Array(2).fill("Charloisazepam"), ...Array(4).fill("Angustatin"), ...Array(2).fill("Herefordmycin"), ...Array(3).fill("Mollycoddle")] as string[],
  resp: [34, 35, 34, 44, 43, 36, 33, 36, 32, 26, 25, 25, 24, 24],
  cnt: [2, 5, 3, 8, 6, 4, 9, 12, 7, 10, 3, 4, 6, 15],
  S: Array.from({ length: 14 }, (_, i) => ["s1", "s2", "s3"][i % 3]!),
};
const NOTE_COWS = "NOTE: A nesting structure was detected in the fitted model:\n    drug %in% route";
const linfctClose = (a: number[][], b: number[][], tol = 1e-13): void => {
  expect(a.length).toBe(b.length);
  a.forEach((row, i) => row.forEach((v, j) => expect(Math.abs(v - b[i]![j]!), `linfct[${i}][${j}]`).toBeLessThan(tol)));
};

describe("nesting (log124 2)", () => {
  const o = fx.nest;
  const fit = lm("resp ~ route + drug", cows);
  it("detection, the reference grid in the nests", () => {
    const rg = refGrid(fit);
    expect(rg.nesting).toEqual({ drug: ["route"] });
    expect(rg.messages).toEqual([o.cows_rg.messages.trim()]);
    expect(rg.messages![0]).toBe(NOTE_COWS);
    // (R's summary of a reference grid has no intervals; rStats.js's has, as in 1.23.0)
    expectTable(emmSummary(rg), o.cows_rg, 1e-12);
  });
  it("the means of the grouping factor, each weighting", () => {
    expectTable(emmSummary(emmeans(fit, "route")), o.cows_route, 1e-12, { messages: true, columns: true });
    linfctClose(emmeans(fit, "route").linfct, o.cows_route.value.linfct);
    for (const w of ["proportional", "cells", "outer", "flat"] as const) expectTable(emmSummary(emmeans(fit, "route", { weights: w })), o[`cows_route_${w === "proportional" ? "prop" : w}`], 1e-12, { messages: true });
  });
  it("the means of the nested factor carry the grouping factor", () => {
    expectTable(emmSummary(emmeans(fit, "drug")), o.cows_drug, 1e-12, { messages: true, columns: true });
    expectTable(emmSummary(emmeans(fit, "drug", { by: "route" })), o.cows_drug_by, 1e-12, { messages: true, columns: true });
    expectTable(emmSummary(emmeans(fit, "~ 1")), o.cows_overall, 1e-12, { messages: true });
    linfctClose(emmeans(fit, "~ 1").linfct, o.cows_overall.value.linfct);
  });
  // (tukey p values below 1e-4: R's ptukey is up to 1 % off (1.6482e-6 for 1.6336e-6 at k 5, df 9); rStats.js equals an
  // independent integration of the studentized range, log124 4)
  it("contrasts across and within the nests", () => {
    expectTable(emmSummary(pairs(emmeans(fit, "route"), { reverse: true })), o.cows_pairs_route, 1e-12, { pTol: 1e-12, messages: true });
    expectTable(emmSummary(pairs(emmeans(fit, "drug", { by: "route" }), { reverse: true })), o.cows_pairs_drug_by, 1e-10, { pTol: 3e-8, messages: true, columns: true });
    expectTable(emmSummary(pairs(emmeans(fit, "drug"))), o.cows_pairs_drug, 1e-10, { pTol: 3e-8, messages: true, columns: true });
    expectTable(emmSummary(pairs(emmeans(fit, "drug"), { by: null })), o.cows_pairs_drug_byNULL, 1e-10, { pTol: 3e-8, messages: true });
    // (dunnettx: exact in rStats.js, R's approximation, Choice 5)
    expectTable(emmSummary(contrast(emmeans(fit, "drug"), "trt.vs.ctrl")), o.cows_trt_drug, 1e-12, { pTol: 2e-3, messages: true });
    expectTable(emmSummary(contrast(emmeans(fit, "drug"), "eff")), o.cows_eff_drug, 1e-12, { pTol: 1e-13, messages: true });
  });
  it("nesting given, and null", () => {
    expectTable(emmSummary(emmeans(fit, "route", { nesting: null })), o.cows_nest_null, 1e-12, { messages: true, columns: true });
    const a = emmeans(fit, "route", { nesting: "drug %in% route" });
    expectTable(emmSummary(a), o.cows_nest_str, 1e-12, { messages: true });
    expect(a.messages).toEqual([]);
    expectTable(emmSummary(emmeans(fit, "route", { nesting: { drug: "route" } })), o.cows_nest_list, 1e-12, { messages: true });
  });
  const dt = {
    A: [...Array(6).fill("a1"), ...Array(6).fill("a2"), ...Array(6).fill("a3")] as string[],
    B: Array.from({ length: 18 }, (_, i) => (i % 2 === 0 ? "b1" : "b2")),
    y: [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9],
  };
  it("detection from the terms (A + A:B, A / B), none for A * B", () => {
    const t = lm("y ~ A + A:B", dt);
    expect(refGrid(t).nesting).toEqual({ B: ["A"] });
    expectTable(emmSummary(refGrid(t)), o.terms_rg, 1e-12);
    expectTable(emmSummary(emmeans(t, "B")), o.terms_B, 1e-12, { messages: true, columns: true });
    const ea = emmeans(t, "A");
    expectTable(emmSummary(ea), o.terms_A, 1e-12, { messages: true });
    expect(ea.messages).toContain("NOTE: Results may be misleading due to involvement in interactions");
    expectTable(emmSummary(pairs(emmeans(t, "B"))), o.terms_pairsB, 1e-10, { pTol: 3e-8, messages: true });
    expectTable(emmSummary(emmeans(t, "B", { nesting: null })), o.terms_null, 1e-12, { messages: true });
    expect(refGrid(lm("y ~ A / B", dt)).nesting).toEqual({ B: ["A"] });
    expect(refGrid(lm("y ~ A * B", dt)).nesting).toBeUndefined();
  });
  // the three-level hierarchy
  const d3 = {
    country: [...Array(12).fill("C1"), ...Array(12).fill("C2")] as string[],
    state: ["S1", "S2", "S3", "S4"].flatMap((v) => Array(6).fill(v)) as string[],
    city: ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"].flatMap((v) => Array(3).fill(v)) as string[],
    trt: Array.from({ length: 24 }, (_, i) => ["x", "y", "x", "y", "x", "y"][i % 6]!),
    x: [1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3, 0.5, 1.7, 2.1, 1.3, 0.6, 2.4],
    yy: [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9, 7.7, 8.1, 9.9, 8.4, 7.2, 10.1],
  };
  it("a hierarchy of three levels: the grid, staged averaging, the order of the annotation", () => {
    const f3 = lm("yy ~ country + state + city + trt + x", d3);
    const rg = refGrid(f3);
    expect(rg.messages![0]).toBe(o.h3_rg.messages.trim());
    expectTable(emmSummary(rg), o.h3_rg, 1e-12);
    for (const [k, spec] of [["h3_country", "country"], ["h3_state", "state"], ["h3_city", "city"], ["h3_trt", "trt"], ["h3_trt_country", "~ trt | country"]] as const) {
      expectTable(emmSummary(emmeans(f3, spec)), o[k], 1e-12, { messages: true, columns: true });
    }
    expectTable(emmSummary(pairs(emmeans(f3, "state"))), o.h3_pairs_state, 1e-10, { pTol: 3e-8, messages: true });
    expectTable(emmSummary(emmeans(f3, "state", { nesting: "state %in% country, city %in% (state*country)" })), o.h3_nest_given, 1e-12, { messages: true, columns: true });
    expectTable(emmSummary(emmeans(f3, "city", { nesting: "city %in% state" })), o.h3_nest_partial, 1e-12, { messages: true, columns: true });
  });
  it("glm and lmer", () => {
    const gf = glm("cnt ~ route + drug", cows, { family: "poisson" });
    expectTable(emmSummary(emmeans(gf, "route", { type: "response" })), o.glm_route, 1e-9, { messages: true });
    expectTable(emmSummary(pairs(emmeans(gf, "drug")), { type: "response" }), o.glm_drug_pairs, 1e-7, { pTol: 1e-8, messages: true });
    const mf = lmer("resp ~ route + drug + (1 | S)", cows);
    expectTable(emmSummary(emmeans(mf, "route")), o.lmer_route, 1e-6, { messages: true });
    // (tukey at df 7.06: R's ptukey is 1.5 % off for p near 1e-5, rStats.js equals an independent integration, log124 4)
    expectTable(emmSummary(pairs(emmeans(mf, "drug"))), o.lmer_drug_pairs, 1e-6, { pTol: 3e-7, messages: true });
  });
});

describe("nesting, follow-up (log124 2b)", () => {
  const o = fx.nest2;
  const fit = lm("resp ~ route + drug", cows);
  it("the weights of the overall mean and of the nested means (staged)", () => {
    for (const w of ["equal", "proportional", "outer", "cells", "flat"] as const) {
      expectTable(emmSummary(emmeans(fit, "~ 1", { weights: w })), o[`overall_${w}`], 1e-12, { messages: true });
      expectTable(emmSummary(emmeans(fit, "drug", { weights: w })), o[`drug_${w}`], 1e-12, { messages: true });
    }
    expect(o.route_vec.error).toBeDefined();
    expect(() => emmeans(fit, "route", { weights: [1, 2, 3, 4, 5] })).toThrow(/vector of weights/);
  });
  const cows2 = { ...cows };
  it("families of by groups of different sizes (the larger first)", () => {
    // (route's levels oral first: rStats.js orders a factor's levels by code points unless given, so relabel)
    const c2d = { ...cows2, route: cows.route.map((r) => (r === "oral" ? "a_oral" : "b_injection")) };
    const c2 = lm("resp ~ route + drug", c2d);
    const rel = (ref: any): any => ({ value: { ...ref.value, table: ref.value.table.map((r: any) => ({ ...r, route: r.route === "oral" ? "a_oral" : "b_injection" })) } });
    const pw = pairs(emmeans(c2, "drug", { by: "route" }));
    expectTable(emmSummary(pw), rel(o.fam_larger_first), 1e-10, { pTol: 3e-8, messages: true, columns: true });
    expectTable(emmSummary(pw, { adjust: "scheffe" }), rel(o.fam_scheffe), 1e-10, { pTol: 1e-12, messages: true });
    expectTable(emmSummary(pw, { adjust: "mvt" }), rel(o.fam_mvt), 1e-10, { pTol: 3e-3, messages: true });
    expectTable(emmSummary(emmeans(c2, "drug", { by: "route" })), rel(o.fam_emm_by), 1e-12, { messages: true, columns: true });
    expectTable(emmSummary(emmeans(c2, "drug", { by: "route" }), { infer: [true, true], adjust: "bonferroni" }), rel(o.fam_emm_by_bonf), 1e-12, { pTol: 1e-14, messages: true });
    expectTable(emmSummary(contrast(emmeans(c2, "drug", { by: "route" }), "trt.vs.ctrl")), rel(o.fam_consec), 1e-12, { pTol: 2e-3, messages: true });
  });
  it("joint tests with nesting", () => {
    const j = jointTests(fit);
    const r = o.cows_joint.value.table;
    expect(j.data["model term"]).toEqual(r.map((x: any) => x["model term"]));
    expect(j.data.df1).toEqual(r.map((x: any) => x.df1));
    (j.data["F.ratio"] as number[]).forEach((f, i) => expect(Math.abs(f - r[i]["F.ratio"])).toBeLessThan(6e-4)); // (R rounds F)
    (j.data["p.value"] as number[]).forEach((p, i) => expect(Math.abs(p - r[i]["p.value"]) / r[i]["p.value"]).toBeLessThan(1e-4));
    expect(() => jointTests(fit, { by: "route" })).toThrow(/by/);
    const d4 = {
      A: [...Array(12).fill("a1"), ...Array(12).fill("a2")] as string[],
      B: [0, 1].flatMap(() => ["b1", "b2", "b3"].flatMap((b) => Array(4).fill(b))) as string[],
      C: Array.from({ length: 24 }, (_, i) => (i % 2 === 0 ? "c1" : "c2")),
      y: [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9, 7.7, 8.1, 9.9, 8.4, 7.2, 10.1],
    };
    const f = lm("y ~ A * B + A:B:C", d4);
    expect(refGrid(f).nesting).toEqual({ C: ["A", "B"] });
    const j2 = jointTests(f);
    const r2 = o.t_AB_ABC_joint.value.table;
    expect(j2.data["model term"]).toEqual(r2.map((x: any) => x["model term"]));
    expect(j2.data.df1).toEqual(r2.map((x: any) => x.df1));
    (j2.data["F.ratio"] as number[]).forEach((v, i) => expect(Math.abs(v - r2[i]["F.ratio"])).toBeLessThan(6e-4));
    expectTable(emmSummary(emmeans(f, "C")), o.t_AB_ABC_C, 1e-12, { messages: true, columns: true });
    expectTable(emmSummary(emmeans(f, "A")), o.t_AB_ABC_A, 1e-12, { messages: true });
    expect(refGrid(lm("y ~ A:B", d4)).nesting).toBeUndefined();
    expect(refGrid(lm("y ~ A * B + A:C", d4)).nesting).toEqual({ C: ["A"] });
    expect(refGrid(lm("y ~ A * B + A:C", d4)).messages![0]).toBe(o.t_AB_AC.messages.trim());
  });
  it("emmeans of grids keeps the nesting; test(joint) per nest", () => {
    expectTable(emmSummary(emmeans(refGrid(fit), "route")), o.cows_rg_emm, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(emmeans(fit, "drug"), "route")), o.cows_rg_emm2, 1e-12, { messages: true });
    const t = emmTest(pairs(emmeans(fit, "drug", { by: "route" })), { joint: true });
    const r = o.cows_test_joint.value;
    expect(t.data.df1).toEqual(r.map((x: any) => x.df1));
    (t.data["F.ratio"] as number[]).forEach((f, i) => expect(Math.abs(f - r[i]["F.ratio"])).toBeLessThan(6e-4));
  });
  const yv = [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9, 7.7, 8.1, 9.9, 8.4, 7.2, 10.1];
  const g = [...Array(12).fill("g1"), ...Array(12).fill("g2")] as string[];
  it("detection probes from the data", () => {
    const P = [...["p1", "p2", "p4"].flatMap((v) => Array(4).fill(v)), ...["p3", "p4"].flatMap((v) => Array(6).fill(v))] as string[];
    expect(refGrid(lm("y ~ g + P", { g, P, y: yv })).nesting).toBeUndefined();
    expectTable(emmSummary(refGrid(lm("y ~ g + P", { g, P, y: yv }))), o.partial, 1e-12);
    const Q = g.map((v) => (v === "g1" ? "q1" : "q2"));
    const rq = refGrid(lm("y ~ g + Q + P", { g, Q, P, y: yv }));
    expect(rq.nesting).toEqual({ g: ["Q"] });
    expect(rq.messages![0]).toBe(o.relabel.messages.trim());
    expectTable(emmSummary(rq), o.relabel, 1e-12);
    const K = Array.from({ length: 24 }, (_, i) => ["k1", "k2", "k3"][i % 3]!);
    expect(refGrid(lm("y ~ g + K", { g, K, y: yv })).nesting).toBeUndefined();
  });
  it("a covariate, emtrends", () => {
    const P5 = [...["p1", "p2", "p3"].flatMap((v) => Array(4).fill(v)), ...["p4", "p5"].flatMap((v) => Array(6).fill(v))] as string[];
    const x = [1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3, 0.5, 1.7, 2.1, 1.3, 0.6, 2.4];
    const d5 = { g, P: P5, x, y: yv };
    expectTable(emmSummary(refGrid(lm("y ~ g + P + x", d5))), o.cov_rg, 1e-12);
    expectTable(emmSummary(emmeans(lm("y ~ g + P + x", d5), "g")), o.cov_g, 1e-12, { messages: true });
    const f5b = lm("y ~ g + P + g:x", d5);
    expectTable(emmSummary(emtrends(f5b, "g", { var: "x" })), o.trend_g, 1e-7, { messages: true, columns: true });
    expectTable(emmSummary(emtrends(f5b, "P", { var: "x" })), o.trend_P, 1e-7, { messages: true, columns: true });
  });
  it("nesting given for a crossed fit; errors", () => {
    const d4 = {
      A: [...Array(12).fill("a1"), ...Array(12).fill("a2")] as string[],
      B: [0, 1].flatMap(() => ["b1", "b2", "b3"].flatMap((b) => Array(4).fill(b))) as string[],
      C: Array.from({ length: 24 }, (_, i) => (i % 2 === 0 ? "c1" : "c2")),
      y: yv,
    };
    const f6 = lm("y ~ A + B + C", d4);
    expectTable(emmSummary(emmeans(f6, "B", { nesting: "B %in% A" })), o.given_crossed, 1e-12, { messages: true, columns: true });
    expectTable(emmSummary(emmeans(f6, "A", { nesting: "B %in% A" })), o.given_crossed_A, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(f6, "C", { nesting: { C: ["A", "B"] } })), o.given_list2, 1e-12, { messages: true, columns: true });
    expect(o.given_bad.error).toMatch(/Nonexistent/);
    expect(() => emmeans(f6, "B", { nesting: "B %in% Z" })).toThrow(/nonexistent/);
    expect(() => emmeans(f6, "B", { nesting: "B in A" })).toThrow(/%in%/);
    expect(() => emmeans(f6, "B", { nesting: "B %in% B" })).toThrow(/itself/);
    // (Choice 17: with a grid, nesting would be ignored)
    expect(() => emmeans(refGrid(f6), "B", { nesting: "B %in% A" })).toThrow(/built from the fit/);
    expect(() => jointTests(refGrid(f6), { nesting: null })).toThrow(/built from the fit/);
  });
});

describe("exclude and include (log124 3)", () => {
  const o = fx.excl;
  // (dunnettx: rStats.js's is the exact Dunnett distribution, R's an approximation up to 4 % off, Choice 5)
  const DX = 1e-2;
  const G5 = ["g1", "g2", "g3", "g4", "g5"].flatMap((g, i) => Array([4, 5, 3, 6, 4][i]!).fill(g)) as string[];
  const H5 = Array.from({ length: 22 }, (_, i) => (i % 2 === 0 ? "h1" : "h2"));
  const y5 = [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9, 7.7, 8.1, 9.9, 8.4];
  const fit = lm("y ~ G * H", { G: G5, H: H5, y: y5 });
  const emm = emmeans(fit, "G");
  const coefOf = (c: ReturnType<typeof contrast>, ref: any): void => {
    // R's coef(): one row per level, the levels' column then one column per contrast
    const rows = ref.value.coef as any[];
    const cols = Object.keys(rows[0]).slice(1);
    // ours: the contrast's linfct over the means = K L (L the means' rows): solve by the means' identity
    const id = contrast(emm, "identity");
    cols.forEach((_, j) => {
      const target = c.linfct[j]!;
      const comb = rows.map((r) => r[cols[j]!] as number);
      const lin = id.linfct[0]!.map((_, a) => comb.reduce((s, kv, i) => s + kv * id.linfct[i]![a]!, 0));
      lin.forEach((v, a) => expect(Math.abs(v - target[a]!), `coef ${j}`).toBeLessThan(1e-12));
    });
  };
  const methods = ["pairwise", "revpairwise", "trt.vs.ctrl", "trt.vs.ctrlk", "dunnett", "consec", "mean_chg", "eff", "del.eff", "identity", "trt.vs.ctrl1"] as const;
  for (const m of methods) {
    it(`${m}: exclude by position and by label, include`, () => {
      const pTol = m === "dunnett" || m.startsWith("trt") ? DX : m === "consec" || m === "mean_chg" ? 3e-3 : 3e-8;
      for (const [k, opt] of [["ex2", { exclude: 2 }], ["exlab", { exclude: ["g2", "g4"] }], ["in", { include: [1, 3, 5] }]] as const) {
        const c = contrast(emm, m, opt);
        coefOf(c, o[`${m}_${k}`]);
        expectTable(emmSummary(c), o[`${m}_${k}`], 1e-10, { pTol, messages: true });
      }
    });
  }
  it("pairs, reverse, ref, labels in any order", () => {
    expectTable(emmSummary(pairs(emm, { exclude: 2 })), o.pairs_ex, 1e-10, { pTol: 3e-8, messages: true });
    expectTable(emmSummary(pairs(emm, { include: ["g5", "g1", "g3"] })), o.pairs_in_lab, 1e-10, { pTol: 3e-8, messages: true });
    expectTable(emmSummary(pairs(emm, { reverse: true, exclude: 2 })), o.pairs_rev_ex, 1e-10, { pTol: 3e-8, messages: true });
    expectTable(emmSummary(contrast(emm, "trt.vs.ctrl", { ref: 3, exclude: 2 })), o.trt_ref3_ex2, 1e-10, { pTol: DX, messages: true });
    expectTable(emmSummary(contrast(emm, "trt.vs.ctrl", { ref: 3, include: [1, 3, 5] })), o.trt_ref3_in, 1e-10, { pTol: DX, messages: true });
    expectTable(emmSummary(contrast(emm, "trt.vs.ctrl", { ref: "g3", exclude: "g1" })), o.trt_ref_lab_ex, 1e-10, { pTol: DX, messages: true });
    expect(o.trt_ref_excluded.error).toMatch(/overlap/);
    expect(() => contrast(emm, "trt.vs.ctrl", { ref: 2, exclude: 2 })).toThrow(/excluded/);
    expect(() => contrast(emm, "trt.vs.ctrl", { ref: 1, include: [2, 3] })).toThrow(/excluded/);
    expect(() => contrast(emm, "trt.vs.ctrlk", { exclude: 5 })).toThrow(/excluded/);
  });
  it("errors where R ignores or gives NA rows (Choice 20)", () => {
    expect(o.both.error).toMatch(/both/);
    expect(() => contrast(emm, "pairwise", { exclude: 1, include: [2, 3] })).toThrow(/both/);
    for (const bad of ["zz", 9, -1, 0, 2.5]) expect(() => contrast(emm, "pairwise", { exclude: bad })).toThrow(/exclude/);
    expect(() => contrast(emm, "pairwise", { exclude: [1, 2, 3, 4, 5] })).toThrow(/fewer than 2/);
    expect(() => contrast(emm, "pairwise", { include: 3 })).toThrow(/fewer than 2/);
    expect(() => contrast(emm, "pairwise", { include: [] })).toThrow(/fewer than 2/);
    expect(() => contrast(emm, "eff", { include: 3 })).toThrow(/fewer than 2/);
    expect(contrast(emm, "identity", { include: 3 }).linfct.length).toBe(1);
    expectTable(emmSummary(contrast(emm, "eff", { include: [2, 4] })), o.two_left_eff, 1e-10, { pTol: 1e-12, messages: true });
    expect(() => contrast(emm, "poly", { include: [2, 4] })).toThrow(/poly/);
    expect(() => contrast(emm, { a: [1, -1, 0, 0, 0] }, { exclude: 3 })).toThrow(/given coefficients/);
    const emm3 = emmeans(fit, "~ G * H");
    expect(() => contrast(emm3, "eff", { interaction: ["consec", "pairwise"], exclude: 2 })).toThrow(/fewer|invalid/);
    // duplicates count once (R's family is inconsistent): the same as exclude = 2
    expect(emmSummary(pairs(emm, { exclude: [2, 2] }))).toEqual(emmSummary(pairs(emm, { exclude: 2 })));
  });
  it("by groups and simple; scheffe ranks", () => {
    const emm2 = emmeans(fit, "G", { by: "H" });
    expectTable(emmSummary(pairs(emm2, { exclude: "g3" })), o.by_ex, 1e-10, { pTol: 3e-8, messages: true, columns: true });
    expectTable(emmSummary(contrast(emm2, "trt.vs.ctrl", { exclude: [2, 5] })), o.by_trt_ex, 1e-10, { pTol: DX, messages: true });
    expectTable(emmSummary(contrast(emmeans(fit, "~ G * H"), "pairwise", { simple: "G", exclude: 2 })), o.simple_ex, 1e-10, { pTol: 3e-8, messages: true });
    expectTable(emmSummary(pairs(emm, { exclude: [2, 4] }), { adjust: "scheffe" }), o.pairs_ex_scheffe, 1e-10, { pTol: 1e-12, messages: true });
    expectTable(emmSummary(contrast(emm, "eff", { exclude: 2 }), { adjust: "scheffe" }), o.eff_ex_scheffe, 1e-10, { pTol: 1e-12, messages: true });
    const ci = emmConfint(pairs(emm, { exclude: [2, 4] }));
    expectTable(ci, { value: { table: o.pairs_ex_ci.value.ci, mesg: o.pairs_ex_ci.value.mesg } }, 1e-8, { messages: true });
  });
});
