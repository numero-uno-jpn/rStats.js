// One rule for "" (an empty cell) in new data (review6 O2, O4, O5): where the fitted column is numeric, or a factor
// without the level "", the cell is missing, so that "" gives what null gives, alone or beside other values: NaN for
// that row, never the intercept and never an error of its own.
import { describe, expect, it } from "vitest";
import { glm, lm, predict, glmPredict, setSeed } from "../src/index.js";
import * as r from "../src/entries/regression.js";
import * as x from "../src/entries/mixed.js";
import * as s from "../src/entries/smoothing.js";
import * as mv from "../src/entries/multivariate.js";
import * as sv from "../src/entries/tests.js";
import * as dc from "../src/entries/descriptive.js";
import * as pl from "../src/entries/plot.js";
import * as ts from "../src/entries/timeseries.js";

type Cell = "" | 1 | null | undefined;
const VARIANTS: Cell[][] = [[""], ["", null], ["", 1], [null], [undefined], ["", ""], [1, "", 1]];

// data: x1 numeric, x2 numeric, g a factor of strings, h a factor of numbers with levels given, b boolean
const n = 48;
const x1 = Array.from({ length: n }, (_, i) => ((i * 7) % 11) / 3 + 0.2);
const x2 = Array.from({ length: n }, (_, i) => ((i * 5) % 13) / 4 + 0.1);
const g = Array.from({ length: n }, (_, i) => ["u", "v", "w"][(i >> 1) % 3]!);
const b = Array.from({ length: n }, (_, i) => i % 3 === 0);
const id = Array.from({ length: n }, (_, i) => `s${i >> 3}`);
const noise = Array.from({ length: n }, (_, i) => Math.sin(i * 12.9898) * 0.8);
const y = x1.map((v, i) => 1 + v + x2[i]! / 2 + noise[i]!);
const bin = y.map((v, i) => (v + noise[(i + 7) % n]! > 3.2 ? 1 : 0));
const count = y.map((v) => Math.max(0, Math.round(v)));
const prop = y.map((v) => 1 / (1 + Math.exp(3 - v)));
const cat = y.map((v) => (v < 2.6 ? "lo" : v < 3.7 ? "mid" : "hi"));
const time = y.map((v, i) => 1 + Math.round(Math.abs(v) * 10) / 10 + (i % 5) / 10);
const status = Array.from({ length: n }, (_, i) => (i % 4 === 0 ? 0 : 1));
const d = { x1, x2, g, b, id, y, bin, count, prop, cat, time, status };
const X = x1.map((v, i) => [v, x2[i]!]);

/** A column of newdata beside others of the same length */
const frame = (column: string, cells: unknown[]): never => {
  const k = cells.length;
  const out: Record<string, unknown[]> = { x1: Array(k).fill(1), x2: Array(k).fill(2), g: Array(k).fill("v"), b: Array(k).fill(true), id: Array(k).fill("s1") };
  out[column] = column === "g" ? cells.map((c) => (c === 1 ? "u" : c)) : column === "b" ? cells.map((c) => (c === 1 ? false : c)) : cells;
  return out as never;
};

interface Case {
  name: string;
  run: (cells: unknown[]) => unknown;
}
const cases: Case[] = [];
const add = (name: string, run: (cells: unknown[]) => unknown): void => {
  cases.push({ name, run });
};
/** A formula fit, predicting with each predictor column in turn holding the cells */
const framed = (name: string, columns: string[], run: (nd: never) => unknown): void => {
  for (const c of columns) add(`${name}, column ${c}`, (cells) => run(frame(c, cells)));
};
/** A matrix or vector form: the cells as one column (beside 2 in a second one), or as a vector */
const matrix = (name: string, run: (nd: never) => unknown): void => add(`${name}, [[...]]`, (cells) => run(cells.map((c) => [c, 2]) as never));
const vector = (name: string, run: (nd: never) => unknown): void => {
  add(`${name}, vector`, (cells) => run(cells as never));
  add(`${name}, [[...]]`, (cells) => run(cells.map((c) => [c]) as never));
};

