// 1.35.0 against R's emmeans 2.0.4: the remaining parts of emmeans: bias.adjust and sigma, two-sided specs,
// mult.levs, counterfactuals, the (confounded) rows of joint_tests and the comparison arrows of plot(comparisons = TRUE)
// (test/fixtures/emmeans135.json from oracle/emmeans135.R; the behaviour in experiments/feat135-emmeans-log.md and
// oracle/emmeans-behaviour.md, "1.35.0").
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, lm } from "../src/index.js";
import { glmer, lmer } from "../src/entries/mixed.js";
import { manova } from "../src/entries/multivariate.js";
import {
  contrast, emmConfint, emmeans, emmSummary, emmTest, emtrends, jointTests, pairs, regrid, refGrid, type EmmSummary,
  type JointTestsOptions,
} from "../src/entries/emmeans.js";
import { noteTime } from "./helpers/timing.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/emmeans135.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));

/**
 * Compares a summary with R's rows: every numeric column within `tol` relative to max(|R|, 1) (`pTol` for p values,
 * absolute), every label column equal, R's annotations ("mesg") when `messages` is set, R's warnings when `warnings`
 * is set.
 */
function expectTable(s: EmmSummary, ref: any, tol = 1e-12, opts: { pTol?: number; skip?: string[]; messages?: boolean; columns?: boolean; warnings?: boolean; colTol?: Record<string, number> } = {}): void {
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
        else expect(Math.abs(ov - ev) / Math.max(Math.abs(ev), 1), `${c}[${i}] ${ov} vs ${ev}`).toBeLessThanOrEqual(opts.colTol?.[c] ?? tol);
      } else expect(String(o).trim(), `${c}[${i}]`).toBe(String(e).trim());
    });
  }
  if (opts.messages === true) {
    const m = ref.value?.mesg;
    expect(s.messages).toEqual(m === undefined || m === null ? [] : [m].flat());
  }
  if (opts.warnings === true) expect(s.warnings).toEqual([ref.warnings ?? []].flat());
}

// the data of experiments 1-3
const G = ["g1", "g1", "g1", "g1", "g1", "g1", "g2", "g2", "g2", "g2", "g2", "g2", "g2", "g3", "g3", "g3", "g3", "g3"];
const H = Array.from({ length: 18 }, (_, i) => (i % 2 === 0 ? "h1" : "h2"));
const z = [1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3];
const y = [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9];
const cnt = [2, 5, 3, 8, 6, 4, 9, 12, 7, 10, 3, 4, 6, 15, 11, 9, 5, 13];
const yb = [0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1];
const S = Array.from({ length: 18 }, (_, i) => `s${(i % 6) + 1}`);
const y2 = [3.2, 4.1, 2.8, 5.0, 4.4, 3.9, 6.1, 5.2, 4.0, 6.3, 5.8, 5.5, 7.1, 7.9, 6.0, 7.4, 6.6, 8.2];
const y3 = [1.1, 1.9, 1.4, 2.2, 2.0, 1.6, 2.9, 2.4, 1.8, 3.1, 2.7, 2.5, 3.3, 3.8, 2.9, 3.6, 3.0, 4.1];
const y4 = [9.0, 8.1, 8.7, 9.9, 9.4, 8.8, 10.6, 10.0, 9.1, 11.2, 10.4, 10.1, 12.0, 12.9, 11.1, 12.3, 11.6, 13.0];
const d = { G, H, z, y, cnt, yb, S, y2, y3, y4 };

describe("the data", () => {
  it("is R's", () => {
    const r = fx.bias.data as any[];
    expect(r.map((x) => x.G)).toEqual(G);
    expect(r.map((x) => x.H)).toEqual(H);
    expect(r.map((x) => x.S)).toEqual(S);
    expect(r.map((x) => x.y)).toEqual(y);
  });
});

// (R takes h'' and h''' by numerical differences: its bias-adjusted values differ from the exact derivatives by up to
// a few 1e-9 relative, its SEs by up to 5e-6 for the inverse link at 0.1 (log135 1.5); the sqrt transformation's,
// a polynomial, are exact in R too)
const NUM_DERIV = 1e-8;
// (glm's estimates agree with R's to about 1e-9)
const T8 = 1e-8;

