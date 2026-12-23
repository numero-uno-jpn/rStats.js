// The other regression fits on degenerate data against R (1.34.0, X3; experiments/degenerate134-models2.R,
// experiments/check134-X3-log.md): rlm, rq, nls, polr, clm, multinom, geeglm, glmnet, betareg, tobit, TukeyHSD and
// loglm with a constant response or predictor, an exact fit, separation, an empty or single-row level, one cluster or
// clusters of one, all censored, a zero margin.
import { describe, it } from "vitest";
import {
  betareg,
  betaregSummary,
  clm,
  clmSummary,
  geeglm,
  geeSummary,
  glmnet,
  type GlmnetScalarResult,
  loglm,
  multinom,
  multinomSummary,
  nls,
  nlsSummary,
  polr,
  polrSummary,
  rlm,
  rlmSummary,
  rq,
  rqSummary,
  tobit,
  tobitSummary,
} from "../src/entries/regression.js";
import { TukeyHSD } from "../src/entries/tests.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134-models2";
const X = [1, 2, 3, 4, 5, 6, 7, 8];
const Y = [1.2, 1.9, 3.2, 3.8, 5.1, 6.3, 6.8, 8.4];
const rep = (v: number, n: number): number[] => new Array<number>(n).fill(v);
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};

// rlm
const rlmv = (d: Record<string, number[]>): Fields => {
  const f = rlm("y ~ x", d);
  const s = rlmSummary(f);
  return { coef: Object.values(f.coefficients), scale: f.scale, se: s.values.map((r) => r[1]), converged: f.converged, warnings: f.warnings };
};
add("rlm.const_y", () => rlmv({ y: rep(2, 8), x: X }), { tol: 1e-4 });
add("rlm.perfect", () => rlmv({ y: X.map((v) => 1 + 2 * v), x: X }), { tol: 1e-4 });
add("rlm.const_x", () => rlmv({ y: Y, x: rep(1, 8) }), { tol: 1e-4 });
add("rlm.half_exact", () => rlmv({ y: [...X.slice(0, 5).map((v) => 1 + 2 * v), 30, -4, 12], x: X }), { tol: 1e-4 });
add("rlm.n_eq_p", () => rlmv({ y: Y.slice(0, 2), x: X.slice(0, 2) }), { tol: 1e-4 });
add("rlm.n3", () => rlmv({ y: Y.slice(0, 3), x: X.slice(0, 3) }), { tol: 1e-4 });

// rq (rStats.js has no se = "iid"; the R calls with it are not compared)
const rqv = (d: Record<string, number[]>, se: "nid"): Fields => {
  const f = rq("y ~ x", d);
  const s = rqSummary(f, { se });
  return { coef: Object.values(f.coefficients) as number[], se: s.coefficients.map((c) => c.stdError), warnings: [...new Set([...f.warnings, ...s.warnings])] };
};
add("rq.const_y_nid", () => rqv({ y: rep(2, 8), x: X }, "nid"));
add("rq.perfect_nid", () => rqv({ y: X.map((v) => 1 + 2 * v), x: X }, "nid"));
add("rq.n3_nid", () => rqv({ y: Y.slice(0, 3), x: X.slice(0, 3) }, "nid"));
add("rq.const_x", () => {
  const f = rq("y ~ x", { y: Y, x: rep(1, 8) });
  return { coef: Object.values(f.coefficients) as number[], warnings: f.warnings };
});

// nls
const XE = [1, 2, 3, 4, 5, 6];
const nlsv = (d: Record<string, number[]>): Fields => {
  const f = nls("y ~ a * exp(b * x)", d, { start: { a: 1.5, b: 0.25 } });
  const s = nlsSummary(f);
  return { coef: Object.values(f.coefficients), se: s.coefficients.values.map((r) => r[1]), sigma: s.sigma, warnings: [...new Set([...f.warnings, ...s.warnings])] };
};
add("nls.exact", () => nlsv({ y: XE.map((v) => 2 * Math.exp(0.3 * v)), x: XE }));
add("nls.n_eq_p", () => nlsv({ y: [2.6, 3.7], x: [1, 2] }));
const NOISE = [0.1, -0.1, 0.05, -0.02, 0.08, -0.06];
add("nls.noisy", () => nlsv({ y: XE.map((v, i) => 2 * Math.exp(0.3 * v) + NOISE[i]!), x: XE }));

