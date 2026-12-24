// The option naAction ("omit", "exclude", "fail") of the fitting functions and of the formula forms of the tests, and
// missing group labels, against R (oracle/naaction143.R -> test/fixtures/naaction143.json; 1.43.0,
// oracle/naaction-behaviour.md). Under "exclude" the per-row outputs of the extractors (and naResid of a fit's fields)
// have one value per input row, NaN at the rows left out, as R's na.exclude; "fail" throws R's message.
import { flignerSplitTies, groupsOf } from "./helpers/exactRanks.js";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as R from "../src/api-reference.js";

const A = R as unknown as Record<string, (...a: unknown[]) => any>;
const fx = JSON.parse(readFileSync(new URL("./fixtures/naaction143.json", import.meta.url), "utf8"));
const num = (v: unknown): number => (v === "NA" || v === "NaN" || v === null ? NaN : Number(v));
const nums = (v: unknown[]): number[] => v.map(num);
const STRINGS = new Set(["g", "s", "cat3", "o"]);
// the data frame as jsonlite writes it (rows; a missing value is a key left out, or "NA")
const rowsIn = fx.data as Record<string, unknown>[];
const keys = [...new Set(rowsIn.flatMap((r) => Object.keys(r)))];
const raw: Record<string, unknown[]> = Object.fromEntries(keys.map((k) => [k, rowsIn.map((r) => r[k] ?? "NA")]));
const data: Record<string, (number | string | null)[]> = Object.fromEntries(
  Object.entries(raw).map(([k, col]) => [k, STRINGS.has(k) ? col.map((v) => (v === "NA" ? null : String(v))) : nums(col)]),
);
const stack = (shift: Record<string, number>[]) =>
  Object.fromEntries(Object.keys(data).map((k) => [k, shift.flatMap((s) => data[k]!.map((v) => (typeof v === "number" && s[k] !== undefined ? v + s[k]! : v)))]));
const dl = stack([{}, { y: 1, k: 1 }, { y: -0.5, k: 2 }]);
const LEVELS = { o: ["1", "2", "3"] };

