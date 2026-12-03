// 1.34.1: regression tests of the errors of emmeans and the mixed models found by the random inputs of 1.35.0's check
// (briefs/check-1.35/emmixed-done.ja.md, BUG-emmixed-1 to 16; experiments/check135-fixemmixed-log.md). R's values are
// those recorded by experiments/fuzz135-emmixed.R (experiments/fuzz135-emmixed.json, the cases named by their index)
// and experiments/check135-fixemmixed-probe1.R (experiments/check135-fixemmixed-probe1.json).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, lm } from "../src/entries/tests.js";
import { glmer, lmer } from "../src/entries/mixed.js";
import { contrast, emmeans, emmSummary, emtrends, jointTests, pairs, regrid, type EmmGrid, type EmmSummary } from "../src/entries/emmeans.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { compareCall, rNumber, type Fields, type RCall } from "./helpers/degenerate.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Record<string, any>;
const FUZZ = (JSON.parse(readFileSync(new URL("../experiments/fuzz135-emmixed.json", import.meta.url), "utf8")) as { cases: { fn: string; input: Any; opts: Any; r: RCall }[] }).cases;
const PROBE = JSON.parse(readFileSync(new URL("../experiments/check135-fixemmixed-probe1.json", import.meta.url), "utf8")) as Any;
const nums = (v: unknown): number[] => [v ?? []].flat(Infinity).map(rNumber);

const FACTORS = new Set(["A", "B", "C", "S", "I", "N"]);
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
/** R's option names to rStats.js's, the vectors of `at` and `infer` as arrays */
function camel(o: Any | undefined): Any {
  const out: Any = {};
  for (const [k, v] of Object.entries(o ?? {})) {
    const name = k.split(".").map((p, i) => (i === 0 ? p : p.charAt(0).toUpperCase() + p.slice(1))).join("");
    out[name] = k === "at" ? Object.fromEntries(Object.entries(v as Any).map(([a, b]) => [a, [b].flat()])) : k === "infer" ? [v].flat() : v;
  }
  return out;
}
const table = (s: EmmSummary): Fields => ({ cols: s.columns, ...s.data, mesg: s.messages, warnings: s.warnings });
function fitOf(c: { fn: string; input: Any }): object {
  const d = frame(c.input.data);
  if (c.fn.endsWith(".lmer")) return lmer(c.input.formula, d);
  if (c.input.family) return glm(c.input.formula, d, { family: { family: c.input.family, ...(c.input.link ? { link: c.input.link } : {}) } });
  return lm(c.input.formula, d, "w" in d ? { weights: "w" } : {});
}
function emmOf(fit: object, o: Any): EmmGrid {
  const e: Any = {};
  for (const k of ["by", "weights", "regrid", "lmerDf", "at"]) if (o[k] !== undefined) e[k] = o[k];
  return emmeans(fit, o.specs, e);
}
/** The rStats.js call of a recorded case of experiments/fuzz135-emmixed.json (the emmeans calls and lmer) */
function call(i: number): Fields {
  const c = FUZZ[i]!;
  const o = camel(c.opts);
  const sum = camel(c.opts.summary);
  if (c.fn === "lmer") {
    const f = lmer(c.input.formula, frame(c.input.data), { REML: o.REML ?? true });
    return { fixef: f.fixef, se: f.coefTable.stdError, theta: f.theta, sigma: f.sigma, logLik: f.logLik, REMLcrit: f.REMLcrit, deviance: f.deviance, fitted: f.fitted };
  }
  if (c.fn.startsWith("joint_tests")) {
    const s = jointTests(fitOf(c), { ...(o.by === undefined ? {} : { by: o.by }), ...(o.lmerDf === undefined ? {} : { lmerDf: o.lmerDf }) });
    return { cols: s.columns, ...s.data };
  }
  if (c.fn === "emtrends") {
    const t = emtrends(fitOf(c), o.specs, { var: o.var, ...(o.maxDegree === undefined ? {} : { maxDegree: o.maxDegree }), ...(o.deltaVar === undefined ? {} : { deltaVar: o.deltaVar }), ...(o.weights === undefined ? {} : { weights: o.weights }) });
    return table(emmSummary(t, sum));
  }
  let g = emmOf(fitOf(c), o);
  if (c.fn === "regrid") {
    g = regrid(g, o.transform === undefined ? {} : { transform: o.transform });
    if (o.pairs === true) g = pairs(g);
  } else if (c.fn.startsWith("contrast")) {
    const co: Any = {};
    if (o.adjust !== undefined) co.adjust = o.adjust;
    if (o.ref !== undefined) co.ref = o.ref;
    g = o.reverse === true ? pairs(g, { ...co, reverse: true }) : contrast(g, o.method, co);
  }
  return table(emmSummary(g, sum));
}
/** R's recorded value of a case, without the fields of the fit's criterion (crit, theta of the follow-ups) */
function rOf(i: number, drop: readonly string[] = []): RCall {
  const r = FUZZ[i]!.r;
  const value = { ...(r.value as Any) };
  for (const k of ["crit", "theta", ...drop]) if (FUZZ[i]!.fn !== "lmer" || k !== "theta") delete value[k];
  return { ...r, value };
}
/** The fields of lmer's record not compared here (the fuzz test compares them) */
const LMER_REST = ["sdcor", "vcgroups", "AIC", "BIC", "singular", "regroups", "ranef", "messages"];
const agrees = (i: number, opts: { tol?: number; drop?: string[] } = {}): void => {
  const bad = compareCall(rOf(i, opts.drop), () => call(i), { tol: opts.tol ?? 1e-6, warnings: false });
  expect(bad, `${FUZZ[i]!.fn}#${i} ${JSON.stringify(FUZZ[i]!.opts)}`).toEqual([]);
};