describe("bias.adjust and sigma (log135 1)", () => {
  const o = fx.bias;
  const f1 = lm("log(y) ~ G + H + z", d);
  const e1 = emmeans(f1, "G");
  it("the grid's sigma is the fit's", () => {
    expect(Math.abs(e1.sigma - o.sigma_f1) / o.sigma_f1).toBeLessThan(1e-14);
  });
  it("log response: the estimates, SEs, intervals, null; annotations", () => {
    expectTable(emmSummary(e1, { type: "response", biasAdjust: true }), o.log_bias, NUM_DERIV, { messages: true, columns: true, warnings: true });
    expectTable(emmSummary(e1, { type: "response", biasAdjust: true, infer: true }), o.log_bias_infer, NUM_DERIV, { pTol: 1e-14, messages: true, columns: true });
    expectTable(emmSummary(e1, { type: "response", biasAdjust: true, sigma: 0.5 }), o.log_bias_sigma, NUM_DERIV, { messages: true });
    expectTable(emmSummary(e1, { type: "response", biasAdjust: true, sigma: [0.3, 0.5, 0.7] }), o.log_bias_sigma_vec, NUM_DERIV, { messages: true });
    expectTable(emmSummary(e1, { type: "response", biasAdjust: true, sigma: 0 }), o.log_bias_sigma0, 1e-14, { messages: true });
    expectTable(emmConfint(e1, { type: "response", biasAdjust: true }), o.log_bias_confint, NUM_DERIV, { messages: true });
    expectTable(emmTest(e1, { type: "response", biasAdjust: true, null: Math.log(7) }), o.log_bias_test_null, NUM_DERIV, { pTol: 1e-14, messages: true, columns: true });
    expectTable(emmSummary(e1, { type: "response", biasAdjust: true, adjust: "sidak" }), o.log_bias_sidak, NUM_DERIV, { messages: true });
    expectTable(emmSummary(e1, { type: "response", biasAdjust: true, level: 0.9 }), o.log_bias_level, NUM_DERIV, { messages: true });
    expectTable(emmSummary(e1, { type: "response", biasAdjust: true, side: -1 }), o.log_bias_sidem1, NUM_DERIV, { messages: true });
  });
  it("one-sided intervals: R's infinite limit is NaN (R differentiates numerically at Inf), rStats.js's Inf", () => {
    const s = emmSummary(e1, { type: "response", biasAdjust: true, side: 1 });
    expectTable(s, o.log_bias_side1, NUM_DERIV, { skip: ["upper.CL"], messages: true });
    expect(o.log_bias_side1.value.table.map((r: any) => r["upper.CL"])).toEqual(["NaN", "NaN", "NaN"]);
    expect(s.data["upper.CL"]).toEqual([Infinity, Infinity, Infinity]);
  });
  it("invalid sigma: R's warning, no adjustment; type link and no biasAdjust: nothing", () => {
    expectTable(emmSummary(e1, { type: "response", biasAdjust: true, sigma: -0.5 }), o.log_bias_sigma_neg, 1e-14, { messages: true, warnings: true });
    expectTable(emmSummary(e1, { type: "response", biasAdjust: true, sigma: NaN }), o.log_bias_sigma_na, 1e-14, { messages: true, warnings: true });
    expectTable(emmSummary(e1, { type: "link", biasAdjust: true }), o.log_bias_link, 1e-14, { messages: true, warnings: true });
    expectTable(emmSummary(e1, { type: "response", sigma: 0.5 }), o.log_sigma_only, 1e-14, { messages: true, warnings: true });
  });
  it("biasAdjust and sigma given to emmeans and refGrid", () => {
    expectTable(emmSummary(emmeans(f1, "G", { type: "response", biasAdjust: true })), o.log_bias_emmeans, NUM_DERIV, { messages: true });
    expectTable(emmSummary(emmeans(f1, "G", { type: "response", biasAdjust: true, sigma: 0.4 })), o.log_bias_emmeans_sigma, NUM_DERIV, { messages: true });
    expectTable(emmSummary(refGrid(f1), { type: "response", biasAdjust: true, infer: [false, false] }), o.log_bias_rg, NUM_DERIV, { messages: true });
  });
  it("contrasts lose sigma (R's warning); a sigma given applies to their ratios", () => {
    // (tukey: R's ptukey and qtukey to about 1e-9, 1.23.0 log 2.3)
    expectTable(emmSummary(contrast(e1, "pairwise"), { type: "response", biasAdjust: true }), o.log_bias_pairs, 1e-12, { pTol: 1e-9, messages: true, warnings: true });
    expectTable(emmSummary(contrast(e1, "eff"), { type: "response", biasAdjust: true, infer: true }), o.log_bias_eff, 1e-12, { pTol: 1e-13, messages: true, warnings: true });
  });
  it("regrid with biasAdjust; emmeans of a bias-adjusted regridded grid; the regrid option", () => {
    expectTable(emmSummary(regrid(e1, { biasAdjust: true })), o.log_bias_regrid, NUM_DERIV, { messages: true, warnings: true });
    expectTable(emmSummary(regrid(e1, { biasAdjust: true, sigma: 0.5 })), o.log_bias_regrid_sigma, NUM_DERIV, { messages: true });
    expectTable(emmSummary(contrast(regrid(e1, { biasAdjust: true }), "pairwise"), { infer: true }), o.log_bias_regrid_pairs, 1e-8, { pTol: 1e-8, messages: true });
    expectTable(emmSummary(emmeans(regrid(refGrid(f1), { biasAdjust: true }), "G")), o.log_bias_regrid_rg_emm, NUM_DERIV, { messages: true });
    expectTable(emmSummary(emmeans(f1, "G", { regrid: "response", biasAdjust: true })), o.log_bias_regrid_arg, NUM_DERIV, { messages: true });
    expectTable(emmSummary(regrid(e1, { transform: "log", biasAdjust: true }), { type: "response" }), o.log_bias_regrid_log, NUM_DERIV, { messages: true });
    expectTable(emmSummary(regrid(e1)), o.log_regrid_nobias, 1e-12, { messages: true });
  });
  it("sqrt (exact in R too), log(y + 1), log10, log2; identity: nothing", () => {
    const e2 = emmeans(lm("sqrt(y) ~ G + H", d), "G");
    expectTable(emmSummary(e2, { type: "response", biasAdjust: true }), o.sqrt_bias, 1e-13, { messages: true });
    expectTable(emmSummary(e2, { type: "response", biasAdjust: true, infer: true, null: 2.5 }), o.sqrt_bias_infer, 1e-13, { pTol: 1e-14, messages: true });
    expectTable(emmSummary(contrast(e2, "pairwise"), { type: "response", biasAdjust: true, infer: true }), o.sqrt_bias_pairs, 1e-8, { pTol: 1e-9, messages: true, warnings: true });
    expectTable(emmSummary(emmeans(lm("log(y + 1) ~ G + H", d), "G"), { type: "response", biasAdjust: true }), o.log1_bias, NUM_DERIV, { messages: true });
    expectTable(emmSummary(emmeans(lm("log10(y) ~ G + H", d), "G"), { type: "response", biasAdjust: true }), o.log10_bias, NUM_DERIV, { messages: true });
    expectTable(emmSummary(emmeans(lm("log2(y) ~ G + H", d), "G"), { type: "response", biasAdjust: true }), o.log2_bias, NUM_DERIV, { messages: true });
    expectTable(emmSummary(emmeans(lm("y ~ G + H", d), "G"), { type: "response", biasAdjust: true }), o.ident_bias, 1e-12, { messages: true, warnings: true });
  });
  it("glm links: no sigma but gaussian's (R's warning); logit, probit, cloglog, log, inverse with a sigma", () => {
    const g1 = glm("yb ~ G + z", d, { family: "binomial" });
    const eg1 = emmeans(g1, "G");
    // (glm's estimates agree with R's to about 1e-9)
    expectTable(emmSummary(eg1, { type: "response", biasAdjust: true }), o.logit_bias_nosigma, 1e-8, { messages: true, warnings: true });
    expectTable(emmSummary(eg1, { type: "response", biasAdjust: true, sigma: 0.9 }), o.logit_bias, 1e-7, { messages: true });
    // (σ = 3: the adjusted function is not monotone; R's limits are those of its values at the link-scale limits)
    expectTable(emmSummary(eg1, { type: "response", biasAdjust: true, sigma: 3 }), o.logit_bias_big, 1e-6, { messages: true, colTol: { SE: 1e-5 } });
    expectTable(emmSummary(contrast(eg1, "pairwise"), { type: "response", biasAdjust: true, sigma: 0.9, infer: true }), o.logit_bias_pairs, 1e-7, { pTol: 1e-8, messages: true });
    expectTable(emmSummary(regrid(eg1, { biasAdjust: true, sigma: 0.9 })), o.logit_bias_regrid, 1e-7, { messages: true });
    expectTable(emmSummary(regrid(eg1, { biasAdjust: true })), o.logit_bias_regrid_nosigma, 1e-8, { messages: true, warnings: true });
    expectTable(emmSummary(emmeans(glm("yb ~ G + z", d, { family: "binomial", link: "probit" }), "G"), { type: "response", biasAdjust: true, sigma: 0.9 }), o.probit_bias, 1e-7, { messages: true });
    expectTable(emmSummary(emmeans(glm("yb ~ G + z", d, { family: "binomial", link: "cloglog" }), "G"), { type: "response", biasAdjust: true, sigma: 0.9 }), o.cloglog_bias, 1e-6, { messages: true });
    const g4 = emmeans(glm("cnt ~ G + H", d, { family: "poisson" }), "G");
    expectTable(emmSummary(g4, { type: "response", biasAdjust: true }), o.pois_bias_nosigma, 1e-9, { messages: true, warnings: true });
    expectTable(emmSummary(g4, { type: "response", biasAdjust: true, sigma: 0.3 }), o.pois_bias, NUM_DERIV, { messages: true });
    // (the inverse link at η = 0.1: R's numerical h''' is off by 5e-6 relative)
    expectTable(emmSummary(emmeans(glm("y ~ G + H", d, { family: "Gamma" }), "G"), { type: "response", biasAdjust: true, sigma: 0.01 }), o.gamma_bias, 1e-6, { messages: true, colTol: { SE: 1e-5 } });
    expectTable(emmSummary(emmeans(glm("y ~ G + H", d, { family: "gaussian", link: "log" }), "G"), { type: "response", biasAdjust: true }), o.gausslog_bias, 1e-7, { messages: true });
    expectTable(emmSummary(emmeans(glm("log(y) ~ G + H", d, { family: "gaussian" }), "G"), { type: "response", biasAdjust: true }), o.glmlog_bias, NUM_DERIV, { messages: true });
    expectTable(emmSummary(emmeans(glm("yb ~ G + z", d, { family: "quasibinomial" }), "G"), { type: "response", biasAdjust: true }), o.quasi_bias_nosigma, 1e-8, { messages: true, warnings: true });
  });
  it("lmer: the residual SD; glmer: none", () => {
    const m1 = emmeans(lmer("log(y) ~ G + H + (1 | S)", d), "G");
    expectTable(emmSummary(m1, { type: "response", biasAdjust: true }), o.lmer_bias, 1e-6, { messages: true });
    expectTable(emmSummary(m1, { type: "response", biasAdjust: true, sigma: 0.3 }), o.lmer_bias_sigma, 1e-6, { messages: true });
    // (glmer's estimates differ from lme4's by about 1e-5 here)
    const m2 = emmeans(glmer("yb ~ G + (1 | S)", d, { family: "binomial" }), "G");
    expectTable(emmSummary(m2, { type: "response", biasAdjust: true }), o.glmer_bias_nosigma, 1e-4, { messages: true });
    expect(emmSummary(m2, { type: "response", biasAdjust: true }).warnings).toContain([o.glmer_bias_nosigma.warnings].flat()[0]);
    expectTable(emmSummary(m2, { type: "response", biasAdjust: true, sigma: 1.1 }), o.glmer_bias, 1e-4, { messages: true });
  });
});

