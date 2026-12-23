import { describe, expect, it } from "vitest";
import * as R from "../src/index.js";
import * as S from "../src/entries/smoothing.js";
import * as V from "../src/entries/multivariate.js";
import * as G from "../src/entries/regression.js";
import * as T from "../src/entries/tests.js";
import * as D from "../src/entries/descriptive.js";
import * as N from "../src/entries/numerics.js";
import * as A from "../src/entries/timeseries.js";
import { emmeans } from "../src/entries/emmeans.js";

let s = 5;
const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
const n = 40;
const a = Array.from({ length: n }, () => u() * 4), b = Array.from({ length: n }, () => u());
const X = a.map((v, i) => [v, b[i]!]);
const y = a.map((v, i) => 1 + v - b[i]! + u()), bin = y.map((v) => (v + u() > 3.5 ? 1 : 0)), g = a.map((_, i) => "abc"[i % 3]!);
const time = y.map((v) => Math.exp(v / 4)), status = a.map((_, i) => (i % 4 === 0 ? 0 : 1)), cause = a.map((_, i) => i % 3), id = a.map((_, i) => `s${i % 8}`);

type Rows = number[][];
type Values = number[];
// every function that takes numbers of new data, with a matrix of the two predictors or a vector of one
const MATRIX: Record<string, (x: Rows) => unknown> = {
  "predict (lm)": (x) => R.predict(R.lm(X, y), x),
  glmPredict: (x) => R.glmPredict(R.glm(X, bin, { family: "binomial" }), { newdata: x }),
  ldaPredict: (x) => V.ldaPredict(V.lda(X, g), { newdata: x }),
  naiveBayesPredict: (x) => V.naiveBayesPredict(V.naiveBayes(X, g), x, { type: "raw" }),
  princompPredict: (x) => V.princompPredict(V.princomp(X), x),
  pprPredict: (x) => S.pprPredict(S.ppr(X, y, { nterms: 1 }), x),
  predictLoess: (x) => S.predictLoess(S.loess(X, y), x),
  glmnetPredict: (x) => G.glmnetPredict(G.glmnet(X, y), x, { s: [0.1] }),
  "predictCrr cov1": (x) => R.predictCrr(R.crr(time, cause, X), x),
  "predictCrr cov2": (x) => R.predictCrr(R.crr(time, cause, undefined, { cov2: X, tf: (t: readonly number[]) => t.map((v) => [v, v]) }), undefined, x),
  "survregPredict newX": (x) => R.survregPredict(R.survreg(time, status, X), { newX: x }),
  "survregPredict newX quantile": (x) => R.survregPredict(R.survreg(time, status, X), { newX: x, type: "quantile" }),
  survfitCoxph: (x) => R.survfitCoxph(time, status, X, { newdata: x, times: [1.5, 2] }),
  predictRma: (x) => T.predictRma(T.rma(y, y.map(() => 0.2), { mods: X }), { newmods: x }),
  predictRmaMv: (x) => T.predictRmaMv(T.rmaMv(y, y.map(() => 0.2), { mods: X, random: "~ 1 | id", data: { id } }), { newmods: x }),
  "qcc newdata": (x) => D.qcc(X, { type: "xbar", newdata: x }),
  "cusum newdata": (x) => D.cusum(X, { newdata: x }),
  "ewma newdata": (x) => D.ewma(X, { newdata: x }),
  "mqcc newdata": (x) => D.mqcc(X, { type: "T2.single", newdata: x }),
};
const count = y.map((v) => Math.round(v));
const VECTOR: Record<string, (x: Values) => unknown> = {
  "predict (lm)": (x) => R.predict(R.lm(a, y), x),
  "glmPredict newoffset": (x) => R.glmPredict(R.glm(X, bin, { family: "binomial", offset: b }), { newdata: x.map(() => [1, 1]), newoffset: x }),
  ldaPredict: (x) => V.ldaPredict(V.lda(a.map((v) => [v]), g), { newdata: x }),
  princompPredict: (x) => V.princompPredict(V.princomp(a.map((v) => [v])), x.map((v) => [v])),
  predictLoess: (x) => S.predictLoess(S.loess(a, y), x),
  predictSmoothSpline: (x) => S.predictSmoothSpline(S.smoothSpline(a, y), x),
  "ksmooth xPoints": (x) => S.ksmooth(a, y, { kernel: "normal", bandwidth: 1, xPoints: x }),
  "approx xout": (x) => N.approx([1, 2, 3], [1, 4, 9], { xout: x }),
  "spline xout": (x) => N.spline([1, 2, 3, 4], [1, 4, 9, 2], { xout: x }),
  splinefun: (x) => N.splinefun([1, 2, 3, 4], [1, 4, 9, 2])(x),
  splinefunH: (x) => N.splinefunH([1, 2, 3], [1, 4, 9], [1, 1, 1])(x),
  ecdf: (x) => x.map(D.ecdf(a)),
  predictBasis: (x) => S.predictBasis(S.bs(a, { df: 4 }), x),
  splineDesign: (x) => S.splineDesign([0, 0, 0, 0, 1, 2, 2, 2, 2], x, { outerOk: true }),
  predictSpline: (x) => S.predictSpline(S.interpSpline([1, 2, 3, 4], [1, 4, 9, 2]), x),
  predictArima: (x) => A.predictArima(A.arima(y, { order: [1, 0, 0], xreg: [a] }), x.length, { newxreg: [x] }),
  "survregPredict newOffset": (x) => R.survregPredict(R.survreg(time, status, X, { offset: b }), { newX: x.map(() => [1, 1]), newOffset: x }),
  predictRma: (x) => T.predictRma(T.rma(y, y.map(() => 0.2), { mods: a.map((v) => [v]) }), { newmods: x }),
  "cusum newsizes": (x) => D.cusum(count, { newdata: x.map(() => 2), newsizes: x }),
  "ewma newsizes": (x) => D.ewma(count, { newdata: x.map(() => 2), newsizes: x }),
  "qcc newsizes": (x) => D.qcc(count, { type: "p", sizes: 50, newdata: x.map(() => 2), newsizes: x }),
  "nlsPredict": (x) => G.nlsPredict(G.nls("y ~ p * a + q", { y, a }, { start: { p: 1, q: 1 } }), { newdata: { a: x } }),
};

