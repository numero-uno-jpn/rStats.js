// 1.46.0 (b): the field dataUsage (the observations used and left out) of the tests, the fits and the results made
// from fits. The counts that R decides (nobs, naprint, the df of the complete cases, n.id, ngrps) are compared with R's
// output of experiments/levels146/06-datausage/01-counts.R (its .txt); the rest is counting, checked without R.
import { describe, expect, it } from "vitest";
import {
  anova,
  aov,
  binomCI,
  binomDiffCI,
  binomTest,
  chisqTest,
  clm,
  clmAnova,
  clmm,
  clmmAnova,
  corTest,
  coxph,
  emmeans,
  emmSummary,
  emtrends,
  fisherTest,
  format,
  friedmanTest,
  glm,
  glmSummary,
  kruskalTest,
  lm,
  lmer,
  loglm,
  mcnemarTest,
  metamean,
  nls,
  pairwisePropTest,
  pairwiseWilcoxTest,
  poissonTest,
  predict,
  propTest,
  propTrendTest,
  quadeTest,
  regtest,
  replications,
  roc,
  survfit,
  tTest,
  wilcoxTest,
  type DataUsage,
} from "../src/api-reference.js";

/** The counts of a result, checked for the invariants that hold for every result */
function usage(r: unknown): DataUsage {
  const u = (r as { dataUsage?: DataUsage }).dataUsage;
  expect(u).toBeDefined();
  checkInvariants(u!);
  return u!;
}

function checkInvariants(u: DataUsage, top = true): void {
  const left = u.dropped.reduce((a, d) => a + d.count, 0);
  expect(u.nUsed + left).toBe(u.nInput);
  for (const d of u.dropped) {
    expect(d.rows.length).toBe(d.count);
    expect(d.rows).toEqual([...d.rows].sort((a, b) => a - b));
    if (d.variables !== undefined) expect(d.variables[0]).toBe(d.variable);
  }
  // every unit is left out once, and is a unit of the input: at the top of one input (the parts of a group keep the
  // input's row numbers; samples given apart, x and y, each number their own rows, so their sum repeats numbers)
  const all = u.dropped.flatMap((d) => d.rows);
  const apart = u.parts !== undefined && u.nInput === Object.values(u.parts).reduce((a, p) => a + p.nInput, 0) && u.unit === Object.values(u.parts)[0]!.unit;
  if (top && !apart) {
    expect(new Set(all).size).toBe(all.length);
    for (const r of all) expect(r).toBeLessThan(u.nInput);
  }
  for (const p of Object.values(u.parts ?? {})) checkInvariants(p, p.unit !== u.unit);
}

const rowsOf = (u: DataUsage, reason: string): number[] => u.dropped.filter((d) => d.reason === reason).flatMap((d) => d.rows).sort((a, b) => a - b);