describe("two-sided specs (log135 2.1)", () => {
  const o = fx.specs;
  const f1 = lm("y ~ G * H + z", d);
  /** R's emm_list: the names and each element's table */
  const expectList = (l: Record<string, any>, ref: any, tol = 1e-12, pTol = 1e-14): void => {
    expect(ref.error).toBeUndefined();
    expect(Object.keys(l)).toEqual(ref.value.names);
    for (const name of ref.value.names) expectTable(emmSummary(l[name]), { value: ref.value.items[name] }, tol, { pTol, messages: true, columns: true });
  };
  it("pairwise, revpairwise with by, trt.vs.ctrl, poly, eff, consec (mvt), dunnett, mean_chg, identity, del.eff, trt.vs.ctrlk", () => {
    // (tukey: R's ptukey to about 1e-9)
    expectList(emmeans(f1, "pairwise ~ G"), o.pairwise, 1e-12, 1e-9);
    expectList(emmeans(f1, "revpairwise ~ G | H"), o.revpairwise_by, 1e-12, 1e-9);
    expectList(emmeans(f1, "poly ~ G"), o.poly);
    expectList(emmeans(f1, "eff ~ G"), o.eff);
    expectList(emmeans(f1, "identity ~ G"), o.identity);
    expectList(emmeans(f1, "del.eff ~ G"), o.del_eff);
    // (dunnettx: exact here, R's approximation, Choice 5; mvt: R's Monte Carlo, Choice 4)
    expectList(emmeans(f1, "trt.vs.ctrl ~ G | H"), o.trt_by, 1e-12, 0.02);
    expectList(emmeans(f1, "dunnett ~ G"), o.dunnett, 1e-12, 0.02);
    expectList(emmeans(f1, "trt.vs.ctrlk ~ G"), o.trt_ctrlk, 1e-12, 0.02);
    expectList(emmeans(f1, "consec ~ G * H"), o.consec_two, 1e-12, 3e-3);
    expectList(emmeans(f1, "mean_chg ~ G"), o.mean_chg, 1e-12, 3e-3);
  });
  it("adjust and by given as options; the overall mean; the means' adjust", () => {
    expectList(emmeans(f1, "pairwise ~ G", { adjust: "sidak" }), o.pairwise_adjust);
    expectList(emmeans(f1, "pairwise ~ G", { by: "H" }), o.pairwise_by_arg, 1e-12, 1e-9);
    const one = emmeans(f1, "pairwise ~ 1");
    expectTable(emmSummary(one.emmeans), { value: o.pairwise_one.value.items.emmeans }, 1e-12, { messages: true });
    expect(o.pairwise_one.value.items.contrasts.table[0].contrast).toBe("(nothing)");
    expect(one.contrasts.linfct.length).toBe(0);
  });
  it("emtrends, glm with type response; an unknown method", () => {
    const t = emtrends(f1, "pairwise ~ G", { var: "z" });
    expect(Object.keys(t)).toEqual(o.trend.value.names);
    expectTable(emmSummary(t.emtrends), { value: o.trend.value.items.emtrends }, 1e-9, { messages: true });
    expectList(emmeans(glm("cnt ~ G + H", d, { family: "poisson" }), "pairwise ~ G", { type: "response" }), o.glm_pairs_resp, 1e-9, 1e-9);
    expectList(emmeans(glm("cnt ~ G + H", d, { family: "poisson" }), "pairwise ~ G"), o.glm_pairs, 1e-9, 1e-9);
    expect(o.unknown.error).toMatch(/nosuchmethod/);
    expect(() => emmeans(f1, "nosuchmethod ~ G" as any)).toThrow(/nosuchmethod/);
  });
});

describe("multLevs (log135 2.2)", () => {
  const o = fx.specs;
  const fm = manova("cbind(y, y2, y3, y4) ~ G", d);
  const ml = { T: ["A", "B"], U: ["a", "b"] };
  it("the grid: the factors after the model's, the first fastest, the frequencies of G", () => {
    const rg = refGrid(fm, { multLevs: ml });
    const ref = o.mlm_rg_grid.value as any[];
    for (const c of ["G", "T", "U"]) expect(rg.grid[c]).toEqual(ref.map((r) => r[c]));
    expect(rg.weights).toEqual(ref.map((r) => r[".wgt."]));
    expectTable(emmSummary(rg, { infer: [false, false] }), o.mlm_rg, 1e-12);
  });
  it("means, by, contrasts, interaction contrasts, joint tests", () => {
    expectTable(emmSummary(emmeans(fm, "T", { multLevs: ml })), o.mlm_T, 1e-12, { messages: true, columns: true });
    expectTable(emmSummary(emmeans(fm, "~ T | U", { multLevs: ml })), o.mlm_T_U, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(fm, "~ G * T", { multLevs: ml })), o.mlm_G_T, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(emmeans(fm, "~ T | U * G", { multLevs: ml }))), o.mlm_pairs, 1e-12, { pTol: 1e-14 });
    expectTable(emmSummary(contrast(emmeans(fm, "~ T * U", { multLevs: ml }), "eff", { interaction: "consec" })), o.mlm_int, 1e-12, { pTol: 1e-14, messages: true });
    // (R's joint_tests rounds F to three decimals, Choice 8)
    const jt = jointTests(fm, { multLevs: ml });
    expectTable(jt, o.mlm_joint, 1e-12, { skip: ["F.ratio"], pTol: 1e-12 });
    (o.mlm_joint.value.table as any[]).forEach((r, i) => expect(Math.abs((jt.data["F.ratio"]![i] as number) - r["F.ratio"])).toBeLessThan(5e-4));
  });
  it("one factor renames the levels; three factors; numeric levels", () => {
    expectTable(emmSummary(emmeans(fm, "~ time | G", { multLevs: { time: ["t1", "t2", "t3", "t4"] } })), o.mlm_one, 1e-12, { messages: true });
    const fm6 = manova("cbind(y, y2, y3, y4, cnt, z) ~ G", d);
    expectTable(emmSummary(emmeans(fm6, "~ T | U * V", { multLevs: { T: ["A", "B"], U: ["a", "b", "c"], V: ["v"] } })), o.mlm3, 1e-12, { messages: true });
    const rg3 = refGrid(fm6, { multLevs: { T: ["A", "B"], U: ["a", "b", "c"] } });
    expect(rg3.grid.U).toEqual((o.mlm3_rg.value as any[]).map((r) => r.U));
    expect(refGrid(fm, { multLevs: { T: [1, 2], U: [3, 4] } }).grid.T).toEqual((o.mlm_numeric.value as any[]).map((r) => r.T));
  });
  it("errors: a wrong number of levels (R's error), with multName (R renames the first factor), a model variable's name (R: an empty grid)", () => {
    expect(o.mlm_wrong.error).toMatch(/different length/);
    expect(() => refGrid(fm, { multLevs: { T: ["A", "B"], U: ["a", "b", "c"] } })).toThrow(/multLevs/);
    expect(() => refGrid(fm, { multLevs: { T: ["A", "B", "C"] } })).toThrow(/multLevs/);
    expect((o.mlm_with_names.value as any[])[0].resp).toBe("A");
    expect(() => refGrid(fm, { multLevs: ml, multName: "resp" })).toThrow(/multName/);
    expect(o.mlm_dup.value).toEqual([]);
    expect(() => refGrid(fm, { multLevs: { G: ["A", "B"], U: ["a", "b"] } })).toThrow(/variable of the model/);
    expect(() => refGrid(lm("y ~ G", d), { multLevs: ml })).toThrow(/multivariate/);
  });
  it("jointTests of a multivariate response: the terms ordered by degree (fix of 1.23.0)", () => {
    const jt = jointTests(manova("cbind(y, y2) ~ G * H", d));
    expect(jt.data["model term"]).toEqual(fx.cf.mlm_joint_order.value.map((r: any) => r["model term"]));
    expectTable(jt, fx.cf.mlm_joint_order, 1e-12, { skip: ["F.ratio"], pTol: 1e-12 });
  });
});

