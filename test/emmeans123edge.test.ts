// Estimated marginal means on the edges (1.23.0): R's behaviour where it is right (test/fixtures/emmeans123edge.json
// from oracle/emmeans123edge.R, experiment 7 of experiments/emmeans123-log.md), and the axes where R loses digits or
// fails (scales 1e±300 of the response, of covariates and of weights; a common part 1e15; separation; huge contrasts),
// checked by invariance: scaling the response by c scales estimates, SEs and limits by c and leaves t, p, df and F;
// scaling a covariate leaves the means. Every published function of /emmeans, the multivariate t of /distributions
// and the plot data of /plot on each axis (oracle/emmeans-behaviour.md, "Edge-case plan").
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, lm } from "../src/index.js";
import { lmer } from "../src/entries/mixed.js";
import {
  contrast, emmConfint, emmeans, emmSummary, emmTest, emtrends, jointTests, kenwardRoger, pairs, refGrid, regrid, type EmmSummary,
} from "../src/entries/emmeans.js";
import { pmvnorm, pmvt, qmvnorm, qmvt } from "../src/entries/distributions.js";
import { emmipData, emmPlotData } from "../src/entries/plot.js";
import { pnorm, ptukey, qtukey } from "../src/index.js";
import { expectWithin } from "./helpers/timing.js";