describe("dataUsage: the counts R decides (06-datausage/01-counts)", () => {
  // R: y (row 3), x (row 4) and w (row 5) missing, weights 0 at rows 2 and 7 (1-based)
  const d = {
    y: [1.2, 2.3, NaN, 4.1, 5.0, 6.2, 7.7, 8.1, 9.9, 10.4],
    x: [1, 2, 3, NaN, 5, 6, 7, 8, 9, 10],
    w: [1, 0, 1, 1, NaN, 2, 0, 1, 1, 1],
  };

  it("lm and glm: nUsed is R's nobs (weights 0 not counted), the rows missing are naAction's (R's naprint: 3)", () => {
    for (const fit of [lm("y ~ x", d, { weights: "w" }), glm("y ~ x", d, { weights: "w" }), lm(d.x, d.y, { weights: d.w })]) {
      const u = usage(fit);
      expect(u).toMatchObject({ unit: "row", nInput: 10, nUsed: 5 });
      expect(rowsOf(u, "zeroWeight")).toEqual([1, 6]);
      expect(u.dropped.filter((q) => q.reason !== "zeroWeight").flatMap((q) => q.rows).sort()).toEqual([2, 3, 4]);
      expect(rowsOf(u, "missingWeight")).toEqual([4]);
      expect((fit as { naAction?: { omitted: number[] } }).naAction?.omitted).toEqual([2, 3, 4]);
    }
  });

  it("nls: a weight of 0 is not counted (R's nobs 7 of 8)", () => {
    const nd = { x: [1, 2, 3, 4, 5, 6, 7, 8], y: [2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1], w: [1, 1, 0, 1, 1, 1, 1, 1] };
    const u = usage(nls("y ~ a * x + b", nd, { start: { a: 1, b: 0 }, weights: "w" }));
    expect(u.nUsed).toBe(7);
    expect(rowsOf(u, "zeroWeight")).toEqual([2]);
  });

  const a = [1, 2, NaN, 4, 5, 6, 7.5];
  const b = [2, NaN, 3, 5, 7, 6.5, NaN];

  it("paired t: the complete pairs (R's df 3), two samples apart (R's df 9 = 6 + 5 - 2)", () => {
    const p = usage(tTest(a, b, { paired: true }));
    expect(p).toMatchObject({ unit: "pair", nInput: 7, nUsed: 4 });
    expect(rowsOf(p, "incompletePair")).toEqual([1, 2, 6]);
    const two = usage(tTest(a, b, { varEqual: true }));
    expect(two).toMatchObject({ nInput: 14, nUsed: 11 });
    expect(two.parts!.x).toMatchObject({ nInput: 7, nUsed: 6 });
    expect(two.parts!.y).toMatchObject({ nInput: 7, nUsed: 5 });
  });

  it("cor.test: the complete pairs (R's df 2)", () => {
    expect(usage(corTest(a, b))).toMatchObject({ unit: "row", nInput: 7, nUsed: 4 });
  });

  it("Friedman and Quade: the block with a missing value is left out (R's quade.test counts it: D0280)", () => {
    const m = [[1, 2, 3], [2, 3, 1], [NaN, 1, 2], [3, 1, 2], [2, 1, 3], [1, 3, 2.5]];
    for (const r of [friedmanTest(m), quadeTest(m)]) {
      const u = usage(r);
      expect(u).toMatchObject({ unit: "block", nInput: 6, nUsed: 5 });
      expect(rowsOf(u, "incompleteBlock")).toEqual([2]);
    }
  });

  const td = { v: [1.1, 2.2, NaN, 4.4, 5.5, 6.6, 7.7, 8.8, 3.3, 9.1], g: ["a", "a", "b", null, "b", "b", "a", "c", "c", "a"] };

  it("a test's formula: the rows of the data (R's complete cases), a value not among the levels", () => {
    const k = usage(kruskalTest("v ~ g", td));
    expect(k).toMatchObject({ unit: "row", nInput: 10, nUsed: 8 });
    const t = tTest("v ~ g", td, { levels: { g: ["a", "b"] }, varEqual: true });
    expect(t.parameter).toBe(4);
    const u = usage(t);
    expect(u.nUsed).toBe(6);
    expect(rowsOf(u, "notInLevels")).toEqual([7, 8]);
  });

  it("naAction 'fail' with a value not among the levels: an error, as R's na.fail of factor()'s NA", () => {
    const only = { v: [1, 2, 3, 4, 5, 6], g: ["a", "a", "b", "b", "c", "b"] };
    expect(() => tTest("v ~ g", only, { levels: { g: ["a", "b"] }, naAction: "fail" })).toThrow("missing values in object");
    expect(() => kruskalTest("v ~ g", only, { naAction: "fail" })).not.toThrow();
    expect(() => lm("v ~ g", only, { levels: { g: ["a", "b"] }, naAction: "fail" })).toThrow("missing values in object");
  });

  it("chisq.test of two factors: the complete rows (R's total 7)", () => {
    const cx = ["u", "v", "u", null, "v", "u", "v", "v", "u", "u"];
    const cy = ["p", "q", null, "p", "q", "q", "p", "q", "p", null];
    expect(usage(chisqTest(cx, cy))).toMatchObject({ nInput: 10, nUsed: 7 });
  });

  it("meta-analysis: the studies with weight (R's k 4 of 6; a missing value left out as meta, D1425)", () => {
    // an sd of 0 gives the study no weight (seTE NaN, R's NA), as meta
    const m = metamean([20, 30, 25, 40, 22, 35], [0.1, 0.3, 0.2, 0.6, 0.5, 0.4], [0.5, 0.7, 0, 0, 0.6, 1.2]);
    const u = usage(m);
    expect(u).toMatchObject({ unit: "study", nInput: 6, nUsed: 4 });
    expect(u.dropped).toEqual([{ reason: "missing", variable: "seTE", count: 2, rows: [2, 3] }]);
    // a missing mean: the study left out, as meta (R's k 2 of 3; 1.47.0, D1425: in 1.46.0 an error); an infinite mean
    // stays an error
    for (const na of [NaN, null as unknown as number]) {
      const mm = metamean([20, 30, 25], [0.1, na, 0.2], [0.5, 0.7, 0.8]);
      expect(mm.k).toBe(2);
      expect(usage(mm)).toEqual({ unit: "study", nInput: 3, nUsed: 2, dropped: [{ reason: "missing", variable: "mean", count: 1, rows: [1] }] });
    }
    expect(() => metamean([20, 30, 25], [0.1, Infinity, 0.2], [0.5, 0.7, 0.8])).toThrow("metamean: means must be finite");
  });

  const cp = {
    id: [1, 1, 2, 2, 3, 3, 4, 5, 6], start: [0, 5, 0, 4, 0, 3, 0, 0, 0], stop: [5, 9, 4, 8, 3, 7, 6, 5, 4],
    ev: [0, 1, 0, 1, 0, 0, 1, 1, 0], x: [1, 1.5, 2, NaN, 3, 3.5, NaN, 5, 2.5],
  };

  it("counting process: the rows and the subjects (R's coxph n 7, n.id 5; survfit n 9, n.id 6)", () => {
    const c = usage(coxph(cp.stop, cp.ev, cp.x.map((v) => [v]), { start: cp.start, id: cp.id }));
    expect(c).toMatchObject({ unit: "row", nInput: 9, nUsed: 7 });
    expect(c.parts!.subject).toMatchObject({ unit: "subject", nInput: 6, nUsed: 5 });
    const s = usage(survfit("Surv(start, stop, ev) ~ 1", cp, { id: "id" }));
    expect(s).toMatchObject({ nInput: 9, nUsed: 9 });
    expect(s.parts!.subject).toMatchObject({ nInput: 6, nUsed: 6 });
  });

  it("lmer: the rows and the levels of the grouping factor (R's nobs 9, ngrps 4)", () => {
    const ld = {
      y: [1, 2.2, 3.1, 2.4, 5.2, 4.1, 6.3, NaN, NaN, 7.2, 8.4, 6.6],
      x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, NaN],
      g: ["p", "p", "p", "q", "q", "q", "r", "z", "z", "r", "s", "s"],
    };
    const u = usage(lmer("y ~ x + (1 | g)", ld));
    expect(u).toMatchObject({ nInput: 12, nUsed: 9 });
    expect(u.parts!.g).toMatchObject({ unit: "group", nInput: 5, nUsed: 4 });
    expect(rowsOf(u.parts!.g!, "missing")).toEqual([3]);
  });
});

