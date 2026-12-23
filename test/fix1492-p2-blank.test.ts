// The empty string in factor columns of the fitting functions, their predictions and emmeans (review4 L2, L3):
// (a) "" among strings is a level like any other (the results are those of the level renamed), (b) "" among numbers
// in a factor column is a missing value (the results are those of null), with and without the `levels` option.
import { describe, expect, it } from "vitest";
import * as index from "../src/index.js";
import * as emmeans from "../src/entries/emmeans.js";
import * as mixed from "../src/entries/mixed.js";
import * as multivariate from "../src/entries/multivariate.js";
import * as regression from "../src/entries/regression.js";
import * as htests from "../src/entries/tests.js";

/* eslint-disable @typescript-eslint/no-explicit-any */
const R = { ...index, ...htests, ...regression, ...mixed, ...emmeans };
const n = 36;
const seq = Array.from({ length: n }, (_, i) => i);
const noise = (i: number, k: number): number => ((i * i * 7 + i * k * 3 + k) % 17) / 17 - 0.47;
const level = seq.map((i) => i % 3);
const x = seq.map((i) => 1 + ((i * 5) % 11) / 4);
const eta = seq.map((i) => 0.3 * x[i]! + 0.5 * level[i]! + 2 * noise(i, 1));
const columns = {
  x,
  y: eta,
  b: eta.map((v, i) => (v + 2 * noise(i, 2) > 1.2 ? 1 : 0)),
  k: eta.map((v, i) => Math.max(0, Math.round(v * 2 + 6 * noise(i, 3) ** 2))),
  o: eta.map((v, i) => ["l", "m", "h"][Math.min(2, Math.max(0, Math.floor(v + noise(i, 4))))]!),
  p: eta.map((v) => 1 / (1 + Math.exp(1 - v))),
  time: eta.map((v, i) => 1 + Math.abs(v + noise(i, 5)) + (i % 7) / 10),
  s: seq.map((i) => (i % 5 === 0 ? 0 : 1)),
  id: seq.map((i) => Math.floor(i / 6)),
};
const newX = { x: [2, 2], id: [0, 0] };

const probs = { type: "probs" } as const;
// name, fit, prediction for newdata
const fitters: [string, (f: string, d: any, o: any) => any, ((fit: any, nd: any) => unknown) | undefined, string, string?][] = [
  ["lm", (f, d, o) => R.lm(f, d, o), (m, nd) => R.predict(m, nd).fit, "y"],
  ["aov", (f, d, o) => R.aov(f, d, o), (m, nd) => R.predict(m as any, nd).fit, "y"],
  ["glm binomial", (f, d, o) => R.glm(f, d, { ...o, family: "binomial" }), (m, nd) => R.glmPredict(m, { newdata: nd }).fit, "b"],
  ["glm poisson", (f, d, o) => R.glm(f, d, { ...o, family: "poisson" }), (m, nd) => R.glmPredict(m, { newdata: nd }).fit, "k"],
  ["glmNb", (f, d, o) => R.glmNb(f, d, o), (m, nd) => R.glmPredict(m, { newdata: nd }).fit, "k"],
  ["polr", (f, d, o) => R.polr(f, d, o), (m, nd) => R.polrPredict(m, { newdata: nd, ...probs }), "o"],
  ["multinom", (f, d, o) => R.multinom(f, d, o), (m, nd) => R.multinomPredict(m, { newdata: nd, ...probs }), "o"],
  ["clm", (f, d, o) => R.clm(f, d, o), (m, nd) => R.clmPredict(m, { newdata: nd }).fit, "o"],
  ["clmm", (f, d, o) => R.clmm(f, d, o), (m, nd) => R.clmmPredict(m, { newdata: nd }).values, "o", " + (1 | id)"],
  ["betareg", (f, d, o) => R.betareg(f, d, o), (m, nd) => R.betaregPredict(m, { newdata: nd }), "p"],
  ["tobit", (f, d, o) => R.tobit(f, d, o), undefined, "y"],
  ["rq", (f, d, o) => R.rq(f, d, o), (m, nd) => R.rqPredict(m, nd), "y"],
  ["rlm", (f, d, o) => R.rlm(f, d, o), undefined, "y"],
  ["survreg", (f, d, o) => R.survreg(f, d, o), (m, nd) => R.survregPredict(m, { newdata: nd } as any), "Surv(time, s)"],
  ["coxph", (f, d, o) => R.coxph(f, d, o), undefined, "Surv(time, s)"],
  ["coxme", (f, d, o) => R.coxme(f, d, o), undefined, "Surv(time, s)", " + (1 | id)"],
  ["lmer", (f, d, o) => R.lmer(f, d, o), (m, nd) => R.lmerPredict(m, { newdata: nd, reForm: null } as any).fit, "y", " + (1 | id)"],
  ["glmer", (f, d, o) => R.glmer(f, d, { ...o, family: "binomial" }), (m, nd) => R.glmerPredict(m, { newdata: nd, reForm: null } as any).fit, "b", " + (1 | id)"],
  ["geeglm", (f, d, o) => R.geeglm(f, d, { ...o, id: columns.id }), (m, nd) => R.geePredict(m, { newdata: nd }), "y"],
];