// polr and clm ("ordinary" is in fact completely separated: a below 2.5, b in 3..4, c from 5; kept under its name, as
// recorded by the experiment)
const YO = ["a", "a", "b", "b", "c", "c", "a", "c"];
const XO = [1, 2, 3, 4, 5, 6, 2.5, 5.5];
const PD: Record<string, { y: string[]; x: number[]; levels?: string[] }> = {
  ordinary: { y: YO, x: XO },
  sep: { y: ["a", "a", "a", "b", "b", "c", "c", "c"], x: X },
  two: { y: ["a", "b", "a", "b", "b", "a", "b", "a"], x: XO },
  empty: { y: ["a", "c", "a", "c", "c", "a", "c", "a"], x: XO, levels: ["a", "b", "c"] },
  const_x: { y: YO, x: rep(3, 8) },
};
for (const [nm, d] of Object.entries(PD)) {
  const opts = d.levels === undefined ? {} : { levels: { y: d.levels } };
  add(`polr.${nm}`, () => {
    const f = polr("y ~ x", { y: d.y, x: d.x }, opts);
    const s = polrSummary(f);
    return { coef: Object.values(f.coefficients), zeta: Object.values(f.zeta), se: s.values.map((r) => r[1]), deviance: f.deviance, warnings: [...new Set([...f.warnings, ...s.warnings])] };
  }, { tol: 1e-4 });
  add(`clm.${nm}`, () => {
    const f = clm("y ~ x", { y: d.y, x: d.x }, opts);
    const s = clmSummary(f);
    return { coef: f.coefficients, se: s.values.map((r) => r[1]), logLik: f.logLik, warnings: f.warnings };
  }, { tol: 1e-4 });
}

// multinom
const MD: Record<string, { y: string[]; x: number[] }> = {
  ordinary: { y: YO, x: XO },
  sep: PD.sep!,
  one_row: { y: ["a", "a", "b", "a", "c", "c", "a", "c"], x: XO },
  const_x: { y: YO, x: rep(3, 8) },
  two: PD.two!,
};
for (const [nm, d] of Object.entries(MD)) {
  add(`multinom.${nm}`, () => {
    const f = multinom("y ~ x", d);
    const s = multinomSummary(f);
    return { coef: s.coefficients.flat(), se: s.se.flat(), deviance: f.deviance, warnings: [...new Set([...f.warnings, ...s.warnings])] };
  }, { tol: 1e-3 });
}

// geeglm
const ID = [1, 1, 2, 2, 3, 3, 4, 4];
const geev = (d: Record<string, number[]>, options: Parameters<typeof geeglm>[2]): Fields => {
  const f = geeglm("y ~ x", d, options);
  const s = geeSummary(f);
  return { coef: f.coefficients, se: s.values.map((r) => r[1]), alpha: f.alpha, scale: f.scale, warnings: [...new Set([...f.warnings, ...s.warnings])] };
};
add("gee.ordinary_ex", () => geev({ y: Y, x: X, id: ID }, { id: "id", corstr: "exchangeable" }));
add("gee.one_cluster_ind", () => geev({ y: Y, x: X, id: rep(1, 8) }, { id: "id", corstr: "independence" }));
add("gee.one_cluster_ex", () => geev({ y: Y, x: X, id: rep(1, 8) }, { id: "id", corstr: "exchangeable" }));
add("gee.singletons_ex", () => geev({ y: Y, x: X, id: X }, { id: "id", corstr: "exchangeable" }));
add("gee.singletons_ar1", () => geev({ y: Y, x: X, id: X }, { id: "id", corstr: "ar1" }));
add("gee.const_y", () => geev({ y: rep(2, 8), x: X, id: ID }, { id: "id", corstr: "exchangeable" }));
add("gee.binom_sep", () => geev({ y: [0, 0, 0, 0, 1, 1, 1, 1], x: X, id: ID }, { id: "id", corstr: "exchangeable", family: "binomial" }));