describe("dataUsage: counting without R", () => {
  it("the units of counts: the cells of a table, the groups of successes and trials or of events (U3, U12)", () => {
    expect(usage(fisherTest([[3, 1], [1, 3]]))).toEqual({ unit: "cell", nInput: 4, nUsed: 4, dropped: [] });
    expect(usage(chisqTest([20, 30, 50]))).toMatchObject({ unit: "cell", nInput: 3, nUsed: 3 });
    expect(usage(mcnemarTest([[10, 5], [3, 12]]))).toMatchObject({ unit: "cell", nInput: 4 });
    expect(usage(loglm("~ 1 + 2", [[10, 5], [3, 12]]))).toMatchObject({ unit: "cell", nInput: 4 });
    // two factors are rows, not cells
    expect(usage(mcnemarTest(["a", "b", "a", "b"], ["a", "a", "b", "b"])).unit).toBe("row");
    expect(usage(binomTest(7, 20))).toEqual({ unit: "group", nInput: 1, nUsed: 1, dropped: [] });
    expect(usage(binomCI(7, 20))).toMatchObject({ unit: "group", nInput: 1 });
    expect(usage(binomDiffCI(56, 70, 48, 80))).toMatchObject({ unit: "group", nInput: 2 });
    expect(usage(poissonTest(10, { T: 2 }))).toMatchObject({ unit: "group", nInput: 1 });
    const p = usage(propTest([15, NaN, 20, 12], [40, 30, 45, 40]));
    expect(p).toMatchObject({ unit: "group", nInput: 4, nUsed: 3 });
    expect(p.dropped).toEqual([{ reason: "missing", variable: "x", count: 1, rows: [1] }]);
    expect(usage(propTrendTest([15, 18, 20, 12], [40, 30, 45, 40], [1, 2, NaN, 4]))).toMatchObject({ unit: "group", nInput: 4, nUsed: 3 });
    expect(usage(pairwisePropTest([15, 18, 20], [40, 30, 45]))).toMatchObject({ unit: "group", nInput: 3 });
  });

  it("every test and fit has it, also when nothing is left out", () => {
    expect(usage(tTest([1, 2, 3, 4]))).toEqual({ unit: "row", nInput: 4, nUsed: 4, dropped: [] });
    expect(usage(lm("y ~ x", { x: [1, 2, 3, 4], y: [2, 1, 4, 3] })).dropped).toEqual([]);
    expect(usage(chisqTest([[10, 5], [3, 12]]))).toMatchObject({ unit: "cell", nInput: 4, nUsed: 4 });
  });

  it("a row missing in several variables: its first reason, every variable", () => {
    const u = usage(lm("y ~ x + z", { y: [NaN, 2, 3, 4, 5], x: [NaN, 1, 2, 3, 5], z: [1, 2, 3, 4, 4] }));
    expect(u.dropped).toEqual([{ reason: "missing", variable: "y", variables: ["y", "x"], count: 1, rows: [0] }]);
  });

  it("groups: missing values by group in parts, missing labels at the top", () => {
    const x = [1, 2, NaN, 4, 5, 6, NaN, 8];
    const g = ["a", "a", "a", "b", null, "b", "c", "c"];
    const u = usage(kruskalTest(x, g as unknown as string[]));
    expect(rowsOf(u, "missingLabel")).toEqual([4]);
    expect(u.parts!.a).toMatchObject({ nInput: 3, nUsed: 2 });
    expect(u.parts!.c!.dropped[0]!.rows).toEqual([6]);
  });

  it("results made from a fit have the fit's counts; a comparison of fits one part per fit", () => {
    const d = { x: [1, 2, 3, 4, 5, 6, NaN], y: [2, 1, 4, 3, 6, 5, 7], g: ["a", "b", "a", "b", "a", "b", "a"] };
    const fit = glm("y ~ x", d);
    expect(usage(glmSummary(fit))).toEqual(fit.dataUsage);
    const f1 = lm("y ~ x", d);
    expect(usage(predict(f1, { x: [1, 2] }))).toEqual(f1.dataUsage);
    expect(usage(emmeans(lm("y ~ x + g", d), "g"))).toEqual(lm("y ~ x + g", d).dataUsage);
    const both = usage(anova(f1, lm("y ~ x + g", d)));
    expect(Object.keys(both.parts!)).toEqual(["1", "2"]);
  });

  it("the findings of the contract audit (08-contract): replications, clmmAnova, emmeans' lists, regtest's vectors", () => {
    // replications: the rows its model frame drops (it had no counts)
    const r = usage(replications("y ~ a * b", { y: [1, 2, NaN, 4, 5, 6], a: ["p", "p", "q", "q", null, "q"], b: ["u", "v", "u", "v", "u", "v"] }));
    expect(r).toMatchObject({ unit: "row", nInput: 6, nUsed: 4 });
    expect(rowsOf(r, "missing")).toEqual([2, 4]);
    // clmmAnova (and clmAnova of several fits): the first fit's counts, one part per fit (U7)
    const dco = {
      y: ["a", "b", "c", "a", "b", "c", "b", "a", "c", "c", "b", "a", "a", "c", "b", "b"],
      x: [1.2, 2.5, 3.1, 0.8, 2.2, 3.6, 1.9, 1.1, 2.8, 3.3, 2.0, 0.9, 1.4, 3.0, 2.4, 1.7],
      g: ["g1", "g1", "g1", "g1", "g2", "g2", "g2", "g2", "g3", "g3", "g3", "g3", "g4", "g4", "g4", "g4"],
    };
    const lv = { levels: { y: ["a", "b", "c"] } };
    const a = usage(clmmAnova(clm("y ~ x", dco, lv), clmm("y ~ x + (1 | g)", dco, lv)));
    expect(a).toMatchObject({ unit: "row", nInput: 16, nUsed: 16 });
    expect(Object.keys(a.parts!)).toEqual(["1", "2"]);
    expect(Object.keys(usage(clmAnova(clm("y ~ 1", dco, lv), clm("y ~ x", dco, lv))).parts!)).toEqual(["1", "2"]);
    // the grids of a two-sided specification (emmeans' and emtrends' lists): the fit's counts (they had none)
    const d = { y: [5.2, 3.5, 1.7, 1.1, 2.8, NaN, 1.1, 3.1, 2.0, 2.2, 2.6, 2.0], A: ["a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3"], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };
    const fit = lm("y ~ A * x", d);
    const list = emmeans(fit, "pairwise ~ A");
    expect(usage(list.emmeans)).toEqual(fit.dataUsage);
    expect(usage(list.contrasts)).toEqual(fit.dataUsage);
    expect(usage(emmSummary(list.contrasts))).toEqual(fit.dataUsage);
    const trends = emtrends(fit, "pairwise ~ A", { var: "x" });
    expect(usage(trends.emtrends)).toEqual(fit.dataUsage);
    expect(usage(trends.contrasts)).toEqual(fit.dataUsage);
    // regtest of vectors: the studies (a missing one is an error, D1335)
    expect(usage(regtest([0.1, 0.3, 0.2, 0.5, 0.4], [0.02, 0.05, 0.03, 0.08, 0.06]))).toEqual({ unit: "study", nInput: 5, nUsed: 5, dropped: [] });
  });

  it("a test calling another one: the outer input's counts", () => {
    const x = [1, 2, NaN, 4, 5, 6, 7, 8, 9];
    const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
    const u = usage(pairwiseWilcoxTest(x, g));
    expect(u).toMatchObject({ nInput: 9, nUsed: 8 });
    expect(rowsOf(u, "missing")).toEqual([2]);
    expect(usage(aov(x, g)).nInput).toBe(9);
  });

  it("a call that throws leaves nothing for the next call", () => {
    expect(() => tTest([1, NaN])).toThrow();
    expect(usage(wilcoxTest([1, 2, 3, 4, 5]))).toEqual({ unit: "row", nInput: 5, nUsed: 5, dropped: [] });
  });

  it("roc: the rows of the response and predictor, a response of neither level", () => {
    const u = usage(roc(["a", "b", "a", "c", null, "b"], [0.1, 0.9, 0.3, 0.5, 0.2, NaN], { levels: ["a", "b"] }));
    expect(rowsOf(u, "notInLevels")).toEqual([3]);
    expect(u.nUsed).toBe(3);
  });

  it("format shows no generic field for it (its own line: test/formatDataUsage146.test.ts)", () => {
    const text = format(tTest([1, 2, NaN, 4, 5]));
    expect(text).not.toContain("dataUsage");
    expect(text).not.toContain("nInput");
  });
});