describe("sigma given to the grid; kept or not (log135 2.3)", () => {
  const o = fx.specs;
  const f3 = lm("log(y) ~ G + H + z", d);
  it("refGrid's sigma; pairs and regrid drop it (R's warning); poisson's sigma given; emtrends has no transformation", () => {
    expectTable(emmSummary(emmeans(f3, "G", { sigma: 0.5 }), { type: "response", biasAdjust: true }), o.rg_sigma, NUM_DERIV, { messages: true });
    expectTable(emmSummary(pairs(emmeans(f3, "G", { sigma: 0.5 })), { type: "response", biasAdjust: true }), o.rg_sigma_pairs, 1e-12, { pTol: 1e-9, messages: true, warnings: true });
    expectTable(emmSummary(pairs(emmeans(f3, "G", { type: "response", biasAdjust: true }))), o.rg_bias_pairs, 1e-12, { pTol: 1e-9, messages: true, warnings: true });
    expectTable(emmSummary(regrid(emmeans(f3, "G"), { transform: "log" }), { type: "response", biasAdjust: true }), o.rg_bias_regrid_log, 1e-12, { messages: true, warnings: true });
    expectTable(emmSummary(regrid(emmeans(f3, "G"), { biasAdjust: true }), { type: "response", biasAdjust: true }), o.rg_bias_regrid_twice, NUM_DERIV, { messages: true, warnings: true });
    expectTable(emmSummary(emmeans(glm("cnt ~ G + H", d, { family: "poisson" }), "G", { sigma: 0.5 }), { type: "response", biasAdjust: true }), o.rg_sigma_pois, NUM_DERIV, { messages: true });
    expectTable(emmSummary(emtrends(f3, "G", { var: "z" }), { type: "response", biasAdjust: true }), o.rg_bias_emtrends, 1e-9, { messages: true, warnings: true });
  });
});

describe("the (confounded) rows of joint tests (log135 3.4)", () => {
  const o = fx.cf;
  const wbAll = JSON.parse(readFileSync(new URL("./fixtures/guide02.json", import.meta.url), "utf8")).warpbreaks as { breaks: number; wool: string; tension: string }[];
  const wbRows = wbAll.filter((r) => !(r.wool === "B" && r.tension === "H"));
  const wb = { breaks: wbRows.map((r) => r.breaks), wool: wbRows.map((r) => r.wool), tension: wbRows.map((r) => r.tension) };
  const w1 = lm("breaks ~ wool * tension", wb);
  /**
   * R's joint_tests table: df, p and labels as R; F to R's rounding (3 decimals, Choice 8); the (confounded) F is
   * computed by R from its rounded F values (log135 3.4), so it agrees to the rounding's effect only: |ΔF| ≤ (r_all +
   * r_terms) 5e-4 / r_confounded, at most 2e-3 here, and its p value to 1e-3
   */
  const expectJoint = (s: EmmSummary, ref: any, confTol = 2e-3): void => {
    expect(ref.error).toBeUndefined();
    const rows = (ref.value.table ?? ref.value) as any[];
    expect(s.data["model term"]).toEqual(rows.map((r) => r["model term"]));
    rows.forEach((r, i) => {
      for (const c of Object.keys(r)) {
        if (c === "model term" || c === "note" || c === "p.value" || c === "F.ratio" || c === "Chisq") continue;
        if (r[c] === "Inf") expect(s.data[c]![i]).toBe(Infinity);
        else if (typeof r[c] === "number") expect(Math.abs(Number(s.data[c]![i]) - r[c]), `${c}[${i}]`).toBeLessThan(1e-9 * Math.max(1, Math.abs(r[c])));
        else expect(String(s.data[c]![i])).toBe(String(r[c]));
      }
      const conf = r["model term"] === "(confounded)";
      expect(Math.abs((s.data["F.ratio"]![i] as number) - r["F.ratio"]), `F[${i}]`).toBeLessThan(conf ? confTol : 5e-4);
      expect(Math.abs((s.data["p.value"]![i] as number) - r["p.value"]), `p[${i}]`).toBeLessThan(conf ? 1e-3 : 1e-12);
      if (!conf) expect(String(s.data.note?.[i] ?? "").trim()).toBe(String(r.note ?? "").trim());
    });
  };
  it("warpbreaks without the cell B:H (R's vignette), showconf: false, by", () => {
    expectJoint(jointTests(w1), o.conf_wb);
    expect(jointTests(w1).messages).toEqual([o.conf_wb.value.mesg]);
    expectJoint(jointTests(w1, { showconf: false }), o.conf_wb_noconf);
    expectJoint(jointTests(w1, { by: "wool" }), o.conf_wb_by);
    expectJoint(jointTests(w1, { by: "tension" }), o.conf_wb_by2);
  });
  it("ubds (R's example), by; a covariate; a glm (chi-square); an additive model (no row)", () => {
    const u = o.conf_ubds_data.value;
    const keep = u.y.map((_: number, i: number) => i + 1).filter((i: number) => !u.low3.includes(i)).map((i: number) => i - 1);
    const ub = { y: keep.map((i: number) => u.y[i]), A: keep.map((i: number) => u.A[i]), B: keep.map((i: number) => u.B[i]), C: keep.map((i: number) => u.C[i]) };
    const u1 = lm("y ~ A * B * C", ub);
    expectJoint(jointTests(u1), o.conf_ubds);
    expectJoint(jointTests(u1, { by: "C" }), o.conf_ubds_by);
    const keepC = G.map((_, i) => i).filter((i) => !(G[i] === "g3" && H[i] === "h2"));
    const dc = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, keepC.map((i) => (v as unknown[])[i])])) as any;
    expectJoint(jointTests(lm("y ~ G * H + z", dc)), o.conf_cov);
    expectJoint(jointTests(lm("y ~ G * H * z", dc)), o.conf_cov2);
    expectJoint(jointTests(glm("cnt ~ G * H", dc, { family: "poisson" })), o.conf_glm, 5e-3);
    expectJoint(jointTests(lm("y ~ G + H", dc)), o.conf_additive);
  });
  it("two empty cells: R fails, rStats.js tests the terms and the rest", () => {
    expect(o.conf_two_empty.error).toMatch(/numbers of columns/);
    const keepE = G.map((_, i) => i).filter((i) => !(G[i] === "g3" && H[i] === "h2") && !(G[i] === "g1" && H[i] === "h1"));
    const de = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, keepE.map((i) => (v as unknown[])[i])])) as any;
    const s = jointTests(lm("y ~ G * H", de));
    // (4 cells with data: 3 df among them; G and H each 1 df estimable, the interaction none)
    const df1 = s.data.df1 as number[];
    expect(df1.reduce((a, b) => a + b, 0)).toBe(3);
  });
});

