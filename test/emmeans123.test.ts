// Estimated marginal means and contrasts (1.23.0) against R's emmeans 2.0.4, pbkrtest and lmerTest: reference grids,
// weights, at, covReduce, covKeep, nuisance, offsets, the contrast methods and adjustments, glm's response scale and
// regrid, transformed responses, lmer's Kenward-Roger and Satterthwaite df, joint tests, emtrends, multivariate
// responses and emmip's data (test/fixtures/emmeans123.json from oracle/emmeans123.R; the behaviour in
// experiments/emmeans123-log.md and oracle/emmeans-behaviour.md).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, lm } from "../src/index.js";
import { glmer, lmer } from "../src/entries/mixed.js";
import { manova } from "../src/entries/multivariate.js";
import {
  contrast, emmConfint, emmeans, emmSummary, emmTest, emtrends, jointTests, pairs, refGrid, regrid, type EmmSummary,
} from "../src/entries/emmeans.js";
import { emmipData, emmPlotData } from "../src/entries/plot.js";
import { kenwardRogerAt } from "../src/models/kenwardRoger.js";
import { lmerInternals } from "../src/models/lmer.js";
import { equicorrelatedExceedance } from "../src/distributions/mvt.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/emmeans123.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));

/** The rows of a reference result (a summary, an interval table, a plain table) */
function rowsOf(ref: any): any[] {
  const v = ref?.value ?? ref;
  return Array.isArray(v) ? v : (v.summary ?? v.ci ?? v.grid);
}

/**
 * Compares a summary with R's rows: every numeric column within `tol` relative to max(|R|, 1) (`pTol` for p values,
 * absolute), every label column equal, and R's annotations when `messages` is given.
 */
function expectTable(s: EmmSummary, ref: any, tol = 1e-12, opts: { pTol?: number; skip?: string[]; messages?: boolean } = {}): void {
  const rows = rowsOf(ref);
  expect(rows, "reference rows").toBeDefined();
  const cols = Object.keys(rows[0]).filter((c) => !(opts.skip ?? []).includes(c) && c !== ".wgt.");
  for (const c of cols) {
    const ours = s.data[c];
    expect(ours, `column ${c}`).toBeDefined();
    expect(ours!.length, `rows of ${c}`).toBe(rows.length);
    rows.forEach((r: any, i: number) => {
      const e = r[c];
      const o = ours![i];
      if (typeof e === "number" || e === "Inf" || e === null || e === "NA") {
        const ev = num(e);
        const ov = Number(o);
        if (Number.isNaN(ev)) expect(ov, `${c}[${i}]`).toBeNaN();
        else if (!Number.isFinite(ev)) expect(ov, `${c}[${i}]`).toBe(ev);
        else if (c === "p.value" && opts.pTol !== undefined) expect(Math.abs(ov - ev), `${c}[${i}]`).toBeLessThanOrEqual(opts.pTol);
        else expect(Math.abs(ov - ev) / Math.max(Math.abs(ev), 1), `${c}[${i}] ${ov} vs ${ev}`).toBeLessThanOrEqual(tol);
      } else expect(String(o).trim(), `${c}[${i}]`).toBe(String(e).trim());
    });
  }
  if (opts.messages === true) {
    const m = ref.value?.mesg;
    expect(s.messages).toEqual(m === undefined ? [] : [m].flat());
  }
}