// ChatGPT's review C3-1: the list of emmeans / emtrends with a two-sided formula ("pairwise ~ g") has no dataUsage of
// its own (a field beside the grids could be taken for one of them, as R's emm_list is iterated): its grids have the
// fit's counts. The types EmmList and EmtrendsList no longer declare it.
describe("dataUsage: emmeans and emtrends lists", () => {
  it("leaves the list without counts and gives them to each grid", () => {
    const fit = lm("y ~ g + x", { y: [1, 2, 3, 4, 5, NaN, 2.5], g: ["a", "a", "b", "b", "c", "c", "a"], x: [1, 2, 1, 3, 2, 1, 4] });
    const expected = { unit: "row", nInput: 7, nUsed: 6, dropped: [{ reason: "missing", variable: "y", count: 1, rows: [5] }] };
    const means = emmeans(fit, "pairwise ~ g") as unknown as Record<string, { dataUsage?: unknown }>;
    expect(Object.keys(means)).toEqual(["emmeans", "contrasts"]);
    expect(means.emmeans!.dataUsage).toEqual(expected);
    expect(means.contrasts!.dataUsage).toEqual(expected);
    const trends = emtrends(fit, "pairwise ~ g", { var: "x" }) as unknown as Record<string, { dataUsage?: unknown }>;
    expect(Object.keys(trends)).toEqual(["emtrends", "contrasts"]);
    expect(trends.emtrends!.dataUsage).toEqual(expected);
  });
});