const o = JSON.parse(readFileSync(new URL("./fixtures/emmeans123edge.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));

function expectTable(s: EmmSummary, ref: any, tol = 1e-12, opts: { skip?: string[]; pTol?: number; messages?: boolean } = {}): void {
  const rows = (ref.value?.summary ?? ref.value) as any[];
  for (const c of Object.keys(rows[0]).filter((x) => !(opts.skip ?? []).includes(x))) {
    rows.forEach((r, i) => {
      const e = r[c];
      const v = s.data[c]![i];
      if (typeof e === "number" || e === null || e === "NA" || e === "Inf" || e === "-Inf") {
        const ev = num(e);
        if (Number.isNaN(ev)) expect(Number(v), `${c}[${i}]`).toBeNaN();
        else if (!Number.isFinite(ev)) expect(Number(v), `${c}[${i}]`).toBe(ev);
        else if (c === "p.value" && opts.pTol !== undefined) expect(Math.abs(Number(v) - ev), `${c}[${i}]`).toBeLessThanOrEqual(opts.pTol);
        else expect(Math.abs(Number(v) - ev) / Math.max(Math.abs(ev), 1), `${c}[${i}] ${v} vs ${ev}`).toBeLessThanOrEqual(tol);
      } else expect(String(v).trim(), `${c}[${i}]`).toBe(String(e).trim());
    });
  }
  if (opts.messages === true) expect(s.messages).toEqual([ref.value?.mesg ?? []].flat());
}

const G = [...Array(6).fill("g1"), ...Array(5).fill("g2"), ...Array(7).fill("g3")];
const H = ["h1", "h2", "h1", "h2", "h1", "h2", "h2", "h1", "h2", "h1", "h2", "h1", "h1", "h2", "h1", "h2", "h1", "h2"];
const x = [1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 1.0, 2.2, 3.9, 4.1, 5.7, 0.8, 1.9, 2.8, 3.3, 4.6, 5.2, 6.9];
const y = [3.1, 4.0, 5.2, 6.1, 6.8, 8.2, 2.9, 3.6, 5.5, 5.1, 7.4, 2.0, 3.8, 5.0, 5.9, 7.7, 8.6, 11.3];
const k = [0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0];
const cnt = [3, 5, 2, 7, 6, 9, 1, 4, 6, 5, 8, 2, 3, 5, 6, 8, 9, 12];
const d = { G, H, x, y, k, cnt, fail: cnt.map((c) => 12 - c) };

describe("R's behaviour on the edges (experiment 7)", () => {
  it("the df of quasibinomial and inverse.gaussian fits are infinite", () => {
    expectTable(emmSummary(emmeans(glm("cbind(cnt, fail) ~ G + x", d, { family: "quasibinomial" }), "G")), o.qb, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(glm("y ~ G + x", d, { family: "inverse.gaussian" }), "G")), o.ig, 1e-12, { messages: true });
  });
  const f = lm("y ~ G + H + x", d);
  const e = emmeans(f, "G");
  it("one-sided intervals and tests", () => {
    expectTable(emmSummary(e, { infer: [true, true], side: ">" }), o.side_ci, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(e), { infer: [true, true], side: "<", adjust: "bonferroni" }), o.side_ci_left, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(e), { side: ">", adjust: "mvt" }), o.side_mvt, 1e-12, { messages: true, pTol: 1e-3 });
  });
  it("a family of one row: no adjustment", () => {
    expectTable(emmSummary(pairs(emmeans(f, "H")), { infer: [true, true] }), o.one_row, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(emmeans(f, "H")), { adjust: "tukey" }), o.one_row_tukey, 1e-12, { messages: true });
  });
  it("labels: two primary factors, poly of 7 levels, ref by label, the log(mu + 1) note", () => {
    expectTable(emmSummary(pairs(emmeans(lm("y ~ G * H", d), "~ G * H"))), o.two_primary, 1e-12, { messages: true, pTol: 1e-9 });
    const L = Array.from({ length: 21 }, (_, i) => `l${Math.floor(i / 3) + 1}`);
    const z = Array.from({ length: 21 }, (_, i) => i + 1 + Math.sin(i + 1));
    expectTable(emmSummary(contrast(emmeans(lm("z ~ L", { L, z }), "L"), "poly")), o.poly7, 1e-11);
    expectTable(emmSummary(contrast(e, "trt.vs.ctrl", { ref: "g2" })), o.ref_label, 1e-12, { skip: ["p.value"], messages: true });
    expectTable(emmSummary(pairs(emmeans(lm("log(y + 1) ~ G + x", d), "G")), { type: "response" }), o.l1_pairs, 1e-12, { messages: true, pTol: 1e-9 });
  });
  const keep = G.map((g, i) => !(g === "g3" && H[i] === "h2"));
  const dr = Object.fromEntries(Object.entries(d).map(([kk, v]) => [kk, (v as unknown[]).filter((_, i) => keep[i])])) as typeof d;
  const fr = lm("y ~ G * H", dr);
  it("an empty cell: non-estimable means (NaN), weights, the family of tukey, joint tests", () => {
    for (const w of ["equal", "proportional", "flat"] as const) expectTable(emmSummary(emmeans(fr, "G", { weights: w })), o[`rd_${w}`], 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(fr, "G", { weights: "cells" })), o.rd_cells, 1e-12, { messages: true });
    expectTable(emmSummary(emmeans(fr, "~ G * H")), o.rd_GH, 1e-12, { messages: true });
    expectTable(emmSummary(pairs(emmeans(fr, "~ G * H"))), o.rd_pairs, 1e-12, { messages: true, pTol: 1e-9 });
    expectTable(emmSummary(emmeans(fr, "~ H | G")), o.rd_H, 1e-12);
    const jt = jointTests(fr);
    // (the (confounded) row from 1.35.0: R computes it from its rounded F values, log135 3.4)
    expect(jt.data["model term"]).toEqual(["G", "G:H", "(confounded)"]);
    expect(jt.data.note).toEqual(["e", "e", ""]);
    o.rd_jt.value.forEach((r: any, i: number) => {
      expect(jt.data.df1![i]).toBe(r.df1);
      expect(Math.abs(Number(jt.data["p.value"]![i]) - r["p.value"])).toBeLessThan(i < 2 ? 1e-12 : 1e-3);
      expect(Math.abs(Number(jt.data["F.ratio"]![i]) - r["F.ratio"])).toBeLessThan(i < 2 ? 5e-4 : 2e-3);
    });
  });
  it("a factor of one level: lm's error, as R", () => {
    expect(() => lm("y ~ G + F", { ...d, F: Array(18).fill("only") })).toThrow(/2 or more levels/);
  });
  it("separation in glm: the probabilities (R clamps the limits and ratios at 2.2e-16, rStats.js does not)", () => {
    const ys = [0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1];
    const gs = glm("ys ~ G", { G, ys }, { family: "binomial" });
    const s = emmSummary(emmeans(gs, "G"), { type: "response" });
    o.sep.value.summary.forEach((r: any, i: number) => {
      expect(Math.abs(Number(s.data.prob![i]) - r.prob) / Math.max(r.prob, 1e-300)).toBeLessThan(1e-6);
      // (R's limit 2.2e-16 is its floor; rStats.js's is below it)
      if (r["asymp.LCL"] < 1e-15) expect(Number(s.data["asymp.LCL"]![i])).toBeLessThanOrEqual(r["asymp.LCL"]);
      else expect(Math.abs(Number(s.data["asymp.LCL"]![i]) - r["asymp.LCL"]) / r["asymp.LCL"]).toBeLessThan(1e-6);
    });
    const p = emmSummary(pairs(emmeans(gs, "G")), { type: "response" });
    expect(Math.abs(Number(p.data["odds.ratio"]![0]) - o.sep_pairs.value.summary[0]["odds.ratio"]) / o.sep_pairs.value.summary[0]["odds.ratio"]).toBeLessThan(1e-6);
    // (exp(−41.1): R reports its floor 2.2e-16)
    expect(Number(p.data["odds.ratio"]![1])).toBeLessThan(1e-16);
  });
  it("covariates of 1e−300 (R is right here), a common part 1e15 in a covariate", () => {
    expectTable(emmSummary(emmeans(lm("y ~ G * x", { ...d, x: x.map((v) => v * 1e-300) }), "G")), o["scale_x_1e-300"], 1e-12, { skip: ["SE", "lower.CL", "upper.CL"] });
    expectTable(emmSummary(emmeans(lm("y ~ G * x", { ...d, x: x.map((v) => v + 1e15) }), "G")), o.common_x, 1e-9);
  });
  const S = Array.from({ length: 18 }, (_, i) => `s${Math.floor(i / 3) + 1}`);
  it("lmer: a small fit (KR, Satterthwaite), regrid's inherited df", () => {
    const fs = lmer("y ~ G + (1 | S)", { S, G, y });
    expectTable(emmSummary(emmeans(fs, "G")), o.sing_kr, 1e-7, { messages: true });
    expectTable(emmSummary(emmeans(fs, "G", { lmerDf: "satterthwaite" })), o.sing_sat, 1e-7, { messages: true });
    const fl = lmer("y ~ G + x + (1 | S)", { S, G, y, x });
    const el = emmeans(fl, "G");
    expectTable(emmSummary(regrid(el, { transform: "log" })), o.lmer_regrid, 1e-7, { messages: true });
    expectTable(emmSummary(pairs(regrid(el, { transform: "log" }))), o.lmer_regrid_pairs, 1e-7, { messages: true, pTol: 1e-6 });
    expectTable(emmSummary(pairs(el)), o.lmer_pairs, 1e-7, { messages: true, pTol: 1e-6 });
  });
  it("cross.adjust, missing values, lm weights (with zeros), small groups, a perfect fit, a two-valued trend variable", () => {
    expectTable(emmSummary(pairs(emmeans(lm("y ~ G * H", d), "~ G | H")), { adjust: "tukey", crossAdjust: "bonferroni" }), o.cross, 1e-12, { messages: true, pTol: 1e-9 });
    const yn: (number | null)[] = [...y];
    yn[1] = null;
    yn[8] = null;
    const xn: (number | null)[] = [...x];
    xn[4] = null;
    expectTable(emmSummary(emmeans(lm("y ~ G + x", { ...d, y: yn, x: xn }), "G")), o.na, 1e-12);
    expect(refGrid(lm("y ~ G + x", { ...d, y: yn, x: xn })).grid.x![0]).toBeCloseTo(o.na_rg.value.grid[0].x, 14);
    const wt = [1, 2, 0, 1, 3, 1, 2, 1, 1, 0, 2, 1, 1, 1, 2, 3, 1, 1];
    const fw = lm("y ~ G + x", d, { weights: wt });
    expect(refGrid(fw).weights).toEqual(o.wt_rg.value.grid.map((r: any) => r[".wgt."]));
    // the mean of x over the rows of positive weight, which R takes over all (1.49.2): its table at the mean of all
    expect(refGrid(fw).grid.x![0]).toBeCloseTo(x.filter((_, i) => wt[i] !== 0).reduce((t, v) => t + v, 0) / wt.filter((w) => w !== 0).length, 13);
    expectTable(emmSummary(emmeans(fw, "G", { weights: "proportional", at: { x: [x.reduce((t, v) => t + v, 0) / x.length] } })), o.wt_prop);
    expectTable(emmSummary(pairs(emmeans(fw, "G"))), o.wt_pairs, 1e-12, { pTol: 1e-9 });
    const d3 = { G: ["g1", "g2", "g3", "g1", "g2", "g3"], x: [1, 2, 3, 4, 5, 7], y: [2.1, 3.9, 6.2, 8.1, 9.8, 14.3] };
    expectTable(emmSummary(pairs(emmeans(lm("y ~ G + x", d3), "G"))), o.n_small, 1e-12, { pTol: 1e-9 });
    const yp = x.map((v, i) => 2 + 3 * v + ({ g1: 0, g2: 1, g3: -1 } as Record<string, number>)[G[i]!]!);
    const sp = emmSummary(pairs(emmeans(lm("y ~ G + x", { G, x, y: yp }), "G")));
    o.perfect.value.summary.forEach((r: any, i: number) => {
      expect(Math.abs(Number(sp.data.estimate![i]) - r.estimate)).toBeLessThan(1e-13);
      // (SEs of rounding size: both tiny, their digits are noise)
      expect(Number(sp.data.SE![i])).toBeLessThan(1e-13);
    });
    expectTable(emmSummary(emtrends(lm("y ~ G * k", d), "G", { var: "k" })), o.trend_k, 1e-11, { messages: true });
  });
});