/** Values equal within a relative tolerance, NaN where R has NA */
function close(actual: ArrayLike<number> | ArrayLike<ArrayLike<number>>, expected: unknown[], tol: number, what: string): void {
  const a = Array.from(actual as ArrayLike<unknown>).flat(1) as number[];
  const e = (expected as unknown[]).flat(1).map(num);
  expect(a.length, `${what}: length`).toBe(e.length);
  e.forEach((ev, i) => {
    if (Number.isNaN(ev)) expect(Number.isNaN(a[i]!), `${what}[${i}] is NaN`).toBe(true);
    else expect(Math.abs(a[i]! - ev), `${what}[${i}]: ${a[i]} vs ${ev}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(ev)));
  });
}
const pad = (fit: object, v: ArrayLike<number> | readonly (readonly number[])[]) => A.naResid!(fit, v);

describe("naAction on the fitting functions (R's na.exclude and na.fail)", () => {
  R.setWarningHandler(() => undefined);
  const fails = (f: () => unknown) => expect(f).toThrow("missing values in object");

  it("lm: the extractors padded, the record of the rows left out, omit unpadded, fail", () => {
    const r = fx.lm;
    const f = A.lm!("y ~ x + g", data, { naAction: "exclude" });
    expect(f.naAction).toEqual({ type: "exclude", omitted: [2, 5], nInput: 14 });
    close(f.coefficients, r.coef, 1e-10, "coef");
    close(pad(f, f.residuals), r.res, 1e-10, "residuals");
    close(pad(f, f.fittedValues), r.fit, 1e-10, "fitted");
    close(A.lmRstandard!(f), r.rstandard, 1e-9, "rstandard");
    close(A.lmRstudent!(f), r.rstudent, 1e-9, "rstudent");
    close(A.lmHatvalues!(f), r.hat, 1e-9, "hatvalues");
    close(A.lmCooksDistance!(f), r.cooks, 1e-9, "cooks");
    close(A.lmDffits!(f), r.dffits, 1e-9, "dffits");
    close(A.lmCovratio!(f), r.covratio, 1e-9, "covratio");
    close(A.lmDfbetas!(f), r.dfbetas, 1e-9, "dfbetas");
    // R's lm.influence(): hat and coefficients 0, sigma the fit's, wt.res NA at the rows left out (stage 3)
    const inf = A.lmInfluence!(f);
    close(inf.hat, r.influence.hat, 1e-9, "influence hat");
    close(inf.coefficients, r.influence.coef, 1e-9, "influence coefficients");
    close(inf.sigma, r.influence.sigma, 1e-9, "influence sigma");
    close(inf.wtRes, r.influence.wtres, 1e-9, "influence wt.res");
    const o = A.lm!("y ~ x + g", data);
    expect(o.naAction).toEqual({ type: "omit", omitted: [2, 5], nInput: 14 });
    expect(A.lmHatvalues!(o)).toHaveLength(r.nOmit);
    expect(pad(o, o.residuals)).toHaveLength(r.nOmit);
    expect(A.lm!("y ~ x", { x: [1, 2, 3], y: [2, 3, 5] }).naAction).toBeUndefined();
    // (1.46.0: the line of dataUsage in place of R's naprint line "(2 observations deleted due to missingness)")
    expect(A.format!(f)).toMatch(/^n = 12 \(2 rows left out for missing values: /m);
    expect(A.format!(f)).not.toContain("observations deleted");
    expect(A.format!(A.lm!("y ~ x", data))).toMatch(/^n = 12 \(2 rows left out for missing values: /m);
    expect(A.format!(A.lm!("y ~ x + g", { ...data, x: data.x!.map((v, i) => (i === 5 ? 1 : v)) }))).toMatch(/^n = 13 \(1 row left out for missing values: /m);
    fails(() => A.lm!("y ~ x + g", data, { naAction: "fail" }));
    expect(() => A.lm!("y ~ x", data, { naAction: "pass" })).toThrow(/naAction/);
  });

  it("glm: residuals of every type, fitted, predict without new data, influence", () => {
    const r = fx.glm;
    const f = A.glm!("k ~ x", data, { family: "poisson", naAction: "exclude", epsilon: 1e-14, maxit: 100 });
    close(f.coefficients, r.coef, 1e-8, "coef");
    for (const t of ["deviance", "pearson", "working", "response"]) close(A.glmResiduals!(f, t), r[t], 1e-7, t);
    close(pad(f, f.fittedValues), r.fit, 1e-7, "fitted");
    close(A.glmPredict!(f).fit, r.link, 1e-7, "predict");
    close(A.glmPredict!(f, { newdata: { x: [1, NaN] } }).fit.map(Number.isNaN), [false, true], 0, "newdata not padded");
    const inf = A.glmInfluence!(f);
    close(inf.hat, r.influence.hat, 1e-7, "influence hat");
    close(inf.coefficients, r.influence.coef, 1e-7, "influence coefficients");
    close(inf.sigma, r.influence.sigma, 1e-7, "influence sigma");
    close(inf.wtRes, r.influence.wtres, 1e-7, "influence wt.res");
    close(A.glmRstandard!(f), r.rstandard, 1e-7, "rstandard");
    close(A.glmHatvalues!(f), r.hat, 1e-7, "hat");
    close(A.glmCooksDistance!(f), r.cooks, 1e-7, "cooks");
    fails(() => A.glm!("k ~ x", data, { family: "poisson", naAction: "fail" }));
  });

  const fitted: [string, () => object, (f: any) => ArrayLike<number> | number[][], string, number][] = [
    ["aov", () => A.aov!("y ~ g + x", data, { naAction: "exclude" }), (f) => pad(f, f.residuals), "res", 1e-9],
    ["glmNb", () => A.glmNb!("k2 ~ x", data, { naAction: "exclude" }), (f) => pad(f, f.fittedValues), "fit", 1e-3],
    ["rlm", () => A.rlm!("y ~ x", data, { naAction: "exclude" }), (f) => pad(f, f.residuals), "res", 1e-6],
    ["nls", () => A.nls!("y ~ b0 + b1 * x", data, { start: { b0: 0, b1: 1 }, naAction: "exclude" }), (f) => pad(f, f.fitted), "fit", 1e-6],
    ["loess", () => A.loess!("y ~ x", data, { span: 0.9, naAction: "exclude" }), (f) => pad(f, f.fitted), "fit", 1e-6],
    ["rq", () => A.rq!("y ~ x", data, { naAction: "exclude" }), (f) => pad(f, f.fittedValues), "fit", 1e-8],
    ["betareg", () => A.betareg!("p ~ x", data, { naAction: "exclude" }), (f) => A.betaregResiduals!(f, { type: "quantile" }), "res", 1e-5],
    ["tobit", () => A.tobit!("y ~ x", data, { naAction: "exclude" }), (f) => pad(f, f.linearPredictors), "lp", 1e-6],
    ["survreg", () => A.survreg!("Surv(t, st) ~ x", data, { naAction: "exclude" }), (f) => pad(f, f.linearPredictors), "lp", 1e-6],
    ["coxph", () => A.coxph!("Surv(t, st) ~ x", data, { naAction: "exclude" }), (f) => pad(f, f.linearPredictors), "lp", 1e-6],
    ["polr", () => A.polr!("o ~ x", data, { levels: LEVELS, naAction: "exclude" }), (f) => pad(f, f.fittedValues), "fit", 1e-3],
    ["clm", () => A.clm!("o ~ x", data, { levels: LEVELS, naAction: "exclude" }), (f) => pad(f, f.fittedValues), "fit", 1e-3],
    ["multinom", () => A.multinom!("cat3 ~ x", data, { naAction: "exclude" }), (f) => pad(f, f.fittedValues), "fit", 1e-2],
    ["lmer", () => A.lmer!("y ~ x + (1 | s)", dl, { naAction: "exclude" }), (f) => pad(f, f.fitted), "fit", 1e-6],
    ["glmer", () => A.glmer!("k ~ x + (1 | s)", dl, { family: "poisson", naAction: "exclude" }), (f) => pad(f, f.fitted), "fit", 1e-5],
    ["clmm", () => A.clmm!("o ~ x + (1 | s)", dl, { levels: LEVELS, naAction: "exclude" }), (f) => pad(f, f.fittedValues), "fit", 1e-2],
    ["coxme", () => A.coxme!("Surv(t, st) ~ x + (1 | s)", dl, { naAction: "exclude" }), (f) => A.coxmePredict!(f), "lp", 1e-2],
  ];
  for (const [name, fit, get, key, tol] of fitted) {
    it(`${name}: padded per-row output and fail`, () => {
      const f = fit();
      const r = fx[name];
      const expected = name === "betareg" ? naPositions(r[key]) : r[key];
      close(get(f), expected, tol, `${name} ${key}`);
    });
  }
  it("manova: the rows left out recorded (it has no per-row residuals)", () => {
    // R's residuals of the exclude fit have NA in row 3 only (x, missing in row 6, is not in the formula)
    const r = fx.manova.res as unknown[][];
    expect(r.flatMap((row, i) => (row.every((v) => v === "NA") ? [i] : []))).toEqual([2]);
    expect(A.manova!("cbind(y, p) ~ g", data, { naAction: "exclude" }).naAction).toEqual({ type: "exclude", omitted: [2], nInput: 14 });
  });
  it("fail on each fitting function", () => {
    fails(() => A.aov!("y ~ g + x", data, { naAction: "fail" }));
    fails(() => A.glmNb!("k2 ~ x", data, { naAction: "fail" }));
    fails(() => A.rlm!("y ~ x", data, { naAction: "fail" }));
    fails(() => A.nls!("y ~ b0 + b1 * x", data, { start: { b0: 0, b1: 1 }, naAction: "fail" }));
    fails(() => A.loess!("y ~ x", data, { naAction: "fail" }));
    fails(() => A.rq!("y ~ x", data, { naAction: "fail" }));
    fails(() => A.betareg!("p ~ x", data, { naAction: "fail" }));
    fails(() => A.tobit!("y ~ x", data, { naAction: "fail" }));
    fails(() => A.survreg!("Surv(t, st) ~ x", data, { naAction: "fail" }));
    fails(() => A.coxph!("Surv(t, st) ~ x", data, { naAction: "fail" }));
    fails(() => A.polr!("o ~ x", data, { levels: LEVELS, naAction: "fail" }));
    fails(() => A.clm!("o ~ x", data, { levels: LEVELS, naAction: "fail" }));
    fails(() => A.multinom!("cat3 ~ x", data, { naAction: "fail" }));
    fails(() => A.lmer!("y ~ x + (1 | s)", dl, { naAction: "fail" }));
    fails(() => A.glmer!("k ~ x + (1 | s)", dl, { family: "poisson", naAction: "fail" }));
    fails(() => A.clmm!("o ~ x + (1 | s)", dl, { levels: LEVELS, naAction: "fail" }));
    fails(() => A.coxme!("Surv(t, st) ~ x + (1 | s)", dl, { naAction: "fail" }));
    fails(() => A.survfit!("Surv(t, st) ~ 1", data, { naAction: "fail" }));
    fails(() => A.manova!("cbind(y, p) ~ g", data, { naAction: "fail" }));
    fails(() => A.lda!("cat3 ~ x", data, { naAction: "fail" }));
    fails(() => A.naiveBayes!("cat3 ~ x", data, { naAction: "fail" }));
    fails(() => A.geeglm!("k ~ x", { ...data, id: data.s }, { id: "id", family: "poisson", naAction: "fail" }));
  });
  it("survfit and lda: the rows used as R's, no per-row output", () => {
    const s = A.survfit!("Surv(t, st) ~ 1", data, { naAction: "exclude" });
    expect([s.n].flat()[0]).toBe(fx.survfit.n);
    close(s.surv, fx.survfit.surv, 1e-10, "surv");
    expect(s.naAction.omitted).toEqual([2]);
    const l = A.lda!("cat3 ~ x", data);
    close(l.counts, fx.lda.counts, 0, "lda counts");
  });
});

/** R's betareg ignores na.exclude: its outputs have the 12 rows used; rStats.js pads them (a documented difference) */
function naPositions(v: unknown[]): unknown[] {
  const out = [...v];
  out.splice(2, 0, "NA");
  out.splice(5, 0, "NA");
  return out;
}

describe("naAction on the formula forms of the tests", () => {
  const two = data;
  const T: [string, (o: object) => any][] = [
    ["tTest", (o) => A.tTest!("y ~ g", two, o)],
    ["wilcoxTest", (o) => A.wilcoxTest!("y ~ g", two, { exact: false, ...o })],
    ["varTest", (o) => A.varTest!("y ~ g", two, o)],
    ["ksTest", (o) => A.ksTest!("y ~ g", two, o)],
    ["ansariTest", (o) => A.ansariTest!("y ~ g", two, { exact: false, ...o })],
    ["moodTest", (o) => A.moodTest!("y ~ g", two, o)],
    ["onewayTest", (o) => A.onewayTest!("y ~ g", two, o)],
    ["corTest", (o) => A.corTest!("~ x + y", two, o)],
    ["kruskalTest", (o) => A.kruskalTest!("y ~ g", two, o)],
    ["flignerTest", (o) => A.flignerTest!("y ~ g", two, o)],
    ["bartlettTest", (o) => A.bartlettTest!("y ~ g", two, o)],
  ];
  for (const [name, call] of T) {
    it(name, () => {
      R.setWarningHandler(() => undefined);
      const r = fx.tests[name];
      const omitted = call({ naAction: "omit" }).statistic;
      expect(call({}).statistic).toBe(omitted);
      // R ranks deviations split by rounding (1.49.2, J5; both statistics recomputed)
      if (name === "flignerTest") expect(flignerSplitTies(groupsOf(two.y as number[], two.g!), num(r.stat), omitted)).toBe(true);
      else expect(omitted).toBeCloseTo(num(r.stat), 9);
      expect(() => call({ naAction: "fail" })).toThrow(r.fail);
      expect(() => call({ naAction: "exclude" })).toThrow(/naAction/);
    });
  }
});

describe("naAction on the block designs (friedmanTest, quadeTest)", () => {
  const b = fx.blockTests;
  const bd = { y: nums(b.data.map((r: Record<string, unknown>) => r.y ?? "NA")), w: b.data.map((r: Record<string, unknown>) => r.w), b: b.data.map((r: Record<string, unknown>) => r.b) };
  for (const name of ["friedmanTest", "quadeTest"]) {
    it(`${name}: omit leaves a block incomplete (R's error), fail throws first`, () => {
      expect(() => A[name]!("y ~ w | b", bd)).toThrow(b[name].omit);
      expect(() => A[name]!("y ~ w | b", bd, { naAction: "omit" })).toThrow(b[name].omit);
      expect(() => A[name]!("y ~ w | b", bd, { naAction: "fail" })).toThrow(b[name].fail);
      expect(() => A[name]!("y ~ w | b", bd, { naAction: "exclude" })).toThrow(/naAction/);
    });
  }
});