// ---------------------------------------------------------------------------------------------------------------
describe("reference grids and weights (lm, log 1)", () => {
  const o = fx.grid;
  const d = {
    A: ["a1", "a1", "a2", "a2", "a2", "a3", "a3", "a3", "a3", "a1", "a1", "a1", "a2", "a2", "a3"],
    B: [...Array(9).fill("b1"), ...Array(6).fill("b2")],
    x: [2.1, 3.4, 1.8, 4.0, 2.9, 3.3, 5.1, 2.2, 4.4, 3.8, 1.5, 2.7, 4.9, 3.1, 2.4],
    y: [10.2, 12.9, 14.1, 17.3, 15.0, 18.8, 23.1, 16.0, 21.5, 13.7, 9.8, 12.2, 20.4, 17.9, 19.6],
  };
  const fit = lm("y ~ A * B + x", d);
  it("ref_grid: the grid, its frequencies and predictions", () => {
    const rg = refGrid(fit);
    expect(rg.weights).toEqual(o.rg.grid.map((r: any) => r[".wgt."]));
    expectTable(emmSummary(rg), { value: { summary: o.rg.summary } });
  });
  for (const w of ["equal", "proportional", "outer", "cells", "flat"] as const) {
    it(`weights ${w}`, () => {
      const e = emmeans(fit, "A", { weights: w });
      // (experiment 1 did not record R's annotations)
      expectTable(emmSummary(e), o[`A_${w}`], 1e-12);
      e.linfct.forEach((row, i) => row.forEach((v, j) => expect(Math.abs(v - o[`A_${w}`].value.linfct[i][j])).toBeLessThan(1e-13)));
    });
  }
  it("by, at, covReduce, nuisance", () => {
    expectTable(emmSummary(emmeans(fit, "B")), o.B_equal);
    expectTable(emmSummary(emmeans(fit, "~ A | B")), o.A_by_B);
    expectTable(emmSummary(emmeans(fit, "A", { by: "B" })), o.A_by_B_spec);
    expectTable(emmSummary(emmeans(fit, "A", { at: { x: [2] } })), o.A_at_x);
    expectTable(emmSummary(emmeans(fit, "~ A * x", { at: { x: [2, 4] } })), o.A_x_at2);
    expectTable(emmSummary(emmeans(fit, "A", { covReduce: "median" })), o.A_covreduce_median);
    expectTable(emmSummary(emmeans(fit, "~ A | x", { covReduce: "range" })), o.A_covreduce_range);
    expectTable(emmSummary(emmeans(fit, "A", { at: { B: ["b2"] } })), o.A_at_B);
    expectTable(emmSummary(emmeans(fit, "A", { nuisance: ["B"] })), o.A_nuisance_B);
    expectTable(emmSummary(emmeans(fit, "A", { nuisance: ["B"], weights: "proportional", wtNuis: "proportional" })), o.A_nuisance_B_prop);
    expectTable(emmSummary(emmeans(lm("y ~ A * x", d), "A")), o.fit2_A);
  });
  it("summary: level, infer, null, side", () => {
    const e = emmeans(fit, "A");
    expectTable(emmSummary(e, { level: 0.9 }), o.A_level90);
    expectTable(emmSummary(e, { infer: [true, true], null: 15 }), o.A_infer);
    expectTable(emmSummary(e, { infer: [false, true], null: 15, side: ">" }), o.A_infer_side);
  });
  it("the note on interactions", () => {
    expect(emmeans(fit, "A").messages).toEqual(["NOTE: Results may be misleading due to involvement in interactions"]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
describe("contrast methods and adjustments (lm, log 2)", () => {
  const o = fx.contrast;
  const d = {
    G: [...Array(4).fill("g1"), ...Array(5).fill("g2"), ...Array(3).fill("g3"), ...Array(6).fill("g4")],
    H: ["h1", "h2", "h1", "h2", "h1", "h1", "h2", "h2", "h1", "h1", "h2", "h2", "h1", "h2", "h1", "h2", "h1", "h2"],
    z: [1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3],
    y: [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9],
  };
  const fit = lm("y ~ G + H + z", d);
  const emm = emmeans(fit, "G");
  // tukey: R's ptukey loses relative accuracy for p below 1e-8 (oracle/emmeans-behaviour.md, departures)
  const P_TUKEY = 1e-9;
  const cases: [string, Parameters<typeof contrast>[1], Parameters<typeof contrast>[2], number?][] = [
    ["pairwise", "pairwise", {}, P_TUKEY], ["revpairwise", "revpairwise", {}, P_TUKEY], ["trt_vs_ctrl_ref3", "trt.vs.ctrl", { ref: 3 }],
    ["trt_vs_ctrlk", "trt.vs.ctrlk", {}], ["poly", "poly", {}], ["eff", "eff", {}], ["del_eff", "del.eff", {}],
    ["identity", "identity", {}], ["custom", { g1vsrest: [1, -1 / 3, -1 / 3, -1 / 3], g2g3: [0, 1, -1, 0] }, {}],
  ];
  for (const [k, m, opts, pTol] of cases) {
    it(k, () => {
      const c = contrast(emm, m, opts);
      // (dunnettx differs from R: the exact distribution, checked below)
      const skip = c.adjust === "dunnettx" || c.adjust === "mvt" ? ["p.value"] : [];
      expectTable(emmSummary(c), o[k], 1e-12, { ...(pTol === undefined ? {} : { pTol }), skip, messages: true });
    });
  }
  for (const a of ["tukey", "sidak", "bonferroni", "holm", "hochberg", "hommel", "BH", "BY", "fdr", "scheffe", "none"]) {
    it(`adjust ${a}`, () => {
      expectTable(emmSummary(pairs(emm), { adjust: a }), o[`adj_${a}`], 1e-12, { ...(a === "tukey" ? { pTol: P_TUKEY } : {}), messages: true });
      expectTable(emmConfint(pairs(emm), { adjust: a }), o[`ci_${a}`], a === "tukey" ? 1e-9 : 1e-12, { messages: true });
    });
  }
  it("replaced adjustments and the means' families", () => {
    expectTable(emmSummary(contrast(emm, "trt.vs.ctrl"), { adjust: "tukey" }), o.trt_tukey, 1e-12, { messages: true });
    expectTable(emmSummary(contrast(emm, "poly"), { adjust: "scheffe" }), o.poly_scheffe, 1e-12, { messages: true });
    expectTable(emmSummary(contrast(emm, "eff"), { adjust: "scheffe" }), o.eff_scheffe, 1e-12, { messages: true });
    expectTable(emmSummary(emm, { adjust: "bonferroni", infer: [true, true], null: 8 }), o.emm_bonf, 1e-12, { messages: true });
    expectTable(emmConfint(emm, { adjust: "tukey" }), o.emm_tukey_ci, 1e-12, { messages: true });
    expectTable(emmConfint(emm, { adjust: "sidak" }), o.emm_sidak_ci, 1e-12, { messages: true });
  });
  it("by groups, interaction and simple contrasts", () => {
    const fit2 = lm("y ~ G * H", d);
    const emm2 = emmeans(fit2, "~ G | H");
    expectTable(emmSummary(pairs(emm2)), o.pairs_by, 1e-12, { messages: true, pTol: 1e-9 });
    expectTable(emmSummary(pairs(emm2), { adjust: "bonferroni" }), o.pairs_by_bonf, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(emm2), { adjust: "bonferroni", by: null }), o.pairs_by_combine, 1e-12, { messages: true });
    const emm2b = emmeans(fit2, "~ G * H");
    expectTable(emmSummary(contrast(emm2b, "eff", { interaction: "pairwise" })), o.interaction_pairwise);
    expectTable(emmSummary(contrast(emm2b, "eff", { interaction: ["poly", "consec"] })), o.interaction_poly_consec);
    expectTable(emmSummary(pairs(emm2b, { simple: "G" })), o.pairs_simple_G, 1e-12, { messages: true, pTol: 1e-9 });
    expectTable(emmSummary(contrast(emm2b, "consec", { by: "H" })), o.contrast_by_H, 1e-12, { skip: ["p.value"], messages: true });
  });
  it("the contrast coefficients", () => {
    const pw = contrast(emm, "mean_chg");
    expect(emmSummary(pw).data.contrast).toEqual(["g1|g2", "g2|g3", "g3|g4"]);
    const emmL = emm.linfct;
    const ref = o.mean_chg.value.linfct as number[][];
    pw.linfct.forEach((row, i) => row.forEach((v, j) => expect(Math.abs(v - ref[i]![j]!)).toBeLessThan(1e-13)));
    expect(emmL.length).toBe(4);
  });
  it("mvt: within R's Monte Carlo error", () => {
    // R's values are Monte Carlo (absolute error about 1e-3, mvtnorm's default); rStats.js's deterministic ones
    const s = emmSummary(pairs(emm), { adjust: "mvt" });
    (s.data["p.value"] as number[]).forEach((p, i) => expect(Math.abs(p - o.adj_mvt.value.summary[i]["p.value"])).toBeLessThan(1e-3));
    const c = emmSummary(contrast(emm, "consec"));
    (c.data["p.value"] as number[]).forEach((p, i) => expect(Math.abs(p - o.consec.value.summary[i]["p.value"])).toBeLessThan(1e-3));
  });
});

// ---------------------------------------------------------------------------------------------------------------
describe("glm and transformed responses (log 3)", () => {
  const o = fx.glm;
  const A = [...Array(10).fill("a1"), ...Array(10).fill("a2"), ...Array(10).fill("a3")];
  const x = [0.5, 1.2, -0.3, 0.8, 2.1, -1.0, 0.0, 1.5, -0.7, 0.9, 1.1, -0.2, 0.6, 1.9, -1.4, 0.3, 0.7, -0.5, 1.6, 0.1, -0.8, 0.4, 1.3, -0.1, 2.4, 0.2, -1.2, 1.0, 0.5, -0.6];
  const yb = [0, 1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1];
  const fb = glm("yb ~ A + x", { A, x, yb }, { family: "binomial" });
  const eb = emmeans(fb, "A");
  it("binomial: link and response scales, odds ratios", () => {
    expectTable(emmSummary(eb), o.b_link, 1e-12, { messages: true });
    expectTable(emmSummary(eb, { type: "response" }), o.b_resp, 1e-12, { messages: true });
    expectTable(emmSummary(eb, { type: "response", infer: [true, true] }), o.b_resp_infer, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(eb)), o.b_pairs_link, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(eb), { type: "response" }), o.b_pairs_resp, 1e-12, { messages: true });
    expectTable(emmConfint(pairs(eb), { type: "response" }), o.b_pairs_resp_ci, 1e-8, { messages: true });
    expectTable(emmSummary(contrast(eb, "eff"), { type: "response" }), o.b_eff_resp, 1e-12, { messages: true });
  });
  it("regrid", () => {
    expectTable(emmSummary(regrid(eb)), o.b_regrid, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(regrid(eb))), o.b_regrid_pairs, 1e-12, { messages: true });
    expectTable(emmSummary(regrid(eb, { transform: "log" })), o.b_regrid_log, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(regrid(eb, { transform: "log" })), { type: "response" }), o.b_regrid_log_pairs_resp, 1e-12, { messages: true });
    expectTable(emmSummary(regrid(eb, { transform: "logit" }), { type: "response" }), o.b_regrid_logit_resp, 1e-12, { skip: ["response"] });
  });
  it("probit and cloglog", () => {
    const B = ["b1", "b1", "b1", "b2", "b2", "b2", "b3", "b3", "b3"];
    const succ = [3, 5, 4, 7, 8, 6, 9, 9, 7];
    const tot = [10, 10, 9, 12, 11, 10, 12, 11, 9];
    const d2 = { B, w: [0.1, 0.5, 0.9, 0.2, 0.4, 0.8, 0.3, 0.6, 0.7], succ, fail: succ.map((s, i) => tot[i]! - s) };
    const fp = glm("cbind(succ, fail) ~ B + w", d2, { family: "binomial", link: "probit" });
    expectTable(emmSummary(emmeans(fp, "B"), { type: "response" }), o.p_resp, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(emmeans(fp, "B")), { type: "response" }), o.p_pairs_resp, 1e-12, { messages: true });
    const fc = glm("cbind(succ, fail) ~ B + w", d2, { family: "binomial", link: "cloglog" });
    expectTable(emmSummary(emmeans(fc, "B"), { type: "response" }), o.cl_resp, 1e-10, { messages: true });
  });
  const C = [...Array(4).fill("c1"), ...Array(4).fill("c2"), ...Array(4).fill("c3")];
  const v = [0.3, -0.2, 0.5, 0.1, -0.4, 0.2, 0.6, -0.1, 0.0, 0.4, -0.3, 0.7];
  const tt = [1.0, 2.0, 1.5, 3.0, 2.5, 1.2, 2.2, 3.1, 1.8, 2.6, 3.3, 2.4];
  const d3 = { C, v, cnt: [2, 5, 3, 8, 6, 4, 9, 12, 7, 11, 14, 10], tt };
  it("poisson offsets: in the formula, as the argument, offset = 0, at", () => {
    const fo = glm("cnt ~ C + v + offset(log(tt))", d3, { family: "poisson" });
    refGrid(fo).offset.forEach((x, i) => expect(Math.abs(x - o.o_rg.value.grid[i][".offset."])).toBeLessThan(1e-15));
    expectTable(emmSummary(emmeans(fo, "C")), o.o_link, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(fo, "C"), { type: "response" }), o.o_resp, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(fo, "C", { offset: 0 }), { type: "response" }), o.o_offset0, 1e-12);
    expectTable(emmSummary(emmeans(fo, "C", { at: { tt: [1] } }), { type: "response" }), o.o_at_tt1, 1e-12);
    expectTable(emmSummary(pairs(emmeans(fo, "C")), { type: "response" }), o.o_pairs_resp, 1e-12, { messages: true });
    const fa = glm("cnt ~ C + v", d3, { family: "poisson", offset: tt.map(Math.log) });
    expectTable(emmSummary(emmeans(fa, "C")), o.a_link, 1e-12);
    expectTable(emmSummary(emmeans(fa, "C", { offset: 0 })), o.a_offset0, 1e-12);
  });
  it("df by family: quasipoisson Inf, Gamma the residual df", () => {
    expectTable(emmSummary(emmeans(glm("cnt ~ C + v", d3, { family: "quasipoisson" }), "C")), o.q_link, 1e-12);
    expectTable(emmSummary(emmeans(glm("cnt ~ C + v", d3, { family: "quasipoisson" }), "C"), { type: "response" }), o.q_resp, 1e-12);
    expectTable(emmSummary(emmeans(glm("tt ~ C + v", d3, { family: "Gamma", link: "log" }), "C")), o.g_link, 1e-10);
    expectTable(emmSummary(emmeans(glm("tt ~ C + v", d3, { family: "Gamma", link: "log" }), "C"), { type: "response" }), o.g_resp, 1e-10);
    expectTable(emmSummary(emmeans(glm("tt ~ C + v", d3, { family: "Gamma" }), "C"), { type: "response" }), o.gi_resp, 1e-10, { messages: true });
    expectTable(emmSummary(pairs(emmeans(glm("tt ~ C + v", d3, { family: "Gamma" }), "C")), { type: "response" }), o.gi_pairs_resp, 1e-10, { messages: true });
    expectTable(emmSummary(emmeans(glm("tt ~ C + v", d3, { family: "gaussian" }), "C")), o.gau_link, 1e-12);
  });
  it("transformed responses of lm", () => {
    const yl = [1.1, 1.5, 1.3, 2.0, 1.8, 1.6, 2.4, 2.7, 2.2, 2.5, 3.0, 2.6].map(Math.exp);
    const d4 = { C, v, yl };
    const t = (f: string): ReturnType<typeof emmeans> => emmeans(lm(f, d4), "C");
    expectTable(emmSummary(t("log(yl) ~ C + v")), o.l_link, 1e-12, { messages: true });
    expectTable(emmSummary(t("log(yl) ~ C + v"), { type: "response" }), o.l_resp, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(t("log(yl) ~ C + v")), { type: "response" }), o.l_pairs_resp, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(regrid(t("log(yl) ~ C + v")))), o.l_regrid_pairs, 1e-12, { messages: true });
    expectTable(emmSummary(t("sqrt(yl) ~ C + v"), { type: "response" }), o.s_resp, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(t("sqrt(yl) ~ C + v")), { type: "response" }), o.s_pairs_resp, 1e-12, { messages: true });
    expectTable(emmSummary(t("log(yl + 1) ~ C + v"), { type: "response" }), o.l1_resp, 1e-12, { messages: true });
    expectTable(emmSummary(t("log10(yl) ~ C + v"), { type: "response" }), o.l10_resp, 1e-12, { messages: true });
    expectTable(emmSummary(t("log2(yl) ~ C + v"), { type: "response" }), o.l2_resp, 1e-12, { messages: true });
    expectTable(emmSummary(t("I(yl / 10) ~ C + v"), { type: "response" }), o.sc_resp, 1e-12, { messages: true });
    expectTable(emmSummary(t("1 / yl ~ C + v"), { type: "response" }), o.inv_resp, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(lm("exp(v) ~ C", d4), "C"), { type: "response" }), o.exp_resp, 1e-12, { messages: true });
  });
});