// ---------------------------------------------------------------------------------------------------------------
/** The numeric columns of two summaries: `scaled` columns differ by the factor c, the others are equal */
function expectScaled(a: EmmSummary, b: EmmSummary, c: number, scaled: readonly string[], tol = 1e-12): void {
  expect(a.columns).toEqual(b.columns);
  for (const col of a.columns) {
    const va = a.data[col]!;
    const vb = b.data[col]!;
    va.forEach((v, i) => {
      if (typeof v === "string") {
        expect(vb[i]).toBe(v);
        return;
      }
      const w = vb[i] as number;
      const target = scaled.includes(col) ? v * c : v;
      if (!Number.isFinite(target) || !Number.isFinite(w)) {
        // (an infinite limit, an infinite df)
        if (scaled.includes(col) && Number.isFinite(v)) expect(Math.abs(w) / Math.abs(c)).toBeCloseTo(Math.abs(v), 10);
        else expect(w).toBe(target);
        return;
      }
      if (scaled.includes(col)) expect(Math.abs(w / c - v) / Math.max(Math.abs(v), 1e-300), `${col}[${i}]`).toBeLessThan(tol);
      else expect(Math.abs(w - v) / Math.max(Math.abs(v), 1), `${col}[${i}] ${w} vs ${v}`).toBeLessThan(tol);
    });
  }
}