const settle = <T>(f: () => T): T | string => {
  try { return f(); } catch (e) { return `error: ${(e as Error).message}`; }
};

function results(row: (typeof fitters)[number], term: string, data: any, options: any, nd: any): { coef: unknown; prediction: unknown; emmeans: unknown[] } {
  const [, fit, predict, response, random] = row;
  const m = fit(`${response} ~ ${term} + x${random ?? ""}`, data, options) as any;
  const coef = m.coefficients ?? m.fixef;
  const means = (by: string): unknown => settle(() => {
    if (["tobit", "rlm", "rq", "survreg", "multinom", "betareg", "geeglm"].includes(row[0])) return "not supported by emmeans";
    const d = R.emmSummary(R.emmeans(m, [by])).data;
    return d.emmean ?? d.response ?? d.prob ?? d.rate;
  });
  return {
    coef: coef === undefined ? undefined : Array.isArray(coef) ? coef : Object.values(coef),
    prediction: predict === undefined ? undefined : settle(() => predict(m, nd)),
    emmeans: [means(term.replace(/factor\((\w+)\)/, "$1")), means("x")],
  };
}

describe('"" as a level among strings', () => {
  const data = (name: string): any => ({ ...columns, g: level.map((l) => ["a", "b", name][l]!) });
  for (const row of fitters) {
    it(row[0], () => {
      // "" and "0" both sort before "a": the columns are in the same order
      const got = results(row, "g", data(""), {}, { g: ["", "a"], ...newX });
      const want = results(row, "g", data("0"), {}, { g: ["0", "a"], ...newX });
      expect(got).toEqual(want);
      expect(JSON.stringify(want)).not.toContain("error:");
    });
  }
});

describe('"" among numbers in a factor column', () => {
  const dose = level.map((l) => l + 1);
  const data = (blank: "" | null): any => ({ ...columns, dose: dose.map((v, i) => (i === 4 || i === 20 ? blank : v)) });
  const forms: [string, string, object][] = [
    ["a column with levels", "dose", { levels: { dose: [1, 2, 3] } }],
    ["factor() with levels", "factor(dose)", { levels: { dose: [1, 2, 3] } }],
    ["factor() without levels", "factor(dose)", {}],
    ["a numeric column", "dose", {}],
  ];
  for (const [form, term, options] of forms) {
    for (const row of fitters) {
      // (these have no `levels` option)
      if ("levels" in options && ["betareg", "tobit", "rlm"].includes(row[0])) continue;
      it(`${row[0]}, ${form}`, () => {
        const nd = (blank: "" | null): any => ({ dose: [1, blank], ...newX });
        const got = settle(() => results(row, term, data(""), options, nd("")));
        const want = settle(() => results(row, term, data(null), options, nd(null)));
        expect(String(typeof want === "string" ? want : "")).toBe("");
        expect(got).toEqual(want);
      });
    }
  }
});

// L7: what "" among labels stands for
describe('"" among labels', () => {
  const counts = (labels: any[]): unknown => R.tapply(labels.map((_, i) => i), labels, (v: any) => v.length).values;
  it("is a label where only missing values stand beside it", () => {
    expect(counts(["", null, ""])).toEqual([2]);
    expect(counts(["", undefined, ""])).toEqual([2]);
    expect(counts(["", NaN, ""])).toEqual([2]);
    expect(counts(["", ""])).toEqual([2]);
    expect(counts(["", null, "", "a"])).toEqual([2, 1]);
  });
  it("is missing among numbers or booleans without a string", () => {
    expect(counts([1, "", null, 1, 2])).toEqual([2, 1]);
    expect(counts([true, "", null, true])).toEqual([2]);
  });
  it("in a column of a formula", () => {
    const d = { g: ["", null, "", "a", "a", "a"], y: [1, 9, 3, 5, 6, 7] };
    expect(R.lm("y ~ g", d).coefficients).toEqual([2, 4]);
    expect(R.lm("y ~ factor(g)", d).coefficients).toEqual([2, 4]);
  });
  it("stays missing in an argument of numbers", () => {
    expect(R.mean([null, "", 2] as number[], { naRm: true })).toBe(2);
  });
});