describe("counterfactuals (log135 3.1-3.3)", () => {
  const o = fx.cf;
  const g1 = glm("yb ~ G + H + z", d, { family: "binomial" });
  // (glm's estimates agree with R's to about 1e-9)
  const T = 1e-8;
  it("the grid: actual_G and G, the mean probability of each actual group, its SE; R's columns", () => {
    const rg = refGrid(g1, { counterfactuals: "G" });
    expect(rg.variables.map((v) => v.name)).toEqual(["actual_G", "G"]);
    expect(rg.weights).toEqual((o.cf_rg_grid.value as any[]).map((r) => r[".wgt."]));
    expectTable(emmSummary(rg, { infer: [false, false] }), o.cf_rg, T, { columns: true });
  });
  it("means over actual_G (cells weights whatever is given), pairs (differences of probabilities), by actual_G, actual_G only", () => {
    expectTable(emmSummary(emmeans(g1, "G", { counterfactuals: "G" })), o.cf_emm, T, { messages: true, columns: true });
    expectTable(emmSummary(emmeans(g1, "G", { counterfactuals: "G" }), { infer: true }), o.cf_emm_infer, T, { pTol: 1e-9, messages: true });
    expectTable(emmSummary(emmeans(g1, "G", { counterfactuals: "G" }), { type: "link" }), o.cf_emm_link, T, { messages: true });
    expectTable(emmSummary(emmeans(g1, "G", { counterfactuals: "G", weights: "equal" })), o.cf_emm_wts, T, { messages: true });
    expectTable(emmSummary(pairs(emmeans(g1, "G", { counterfactuals: "G" })), { infer: true }), o.cf_pairs, T, { pTol: 1e-9, messages: true });
    expectTable(emmSummary(emmeans(g1, "~ G | actual_G", { counterfactuals: "G" })), o.cf_actual, T, { messages: true });
    expectTable(emmSummary(emmeans(g1, "actual_G", { counterfactuals: "G" })), o.cf_actual_only, T, { messages: true });
    expectTable(emmSummary(emmeans(g1, "~ 1", { counterfactuals: "G" })), o.cf_one, T, { messages: true });
    expectTable(emmSummary(emmeans(emmeans(g1, "~ G * actual_G", { counterfactuals: "G" }), "G")), o.cf_emm_of_emm, T, { messages: true });
  });
  it("two counterfactual factors: the others at their actual levels", () => {
    expectTable(emmSummary(refGrid(g1, { counterfactuals: ["G", "H"] }), { infer: [false, false] }), o.cf_two_rg, T);
    expectTable(emmSummary(emmeans(g1, "G", { counterfactuals: ["G", "H"] })), o.cf_two, T, { messages: true });
    expectTable(emmSummary(emmeans(g1, "H", { counterfactuals: ["G", "H"] })), o.cf_two_H, T, { messages: true });
    expectTable(emmSummary(emmeans(g1, "~ G * H", { counterfactuals: ["G", "H"] })), o.cf_two_GH, T, { messages: true });
    expectTable(emmSummary(emmeans(g1, "~ G | H", { counterfactuals: ["G", "H"] })), o.cf_two_by, T, { messages: true });
  });
  it("a variable not in the grid: an error, as R; a covariate: its reduced value, no actual factor", () => {
    expect(o.cf_other.error).toMatch(/No variable named H/);
    expect(() => emmeans(g1, "H", { counterfactuals: "G" })).toThrow(/'H' is not a variable of the grid/);
    expectTable(emmSummary(emmeans(g1, "z", { counterfactuals: "z" })), o.cf_cov, T, { messages: true });
  });
  it("lm (the same as proportional weights), a log response (the response scale), poisson; R's note on interactions", () => {
    const l1 = lm("y ~ G + H + z", d);
    expectTable(emmSummary(emmeans(l1, "G", { counterfactuals: "G" })), o.cf_lm, 1e-12, { messages: true, columns: true });
    expectTable(emmSummary(emmeans(l1, "G", { weights: "proportional" })), o.cf_lm_prop, 1e-12, { messages: true });
    expectTable(emmSummary(refGrid(l1, { counterfactuals: "G" }), { infer: [false, false] }), o.cf_lm_rg, 1e-12);
    const l2 = lm("log(y) ~ G * H + z", d);
    const e2 = emmeans(l2, "G", { counterfactuals: "G" });
    expectTable(emmSummary(e2), o.cf_lmlog, 1e-12, { messages: true });
    expect(e2.messages).toEqual([o.cf_lmlog.messages].flat().map((m: string) => m.trim()));
    expectTable(emmSummary(pairs(e2)), o.cf_lmlog_pairs, 1e-12, { pTol: 1e-9, messages: true });
    const e3 = emmeans(l2, "~ H | G", { counterfactuals: ["G", "H"] });
    expectTable(emmSummary(e3), o.cf_lmlog_two, 1e-12, { messages: true });
    expect(e3.messages).toEqual([]);
    expectTable(emmSummary(emmeans(glm("cnt ~ G * H", d, { family: "poisson" }), "G", { counterfactuals: "G" })), o.cf_pois, T, { messages: true });
  });
  it("prior weights; missing values", () => {
    const w = [1, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 1, 2, 1, 1, 2, 1, 1];
    // (prior weights: R's estimates are the unweighted means of each actual group weighted by the groups' summed
    // weights (the grid's .wgt.), reproduced; its SEs are not the delta-method SEs of those estimates and were not
    // explained by two candidates (log135 3.6): D1046, rStats.js's SE is that of its estimate)
    const sw = emmSummary(emmeans(glm("cnt ~ G + H", { ...d, w }, { family: "poisson", weights: "w" }), "G", { counterfactuals: "G" }));
    expectTable(sw, o.cf_pois_w, T, { messages: true, skip: ["SE", "asymp.LCL", "asymp.UCL"] });
    expect(Math.abs((sw.data.SE![0] as number) / o.cf_pois_w.value.table[0].SE - 1)).toBeLessThan(0.05);
    const zn = z.map((v, i) => (i === 3 ? NaN : v));
    const Hn = H.map((v, i) => (i === 8 ? null : v));
    expectTable(emmSummary(emmeans(glm("yb ~ G + H + z", { ...d, z: zn, H: Hn } as any, { family: "binomial" }), "G", { counterfactuals: "G" })), o.cf_na, T, { messages: true });
  });
});