describe("emmeans: the options and the annotations (BUG-emmixed-1, 3, 4, 5, 7, 10, 11, 12)", () => {
  it("regrid in emmeans: the grid back-transformed before the averaging (BUG-emmixed-1)", () => {
    for (const i of [202, 203, 205, 206, 207, 209, 211, 219]) agrees(i);
  });
  it("the note that contrasts are still on the link scale: with type link too, after the averaging note (BUG-emmixed-3)", () => {
    for (const i of [101, 104, 119, 262, 271, 281, 305]) agrees(i);
  });
  it("the annotation of the adjustment: varying numbers, a family of 1, no scheffe of rank 1 (BUG-emmixed-4)", () => {
    for (const i of [2, 24, 127, 150, 173, 190, 194, 230, 243, 285, 308]) agrees(i);
  });
  it("the averaging note: covariates of several values in `at`, not a factor of one level (BUG-emmixed-5)", () => {
    for (const i of [40, 71, 74, 86, 90, 96]) agrees(i);
    // (R's mvt adjustment is Monte Carlo: its intervals within 2e-3, as test/emmeans123.test.ts)
    agrees(33, { tol: 2e-3 });
  });
  it("del.eff of a single mean is NA (BUG-emmixed-7)", () => {
    for (const i of [122, 198]) agrees(i);
  });
  it("the null column only where the back-transformed null is not 0 (BUG-emmixed-10)", () => {
    agrees(226);
  });
  it("regrid to a new scale names the back-transformed estimate `response` (BUG-emmixed-11)", () => {
    for (const i of [376, 394]) agrees(i);
  });
  it("flat weights: a cell without data that is not averaged is its prediction, a mean over cells without data NA (BUG-emmixed-12)", () => {
    for (const i of [385, 225, 276, 406]) agrees(i);
  });
});

describe("regrid and emtrends (BUG-emmixed-2, 8)", () => {
  it("regrid of a grid with a non-estimable row: NA in that row only (BUG-emmixed-8)", () => {
    for (const i of [375, 378, 383]) agrees(i);
  });
  it("emtrends with maxDegree > 1: one row per degree, R's points (BUG-emmixed-2)", () => {
    for (const i of [410, 412, 415, 417, 419, 420, 421, 422, 454]) agrees(i);
  });
  it("the divided differences of probe 1: forward for the linear trend of maxDegree 3, x0 − h, x0 for maxDegree 4", () => {
    const deg = PROBE.deg as Any;
    const x = [1.3, 2.1, 2.9, 4.2, 5.0, 5.8, 7.1, 8.3, 9.0, 10.4, 11.2, 12.5];
    // (the probe's y: R's rnorm with set.seed(1), recorded through the coefficients of the cubic fit)
    const b = nums(deg.coef3);
    const f3 = lm("y ~ x + I(x^2) + I(x^3)", { x, y: x.map((v) => b[0]! + b[1]! * v + b[2]! * v * v + b[3]! * v ** 3) });
    const trend = (at: number, h: number, md: number): number[] =>
      emmSummary(emtrends(f3, "~ 1", { var: "x", maxDegree: md, deltaVar: h, at: { x: [at] } })).data["x.trend"] as number[];
    // (the fit is exact, so the trends are those of R's coefficients; R's own rounding is in its quartic, 1.5e-12)
    const close = (a: number[], r: unknown, tol: number): void => nums(r).forEach((v, k) => expect(Math.abs(a[k]! - v), `${k}`).toBeLessThan(tol * Math.max(1, Math.abs(v))));
    close(trend(5, 0.1, 4), deg.cubic.trend, 1e-10);
    close(trend(5, 0.001, 3), deg.cubicSmall.trend, 1e-6);
  });
});