describe("missing group labels (x, g forms) as R's NA", () => {
  const { x, g: g0 } = fx.groups;
  const g = (g0 as string[]).map((v) => (v === "NA" ? null : v)) as string[];
  const r = fx.groups;
  it("kruskalTest, flignerTest, onewayTest, aov, pairwise tests, TukeyHSD", () => {
    R.setWarningHandler(() => undefined);
    const k = A.kruskalTest!(x, g);
    close([k.statistic, k.parameter], r.kruskal, 1e-12, "kruskal");
    const fl = A.flignerTest!(x, g);
    // R ranks deviations split by rounding (1.49.2, J5; both statistics recomputed)
    expect(flignerSplitTies(groupsOf(x, g), num(r.fligner[0]), fl.statistic)).toBe(true);
    expect(fl.parameter).toBe(num(r.fligner[1]));
    const ow = A.onewayTest!(x, g);
    close([ow.statistic, ...[ow.parameter].flat()], r.oneway, 1e-10, "oneway");
    close(byColumn(A.pairwiseTTest!(x, g).pValue), r.pairwiseT, 1e-10, "pairwise t");
    close(byColumn(A.pairwiseWilcoxTest!(x, g, { exact: false }).pValue), r.pairwiseW, 1e-10, "pairwise wilcox");
    close(A.TukeyHSD!(x, g).pAdj, r.tukey, 1e-6, "TukeyHSD");
  });
});

