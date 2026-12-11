// Missing values in the new data of the predictions against R (1.43.0 stage 3, briefs/na-143.ja.md section 3,
// experiments/fuzz1351-na-newdata.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-na-newdata.json): a model fitted to
// 30 complete rows predicts 6 new rows with a missing x, a missing label (f and s), both, or every x. R's NA in a row
// is rStats.js's NaN; a missing label is null, NaN or undefined (the case's naKind). Within 1e-6 (the iterative fits
// looser); R's warnings are not compared.
import { describe, expect, it } from "vitest";
import * as R from "../src/api-reference.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { CompareOptions, Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-na-newdata";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type In = Record<string, unknown>;
const LABELS = ["f", "s", "o", "cat3"];
const LEVELS = { o: ["1", "2", "3"] };
const byCols = (m: readonly (readonly number[])[]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));

/** A data frame of the case (numbers NaN for R's NA, labels with rStats.js's missing value of the case's kind) */
function frameOf(v: unknown, kind: unknown): Any {
  const miss = kind === "NaN" ? NaN : kind === "undefined" ? undefined : null;
  return Object.fromEntries(Object.entries(v as In).map(([k, c]) => [k, LABELS.includes(k) ? [c].flat().map((l) => (l === "NA" ? miss : l)) : nums(c)]));
}
const P = (f: (d: Any, nd: Any) => Any, tol = 1e-6): FuzzCall => ({
  call: (i) => {
    const v = f(frameOf(i.data, i.naKind), frameOf(i.newdata, i.naKind));
    return { v: Array.isArray(v[0]) ? byCols(v) : Array.from(v as ArrayLike<number>) } as Fields;
  },
  options: { tol, warnings: false } satisfies CompareOptions,
});

const CALLS: Record<string, FuzzCall> = {
  "predict.lm": P((d, nd) => A.predict(A.lm("y ~ x + f", d), nd).fit),
  "predict.glm": P((d, nd) => A.glmPredict(A.glm("k ~ x + f", d, { family: "poisson", epsilon: 1e-12, maxit: 100 }), { newdata: nd, type: "response" }).fit),
  "predict.nls": P((d, nd) => A.nlsPredict(A.nls("y ~ b0 + b1 * x", d, { start: { b0: 0, b1: 1 } }), { newdata: nd })),
  "predict.loess": P((d, nd) => A.predictLoess(A.loess("y ~ x", d, { span: 0.9 }), nd.x).fit),
  "predict.rq": P((d, nd) => A.rqPredict(A.rq("y ~ x + f", d), nd)),
  "predict.betareg": P((d, nd) => A.betaregPredict(A.betareg("p ~ x + f", d), { newdata: nd }), 1e-5),
  "predict.survreg": P((d, nd) => A.survregPredict(A.survreg("Surv(t, st) ~ x + f", d), { newdata: nd, type: "lp" })),
  "predict.polr": P((d, nd) => A.polrPredict(A.polr("o ~ x", d, { levels: LEVELS }), { newdata: nd, type: "probs" }).values, 1e-4),
  "predict.clm": P((d, nd) => A.clmPredict(A.clm("o ~ x", d, { levels: LEVELS }), { newdata: nd, type: "prob" }).fit, 1e-4),
  "predict.multinom": P((d, nd) => A.multinomPredict(A.multinom("cat3 ~ x", d), { newdata: nd, type: "probs" }), 1e-3),
  "predict.lda": P((d, nd) => A.ldaPredict(A.lda("cat3 ~ x + x2", d), { newdata: nd.x.map((v: number, r: number) => [v, nd.x2[r]]) }).posterior.values),
  "predict.naiveBayes": P((d, nd) => A.naiveBayesPredict(A.naiveBayes("cat3 ~ x + f", d), nd, { type: "raw" })),
  "predict.merMod": P((d, nd) => A.lmerPredict(A.lmer("y ~ x + (1 | s)", d), { newdata: nd }).fit, 1e-4),
  "predict.glmerMod": P((d, nd) => A.glmerPredict(A.glmer("k ~ x + (1 | s)", d, { family: "poisson" }), { newdata: nd, type: "response" }).fit, 1e-3),
  "predict.geeglm": P((d, nd) => A.geePredict(A.geeglm("k ~ x + f", d, { family: "poisson", id: "s" }), { newdata: nd, type: "response" })),
  "predict.smooth.spline": P((d, nd) => A.predictSmoothSpline(A.smoothSpline(d.x, d.y, { df: 4 }), nd.x)),
  "predict.basis": P((d, nd) => A.predictBasis(A.bs(d.x, { df: 4 }), nd.x).basis.flat()),
};

const place = (c: FuzzCase): string => c.factors?.naPlace ?? "";
const rWarned = (c: FuzzCase, re: RegExp): boolean => (c.r.warnings ?? []).some((w) => re.test(w));
const KNOWN: KnownFuzz[] = [
  ...["predict.smooth.spline", "predict.basis", "predict.multinom"].map((fn): KnownFuzz => ({
    fn, when: (c) => c.r.error !== undefined && (fn === "predict.smooth.spline" || place(c) === "all"), reason: "D1439 (r-fails): R stops on a missing new value (smooth.spline) or where every new row has one (bs, multinom); rStats.js returns NaN rows",
  })),
  { fn: "predict.rq", when: (c) => rWarned(c, /nonunique/), reason: "D1295: R warns \"Solution may be nonunique\" for the fit: rStats.js's coefficients are another point of the same minimum" },
];

describe("missing values in the new data of the predictions against R (fuzz1351-na-newdata)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});