// glmnet
const X2 = X.map((v, i) => [v, [2, 1, 4, 3, 6, 5, 8, 7][i]!]);
const gnv = (x: number[][], y: number[], options: Record<string, unknown>): Fields => {
  const f = glmnet(x, y, options as never) as GlmnetScalarResult;
  return { a0: f.a0, beta: f.beta.flat(), df: f.df, dev: f.devRatio, warnings: f.warnings };
};
add("glmnet.const_col", () => gnv(X2.map((r) => [...r, 1]), Y, { lambda: [0.5, 0.1] }), { tol: 1e-5 });
add("glmnet.const_y", () => gnv(X2, rep(2, 8), { lambda: [0.5, 0.1] }), { tol: 1e-5 });
add("glmnet.binom_one", () => gnv(X2, [0, 0, 0, 0, 0, 0, 0, 1], { family: "binomial", lambda: [0.1, 0.01] }), { tol: 1e-5 });
add("glmnet.binom_sep", () => gnv(X2, [0, 0, 0, 0, 1, 1, 1, 1], { family: "binomial", lambda: [0.1, 0.01] }), { tol: 1e-5 });
add("glmnet.pois0", () => gnv(X2, rep(0, 8), { family: "poisson", lambda: [0.1, 0.01] }), { tol: 1e-5 });
add("glmnet.all_const_x", () => gnv(X.map(() => [1, 2]), Y, { lambda: [0.5, 0.1] }), { tol: 1e-5 });

// betareg
const YB = [0.21, 0.33, 0.29, 0.45, 0.52, 0.48, 0.61, 0.7];
const bv = (d: Record<string, number[]>): Fields => {
  const f = betareg("y ~ x", d);
  const s = betaregSummary(f);
  return { coef: [...f.coefficients.mean, ...f.coefficients.precision], se: [...s.mean.se, ...s.precision.se], loglik: f.loglik, warnings: [...new Set([...f.warnings, ...s.warnings])] };
};
add("betareg.const_y", () => bv({ y: rep(0.4, 8), x: X }), { tol: 1e-4 });
add("betareg.n3", () => bv({ y: YB.slice(0, 3), x: X.slice(0, 3) }), { tol: 1e-4 });
add("betareg.const_x", () => bv({ y: YB, x: rep(1, 8) }), { tol: 1e-4 });

// tobit
const tv = (d: Record<string, number[]>): Fields => {
  const s = tobitSummary(tobit("y ~ x", d));
  return { coef: s.estimate.slice(0, 2), scale: s.scale, se: s.se, loglik: s.loglik, warnings: s.warnings };
};
add("tobit.none", () => tv({ y: Y, x: X }), { tol: 1e-5 });
add("tobit.all", () => tv({ y: rep(0, 8), x: X }), { tol: 1e-5 });
add("tobit.one", () => tv({ y: [0, 0, 0, 0, 0, 0, 0, 1.5], x: X }), { tol: 1e-5 });
add("tobit.const_y", () => tv({ y: rep(2, 8), x: X }), { tol: 1e-5 });

// TukeyHSD
const GG = ["a", "a", "a", "b", "b", "b", "c", "c"];
const tk = (v: number[], g: string[]): Fields => {
  const t = TukeyHSD(v, g);
  return { diff: t.diff, lwr: t.lwr, upr: t.upr, p: t.pAdj, warnings: t.warnings };
};
add("tukey.ordinary", () => tk(Y, GG));
add("tukey.single", () => tk(Y.slice(0, 7), ["a", "a", "a", "b", "b", "b", "c"]));
add("tukey.equal", () => tk(rep(2, 8), GG));
add("tukey.within_const", () => tk([1, 1, 1, 2, 2, 2, 4, 4], GG));
add("tukey.two_rows", () => tk([1, 2], ["a", "b"]));