describe("scales 1e±300 and common parts (R overflows, underflows or loses digits)", () => {
  const EST = ["emmean", "estimate", "SE", "lower.CL", "upper.CL", "prediction", "x.trend", "the.emmean", "null"];
  for (const c of [1e300, 1e-300, 2 ** 1000, 2 ** -1000]) {
    it(`the response times ${c}: means, contrasts, intervals, tests, adjustments, joint tests`, () => {
      const base = lm("y ~ G * x + H", d);
      const big = lm("y ~ G * x + H", { ...d, y: y.map((v) => v * c) });
      const eb = emmeans(base, "G");
      const ec = emmeans(big, "G");
      expectScaled(emmSummary(refGrid(base)), emmSummary(refGrid(big)), c, EST, 1e-11);
      expectScaled(emmSummary(eb, { infer: [true, true] }), emmSummary(ec, { infer: [true, true] }), c, EST, 1e-11);
      for (const adj of ["tukey", "scheffe", "sidak", "bonferroni", "holm", "dunnettx", "none"]) {
        expectScaled(emmSummary(pairs(eb), { adjust: adj, infer: [true, true] }), emmSummary(pairs(ec), { adjust: adj, infer: [true, true] }), c, EST, 1e-9);
      }
      expectScaled(emmSummary(contrast(eb, "poly")), emmSummary(contrast(ec, "poly")), c, EST, 1e-11);
      expectScaled(emmTest(pairs(eb), { joint: true }), emmTest(pairs(ec), { joint: true }), c, [], 1e-10);
      expectScaled(jointTests(base), jointTests(big), c, [], 1e-10);
      expectScaled(emmSummary(emtrends(base, "G", { var: "x" })), emmSummary(emtrends(big, "G", { var: "x" })), c, EST, 1e-9);
      const ib = emmipData(base, "G ~ H", { CIs: true }).layers.lines;
      const ic = emmipData(big, "G ~ H", { CIs: true }).layers.lines;
      ib.forEach((r, i) => expect(Math.abs((ic[i]!.yvar as number) / c - (r.yvar as number)) / Math.abs(r.yvar as number)).toBeLessThan(1e-11));
      const pb = emmPlotData(eb).layers.means;
      const pc = emmPlotData(ec).layers.means;
      pb.forEach((r, i) => expect(Math.abs((pc[i]!["upper.CL"] as number) / c - (r["upper.CL"] as number)) / Math.abs(r["upper.CL"] as number)).toBeLessThan(1e-11));
    });
    it(`a covariate times ${c}: the means unchanged, the trends divided by c`, () => {
      const base = lm("y ~ G * x", d);
      const sc = lm("y ~ G * x", { ...d, x: x.map((v) => v * c) });
      expectScaled(emmSummary(emmeans(base, "G")), emmSummary(emmeans(sc, "G")), 1, [], 1e-11);
      expectScaled(emmSummary(emtrends(base, "G", { var: "x" })), emmSummary(emtrends(sc, "G", { var: "x" })), 1 / c, ["x.trend", "SE", "lower.CL", "upper.CL"], 1e-9);
      expectScaled(emmSummary(pairs(emtrends(base, "G", { var: "x" }))), emmSummary(pairs(emtrends(sc, "G", { var: "x" }))), 1 / c, ["estimate", "SE"], 1e-9);
    });
    it(`lm weights times ${c}: the same means and frequencies in proportion`, () => {
      const wt = [1, 2, 0.5, 1, 3, 1, 2, 1, 1, 0.5, 2, 1, 1, 1, 2, 3, 1, 1];
      const a = lm("y ~ G + x", d, { weights: wt });
      const b = lm("y ~ G + x", d, { weights: wt.map((w) => w * c) });
      expectScaled(emmSummary(emmeans(a, "G", { weights: "proportional" })), emmSummary(emmeans(b, "G", { weights: "proportional" })), 1, [], 1e-11);
      expectScaled(emmSummary(pairs(emmeans(a, "G"))), emmSummary(pairs(emmeans(b, "G"))), 1, [], 1e-11);
    });
  }
  it("a common part in a covariate: 1e15 is aliased with the intercept (the slope NaN; R's is 0), 1e6 gives the trend", () => {
    expect(o.common_trend.value.summary.map((r: any) => r["x.trend"])).toEqual([0, 0, 0]);
    const aliased = emmSummary(emtrends(lm("y ~ G * x", { ...d, x: x.map((v) => v + 1e15) }), "G", { var: "x" }));
    for (const v of aliased.data["x.trend"] as number[]) expect(v).toBeNaN();
    const base = emmSummary(emtrends(lm("y ~ G * x", d), "G", { var: "x" }));
    const shifted = emmSummary(emtrends(lm("y ~ G * x", { ...d, x: x.map((v) => v + 1e6) }), "G", { var: "x" }));
    (shifted.data["x.trend"] as number[]).forEach((v, i) => expect(Math.abs(v - (base.data["x.trend"]![i] as number))).toBeLessThan(1e-6));
  });
  it("glm: huge contrasts on the ratio scale overflow to Infinity, tiny ones to 0 (not NaN)", () => {
    const ys = [0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1];
    const gs = glm("ys ~ G", { G, ys }, { family: "binomial" });
    const s = emmSummary(pairs(regrid(emmeans(gs, "G"), { transform: "log" })), { type: "response" });
    for (const v of s.data.ratio as number[]) expect(Number.isNaN(v)).toBe(false);
  });
  it("lmer: the response times 1e±300 (KR's df unchanged, vcovAdj times c²)", () => {
    const S = Array.from({ length: 18 }, (_, i) => `s${Math.floor(i / 3) + 1}`);
    const base = lmer("y ~ G + x + (1 | S)", { S, G, x, y });
    for (const c of [1e150, 1e-150]) {
      const sc = lmer("y ~ G + x + (1 | S)", { S, G, x, y: y.map((v) => v * c) });
      expectScaled(emmSummary(emmeans(base, "G")), emmSummary(emmeans(sc, "G")), c, EST, 1e-6);
      const a = kenwardRoger(base).vcovAdj;
      const b = kenwardRoger(sc).vcovAdj;
      a.forEach((row, i) => row.forEach((v, j) => expect(Math.abs(b[i]![j]! / (c * c) - v) / Math.abs(a[i]![i]!)).toBeLessThan(1e-6)));
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------
describe("degenerate inputs and errors", () => {
  const f = lm("y ~ G + x", d);
  it("bad arguments", () => {
    const cases: [string, () => unknown, RegExp][] = [
      ["specs", () => emmeans(f, "Q"), /not a variable/],
      ["weights", () => emmeans(lm("y ~ G * H", d), "G", { weights: [1, 2, 3] }), /must have 2 elements/],
      ["at", () => emmeans(f, "G", { at: { G: ["g9"] } }), /not a level/],
      ["method", () => contrast(emmeans(f, "G"), "nope" as never), /unknown contrast method/],
      ["ref", () => contrast(emmeans(f, "G"), "trt.vs.ctrl", { ref: 9 }), /invalid 'ref'/],
      ["coefficients", () => contrast(emmeans(f, "G"), { a: [1, -1] }), /must have 3 elements/],
      ["level", () => emmSummary(emmeans(f, "G"), { level: 1 }), /level/],
      ["adjust", () => emmSummary(pairs(emmeans(f, "G")), { adjust: "bogus" }), /unknown adjustment/],
      ["var factor", () => emtrends(f, "G", { var: "G" }), /numeric/],
      ["deltaVar", () => emtrends(f, "G", { var: "x", deltaVar: 0 }), /non-zero/],
      ["not a fit", () => emmeans({ coefficients: [1] }, "G"), /fit from a formula/],
      ["emmip", () => emmipData(f, "G ~ "), /x variable/],
      ["unknown option", () => emmeans(f, "G", { bogus: 1 } as never), /bogus/],
    ];
    for (const [name, fn, re] of cases) expect(fn, name).toThrow(re);
  });
  it("a saturated fit (df 0): NaN standard errors, no crash", () => {
    const d0 = { G: ["a", "b", "c"], y: [1, 2, 4] };
    const s = emmSummary(emmeans(lm("y ~ G", d0), "G"));
    expect(s.data.emmean).toEqual([1, 2, 4]);
    for (const v of s.data.SE as number[]) expect(Number.isNaN(v) || v === 0).toBe(true);
  });
  it("all contrasts of a by group non-estimable (only g1 left in h2): NaN rows, the other group adjusted alone", () => {
    const keep = G.map((g, i) => !(g === "g3" && H[i] === "h2") && !(g === "g2" && H[i] === "h2"));
    const dr = Object.fromEntries(Object.entries(d).map(([kk, v]) => [kk, (v as unknown[]).filter((_, i) => keep[i])])) as typeof d;
    const s = emmSummary(pairs(emmeans(lm("y ~ G * H", dr), "~ G | H")));
    const [est, t, df, p] = (["estimate", "t.ratio", "df", "p.value"] as const).map((c) => s.data[c] as number[]);
    const by = s.data.H as string[];
    expect(by.filter((h) => h === "h1")).toHaveLength(3);
    expect(by.filter((h) => h === "h2")).toHaveLength(3);
    by.forEach((h, i) => {
      if (h === "h2") {
        // every contrast of h2 involves g2 or g3
        expect(est![i], s.data.contrast![i] as string).toBeNaN();
        expect(p![i], s.data.contrast![i] as string).toBeNaN();
      } else {
        // Tukey's adjustment for the three means of h1 alone (the NaN rows of h2 do not enlarge the family)
        const tukey = ptukey(Math.abs(t![i]!) * Math.SQRT2, 3, df![i]!, { lowerTail: false });
        expect(Math.abs(p![i]! - tukey), s.data.contrast![i] as string).toBeLessThan(1e-12);
      }
    });
  });
  it("identical contrasts (correlation 1): mvt gives the unadjusted p value", () => {
    const s = emmSummary(contrast(emmeans(f, "G"), { a: [1, -1, 0], b: [1, -1, 0] }), { adjust: "mvt" });
    const raw = emmSummary(contrast(emmeans(f, "G"), { a: [1, -1, 0], b: [1, -1, 0] }), { adjust: "none" });
    (s.data["p.value"] as number[]).forEach((p, i) => expect(Math.abs(p - (raw.data["p.value"]![i] as number))).toBeLessThan(2e-5));
  });
});

describe("the multivariate t and normal (pmvt, pmvnorm, qmvt, qmvnorm)", () => {
  it("independent and equicorrelated cases against closed forms", () => {
    expect(Math.abs(pmvnorm([-1.96, -1.96], [1.96, 1.96], { corr: [[1, 0], [0, 1]] }).value - (2 * (pnorm(1.96) as number) - 1) ** 2)).toBeLessThan(1e-12);
    // pairwise differences of three equal groups: Tukey's range
    const R = [[1, 0.5, -0.5], [0.5, 1, 0.5], [-0.5, 0.5, 1]];
    for (const q of [1, 2.5, 3.5]) {
      const v = pmvt([-q, -q, -q], [q, q, q], 12, { corr: R, abseps: 1e-6 });
      expect(Math.abs(v.value - (ptukey(q * Math.SQRT2, 3, 12) as number))).toBeLessThan(1e-5);
    }
    expect(Math.abs(qmvt(0.95, 12, { corr: R }) - (qtukey(0.95, 3, 12) as number) / Math.SQRT2)).toBeLessThan(1e-4);
    expect(Math.abs(qmvnorm(0.95, { corr: [[1, 0], [0, 1]] }) - 2.236)).toBeLessThan(1e-3);
  });
  it("infinite limits, empty intervals, a covariance matrix, errors", () => {
    expect(pmvnorm([-Infinity, -Infinity], [Infinity, Infinity], { corr: [[1, 0.3], [0.3, 1]] }).value).toBeCloseTo(1, 12);
    expect(pmvnorm([1, 0], [0, 1], { corr: [[1, 0.3], [0.3, 1]] }).value).toBe(0);
    const a = pmvnorm([-1, -2], [1, 2], { sigma: [[4, 1], [1, 9]] }).value;
    const b = pmvnorm([-0.5, -2 / 3], [0.5, 2 / 3], { corr: [[1, 1 / 6], [1 / 6, 1]] }).value;
    expect(Math.abs(a - b)).toBeLessThan(1e-9);
    expect(() => pmvt([0], [1, 2], 5, { corr: [[1]] })).toThrow(/same length/);
    expect(() => pmvt([0, 0], [1, 1], 5, { corr: [[1, 2], [3, 1]] })).toThrow(/symmetric/);
    expect(() => pmvt([0, 0], [1, 1], -1, { corr: [[1, 0], [0, 1]] })).toThrow(/df/);
    expect(() => pmvt([NaN, 0], [1, 1], 5, { corr: [[1, 0], [0, 1]] })).toThrow(/NaN/);
    // neither corr nor sigma: the identity, as mvtnorm (1.35.1 P3e; it was an error; R's output:
    // experiments/check1351-p3e-misc-probe1.txt, "pmvnorm(c(0, 0), c(1, 1))" 0.11651623566859806)
    expect(Math.abs(pmvnorm([0, 0], [1, 1], {}).value - 0.11651623566859806)).toBeLessThan(1e-12);
  });
  it("many dimensions and huge df stay finite and in [0, 1]", () => {
    const k = 12;
    const R = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i === j ? 1 : 0.3)));
    const v = pmvt(new Array(k).fill(-2.5), new Array(k).fill(2.5), 1e6, { corr: R });
    const w = pmvnorm(new Array(k).fill(-2.5), new Array(k).fill(2.5), { corr: R });
    expect(v.value).toBeGreaterThan(0);
    expect(v.value).toBeLessThan(1);
    expect(Math.abs(v.value - w.value)).toBeLessThan(1e-4);
  });
});

describe("back-transformations at the ends of the scales; sizes", () => {
  const fb = glm("cbind(cnt, fail) ~ G + x", d, { family: "binomial" });
  it("logit: probabilities that underflow or round to 1, and their log scale (stable forms)", () => {
    for (const off of [-800, -40, 40, 800]) {
      const s = emmSummary(emmeans(fb, "G", { offset: off }), { type: "response", infer: [true, true] });
      for (const col of ["prob", "SE", "asymp.LCL", "asymp.UCL", "z.ratio", "p.value"]) for (const v of s.data[col] as number[]) expect(Number.isNaN(v), `${off} ${col}`).toBe(false);
      const base = emmSummary(emmeans(fb, "G")).data.emmean as number[];
      const r = emmSummary(regrid(emmeans(fb, "G", { offset: off }), { transform: "log" }));
      // log μ = η − log(1 + e^η): about η for η ≪ 0, about −e^−η for η ≫ 0
      (r.data.prob as number[]).forEach((v, i) => {
        const eta = base[i]! + off;
        const expect_ = eta > 0 ? -Math.log1p(Math.exp(-eta)) : eta - Math.log1p(Math.exp(eta));
        expect(Math.abs(v - expect_) / Math.max(Math.abs(expect_), 1e-300)).toBeLessThan(1e-12);
      });
      for (const v of r.data.SE as number[]) expect(Number.isNaN(v)).toBe(false);
    }
  });
  it("poisson: rates of exp(700) and exp(800) (Infinity, not NaN), exp(−800) (0 or a denormal)", () => {
    const fp = glm("cnt ~ G + x", d, { family: "poisson" });
    const big = emmSummary(emmeans(fp, "G", { offset: 800 }), { type: "response" });
    for (const v of big.data.rate as number[]) expect(v).toBe(Infinity);
    const ok = emmSummary(emmeans(fp, "G", { offset: 700 }), { type: "response" });
    for (const v of ok.data.rate as number[]) expect(Number.isFinite(v)).toBe(true);
    const small = emmSummary(emmeans(fp, "G", { offset: -800 }), { type: "response" });
    for (const v of small.data.rate as number[]) expect(v).toBeLessThan(1e-300);
  });
  it("dunnettx: the double integral to 1e-12 against a finer one, df 3 to Infinity, tiny exceedances", async () => {
    const { equicorrelatedExceedance } = await import("../src/distributions/mvt.js");
    for (const [kk, df] of [[2, 3], [4, 20], [29, 90], [10, 3], [6, Infinity]] as [number, number][]) {
      for (const q of [0.5, 2, 6, 9]) {
        const fine = equicorrelatedExceedance(kk, df, q, 0.5, [48, 192]);
        expect(Math.abs(equicorrelatedExceedance(kk, df, q) - fine) / fine).toBeLessThan(1e-12);
      }
    }
  });
  it("30 levels: 435 tukey comparisons; dunnettx for 29; KR with n = 1200 in well under a few seconds", () => {
    const L = Array.from({ length: 120 }, (_, i) => `l${i % 30}`);
    const z = Array.from({ length: 120 }, (_, i) => Math.sin(i) + (i % 30) * 0.1);
    const e = emmeans(lm("z ~ L", { L, z }), "L");
    const pw = emmSummary(pairs(e));
    expect(pw.data.contrast!.length).toBe(435);
    for (const p of pw.data["p.value"] as number[]) expect(p >= 0 && p <= 1).toBe(true);
    // (about 1 s and 0.3 s; the limits are guards, test/helpers/timing.ts)
    const dx = expectWithin(20000, () => emmSummary(contrast(e, "trt.vs.ctrl")), "dunnettx");
    for (const p of dx.data["p.value"] as number[]) expect(p >= 0 && p <= 1).toBe(true);
    const n = 1200;
    const S = Array.from({ length: n }, (_, i) => `s${i % 60}`);
    const A = Array.from({ length: n }, (_, i) => `a${i % 3}`);
    const xx = Array.from({ length: n }, (_, i) => Math.cos(i));
    const yy = Array.from({ length: n }, (_, i) => Math.sin(i * 1.7) + (i % 3) + (i % 60) * 0.05);
    const s = expectWithin(10000, () => emmSummary(emmeans(lmer("y ~ A + x + (1 | S)", { S, A, x: xx, y: yy }), "A")), "KR");
    for (const v of s.data.df as number[]) expect(v > 0 && Number.isFinite(v)).toBe(true);
  });
});