// ---------------------------------------------------------------------------------------------------------------
describe("lmer: Kenward-Roger, Satterthwaite, asymptotic; glmer (log 4-5)", () => {
  const o = fx.lmer;
  const d = o.data as any[];
  const data = { S: d.map((r) => r.S), A: d.map((r) => r.A), t: d.map((r) => r.t), I: d.map((r) => r.I), y: d.map((r) => r.y) };
  const forms: Record<string, [string, boolean, number]> = {
    ri: ["y ~ A + t + (1 | S)", true, 1e-7], rs: ["y ~ A * t + (1 + t | S)", true, 2e-4], cr: ["y ~ A + t + (1 | S) + (1 | I)", true, 1e-6], ml: ["y ~ A + t + (1 | S)", false, 1e-7],
  };
  for (const [nm, [f, reml, tol]] of Object.entries(forms)) {
    it(`${nm}: the means and pairs with each df method (the fits' θ differ from lme4's by the optimiser)`, () => {
      const fit = lmer(f, data, { REML: reml });
      for (const m of ["kenward-roger", "satterthwaite", "asymptotic"] as const) {
        const e = emmeans(fit, "A", { lmerDf: m });
        expectTable(emmSummary(e), o[nm][`emm_${m}`], tol, { messages: true });
        expectTable(emmSummary(pairs(e)), o[nm][`pairs_${m}`], tol, { messages: true, pTol: tol });
        const jt = jointTests(fit, { lmerDf: m });
        const ref = o[nm][`joint_${m}`].value as any[];
        ref.forEach((r, i) => {
          expect(jt.data["model term"]![i]).toBe(r["model term"]);
          // (R rounds df2 to 2 decimals and F to 3 digits in its table)
          if (m === "asymptotic") expect(jt.data.df2![i]).toBe(Infinity);
          else expect(Math.abs(Number(jt.data.df2![i]) - num(r.df2))).toBeLessThan(0.006);
          expect(Math.abs(Number(jt.data["F.ratio"]![i]) - r["F.ratio"]) / r["F.ratio"]).toBeLessThan(1e-3);
          expect(Math.abs(Number(jt.data["p.value"]![i]) - r["p.value"]) / r["p.value"]).toBeLessThan(Math.max(1e-6, 30 * tol));
        });
      }
      expectTable(emmSummary(emmeans(fit, "A")), o[nm].emm_default, tol);
    });
    it(`${nm}: vcovAdj, W and get_Lb_ddf at lme4's θ and σ (1e-9)`, () => {
      const fit = lmer(f, data, { REML: true });
      const s = lmerInternals(fit).structure;
      const ref = o[nm];
      // (an ML fit: Φ of the ML fit in the df, P and W of the REML refit; the REML estimates come from ri)
      const theta = nm === "ml" ? o.ri.theta : ref.theta;
      const sigma = nm === "ml" ? o.ri.sigma : ref.sigma;
      const kr = kenwardRogerAt(s, [theta].flat(), sigma, nm === "ml" ? ref.vcov : undefined);
      const adj = ref.adj.value.vcovAdj as number[][];
      adj.forEach((row, i) => row.forEach((v, j) => expect(Math.abs(kr.vcovAdj[i]![j]! - v) / Math.abs(adj[i]![i]!)).toBeLessThan(1e-9)));
      const L = ref.emm_default.value.linfct as number[][];
      L.forEach((l, i) => expect(Math.abs(kr.ddf([l]) - ref.Lb_ddf.value[i]) / ref.Lb_ddf.value[i]).toBeLessThan(1e-9));
      const Lc = [L[1]!.map((v, j) => v - L[0]![j]!), L[2]!.map((v, j) => v - L[0]![j]!)];
      expect(Math.abs(kr.ddf(Lc) - ref.Lb_ddf_joint.value) / ref.Lb_ddf_joint.value).toBeLessThan(1e-9);
    });
  }
  it("joint df: the smallest df of an orthonormal basis of the rows (log 5)", () => {
    const j = fx.joint2;
    const fit = lmer("y ~ A + t + (1 | S)", data);
    for (const m of ["kenward-roger", "satterthwaite"] as const) {
      const emm = emmeans(fit, "A", { lmerDf: m });
      const pw = emmTest(contrast(emm, "pairwise"), { joint: true });
      expect(Math.abs(Number(pw.data.df2![0]) - Math.min(...j.ri[`${m}_pairwise`][m === "kenward-roger" ? "kr" : "sat"]))).toBeLessThan(1e-6);
      const rev = emmTest(contrast(emm, { c2: [1, -2, 1], c1: [1, 0, -1] }), { joint: true });
      expect(Math.abs(Number(rev.data.df2![0]) - Math.min(...j.ri[`${m}_rev`][m === "kenward-roger" ? "kr" : "sat"]))).toBeLessThan(1e-6);
    }
  });
  it("emtrends of lmer", () => {
    const fit = lmer("y ~ A * t + (1 + t | S)", data);
    expectTable(emmSummary(emtrends(fit, "A", { var: "t", covKeep: 0 })), o.rs_trends, 2e-4);
    expectTable(emmSummary(emmeans(fit, "~ A | t", { at: { t: [0, 1] } })), o.rs_at_t, 2e-4);
  });
  it("glmer: asymptotic, the response scale (glmer's estimates differ from lme4's by about 1e-3 here)", () => {
    const med = [...data.y].sort((a, b) => a - b)[Math.floor(data.y.length / 2)]!;
    const db = { ...data, yb: data.y.map((v: number) => (v > med ? 1 : 0)) };
    const gb = glmer("yb ~ A + t + (1 | S)", db, { family: "binomial" });
    expectTable(emmSummary(emmeans(gb, "A")), o.gb.link, 1e-2, { messages: true });
    expectTable(emmSummary(emmeans(gb, "A"), { type: "response" }), o.gb.resp, 1e-2, { messages: true });
    expectTable(emmSummary(pairs(emmeans(gb, "A")), { type: "response" }), o.gb.pairs_resp, 1e-2, { messages: true, pTol: 2e-3 });
  });
});

