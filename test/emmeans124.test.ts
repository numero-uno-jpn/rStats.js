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
    expectTable(emmTest(pw, { delta: 0 }), X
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
  it("mvt for equivalence: the correlation of the statistics (Choice 15), R's for estimates of one sign", () => {
    const emm = emmeans(lm("y ~ G + H + z", d1), "G");
    const cc = contrast(emm, { a: [-1, 1, 0, 0], b: [1, 0, -1, 0] }, { adjust: "mvt" });
    const s = emmTest(cc, { delta: 1.6, adjust: "mvt" });
    const p = s.data["p.value"] as number[];
    // R: the correlation of the estimates (candidate 1); ours: signs flipped (candidate 2, computed in R with pmvt)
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