const outcome = (f: () => unknown): unknown => {
  try {
    return f();
  } catch (e) {
    return (e as Error).message;
  }
};

describe('"" in the numbers of new data is a missing value, alone or beside others (O5, O8, O11)', () => {
  it.each(Object.keys(MATRIX))("%s: a matrix", (name) => {
    for (const make of [(e: never) => [[e, e]], (e: never) => [[e, 0.5]], (e: never) => [[e, e], [1, 0.5]], (e: never) => [[1, e], [e, e]]]) {
      const blank = outcome(() => MATRIX[name]!(make("" as never))), missing = outcome(() => MATRIX[name]!(make(null as never)));
      expect(blank).toEqual(missing);
      // (glmnet takes no missing value)
      if (name !== "glmnetPredict") expect(typeof missing, String(missing)).not.toBe("string");
    }
  });
  it.each(Object.keys(VECTOR))("%s: a vector", (name) => {
    expect(() => VECTOR[name]!([1, 2])).not.toThrow();
    for (const make of [(e: never) => [e], (e: never) => [e, e], (e: never) => [e, 2], (e: never) => [2, e, 1]]) {
      const blank = outcome(() => VECTOR[name]!(make("" as never))), missing = outcome(() => VECTOR[name]!(make(null as never)));
      expect(blank).toEqual(missing);
    }
  });
  it("emmeans at", () => {
    const f = R.lm("y ~ g + a", { y, g, a });
    expect(outcome(() => emmeans(f, "g", { at: { a: ["" as never] } }))).toEqual(outcome(() => emmeans(f, "g", { at: { a: [null as never] } })));
  });
  it("a missing moderator gives a missing prediction for its row alone (O8)", () => {
    const f = MATRIX["predictRmaMv"] as (x: Rows) => { pred: number[]; se: number[]; "pi.ub": number[] };
    const p = f([[NaN, 1], [1, 1]]), q = f([[1, 1]]);
    expect([p.pred[0], p.se[0], p["pi.ub"][0]]).toEqual([NaN, NaN, NaN]);
    expect([p.pred[1], p.se[1], p["pi.ub"][1]]).toEqual([q.pred[0], q.se[0], q["pi.ub"][0]]);
  });
});

describe('"" that the fit met as a value stays one in new data (O4)', () => {
  const h = a.map((_, i) => ["", "b"][i % 2]!), k = h.map((v) => v || "z");
  const y01 = y.map((v) => 1 / (1 + Math.exp(2 - v / 2))), ord = y.map((v) => (v < 2 ? "1" : v < 3 ? "2" : "3"));
  const data = { a, h, k, y, y01, ord, bin };
  const FITS: Record<string, (rhs: string, nd?: R.DataFrame) => unknown> = {
    betareg: (f, nd) => G.betaregPredict(G.betareg(`y01 ~ ${f}`, data), nd && { newdata: nd }),
    multinom: (f, nd) => G.multinomPredict(G.multinom(`ord ~ ${f}`, data), { type: "probs", ...(nd && { newdata: nd }) }),
    polr: (f, nd) => G.polrPredict(G.polr(`ord ~ ${f}`, data), { type: "probs", ...(nd && { newdata: nd }) }).values,
    clm: (f, nd) => G.clmPredict(G.clm(`ord ~ ${f}`, data), { newdata: nd ?? { a, h, k } }).fit,
    glm: (f, nd) => R.glmPredict(R.glm(`bin ~ ${f}`, data, { family: "binomial" }), nd && { newdata: nd }).fit,
    rq: (f, nd) => (nd === undefined ? G.rq(`y ~ ${f}`, data).fittedValues : G.rqPredict(G.rq(`y ~ ${f}`, data), nd)),
  };
  it.each(Object.keys(FITS))("%s", (name) => {
    const f = FITS[name]!;
    const nd = { a: a.slice(0, 2), h: h.slice(0, 2), k: k.slice(0, 2) };
    const flat = (v: unknown): number[] => (v as number[] | number[][]).slice(0, 2).flat().map((w) => w ?? NaN);
    for (const [blank, other] of [['a + I(h == "")', 'a + I(k == "z")'], ['a + factor(h)', 'a + factor(k, levels = c("z", "b"))'], ["a + h", "a + h"]] as const) {
      const own = outcome(() => flat(f(blank, nd)));
      expect(Array.isArray(own), `${blank}: ${String(own)}`).toBe(true);
      const same = blank.includes("I(") ? flat(f(other, nd)) : flat(f(blank));
      (own as number[]).forEach((v, i) => expect(v).toBeCloseTo(same[i]!, 6));
    }
    // a number stays a missing value
    const missing = flat(f("a + h", { ...nd, a: ["" as never, 1] }));
    expect(missing[0]).toBeNaN();
  });
});