describe("the edges (log135 4)", () => {
  const o = fx.edge;
  it("adjust given to emmeans with one-sided specs: the means' adjustment", () => {
    const f1 = lm("y ~ G * H + z", d);
    expectTable(emmSummary(emmeans(f1, "~ G", { adjust: "sidak" })), o.adjust_means, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(f1, "~ G", { adjust: "bonferroni" }), { infer: true }), o.adjust_means_infer, 1e-12, { pTol: 1e-14, messages: true });
  });
  it("bias adjustment at scales 1e±150, 1e±300: R's log back-transformation floors at 2.2e-16, rStats.js's does not", () => {
    for (const sc of [150, 300, -150, -300]) {
      const ys = y.map((v) => v * 10 ** sc);
      const sLog = emmSummary(emmeans(lm("log(ys) ~ G + H", { ...d, ys }), "G"), { type: "response", biasAdjust: true });
      const sSqrt = emmSummary(emmeans(lm("sqrt(ys) ~ G + H", { ...d, ys }), "G"), { type: "response", biasAdjust: true });
      if (sc < 0) expectTable(sSqrt, o[`bias_sqrt_${sc}`], 1e-12, { messages: true });
      else {
        // (R's numerical h'' of the square is 0 at η of 1e75 and 1e150, cancellation: its adjustment is lost, the
        // unadjusted values; rStats.js's adjustment is h'' = 2, the values of y scaled: D1044)
        const ref = o[`bias_sqrt_${sc}`].value.table as any[];
        const base = emmSummary(emmeans(lm("sqrt(y) ~ G + H", d), "G"), { type: "response", biasAdjust: true });
        const unadj = emmSummary(emmeans(lm("sqrt(ys) ~ G + H", { ...d, ys }), "G"), { type: "response" });
        ref.forEach((r, i) => expect(Math.abs(r.response / (unadj.data.response![i] as number) - 1)).toBeLessThan(1e-12));
        (sSqrt.data.response as number[]).forEach((v, i) => expect(Math.abs(v / ((base.data.response![i] as number) * 10 ** sc) - 1)).toBeLessThan(1e-12));
      }
      if (sc > 0) expectTable(sLog, o[`bias_log_${sc}`], 1e-8, { messages: true });
      else {
        // (R: 2.2e-16 for every value, its floor; rStats.js: the values at 10^sc, as those of 1e+150 scaled)
        expect((o[`bias_log_${sc}`].value.table as any[]).every((r) => r.response === 2.220446049250313e-16)).toBe(true);
        const ref = o.bias_log_150.value.table as any[];
        (sLog.data.response as number[]).forEach((v, i) => expect(Math.abs(v / ((ref[i].response / 1e150) * 10 ** sc) - 1)).toBeLessThan(1e-8));
      }
    }
  });
  it("probabilities near 0 and 1, a huge sigma (Inf as R), a sigma vector shorter than the rows (R's warning)", () => {
    const gb = glm("yb ~ G + z", d, { family: "binomial" });
    expectTable(emmSummary(emmeans(gb, "G", { at: { z: [-30, 40] } }), { type: "response", biasAdjust: true, sigma: 0.5 }), o.bias_logit_far, 1e-7, { messages: true });
    expectTable(emmSummary(emmeans(lm("log(y) ~ G + H", d), "G"), { type: "response", biasAdjust: true, sigma: 1e200 }), o.bias_sigma_huge, 1e-12, { messages: true });
    const s = emmSummary(emmeans(lm("log(y) ~ G * H", d), "~ G * H"), { type: "response", biasAdjust: true, sigma: [0.1, 0.2, 0.3, 0.4] });
    expectTable(s, o.bias_sigma_short, 1e-8, { messages: true });
    expect(s.warnings).toEqual([...new Set([o.bias_sigma_short.warnings].flat())]);
  });
  it("counterfactuals: scales (R's SE NaN and Inf), a large common part, zero weights, separation", () => {
    const yh = y.map((v) => v * 1e300);
    const sy = emmSummary(emmeans(lm("yh ~ G + H + z", { ...d, yh }), "G", { counterfactuals: "G" }));
    expectTable(sy, o.cf_scale_y, 1e-12, { skip: ["SE", "lower.CL", "upper.CL"], messages: true });
    expect((o.cf_scale_y.value.table as any[]).map((r) => r.SE)).toEqual(["NaN", "NaN", "NaN"]);
    // (the SEs of y × 1e300 are those of y × 1e300: experiment 3's cf_lm)
    (sy.data.SE as number[]).forEach((v, i) => expect(Math.abs(v / (fx.cf.cf_lm.value.table[i].SE * 1e300) - 1)).toBeLessThan(1e-12));
    const zt = z.map((v) => v * 1e-300);
    const sz = emmSummary(emmeans(glm("yb ~ G + zt", { ...d, zt }, { family: "binomial" }), "G", { counterfactuals: "G" }));
    // (a glm covariate of 1e-300: the estimates as R's; R's SEs Inf. Since 1.35.0's fix of BUG-emmeans-1 (glm's
    // covariance with its column exponents kept apart, as lm's) the SEs are those of z, the counterfactual ones and the
    // ordinary means')
    expectTable(sz, o.cf_scale_z, 1e-8, { skip: ["SE", "df", "asymp.LCL", "asymp.UCL"], messages: true });
    const sz1 = emmSummary(emmeans(glm("yb ~ G + z", d, { family: "binomial" }), "G", { counterfactuals: "G" }));
    (sz.data.SE as number[]).forEach((v, i) => expect(Math.abs(v / (sz1.data.SE as number[])[i]! - 1)).toBeLessThan(1e-12));
    const plain = (dd: Record<string, unknown>, cov: string): number[] => emmSummary(emmeans(glm(`yb ~ G + ${cov}`, dd as typeof d, { family: "binomial" }), "G")).data.SE as number[];
    const plainZ = plain(d, "z");
    plain({ ...d, zt }, "zt").forEach((v, i) => expect(Math.abs(v / plainZ[i]! - 1)).toBeLessThan(1e-12));
    const zc = z.map((v) => v + 1e15);
    expectTable(emmSummary(emmeans(glm("cnt ~ G + zc", { ...d, zc }, { family: "poisson" }), "G", { counterfactuals: "G" })), o.cf_common, 1e-6, { messages: true });
    const w0 = [0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1];
    // (R averages over the rows of weight 0 too; here they are as no rows: 1.49.2)
    const rate = (D: Any): Any => emmSummary(emmeans(glm("cnt ~ G + H", D, { family: "poisson", weights: "w0" }), "G", { counterfactuals: "G" })).data.rate;
    expect(rate({ ...d, w0 })).toEqual(rate(Object.fromEntries(Object.entries({ ...d, w0 }).map(([k, v]) => [k, (v as Any[]).filter((_, i) => w0[i] !== 0)]))).map((v: number) => expect.closeTo(v, 8)));
    const ysep = [0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1];
    const ss = emmSummary(emmeans(glm("ysep ~ G + z", { ...d, ysep }, { family: "binomial" }), "G", { counterfactuals: "G" }));
    // (separation: glm's estimates diverge; the probabilities agree to their size, 1e-9 and 1 - 1e-9)
    const r = o.cf_sep.value.table as any[];
    (ss.data.prob as number[]).forEach((v, i) => expect(Math.abs(v - r[i].prob)).toBeLessThan(1e-6));
  });
  it("counterfactuals of an lmer fit (R fails: 'argument \"options\" is missing'); a kept covariate; at", () => {
    expect(o.cf_lmer.error).toMatch(/options/);
    const m1 = lmer("y ~ G + H + z + (1 | S)", d);
    const s = emmSummary(emmeans(m1, "G", { counterfactuals: "G" }));
    // (lm's G-computation means equal the proportional-weights means; lmer's too, with lmer's coefficients)
    const p = emmSummary(emmeans(m1, "G", { weights: "proportional" }));
    (s.data.emmean as number[]).forEach((v, i) => expect(Math.abs(v - (p.data.emmean![i] as number))).toBeLessThan(1e-10));
    (s.data.SE as number[]).forEach((v, i) => expect(Math.abs(v - (p.data.SE![i] as number))).toBeLessThan(1e-10));
    const gk = glm("yb ~ G + sx", { ...d, sx: H.map((h) => (h === "h1" ? 0 : 1)) }, { family: "binomial" });
    expectTable(emmSummary(refGrid(gk, { counterfactuals: "sx" }), { infer: [false, false] }), o.cf_kept_rg, T8);
    expectTable(emmSummary(emmeans(gk, "sx", { counterfactuals: "sx" })), o.cf_kept, T8, { messages: true });
    expectTable(emmSummary(emmeans(glm("yb ~ G + z", d, { family: "binomial" }), "G", { counterfactuals: "G", at: { G: ["g1", "g3"] } })), o.cf_at, T8, { messages: true });
  });
  it("counterfactuals: 3000 observations, 30 levels (R 4.4 s)", () => {
    const b = o.cf_big_data.value;
    const t0 = performance.now();
    const e = emmeans(glm("yy ~ Gb + xb", b, { family: "binomial" }), "Gb", { counterfactuals: "Gb" });
    const s = emmSummary(e);
    noteTime(performance.now() - t0, 10000);
    expectTable(s, o.cf_big, 1e-7, { messages: true });
  });
  it("(confounded): lmer (R's df2 of the rest), scales (R's NaN and error), three factors (R's error)", () => {
    const keep = G.map((_, i) => i).filter((i) => !(G[i] === "g3" && H[i] === "h2"));
    const d3 = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, keep.map((i) => (v as unknown[])[i])])) as any;
    const jl = jointTests(lmer("y ~ G * H + (1 | S)", d3));
    const rl = o.conf_lmer.value as any[];
    expect(jl.data["model term"]).toEqual(rl.map((r) => r["model term"]));
    expect(jl.data.df1).toEqual(rl.map((r) => r.df1));
    // (R's df2 rounded to 2 decimals; the rest's df2 is R's 6.52, rStats.js's 6.29 (the joint test of all the
    // contrasts): D1047, not explained (log135 4.6))
    rl.forEach((r, i) => expect(Math.abs((jl.data.df2![i] as number) - r.df2)).toBeLessThan(i < 2 ? 0.006 : 0.25));
    expect(Math.abs((jl.data["F.ratio"]![2] as number) - rl[2]["F.ratio"])).toBeLessThan(2e-3);
    const j1 = jointTests(lm("y ~ G * H", d3));
    for (const sc of [1e300, 1e-300]) {
      const yh = d3.y.map((v: number) => v * sc);
      const js = jointTests(lm("yh ~ G * H", { ...d3, yh }));
      expect(js.data.df1).toEqual(j1.data.df1);
      (js.data["F.ratio"] as number[]).forEach((f, i) => expect(Math.abs(f / (j1.data["F.ratio"]![i] as number) - 1)).toBeLessThan(1e-9));
    }
    expect((o.conf_scale.value as any[]).every((r) => r["F.ratio"] === "NaN")).toBe(true);
    expect(o.conf_scale_t.error).toMatch(/numbers of columns/);
    expect(o.conf_three.error).toMatch(/numbers of columns/);
    const c3 = o.conf_three_data.value;
    const s3 = jointTests(lm("y ~ G * H * K", c3));
    // (cells with data: 15 of 18, so 14 df among them in all)
    expect((s3.data.df1 as number[]).reduce((a, b) => a + b, 0)).toBe(new Set(c3.G.map((g: string, i: number) => `${g}${c3.H[i]}${c3.K[i]}`)).size - 1);
  });
  it("two-sided specs with nesting and with ~ 1 | by; multLevs with by in jointTests; the overall mean", () => {
    const route = ["injection", "injection", "injection", "injection", "injection", "oral", "oral", "oral", "oral", "oral", "oral", "oral", "oral", "oral", "topical", "topical", "topical"];
    const drug = ["Bovineumab", "Bovineumab", "Bovineumab", "Charloisazepam", "Charloisazepam", "Angustatin", "Angustatin", "Angustatin", "Angustatin", "Herefordmycin", "Herefordmycin", "Mollycoddle", "Mollycoddle", "Mollycoddle", "Salvia", "Salvia", "Salvia"];
    const resp = [34, 35, 34, 44, 43, 36, 33, 36, 32, 26, 25, 25, 24, 24, 30, 31, 29];
    const l = emmeans(lm("resp ~ route + drug", { route, drug, resp }), "pairwise ~ drug | route");
    expect(Object.keys(l)).toEqual(o.two_nest.value.names);
    expectTable(emmSummary(l.emmeans), { value: o.two_nest.value.items.emmeans }, 1e-12, { messages: true });
    // (R's "(nothing)" row of the nest of one drug is not given, as for pairs: 1.24.0)
    const items = o.two_nest.value.items.contrasts;
    expectTable(emmSummary(l.contrasts), { value: { ...items, table: (items.table as any[]).filter((r) => r.contrast !== "(nothing)") } }, 1e-12, { pTol: 1e-9, messages: true });
    const l2 = emmeans(lm("y ~ G * H + z", d), "pairwise ~ 1 | H");
    expectTable(emmSummary(l2.emmeans), { value: o.two_one_by.value.items.emmeans }, 1e-12, { messages: true });
    const fm = manova("cbind(y, y2, y3, y4) ~ G", d);
    const jt = jointTests(fm, { by: "U", multLevs: { T: ["A", "B"], U: ["a", "b"] } });
    expectTable(jt, o.mlm_joint_by, 1e-12, { skip: ["F.ratio"], pTol: 1e-12 });
    expectTable(emmSummary(emmeans(fm, "~ 1", { multLevs: { T: ["A", "B"], U: ["a", "b"] } })), o.mlm_overall, 1e-12, { messages: true });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// emmfix (1.35.0): the four unresolved items checked against the outside reader's answer (experiments/feat135-emmfix-log.md;
// the R values of experiments/feat135-emmfix-1.R to -4.R, in the fixture as emmfix1 to emmfix4, column-wise "%.17g")

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

describe("emmfix: joint tests, nested covariates, the (confounded) df2 of lmer, counterfactual weights", () => {
  const x1 = fx.emmfix1 as Any;
  const x2 = fx.emmfix2 as Any;
  const x3 = fx.emmfix3 as Any;
  const nn = (v: unknown): number[] => ([v].flat() as unknown[]).map(num);
  const d4 = { y: nn(x1.d4.y), x: nn(x1.d4.x), A: x1.d4.A as string[], B: x1.d4.B as string[], z: nn(x1.d4.z) };
  /** A table of jointTests against R's (column-wise): terms, by levels and df1 exactly, F to R's 3 decimals, p relatively */
  const expectJoint = (s: EmmSummary, r: Any, key: string): void => {
    expect(r.error, key).toBeUndefined();
    const t = (r.value?.table ?? r.value) as Any;
    expect(s.data["model term"], key).toEqual(t["model term"]);
    if (t.B !== undefined) expect(s.data.B, key).toEqual(t.B);
    expect(s.data.df1, key).toEqual(nn(t.df1));
    (s.data["F.ratio"] as number[]).forEach((f, i) => expect(Math.abs(f - nn(t["F.ratio"])[i]!), `${key} F ${i}`).toBeLessThan(5.0001e-4));
    (s.data["p.value"] as number[]).forEach((p, i) => expect(Math.abs(p / nn(t["p.value"])[i]! - 1), `${key} p ${i}`).toBeLessThan(2e-3));
  };
  it("every set of variables within a term is tested, by size, in the grid's order (y ~ A:x tests A, x, A:x; log 1.1, 2.2, 3.1)", () => {
    const mean = (x: number[]): number => x.reduce((a, b) => a + b, 0) / x.length;
    const cases: [string, string, Any, JointTestsOptions][] = [
      ["ax", "y ~ A:x", x1.ax, {}], ["ax_sym0", "y ~ A:x", x1.ax_sym0, { covReduce: () => [-1, 1] }],
      ["ax_three", "y ~ A:x", x1.ax_three, { covReduce: (x) => [mean(x) - 1, mean(x), mean(x) + 1] }],
      ["ax_delta2", "y ~ A:x", x1.ax_delta2, { covReduce: (x) => [mean(x) - 2, mean(x) + 2] }],
      ["bax", "y ~ B + A:x", x1.bax, {}], ["ab", "y ~ A:B", x1.ab, {}], ["xz", "y ~ x:z", x1.xz, {}], ["axb", "y ~ A:x:B", x1.axb, {}],
      ["axb_order", "y ~ A:x + B", x2.axb_order, {}], ["ab_x", "y ~ A + A:x", x2.ab_x, {}], ["xax", "y ~ x + A:x", x2.xax, {}],
      ["bab", "y ~ B + A:B", x2.bab, {}], ["abax", "y ~ A + B + A:x", x3.abax, {}], ["abax_byB", "y ~ A + B + A:x", x3.abax_byB, { by: "B" }],
    ];
    for (const [key, formula, r, opts] of cases) expectJoint(jointTests(lm(formula, d4), opts), r, key);
  });
  it("a hierarchy found in the data: the nested effects after the single variables (log 3.1)", () => {
    const country = [...Array(12).fill("C1"), ...Array(12).fill("C2")] as string[];
    const state = ["S1", "S2", "S3", "S4"].flatMap((v) => Array(6).fill(v)) as string[];
    const city = ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"].flatMap((v) => Array(3).fill(v)) as string[];
    const trt = Array.from({ length: 24 }, (_, i) => ["x", "y", "x", "y", "x", "y"][i % 6]!);
    const x = [1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3, 0.5, 1.7, 2.1, 1.3, 0.6, 2.4];
    const yy = [5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9, 7.7, 8.1, 9.9, 8.4, 7.2, 10.1];
    const h = { country, state, city, trt, x, yy };
    expectJoint(jointTests(lm("yy ~ country + state + city + trt + x", h)), x3.h3_joint, "h3");
    expectJoint(jointTests(lm("yy ~ trt + x + country + state + city", h)), x3.h3_joint2, "h3 reordered");
  });
  it("a covariate at two values or more in an interaction without its main effect is nested (x %in% A; log 1.3, 2.3)", () => {
    for (const [key, formula, at] of [["n_xax", "y ~ x + A:x", [1, 3]], ["n_aax", "y ~ A + A:x", [1, 3]], ["n_ax", "y ~ A:x", [1, 3]], ["n_aax1", "y ~ A + A:x", [2]], ["n_aaxb", "y ~ A * B + A:x", [1, 3]]] as const) {
      const r = x2[key].value as Any;
      const rg = refGrid(lm(formula, d4), { at: { x: [...at] } });
      const nest = (r.nesting ?? {}) as Record<string, string>;
      expect(rg.nesting ?? {}, key).toEqual(Object.fromEntries(Object.entries(nest).map(([k, v]) => [k, [v].flat()])));
      expect(rg.linfct.length, key).toBe(r.grid.A.length);
      for (const [spec, ref] of [["A", r.emmA], ["x", r.emmX]] as const) {
        const s = emmSummary(emmeans(rg, spec));
        expect(s.columns.slice(0, s.columns.indexOf("emmean")), `${key} ${spec}`).toEqual(Object.keys(ref.table).slice(0, Object.keys(ref.table).indexOf("emmean")));
        (s.data.emmean as number[]).forEach((v, i) => expect(Math.abs(v - nn(ref.table.emmean)[i]!), `${key} ${spec} ${i}`).toBeLessThan(1e-10));
        (s.data.SE as number[]).forEach((v, i) => expect(Math.abs(v - nn(ref.table.SE)[i]!), `${key} ${spec} SE ${i}`).toBeLessThan(1e-10));
        expect(s.messages, `${key} ${spec}`).toEqual([ref.mesg].flat());
      }
      expect(emmSummary(pairs(emmeans(rg, "A"))).data.contrast, key).toEqual(r.pairsA.table.contrast);
    }
    expect(refGrid(lm("y ~ A + A:x", d4), { at: { x: [1, 3] } }).messages).toEqual(["NOTE: A nesting structure was detected in the fitted model:\n    x %in% A"]);
  });
  it("proportional and outer weights with a nested covariate: the frequencies within the nests (NEW-emmixed-6; log 1.2)", () => {
    const d25 = { y: [14.693, 9.842, 12.122, 14.917, 17.571, 16.379, 8.588, 8.988], A: ["a2", "a1", "a1", "a1", "a3", "a2", "a3", "a1"], B: ["b2", "b1", "b2", "b2", "b2", "b1", "b1", "b2"], x: [5.668, 6.613, 4.174, 2.578, 5.257, 3.742, 3.72, 8.288] };
    const cases = [["p_ax2", "y ~ A + B + A:x", [4.174, 5.668], "A"], ["p_ax3", "y ~ A + B + A:x", [3, 4, 5], "A"], ["p_ax1", "y ~ A + B + A:x", [4.174], "A"], ["p_ax2_B", "y ~ A + B + A:x", [4.174, 5.668], "B"], ["p_xax2", "y ~ A + B + x + A:x", [4.174, 5.668], "A"], ["p_bx2", "y ~ A + B + B:x", [4.174, 5.668], "A"], ["p_add2", "y ~ A + B + x", [4.174, 5.668], "A"], ["p_abx2", "y ~ A * B + A:x", [4.174, 5.668], "A"]] as const;
    for (const [key, formula, at, spec] of cases) {
      const r = x1[key].value as Any;
      const fit = lm(formula, d25);
      for (const [w, ref] of [["proportional", r.emm], ["outer", r.outer], ["cells", r.cells], ["equal", r.equal], ["flat", r.flat]] as const) {
        const s = emmSummary(emmeans(fit, spec, { weights: w, at: { x: [...at] } }));
        for (const c of ["emmean", "SE"]) {
          (s.data[c] as number[]).forEach((v, i) => {
            const e = nn(ref.table[c])[i]!;
            if (Number.isNaN(e)) expect(v, `${key} ${w} ${c} ${i}`).toBeNaN();
            else expect(Math.abs(v - e), `${key} ${w} ${c} ${i}`).toBeLessThan(1e-10);
          });
        }
        expect(s.messages, `${key} ${w}`).toEqual([ref.mesg].flat());
      }
    }
  });
  it("outer and proportional weights with a nested factor: the margins within the nests (log 5.1)", () => {
    const r = fx.emmfix5 as Any;
    const f = lm("y ~ A + C + B", { A: r.data.A, B: r.data.B, C: r.data.C, y: nn(r.data.y) });
    for (const spec of ["A", "B"]) {
      for (const w of ["outer", "proportional", "cells", "equal"] as const) {
        const s = emmSummary(emmeans(f, spec, { weights: w }));
        for (const c of ["emmean", "SE"]) (s.data[c] as number[]).forEach((v, i) => expect(Math.abs(v - nn(r[`${spec}_${w}`][c])[i]!), `${spec} ${w} ${c} ${i}`).toBeLessThan(1e-12));
      }
    }
  });
  it("the (confounded) df2 of an lmer fit: the joint test of all the consecutive contrasts, its estimable part from the QR (NEW-emmeans-3; log 2.1)", () => {
    const dd = x1.data as Any;
    const G = dd.G as string[];
    const H = dd.H as string[];
    const keep = G.map((g, i) => !(g === "g3" && H[i] === "h2"));
    const sel = <T,>(a: readonly T[]): T[] => a.filter((_, i) => keep[i]);
    const S = dd.S as string[];
    for (const [key, y, all] of [["all_lmer", sel(nn(dd.y)), false], ["all_lmer3", nn(x2.all_lmer3_ys), false], ["all_lmer_full", nn(dd.y).map((v, i) => v + 3 * [0.8, -0.5, 1.1, -0.9, 0.3, -0.6][Number(S[i]!.slice(1)) - 1]!), true]] as const) {
      const f = lmer("ys ~ G * H + (1 | S)", all ? { G, H, S, ys: y } : { G: sel(G), H: sel(H), S: sel(S), ys: y });
      const r = x2[key].value as Any;
      const s = jointTests(f);
      expect(s.data["model term"], key).toEqual(r.jt["model term"]);
      expect(s.data.df1, key).toEqual(nn(r.jt.df1));
      // (R rounds df2 to 2 decimals: not imitated)
      (s.data.df2 as number[]).forEach((v, i) => expect(Math.abs(v - nn(r.jt.df2)[i]!), `${key} df2 ${i}`).toBeLessThanOrEqual(0.005));
      expect(Math.abs((s.data.df2 as number[]).at(-1)! - nn(r.consec.table.df2)[0]!), `${key} df2 of all the contrasts`).toBeLessThanOrEqual(0.005);
    }
    // (three non-estimable directions, ubds with a random intercept: R's df2 is the smallest df of an orthonormal basis
    // made from its null basis, the SVD of R of the model matrix's QR; rStats.js's null basis is another basis of the
    // same space, so a term whose estimable part depends on it (A:B:C) has another df2: 67.07 against R's 67.02)
    const u = x3.ub_data as Any;
    const m = lmer("ys ~ A * B * C + (1 | S)", { ys: nn(u.ys), A: u.A, B: u.B, C: u.C, S: u.S });
    const j = jointTests(m);
    const ru = x3.ub_joint.value.table as Any;
    expect(j.data["model term"]).toEqual(ru["model term"]);
    expect(j.data.df1).toEqual(nn(ru.df1));
    (j.data.df2 as number[]).forEach((v, i) => expect(Math.abs(v - nn(ru.df2)[i]!), `ub df2 ${i}`).toBeLessThanOrEqual(ru["model term"][i] === "A:B:C" ? 0.06 : 0.005));
  });
  it("counterfactuals with prior weights: R's estimates (its SEs are not explained: NEW-emmeans-2, log 2.4)", () => {
    const dd = x1.data as Any;
    const d = { G: dd.G as string[], H: dd.H as string[], z: nn(dd.z), y: nn(dd.y), cnt: nn(dd.cnt) };
    const w = nn(dd.w);
    for (const [key, f] of [
      ["cf_pois_w", glm("cnt ~ G + H", d, { family: "poisson", weights: w })],
      ["cf_pois_w3", glm("cnt ~ G + H", d, { family: "poisson", weights: w.map((v) => v / 3) })],
      ["cf_pois_w0", glm("cnt ~ G + H", d, { family: "poisson", weights: nn(dd.w0) })],
      ["cf_lm_w", lm("y ~ G + H + z", d, { weights: w })],
      ["cf_pois_now", glm("cnt ~ G + H", d, { family: "poisson" })],
    ] as const) {
      const r = x2[key].value as Any;
      const s = emmSummary(refGrid(f, { counterfactuals: "G" }));
      const est = s.columns.find((c) => !["actual_G", "G"].includes(c))!;
      expect(s.data.G, key).toEqual(r.grid.table.G);
      if (key === "cf_pois_w0") {
        // (R averages over the rows of weight 0 too; here they are as no rows: 1.49.2)
        const w0 = nn(dd.w0), used = w0.flatMap((v, i) => (v > 0 ? [i] : [])), at = <T>(v: T[]): T[] => used.map((i) => v[i]!);
        const q = emmSummary(refGrid(glm("cnt ~ G + H", { G: at(d.G), H: at(d.H), cnt: at(d.cnt) }, { family: "poisson", weights: at(w0) }), { counterfactuals: "G" }));
        expect(s.data[est]).toEqual((q.data[est] as number[]).map((v) => expect.closeTo(v, 8)));
        continue;
      }
      (s.data[est] as number[]).forEach((v, i) => expect(Math.abs(v - nn(r.grid.table[est])[i]!) / nn(r.grid.table[est])[i]!, `${key} ${i}`).toBeLessThan(1e-8));
      // (without prior weights the SEs are R's)
      if (key === "cf_pois_now") (s.data.SE as number[]).forEach((v, i) => expect(Math.abs(v / nn(r.grid.table.SE)[i]! - 1), `${key} SE ${i}`).toBeLessThan(1e-8));
    }
  });
});