// ---------------------------------------------------------------------------------------------------------------
describe("emtrends, joint tests, covKeep, ~ 1, multivariate responses, emmip (log 6)", () => {
  const o = fx.misc;
  const d = {
    G: [...Array(6).fill("g1"), ...Array(5).fill("g2"), ...Array(7).fill("g3")],
    x: [1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 1.0, 2.2, 3.9, 4.1, 5.7, 0.8, 1.9, 2.8, 3.3, 4.6, 5.2, 6.9],
    k: [0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0],
    y: [3.1, 4.0, 5.2, 6.1, 6.8, 8.2, 2.9, 3.6, 5.5, 5.1, 7.4, 2.0, 3.8, 5.0, 5.9, 7.7, 8.6, 11.3],
    y2: [1.0, 1.4, 1.1, 2.2, 1.9, 2.6, 0.7, 1.5, 1.8, 2.0, 2.4, 0.5, 1.3, 1.2, 2.1, 2.5, 2.2, 3.4],
  };
  it("emtrends: difference quotients, delta, degrees, log(x), glm, the response scale", () => {
    const f1 = lm("y ~ G * x", d);
    expectTable(emmSummary(emtrends(f1, "G", { var: "x" })), o.tr1);
    expectTable(emmSummary(pairs(emtrends(f1, "G", { var: "x" }))), o.tr1_pairs, 1e-12, { pTol: 1e-12 });
    expectTable(emmSummary(emtrends(f1, "G", { var: "x", deltaVar: 0.5 })), o.tr1_delta);
    const f2 = lm("y ~ G * poly(x, 2)", d);
    expectTable(emmSummary(emtrends(f2, "G", { var: "x" })), o.tr2, 1e-11);
    expectTable(emmSummary(emtrends(f2, "~ G | x", { var: "x", at: { x: [2, 5] } })), o.tr2_at, 1e-11);
    expectTable(emmSummary(emtrends(f2, "~ degree | G", { var: "x", maxDegree: 2 })), o.tr2_deg2, 1e-10);
    const f3 = lm("y ~ G * log(x)", d);
    expectTable(emmSummary(emtrends(f3, "G", { var: "x" })), o.tr3, 1e-12);
    expectTable(emmSummary(emtrends(f3, "G", { var: "log(x)" })), o.tr3_logvar, 1e-12);
    const fg = glm("k ~ G + x", d, { family: "binomial" });
    expectTable(emmSummary(emtrends(fg, "G", { var: "x" })), o.trg);
    expectTable(emmSummary(emtrends(fg, "G", { var: "x", regrid: "response" })), o.trg_resp, 1e-9);
    expectTable(emmSummary(emtrends(f1, "~ 1", { var: "x" })), o.tr_overall, 1e-12, { messages: true });
  });
  it("joint_tests and test(joint) of lm and glm", () => {
    const f4 = lm("y ~ G * x + k", d);
    // (R rounds F.ratio in its table)
    const near = (s: EmmSummary, ref: any): void => expectTable(s, ref, 1e-12, { skip: ["F.ratio", "Chisq", "note"] });
    near(jointTests(f4), o.jt_lm);
    near(jointTests(f4, { by: "G" }), o.jt_lm_by);
    near(jointTests(lm("y ~ G + x", d)), o.jt_lm_add);
    const fg = glm("k ~ G + x", d, { family: "binomial" });
    near(jointTests(fg), o.jt_glm);
    near(emmTest(pairs(emmeans(lm("y ~ G + x", d), "G")), { joint: true }), o.test_joint_lm);
    near(emmTest(pairs(emmeans(fg, "G")), { joint: true }), o.test_joint_glm);
    near(emmTest(pairs(emmeans(f4, "~ G | k")), { joint: true }), o.test_joint_by);
    expect(emmTest(pairs(emmeans(fg, "G")), { joint: true }).data.note).toEqual(["d"]);
  });
  it("covKeep, ~ 1, numeric weights", () => {
    const f4 = lm("y ~ G * x + k", d);
    expect(refGrid(f4).grid.k).toEqual(o.rg_f4.value.grid.map((r: any) => r.k));
    expect(refGrid(f4, { covKeep: 0 }).grid.k![0]).toBeCloseTo(0.5, 14);
    expectTable(emmSummary(emmeans(f4, "G")), o.emm_f4, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(f4, "G", { covKeep: 0 })), o.emm_f4_keep0, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(lm("y ~ G + x", d), "~ 1")), o.emm_one, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(lm("y ~ G + x", d), "~ 1", { weights: "proportional" })), o.emm_one_prop, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(f4, "G", { weights: [1, 3] })), o.emm_numw, 1e-12, { messages: true });
  });
  it("multivariate responses (manova fits as R's mlm)", () => {
    const fm = manova("cbind(y, y2) ~ G + x", d);
    expect(refGrid(fm).grid["rep.meas"]).toEqual(o.mlm_rg.value.grid.map((r: any) => r["rep.meas"]));
    expectTable(emmSummary(emmeans(fm, "~ G | rep.meas")), o.mlm_emm);
    expectTable(emmSummary(emmeans(fm, "G")), o.mlm_emm_avg, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(fm, "~ resp | G", { multName: "resp" })), o.mlm_names);
    expectTable(emmSummary(pairs(emmeans(fm, "~ rep.meas | G"))), o.mlm_pairs, 1e-12, { pTol: 1e-14 });
    expectTable(jointTests(fm), o.mlm_jt, 1e-12, { skip: ["F.ratio"] });
  });
  it("emmip and the means' plot data", () => {
    const f4 = lm("y ~ G * x + k", d);
    const rowsEqual = (rows: any[], ref: any[]): void => {
      expect(rows.length).toBe(ref.length);
      ref.forEach((r, i) => {
        for (const [c, v] of Object.entries(r)) {
          if (c === "lcmpl" || c === "rcmpl") continue;
          if (typeof v === "number") expect(Math.abs(Number(rows[i][c]) - v) / Math.max(Math.abs(v), 1)).toBeLessThan(1e-12);
          else if (v === "Inf") expect(rows[i][c]).toBe(Infinity);
          else expect(String(rows[i][c])).toBe(String(v));
        }
      });
    };
    rowsEqual(emmipData(f4, "G ~ k").layers.lines, o.ip.value);
    rowsEqual(emmipData(f4, "k ~ G", { CIs: true }).layers.lines, o.ip_ci.value);
    rowsEqual(emmipData(lm("y ~ G * x", d), "G ~ x", { at: { x: [1, 3, 5] } }).layers.lines, o.ip_x.value);
    rowsEqual(emmipData(glm("k ~ G + x", d, { family: "binomial" }), "~ G", { type: "response", CIs: true }).layers.lines, o.ip_glm.value);
    rowsEqual(emmipData(f4, "G ~ x | k", { covReduce: "range" }).layers.lines, o.ip_by.value);
    rowsEqual(emmPlotData(emmeans(f4, "G")).layers.means, o.plot_data.value);
  });
  it("dunnettx: the exact Dunnett distribution (R's approximation differs, oracle/emmeans-behaviour.md)", () => {
    const A = [...Array(5).fill("c"), ...Array(5).fill("t1"), ...Array(5).fill("t2"), ...Array(5).fill("t3"), ...Array(5).fill("t4")];
    const z = [5.1, 5.6, 4.9, 5.3, 5.8, 6.2, 6.0, 5.7, 6.4, 6.6, 5.2, 5.9, 6.1, 5.5, 5.4, 7.0, 6.8, 7.4, 6.9, 7.2, 5.6, 5.0, 5.9, 6.3, 5.7];
    const tv = contrast(emmeans(lm("z ~ A", { A, z }), "A"), "trt.vs.ctrl");
    const s = emmSummary(tv);
    // the exact values (equal groups: correlations 1/2), and R's mvt (exact Dunnett with Monte Carlo error) within 1e-3
    (s.data["p.value"] as number[]).forEach((p, i) => {
      const t = Math.abs(o.dx.value[i]["t.ratio"]);
      expect(Math.abs(p - equicorrelatedExceedance(4, 20, t)) / p).toBeLessThan(1e-12);
      const seeds = [1, 2, 3].map((k) => o[`mvt_seed${k}`].value[i]["p.value"] as number);
      if (p > 1e-4) for (const r of seeds) expect(Math.abs(p - r)).toBeLessThan(1e-3);
      // R's dunnettx: within 5% (its own approximation)
      expect(Math.abs(p - o.dx.value[i]["p.value"]) / p).toBeLessThan(0.05);
    });
  });
});