// L4: aovEz, whose columns are not read through a formula's model frame
describe('"" in the columns of aovEz', () => {
  const rows = Array.from({ length: 18 }, (_, i) => ({ id: Math.floor(i / 3) + 1, w: (i % 3) + 1 }));
  const id = rows.map((r) => r.id), w = rows.map((r) => r.w);
  const b = id.map((i) => (i % 2) + 1);
  const y = rows.map((r, i) => ((r.id * 7 + r.w * r.w * 3 + r.id * r.w * 5) % 11) + i / 100);
  const table = (data: any): unknown => R.aovEz(data, { id: "id", dv: "y", within: "w", between: "b" }).anova.table;
  const blank = (c: number[], at: (i: number) => boolean, v: "" | null): unknown[] => c.map((u, i) => (at(i) ? v : u));
  for (const [name, col, at] of [
    ["between", "b", (i: number) => id[i] === 2],
    ["within", "w", (i: number) => i === 4],
    ["id", "id", (i: number) => i === 4],
  ] as const) {
    it(`a blank in a numeric ${name} column is missing`, () => {
      const data = { id, w, b, y };
      const want = settle(() => table({ ...data, [col]: blank(data[col], at, null) }));
      expect(settle(() => table({ ...data, [col]: blank(data[col], at, "") }))).toEqual(want);
    });
  }
  it('"" among strings is a level', () => {
    const named = (name: string): unknown => table({ id, w, y, b: b.map((v) => (v === 1 ? name : "trt")) });
    expect(named("")).toEqual(named("0"));
  });
});

// L4 elsewhere: loglm and btm read their columns themselves
describe('"" among numbers in the columns of loglm and btm', () => {
  it("loglm", () => {
    const data = (blank: "" | null): any => ({ a: [1, 2, 1, 2, blank], b: [1, 1, 2, 2, 1], n: [5, 7, 9, 4, 3] });
    const run = (blank: "" | null): unknown => { const f = regression.loglm("n ~ a + b", data(blank)); return [f.lrt, f.df, f.fit]; };
    expect(run("")).toEqual(run(null));
  });
  it("btm", () => {
    const data = (blank: "" | null): any => ({ p: [1, 2, 3, 1, 2, blank], q: [2, 3, 1, 3, 1, 1], won: [1, 1, 0, 0, 1, 1] });
    const run = (blank: "" | null): unknown => { const f = R.btm(data(blank), { player1: "p", player2: "q", outcome: "won" } as any) as any; return f.abilities ?? f.coefficients; };
    expect(run("")).toEqual(run(null));
  });
});

// L5, L6
describe("glm", () => {
  it("an offset option of zeros only needs no newoffset with a formula offset() beside it", () => {
    const d = { x: [1, 2, 3, 4, 5, 6], k: [0, 1, 2, 1, 3, 4], e: [1, 2, 1, 2, 1, 2].map(Math.log) };
    const at = (offset?: number[]): unknown => R.glmPredict(R.glm("k ~ x + offset(e)", d, { family: "poisson", ...(offset && { offset }) }), { newdata: { x: [1], e: [1] } }).fit;
    expect(at([0, 0, 0, 0, 0, 0])).toEqual(at());
    expect(() => at([0, 1, 0, 0, 0, 0])).toThrow(/newoffset is required/);
  });
  const x = [1, 2, 3, 4, 5, 6], y = [[1, 3], [1, 3], [2, 2], [1, 3], [3, 1], [3, 1]];
  for (const k of [0, 2]) {
    it(`a null row ${k} of a matrix is a missing row`, () => {
      const at = (a: any[]): any => a.map((v, i) => (i === k ? null : v));
      const cut = (a: any[]): any => a.filter((_, i) => i !== k);
      expect(R.glm(x, at(y), { family: "binomial" }).coefficients).toEqual(R.glm(cut(x), cut(y), { family: "binomial" }).coefficients);
      const X = x.map((v) => [v]), z = [1, 3, 2, 5, 4, 7];
      expect(R.glm(at(X), z).coefficients).toEqual(R.glm(cut(X), cut(z)).coefficients);
      expect(R.lm(at(X), z).coefficients).toEqual(R.lm(cut(X), cut(z)).coefficients);
      const fit = R.lm(X, z);
      expect(R.predict(fit, at(X)).fit).toEqual(R.predict(fit, X).fit.map((v, i) => (i === k ? NaN : v)));
      const gfit = R.glm(X, z);
      expect(R.glmPredict(gfit, { newdata: at(X) }).fit).toEqual(R.glmPredict(gfit, { newdata: X }).fit.map((v, i) => (i === k ? NaN : v)));
    });
  }
});

describe('"" among numbers in the columns of naiveBayes', () => {
  const x = [1, 2, 3, 4, 5, 6, 7, 8], y = ["l", "m", "l", "m", "l", "m", "l", "m"];
  const data = (blank: "" | null): any => ({ y, x, dose: [1, 2, blank, 3, 1, 2, 3, 1] });
  for (const [form, run] of [
    ["formula", (b: "" | null) => multivariate.naiveBayesPredict(multivariate.naiveBayes("y ~ x + dose", data(b)), { x: [2, 3], dose: [1, b] } as any, { type: "raw" })],
    ["columns", (b: "" | null) => multivariate.naiveBayesPredict(multivariate.naiveBayes({ x, dose: data(b).dose } as any, y), { x: [2, 3], dose: [1, b] } as any, { type: "raw" })],
  ] as const) {
    it(form, () => expect(run("")).toEqual(run(null)));
  }
});