const form = "~ x1 + g + b";
const lmF = lm(`y ${form}`, d);
framed("predict lm", ["x1", "g", "b"], (nd) => predict(lmF, nd, { interval: "confidence" }));
framed("predict lm, levels given", ["g"], ((fit) => (nd: never) => predict(fit, nd))(lm(`y ${form}`, d, { levels: { g: ["u", "v", "w"] } })));
framed("predict lm, calls", ["x1"], ((fit) => (nd: never) => predict(fit, nd))(lm("y ~ log(x1 + 10) + poly(x2, 2)", d)));
framed("predict lm, factor()", ["x1"], ((fit) => (nd: never) => predict(fit, nd))(lm("y ~ factor(x1 > 1.5) + x2", d)));
const lmV = lm(x1, y);
vector("predict lm", (nd) => predict(lmV, nd, { interval: "confidence" }));
matrix("predict lm", ((fit) => (nd: never) => predict(fit, nd))(lm(X, y)));
vector("predictionBandData", (nd) => pl.predictionBandData(lmV, nd));
const glmF = glm(`bin ${form}`, d, { family: "binomial" });
framed("glmPredict", ["x1", "g", "b"], (nd) => glmPredict(glmF, { newdata: nd }));
vector("glmPredict", ((fit) => (nd: never) => glmPredict(fit, { newdata: nd }))(glm(x1, count, { family: "poisson" })));
matrix("glmPredict", ((fit) => (nd: never) => glmPredict(fit, { newdata: nd }))(glm(X, count, { family: "poisson" })));
framed("betaregPredict", ["x1", "g", "b"], ((fit) => (nd: never) => r.betaregPredict(fit, { newdata: nd }))(r.betareg(`prop ${form}`, d)));
framed("multinomPredict", ["x1", "g", "b"], ((fit) => (nd: never) => r.multinomPredict(fit, { newdata: nd, type: "probs" }))(r.multinom(`cat ${form}`, d)));
framed("polrPredict", ["x1", "g", "b"], ((fit) => (nd: never) => r.polrPredict(fit, { newdata: nd }))(r.polr(`cat ${form}`, d)));
framed("clmPredict", ["x1", "g", "b"], ((fit) => (nd: never) => r.clmPredict(fit, { newdata: nd }))(r.clm(`cat ${form}`, d)));
framed("clmmPredict", ["x1", "g"], ((fit) => (nd: never) => x.clmmPredict(fit, { newdata: nd }))(x.clmm("cat ~ x1 + g + (1 | id)", d)));
const rqF = r.rq(`y ${form}`, d);
framed("rqPredict", ["x1", "g", "b"], (nd) => r.rqPredict(rqF, nd));
framed("rqPredictInterval", ["x1", "g"], (nd) => r.rqPredictInterval(rqF, nd, { interval: "confidence" }));
framed("geePredict", ["x1", "g", "b"], ((fit) => (nd: never) => r.geePredict(fit, { newdata: nd }))(r.geeglm(`y ${form}`, d, { id: "id" })));
framed("survregPredict", ["x1", "g", "b"], ((fit) => (nd: never) => sv.survregPredict(fit, { newdata: nd }))(sv.survreg(`Surv(time, status) ${form}`, d)));
matrix("survregPredict newX", ((fit) => (nd: never) => sv.survregPredict(fit, { newX: nd }))(sv.survreg(time, status, x1.map((v, i) => [1, v]))));
const cox = sv.coxph(`Surv(time, status) ${form}`, d);
framed("survfit of coxph", ["x1", "g", "b"], (nd) => sv.survfit(cox, { newdata: nd }));
matrix("survfitCoxph newdata", (nd) => sv.survfitCoxph(time, status, X, { newdata: nd }));
framed("lmerPredict", ["x1", "g", "b", "id"], ((fit) => (nd: never) => x.lmerPredict(fit, { newdata: nd, allowNewLevels: true }))(x.lmer(`y ${form} + (1 | id)`, d)));
framed("glmerPredict", ["x1", "g"], ((fit) => (nd: never) => x.glmerPredict(fit, { newdata: nd, allowNewLevels: true }))(x.glmer("bin ~ x1 + g + (1 | id)", d, { family: "binomial" })));
framed("nlsPredict", ["x1"], ((fit) => (nd: never) => r.nlsPredict(fit, { newdata: nd }))(r.nls("y ~ a + c1 * x1", d, { start: { a: 1, c1: 1 } })));
vector("predictLoess", ((fit) => (nd: never) => s.predictLoess(fit, nd))(s.loess(x1, y)));
matrix("predictLoess", ((fit) => (nd: never) => s.predictLoess(fit, nd))(s.loess(X, y)));
matrix("pprPredict", ((fit) => (nd: never) => s.pprPredict(fit, nd))(s.ppr(X, y, { nterms: 1 })));
vector("predictSmoothSpline", ((fit) => (nd: never) => s.predictSmoothSpline(fit, nd))(s.smoothSpline(x1, y, { df: 4 })));
matrix("ldaPredict", ((fit) => (nd: never) => mv.ldaPredict(fit, { newdata: nd }))(mv.lda(X, cat)));
framed("ldaPredict", ["x1"], ((fit) => (nd: never) => mv.ldaPredict(fit, { newdata: nd }))(mv.lda("cat ~ x1 + x2", d)));
matrix("naiveBayesPredict", ((fit) => (nd: never) => mv.naiveBayesPredict(fit, nd, { type: "raw" }))(mv.naiveBayes(X, cat)));
framed("naiveBayesPredict", ["x1", "g", "b"], ((fit) => (nd: never) => mv.naiveBayesPredict(fit, nd, { type: "raw" }))(mv.naiveBayes(`cat ${form}`, d)));
matrix("princompPredict", ((fit) => (nd: never) => mv.princompPredict(fit, nd))(mv.princomp(X)));
matrix("glmnetPredict", ((fit) => (nd: never) => r.glmnetPredict(fit, nd, { s: [0.1] }))(r.glmnet(X, y)));
vector("predictBasis", ((fit) => (nd: never) => s.predictBasis(fit, nd))(s.bs(x1, { df: 4 })));
vector("predictSpline", ((fit) => (nd: never) => s.predictSpline(fit, nd))(s.interpSpline([1, 2, 3, 4, 5], [2, 1, 4, 3, 5])));
const rma = sv.rma(y.slice(0, 12), x2.slice(0, 12), { mods: x1.slice(0, 12).map((v) => [v]) });
vector("predictRma", (nd) => sv.predictRma(rma, { newmods: nd }));
const rmv = sv.rmaMv(y.slice(0, 12), x2.slice(0, 12) as never, { mods: x1.slice(0, 12).map((v) => [v]) } as never);
vector("predictRmaMv", (nd) => sv.predictRmaMv(rmv, { newmods: nd }));
const ar = ts.arima(y, { order: [1, 0, 0], xreg: [x1] });
add("predictArima newxreg", (cells) => ts.predictArima(ar, cells.length, { newxreg: [cells as number[]] }));
matrix("predictCrr", ((fit) => (nd: never) => sv.predictCrr(fit, nd))(sv.crr(time, status.map((v, i) => (v === 1 && i % 3 === 0 ? 2 : v)), X)));

