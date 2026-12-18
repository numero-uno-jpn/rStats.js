// emtrends of ordinal fits in the probability modes and of a clm with a scale model (1.47.0 W4): the difference
// quotients of the mode's values with the delta-method covariance from their Jacobians (they were trends of 0 with
// standard errors 0, then an error). R's values: experiments/w147/w4/15-emtrends-polr-clmm.R (.txt) for polr and clmm
// (the data of fuzz1351-gaps-emm case 331); the clm itself in fuzz1351-gaps-emm (emtrends.mode). A clm with a scale
// model (case 361's data): the trends are the difference quotients of emmeans at x0 and x0 + h, which R's emtrends'
// are not in the latent, linear.predictor and mean.class modes (D1548, experiments/w147/w4/13-emtrends-clm-scale.txt).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { emmeans, emmSummary, emtrends } from "../src/entries/emmeans.js";
import { clmm } from "../src/entries/mixed.js";
import { clm, polr } from "../src/entries/regression.js";

const FUZZ = JSON.parse(readFileSync("experiments/fuzz1351-gaps-emm.json", "utf8"));
const nums = (v: unknown): number[] => [v].flat().map(Number);
const strs = (v: unknown): string[] => [v].flat().map(String);
const MODES = ["latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class"] as const;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

describe("polr and clmm (R: probe 15)", () => {
  const c = FUZZ.cases[331].input.data;
  const d = { ord: strs(c.ord), A: strs(c.A), x: nums(c.x), S: nums(c.x).map((_, i) => `s${(i % 6) + 1}`) };
  const R = new Map<string, number[]>();
  for (const l of readFileSync("experiments/w147/w4/15-emtrends-polr-clmm.txt", "utf8").split("\n")) {
    const m = /^(\S+ \S+ (?:trend|SE)): (\[.*\])/.exec(l);
    if (m) R.set(m[1]!, JSON.parse(m[2]!));
  }
  const fits: Record<string, Any> = { polr: polr("ord ~ A + x", d), clmm: clmm("ord ~ A + x + (1 | S)", d), clm: clm("ord ~ A * x", d) };
  // (the fits agree with R's to about 1e-6: polr's optimizer, clmm's)
  const close = (js: number[], r: number[], tol: number): void => js.forEach((v, i) => expect(Math.abs(v - r[i]!)).toBeLessThan(tol * Math.max(Math.abs(r[i]!), 1e-3)));
  for (const k of ["polr", "clmm"]) {
    for (const mode of MODES) {
      it(`${k}, mode ${mode}`, () => {
        const s = emmSummary(emtrends(fits[k], "A", { var: "x", mode })).data;
        // (prob averaged over the classes: 0, rStats.js's rounding residue about 1e-15)
        if (mode === "prob") {
          for (const v of [...(s["x.trend"] as number[]), ...(s.SE as number[])]) expect(Math.abs(v)).toBeLessThan(1e-12);
          return;
        }
        close(s["x.trend"] as number[], R.get(`${k} ${mode} trend`)!, 2e-5);
        close(s.SE as number[], R.get(`${k} ${mode} SE`)!, 2e-5);
      });
    }
  }
  it("clm with maxDegree 2 (the degree-2 standard errors agree to 1e-5: divided differences over h²)", () => {
    for (const mode of ["mean.class", "cum.prob"] as const) {
      const s = emmSummary(emtrends(fits.clm, "~ A | degree", { var: "x", mode, maxDegree: 2 })).data;
      close(s["x.trend"] as number[], R.get(`clm2 ${mode} trend`)!, 1e-7);
      close(s.SE as number[], R.get(`clm2 ${mode} SE`)!, 2e-5);
    }
  });
});

describe("a clm with a scale model: the trends are the difference quotients of emmeans (D1548)", () => {
  const c = FUZZ.cases[361].input.data;
  const d = { ord: strs(c.ord), A: strs(c.A), B: strs(c.B), x: nums(c.x) };
  const f = clm("ord ~ A * x", d, { scale: "~ B" });
  const x0 = d.x.reduce((a, b) => a + b, 0) / d.x.length;
  const h = 0.001 * (Math.max(...d.x) - Math.min(...d.x));
  const est = (g: Any): number[] => {
    const s = emmSummary(g);
    return s.data[s.columns[s.columns.indexOf("SE") - 1]!] as number[];
  };
  for (const mode of MODES) {
    it(`mode ${mode}, by A and B`, () => {
      const t = emmSummary(emtrends(f, "~ A * B", { var: "x", mode })).data["x.trend"] as number[];
      const e0 = est(emmeans(f, "~ A * B", { mode, at: { x: [x0] } }));
      const e1 = est(emmeans(f, "~ A * B", { mode, at: { x: [x0 + h] } }));
      t.forEach((v, i) => expect(v).toBeCloseTo((e1[i]! - e0[i]!) / h, 6));
    });
  }
  it("R's emmeans' quotients (probe 13): mean.class by A and B, cum.prob by A", () => {
    const mc = emmSummary(emtrends(f, "~ A * B", { var: "x", mode: "mean.class" })).data["x.trend"] as number[];
    [-0.002587104, 0.249184417, 0.400289547, -0.004046939, 0.433491439, 0.067720793].forEach((r, i) => expect(mc[i]!).toBeCloseTo(r, 7));
    const cp = emmSummary(emtrends(f, "A", { var: "x", mode: "cum.prob" })).data;
    [0.001105674, -0.113779309, -0.078001723].forEach((r, i) => expect((cp["x.trend"] as number[])[i]!).toBeCloseTo(r, 8));
    [0.03369382, 0.13181876, 0.16025066].forEach((r, i) => expect((cp.SE as number[])[i]!).toBeCloseTo(r, 7));
  });
});