// loglm
const table = (counts: number[]) => ({ counts, dim: [2, 3], names: ["A", "B"], dimnames: [["a1", "a2"], ["b1", "b2", "b3"]] });
const llv = (formula: string, counts: number[]): Fields => {
  const f = loglm(formula, table(counts) as never);
  return { lrt: f.lrt, pearson: f.pearson, df: f.df, fitted: f.fit, warnings: f.warnings };
};
add("loglm.zero_cell", () => llv("~ A + B", [10, 0, 5, 7, 3, 9]));
add("loglm.zero_margin", () => llv("~ A + B", [10, 4, 0, 0, 3, 9]));
add("loglm.saturated", () => llv("~ A * B", [10, 4, 2, 6, 3, 9]));

const SEP_NO_WARNING =
  "complete separation (no maximum): the coefficients are where the optimisers stop; R's warnings are given since X3b (polr: glm.fit's start, clm: the singular Hessian), the coefficients still differ (D0104)";
const SEP = "complete separation (no maximum): the coefficients are where the optimisers stop (D0743 for multinom; D0104)";
const KNOWN: Record<string, string> = {
  "rlm.n3": "three points, Huber: neither converges (R's maxit 20, rStats.js's 1000 with acc 1e-10); the coefficients differ",
  "rq.n3_nid": "three points: the nid refit at tau - h is non-unique (both warn); R's and rStats.js's simplex stop at different vertices, so the intercept's standard error differs (X3b)",
  "nls.exact": "zero-residual data: R's relative-offset criterion fails (\"number of iterations exceeded\"), rStats.js returns the exact parameters (proposed entry, X3)",
  "polr.ordinary": "R fails to find starting values on separated data, rStats.js returns (no maximum; see polr.sep)",
  "clm.ordinary": SEP_NO_WARNING,
  "polr.sep": SEP_NO_WARNING,
  "clm.sep": SEP_NO_WARNING,
  "polr.empty": "a response level without observations: its cut-points are not identified; R returns, rStats.js throws (design rule 1; proposed entry, X3)",
  "multinom.ordinary": SEP,
  "multinom.sep": SEP,
  "multinom.one_row": SEP,
  "multinom.const_x": "a constant column is left out with a warning; R keeps all coefficients, not identified (D0741)",
  "gee.one_cluster_ex": "one cluster, exchangeable: alpha = -1/(n - 1) makes the working correlation singular; R's sandwich is 0, rStats.js throws (design rule 1; proposed entry, X3)",
  "gee.const_y": "a constant response: scale 0, R's standard errors NaN, rStats.js throws (design rule 1; proposed entry, X3)",
  "gee.binom_sep": "separated binomial data: no maximum, the coefficients are where the iterations stop (D0104)",
  "glmnet.binom_sep": "lambda 0.01 on separated data with two nearly collinear columns: a flat direction, R's coordinate descent stops at thresh (1e-3 apart)",
  "glmnet.pois0": "all-zero counts: R fails to converge and returns an empty model with two warnings, rStats.js throws (design rule 1; proposed entry, X3)",
  "tobit.one": "one uncensored observation: the likelihood is unbounded (scale to 0); both warn that the fit did not converge, R after its 30 iterations, rStats.js where no Newton step is left (iteration 6): the estimates differ (X3b)",
  "tukey.equal": "all values equal: R's p-values come from rounding residue, rStats.js NaN (0 / 0) (D0119)",
  "tukey.within_const": "constant groups: the values agree, and rStats.js warns that the residual variance is 0 (1.49.2, review htest2 H2-9)",
  "tukey.two_rows": "no residual degrees of freedom: R NaN with \"NaNs produced\", rStats.js throws (design rule 1)",
};

describe("regression fits on degenerate data against R (experiments/degenerate134-models2.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