// new groups of a control chart (Phase II data)
vector("qcc newdata", (nd) => dc.qcc(y, { type: "xbar.one", newdata: nd }));
matrix("qcc newdata of groups", (nd) => dc.qcc(X, { type: "xbar", newdata: nd }));
vector("cusum newdata", (nd) => dc.cusum(y, { stdDev: 1, newdata: nd }));
vector("ewma newdata", (nd) => dc.ewma(y, { stdDev: 1, newdata: nd }));
matrix("mqcc newdata", (nd) => dc.mqcc(X, { type: "T2.single", newdata: nd }));

const outcome = (run: () => unknown): unknown => {
  setSeed(1);
  try {
    return run();
  } catch (e) {
    return { error: (e as Error).message };
  }
};

describe('"" in new data is what null is', () => {
  for (const c of cases) {
    it(c.name, () => {
      for (const cells of VARIANTS) {
        const nulls = cells.map((v) => (v === "" ? null : v));
        expect(outcome(() => c.run(cells)), JSON.stringify(cells)).toEqual(outcome(() => c.run(nulls)));
      }
    });
  }
});

describe('"" in new data is not the intercept, and stays a level where it is one', () => {
  it("matrix and formula fits give NaN", () => {
    expect(predict(lmV, [""] as never).fit).toEqual([NaN]);
    expect(predict(lmV, ["", ""] as never, { interval: "confidence" }).lwr).toEqual([NaN, NaN]);
    expect(predict(lmF, frame("x1", [""])).fit).toEqual([NaN]);
    expect(predict(lmF, frame("g", [""])).fit).toEqual([NaN]);
    const t = lm("y ~ x1 + g", d, { levels: { g: ["u", "v", "w"] } });
    const two = predict(t, { x1: [1, 1], g: ["", "u"] } as never).fit;
    expect(two[0]).toBeNaN();
    expect(two[1]).toBe(predict(t, { x1: [1], g: ["u"] } as never).fit[0]);
  });

  it('a factor with the level "" predicts it', () => {
    const e = g.map((v) => (v === "w" ? "" : v));
    for (const formula of ["y ~ e", "y ~ factor(e)", 'y ~ factor(e == "")']) {
      const fit = lm(formula, { y, e } as never);
      const at = predict(fit, { e: ["", "u"] }).fit;
      expect(at[0]).toBeCloseTo(fit.fittedValues[e.indexOf("")]!, 10);
      expect(at[1]).toBeCloseTo(fit.fittedValues[e.indexOf("u")]!, 10);
    }
    expect(predict(lm("y ~ e", { y, e } as never), { e: [""] }).fit[0]).toBeCloseTo(y.filter((_, i) => e[i] === "").reduce((a, v) => a + v, 0) / 16, 10);
  });
});