/** A matrix of rows as R's column-major vector */
function byColumn(m: readonly (readonly number[])[]): number[] {
  return m[0]!.flatMap((_, j) => m.map((row) => row[j]!));
}

describe("predictions on new data with a missing value or a subset of the levels (1.43.0 stage 3)", () => {
  const d = {
    k: [2, 3, 1, 4, 6, 2, 5, 7, 3, 8, 4, 6],
    x: [1, 2, 1.5, 3, 4, 2.5, 3.5, 5, 2, 6, 3, 4.5],
    f: ["a", "b", "c", "a", "b", "c", "a", "b", "c", "a", "b", "c"],
    s: ["p", "p", "p", "q", "q", "q", "r", "r", "r", "u", "u", "u"],
  };
  it("geePredict codes new data on the fit's levels (an independence fit predicts as glm)", () => {
    const g = A.geeglm!("k ~ x + f", d, { family: "poisson", id: "s" });
    const m = A.glm!("k ~ x + f", d, { family: "poisson" });
    for (const nd of [{ x: [3, 5, 7], f: ["a", "c", "c"] }, { x: [3, 5, 7], f: ["b", "c", "c"] }, { x: [3, NaN, 7], f: ["b", null, "c"] }]) {
      close(A.geePredict!(g, { newdata: nd, type: "response" }), A.glmPredict!(m, { newdata: nd, type: "response" }).fit, 1e-8, "geePredict");
    }
    expect(() => A.geePredict!(g, { newdata: { x: [1], f: ["z"] } })).toThrow("factor f has new level z");
  });
  it("multinomPredict, ldaPredict and betaregPredict give NaN rows (class null) for a row with a missing value", () => {
    const m = A.multinomPredict!(A.multinom!("f ~ x", d), { newdata: { x: [2, NaN, 4] }, type: "probs" });
    expect(m.map((r: number[]) => r.every(Number.isNaN))).toEqual([false, true, false]);
    expect(A.multinomPredict!(A.multinom!("f ~ x", d), { newdata: { x: [2, NaN] } })[1]).toBeNull();
    const l = A.ldaPredict!(A.lda!("f ~ x + k", d), { newdata: [[2, 3], [NaN, 4]] });
    expect(l.class[1]).toBeNull();
    expect(l.posterior.values[1].every(Number.isNaN)).toBe(true);
    const p = { ...d, p: d.x.map((v) => v / 7) };
    const b = A.betaregPredict!(A.betareg!("p ~ x", p), { newdata: { x: [2, NaN] } });
    expect(Number.isNaN(b[1])).toBe(true);
  });
});