describe("joint tests (BUG-emmixed-9, 16)", () => {
  it("a covariate in an interaction without its main effect: every slope (BUG-emmixed-9)", () => {
    for (const i of [339, 342, 345, 346, 358]) agrees(i, { tol: 5.0001e-4 });
  });
  // (y ~ A:x, without main effects: R tests A, x and A:x (2, 1 and 2 df); rStats.js tested A:x with 3 df until 1.35.0,
  // which tests every set of variables within a term and nests covariates as R: feat135-emmfix log 1.1)
  it("probe 1: the terms of y ~ x + A:x, y ~ B + A:B, y ~ A + B + A:x, y ~ A:x", () => {
    const j = PROBE.joint as Any;
    const d = { y: nums(j.data.y), x: nums(j.data.x), A: j.data.A as string[], B: j.data.B as string[] };
    for (const [key, formula] of [["xAx", "y ~ x + A:x"], ["BAB", "y ~ B + A:B"], ["ABAx", "y ~ A + B + A:x"], ["Ax", "y ~ A:x"]] as const) {
      const s = jointTests(lm(formula, d));
      expect(s.data["model term"], key).toEqual(j[key].term);
      expect(s.data.df1, key).toEqual(nums(j[key].df1));
      (s.data["F.ratio"] as number[]).forEach((f, k) => expect(Math.abs(f - nums(j[key].F)[k]!), `${key} F ${k}`).toBeLessThan(5.0001e-4));
    }
  });
  it("an empty cell: the estimable part of each term, note e, and R's \"(confounded)\" (BUG-emmixed-16; the row from 1.35.0)", () => {
    for (const i of [353, 896]) {
      const r = FUZZ[i]!.r.value as Any;
      const k = (r["model term"] as string[]).indexOf("(confounded)");
      const all = (v: unknown): unknown[] => [v].flat() as unknown[];
      const s = call(i);
      expect(s["model term"]).toEqual(all(r["model term"]));
      expect(s.df1).toEqual(all(r.df1).map(rNumber));
      expect(s.note).toEqual(all(r.note));
      // (R computes the confounded F from its rounded F values: log135 3.4)
      (s["F.ratio"] as number[]).forEach((f, j) => expect(Math.abs(f - rNumber(all(r["F.ratio"])[j])), `F ${j}`).toBeLessThan(j === k ? 2e-3 : 5.0001e-4));
      (s["p.value"] as number[]).forEach((p, j) => expect(Math.abs(p - rNumber(all(r["p.value"])[j])) / rNumber(all(r["p.value"])[j]), `p ${j}`).toBeLessThan(2e-3));
    }
  });
});

describe("the mixed models (BUG-emmixed-6, 13, 14, 15)", () => {
  it("lmer with a covariate near 1000 fits (BUG-emmixed-6)", () => {
    agrees(502, { drop: LMER_REST });
    // (case 492 of the first run, written in the report: R's theta 1.0889098, REML criterion 19.19234)
    const f = lmer("y ~ x + (1 | S)", {
      y: [5.968, 3.958, 4.241, 4.729, 5.299, 6.144, 3.191, 3.724],
      x: [999.737, 998.444, 1000.358, 999.518, 999.02, 1000.424, 998.902, 999.581],
      S: ["s01", "s01", "s01", "s01", "s01", "s01", "s02", "s02"],
    });
    expect(f.theta[0]).toBeCloseTo(1.0889098, 6);
    expect(f.REMLcrit).toBeCloseTo(19.19234, 5);
  });
  it("lmer(y ~ x + (x || S)) leaves the boundary point for lme4's lower minimum (BUG-emmixed-15)", () => {
    agrees(567, { drop: LMER_REST });
  });
  it("emmeans of an lmer fit with a dropped column: the empty cell is not estimable (BUG-emmixed-13)", () => {
    agrees(860);
  });
  it("glmer on separated data warns (BUG-emmixed-14)", () => {
    const s = PROBE.sep.data as Any;
    const f = glmer("y ~ A + (1 | S)", { y: nums(s.y), A: s.A as string[], S: s.S as string[] }, { family: "binomial", link: "probit" });
    expect(f.warnings.some((w) => /separated/.test(w))).toBe(true);
    // (lme4 stops at a finite point, logLik −14.7025 with the coefficient of a3 −6.3; rStats.js's goes on to the infimum)
    expect(f.logLik).toBeGreaterThanOrEqual(nums(PROBE.sep.probit.logLik)[0]! - 1e-8);
  });
});
