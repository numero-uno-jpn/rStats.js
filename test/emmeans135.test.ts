// 1.35.0 against R's emmeans 2.0.4: the remaining parts of emmeans: bias.adjust and sigma, two-sided specs,
// mult.levs, counterfactuals, the (confounded) rows of joint_tests and the comparison arrows of plot(comparisons = TRUE)
// (test/fixtures/emmeans135.json from oracle/emmeans135.R; the behaviour in experiments/feat135-emmeans-log.md and
// oracle/emmeans-behaviour.md, "1.35.0").
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, lm } from "../src/index.js";
import { glmer, lmer } from "../src/entries/mixed.js";
import {
  contrast, emmConfint, emmeans, emmSummary, emmTest, regrid, refGrid, type EmmSummary,
} from "../src/entries/emmeans.js";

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