describe("notInLevels in the survival formulas' inner columns (1.47.0, the TODO of 1.46.0 b)", () => {
  // the rows of Surv's event, strata(), cluster() and frailty() whose value is not among the levels given were recorded
  // as "missing" (their value became null before the model frame saw it)
  const d = {
    time: [5, 8, 3, 12, 7, 9, 4, 11, 6, 10],
    st: ["dead", "alive", "dead", "dead", "lost", "alive", "dead", "dead", "alive", "dead"],
    g: ["a", "b", "a", "b", "a", "z", "b", "a", "b", "a"],
    x: [1.2, 0.4, 2.2, 1.9, 0.7, 1.1, 2.8, 0.3, 1.5, 2.0],
  };
  it("the event column (row 4, 'lost') and a strata() variable (row 5, 'z')", () => {
    const u = usage(survfit("Surv(time, st) ~ strata(g)", d, { levels: { st: ["alive", "dead"], g: ["a", "b"] } }));
    expect(rowsOf(u, "notInLevels")).toEqual([4, 5]);
    expect(rowsOf(u, "missing")).toEqual([]);
  });
  it("coxph with strata(): the same rows", () => {
    const u = usage(coxph("Surv(time, st) ~ x + strata(g)", d, { levels: { st: ["alive", "dead"], g: ["a", "b"] } }));
    expect(rowsOf(u, "notInLevels")).toEqual([4, 5]);
  });
});

describe("survfit's formula form: the rows left out for a group or an id have their variable (1.47.0)", () => {
  const d = { start: [0, 0, 0, 0, 0, 0], time: [5, 8, 3, 12, 7, 9], st: [1, 0, 1, 1, 0, 1], g: ["a", "b", null, "b", "z", "a"], id: [1, 2, 3, null, 5, 6] };
  it("a group not among the levels, a missing group, a missing id (counting-process data, which id needs)", () => {
    const u = usage(survfit("Surv(start, time, st) ~ g", d, { levels: { g: ["a", "b"] }, id: "id" }));
    expect(u.dropped.filter((x) => x.reason === "notInLevels").map((x) => [x.variable, x.rows])).toEqual([["g", [4]]]);
    expect(u.dropped.filter((x) => x.reason === "missing").map((x) => [x.variable, x.rows])).toEqual([["g", [2]], ["(id)", [3]]]);
  });
});
