// The owner's decisions on X3's findings against R (1.34.0, X3b; experiments/degenerate134b-models.R,
// experiments/check134-X3b-log.md): polr's and clm's warnings on separated data (polr's starting regression of the
// first floor(k / 2) levels), rq's "Solution may be nonunique" and its nid standard errors for small n, tobit with one
// uncensored observation, lmer with a response fitted exactly by the fixed and random effects, glmnet with a constant
// column.
import { describe, expect, it } from "vitest";
import { clm, clmSummary, glmnet, type GlmnetScalarResult, polr, polrSummary, rq, rqSummary, tobit, tobitSummary } from "../src/entries/regression.js";
import { lmer } from "../src/entries/mixed.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134b-models";
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
const seq = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

// polr and clm
const OD: Record<string, string[]> = {
  l3_s1: ["a", "a", "a", "b", "c", "b", "c", "c", "b"],
  l3_s2: ["a", "b", "a", "b", "b", "a", "c", "c", "c"],
  l3_none: ["a", "b", "a", "c", "b", "a", "c", "b", "c"],
  l4_s1: ["a", "a", "a", "b", "c", "d", "b", "c", "d", "b", "c", "d"],
  l4_s2: ["a", "b", "a", "b", "b", "a", "c", "d", "c", "d", "d", "c"],
  l4_s3: ["a", "b", "c", "a", "b", "c", "b", "a", "c", "d", "d", "d"],
  l5_s2: ["a", "b", "a", "b", "a", "b", "c", "d", "e", "c", "d", "e", "c", "d", "e"],
  l5_s3: ["a", "b", "c", "a", "b", "c", "a", "b", "c", "d", "e", "d", "e", "d", "e"],
  sep: ["a", "a", "a", "b", "b", "c", "c", "c"],
};
const polrv = (y: string[], options: Parameters<typeof polr>[2] = {}): Fields => {
  const f = polr("y ~ x", { y, x: seq(y.length) }, options);
  const s = polrSummary(f);
  return { coef: Object.values(f.coefficients), zeta: Object.values(f.zeta), se: s.values.map((r) => r[1]), deviance: f.deviance, convergence: f.convergence, warnings: [...new Set([...f.warnings, ...s.warnings])] };
};
for (const [nm, y] of Object.entries(OD)) {
  add(`polr.${nm}`, () => polrv(y), { tol: 1e-4 });
  add(`clm.${nm}`, () => {
    const f = clm("y ~ x", { y, x: seq(y.length) });
    const s = clmSummary(f);
    return { coef: f.coefficients, se: s.values.map((r) => r[1]), logLik: f.logLik, code: f.convergence.code, warnings: f.warnings };
  }, { tol: 1e-4, skip: ["niter", "maxGradient"] });
}
add("polr_start.sep", () => polrv(OD.sep!, { start: [1, 2, 5] }), { tol: 1e-4 });

// rq (R's Hinv and J of the covariance are recorded, not compared: the standard errors are)
const YR = [1.2, 1.9, 3.2, 3.8, 5.1, 6.3, 6.8, 8.4, 9.1, 9.7];
const rqn = (n: number, tau = 0.5): Fields => {
  const f = rq("y ~ x", { y: YR.slice(0, n), x: seq(n) }, { tau });
  const s = rqSummary(f, { se: "nid" });
  return { coef: Object.values(f.coefficients) as number[], se: s.coefficients.map((c) => c.stdError), warnings: [...new Set([...f.warnings, ...s.warnings])] };
};
for (let n = 3; n <= 10; n++) add(`rq.n${n}`, () => rqn(n), { skip: ["Hinv", "J"] });
add("rq.n3_tau03", () => rqn(3, 0.3), { skip: ["Hinv", "J"] });
add("rq.n3_tau07", () => rqn(3, 0.7), { skip: ["Hinv", "J"] });
add("rq.n4_tau02", () => rqn(4, 0.2), { skip: ["Hinv", "J"] });
const TAUS = [0.05, 0.1, 0.2, 0.25, 0.3, 0.33, 0.34, 0.4, 0.5, 0.6, 0.66, 0.67, 0.7, 0.75, 0.8, 0.9, 0.95];
const rqc = (formula: string, data: Record<string, number[]>, tau = 0.5): Fields => {
  const f = rq(formula, data, { tau });
  return { coef: Object.values(f.coefficients) as number[], warnings: f.warnings };
};
for (const t of TAUS) add(`rq_path.t${Math.round(t * 100)}`, () => rqc("y ~ x", { y: YR.slice(0, 3), x: seq(3) }, t));
const Y4 = [1, 2, 3, 4];
add("rq_unique.median4", () => rqc("y ~ 1", { y: Y4 }));
add("rq_unique.median5", () => rqc("y ~ 1", { y: [1, 2, 3, 4, 5] }));
add("rq_unique.q25_4", () => rqc("y ~ 1", { y: Y4 }, 0.25));
add("rq_unique.q30_4", () => rqc("y ~ 1", { y: Y4 }, 0.3));
add("rq_unique.line4", () => rqc("y ~ x", { y: YR.slice(0, 4), x: seq(4) }));
add("rq_unique.line5", () => rqc("y ~ x", { y: YR.slice(0, 5), x: seq(5) }));
add("rq_unique.line6", () => rqc("y ~ x", { y: YR.slice(0, 6), x: seq(6) }));
add("rq_unique.line6_q25", () => rqc("y ~ x", { y: YR.slice(0, 6), x: seq(6) }, 0.25));
add("rq_unique.line7_q30", () => rqc("y ~ x", { y: YR.slice(0, 7), x: seq(7) }, 0.3));
add("rq_unique.ties", () => rqc("y ~ x", { y: [1, 1, 2, 2, 3, 3, 4, 5], x: [1, 1, 2, 2, 3, 3, 4, 4] }));
add("rq_unique.perfect", () => rqc("y ~ x", { y: seq(6).map((v) => 1 + 2 * v), x: seq(6) }));
add("rq_unique.two_x", () => rqc("y ~ x1 + x2", { y: YR.slice(0, 8), x1: seq(8), x2: [2, 1, 4, 3, 6, 5, 8, 7] }));

// tobit (R's iteration count is recorded, not compared)
const tv = (d: Record<string, number[]>, options: Parameters<typeof tobit>[2] = {}): Fields => {
  const s = tobitSummary(tobit("y ~ x", d, options));
  return { coef: s.estimate.slice(0, 2), scale: s.scale, se: s.se, loglik: s.loglik, warnings: s.warnings };
};
const XT = seq(8);
add("tobit.one", () => tv({ y: [0, 0, 0, 0, 0, 0, 0, 1.5], x: XT }), { tol: 1e-5, skip: ["iter"] });
add("tobit.one_mid", () => tv({ y: [0, 0, 0, 2, 0, 0, 0, 0], x: XT }), { tol: 1e-5, skip: ["iter"] });
add("tobit.one_right", () => tv({ y: [1, 1, 1, 1, 1, 1, 1, 0.2], x: XT }, { left: -Infinity, right: 1 }), { tol: 1e-5, skip: ["iter"] });
add("tobit.two", () => tv({ y: [0, 0, 0, 0, 0, 0, 1.1, 1.5], x: XT }), { tol: 1e-5, skip: ["iter"] });

// lmer
const G = ["a", "a", "b", "b", "c", "c", "d", "d"];
const PM = [0.1, -0.1, 0.1, -0.1, 0.1, -0.1, 0.1, -0.1];
const lv = (formula: string, d: Record<string, unknown[]>, options: Parameters<typeof lmer>[2] = {}): Fields => {
  const f = lmer(formula, d as never, options);
  return { fixef: f.fixef, theta: f.theta, sigma: f.sigma, logLik: f.logLik, warnings: f.warnings };
};
add("lmer.no_between", () => lv("y ~ x + (1 | g)", { y: XT.map((v, i) => v + PM[i]!), x: XT, g: G }));
add("lmer.no_between_ml", () => lv("y ~ x + (1 | g)", { y: XT.map((v, i) => v + PM[i]!), x: XT, g: G }, { REML: false }));
add("lmer.within_const", () => lv("y ~ 1 + (1 | g)", { y: [1, 1, 3, 3, 2, 2, 5, 5], g: G }));
add("lmer.shift", () => lv("y ~ x + (1 | g)", { y: XT.map((v, i) => v + [0, 0, 1, 1, -1, -1, 2, 2][i]!), x: XT, g: G }));
add("lmer.within_const3", () => lv("y ~ 1 + (1 | g)", { y: [1, 1, 1, 3, 3, 3, 2, 2, 2], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] }));
add("lmer.near", () => lv("y ~ 1 + (1 | g)", { y: [1, 1.001, 3, 3.001, 2, 2.002, 5, 5.001], g: G }));

// glmnet
const X2 = XT.map((v, i) => [v, [2, 1, 4, 3, 6, 5, 8, 7][i]!]);
const YG = [1.2, 1.9, 3.2, 3.8, 5.1, 6.3, 6.8, 8.4];
const gnv = (x: number[][], y: number[], options: Record<string, unknown>): Fields => {
  const f = glmnet(x, y, options as never) as GlmnetScalarResult;
  return { a0: f.a0, beta: f.beta.flat(), df: f.df, dev: f.devRatio, warnings: f.warnings };
};
add("glmnet.const_first", () => gnv(X2.map((r) => [1, ...r]), YG, { lambda: [0.5, 0.1] }), { tol: 1e-5 });
add("glmnet.const_ridge", () => gnv(X2.map((r) => [...r, 3]), YG, { alpha: 0, lambda: [0.5, 0.1] }), { tol: 1e-5 });
add("glmnet.const_binom", () => gnv(X2.map((r) => [...r, 1]), [0, 1, 0, 0, 1, 1, 0, 1], { family: "binomial", lambda: [0.1, 0.01] }), { tol: 1e-5 });
add("glmnet.const_pois", () => gnv(X2.map((r) => [...r, 1]), [1, 0, 2, 3, 1, 4, 3, 6], { family: "poisson", lambda: [0.1, 0.01] }), { tol: 1e-5 });
add("glmnet.const_pf", () => gnv(X2.map((r) => [...r, 1]), YG, { penaltyFactor: [1, 2, 3], lambda: [0.5, 0.1] }), { tol: 1e-5 });
add("glmnet.one_varying", () => gnv(XT.map((v) => [v, 1]), YG, { lambda: [0.5, 0.1] }), { tol: 1e-5 });
add("glmnet.ref_ridge", () => gnv(X2, YG, { alpha: 0, lambda: [0.5, 0.1] }), { tol: 1e-5 });
add("glmnet.ref_binom", () => gnv(X2, [0, 1, 0, 0, 1, 1, 0, 1], { family: "binomial", lambda: [0.1, 0.01] }), { tol: 1e-5 });
add("glmnet.ref_pois", () => gnv(X2, [1, 0, 2, 3, 1, 4, 3, 6], { family: "poisson", lambda: [0.1, 0.01] }), { tol: 1e-5 });
add("glmnet.ref_pf", () => gnv(X2, YG, { penaltyFactor: [1, 2], lambda: [0.5, 0.1] }), { tol: 1e-5 });
const multinomial = (constant: boolean): Fields => {
  const x = seq(12).map((v, i) => (constant ? [v, [3, 1, 2, 6, 4, 5, 9, 7, 8, 12, 10, 11][i]!, 1] : [v, [3, 1, 2, 6, 4, 5, 9, 7, 8, 12, 10, 11][i]!]));
  const p = x[0]!.length;
  const y = seq(12).map((_, i) => ["a", "b", "c"][i % 3]!);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const f = glmnet(x, y as never, { family: "multinomial", lambda: [0.2, 0.05] } as never) as any;
  const classes = ["a", "b", "c"];
  const nl = f.devRatio.length as number;
  const a0: number[] = [];
  for (let l = 0; l < nl; l++) for (let k = 0; k < 3; k++) a0.push(f.a0[k][l]);
  const beta: number[] = [];
  for (const c of classes) for (let l = 0; l < nl; l++) for (let j = 0; j < p; j++) beta.push(f.beta[c][j][l]);
  return { a0, beta, dev: f.devRatio, warnings: f.warnings };
};
add("glmnet.multinom_const", () => multinomial(true), { tol: 1e-5 });
add("glmnet.ref_multinom", () => multinomial(false), { tol: 1e-5 });
add("rq.n10_tau02", () => {
  const f = rq("y ~ x", { y: YR, x: seq(10) }, { tau: 0.02 });
  const s = rqSummary(f, { se: "nid" });
  return { coef: Object.values(f.coefficients) as number[], se: s.coefficients.map((c) => c.stdError), warnings: s.warnings };
});

const NONUNIQUE_VERTEX =
  "a non-unique solution (R warns as rStats.js): the optimal set is a segment and the simplex methods stop at different vertices, (0.5, 0.7) in R and (-0.7, 1.3) here, equally optimal; the nid refits at tau -+ h of a 3-point fit fall there too";
const START_FAILED =
  "R's starting values fail (its logistic regression of the first floor(k/2) levels is separated and does not converge: \"attempt to find suitable starting values failed\", with glm.fit's warnings) where the ordinal fit has a finite maximum; rStats.js fits without a warning (proposed entry, X3b)";
const THRESH =
  "R's coordinate descent stops at its threshold (thresh 1e-7 on the change of the objective), up to 1e-3 from the minimum where two columns are active; R's fit with a constant column is its fit without it, bit for bit (as rStats.js's: glmnet.ref_*)";
const UNBOUNDED =
  "the response is fitted exactly by the fixed and random effects: the criterion tends to -Infinity (sigma to 0); lme4 stops with a convergence warning that depends on the case, rStats.js throws (design rule 1, as D0548; proposed entry, X3b)";
const KNOWN: Record<string, string> = {
  "polr.l3_s1": START_FAILED,
  "polr.l4_s2": START_FAILED,
  "polr.l5_s2": START_FAILED,
  "polr.sep": "complete separation (no maximum): R's warning of its starting regression is given, the coefficients are where the optimisers stop (D0104)",
  "clm.sep": "complete separation (no maximum): R's warning is given, the coefficients are where the iterations stop (R at its gradient criterion, 136; rStats.js at its iteration limit, 1387) (D0104)",
  "polr.l4_s1": "R's optim stops early (its reltol): the first cut-point 3e-4 from the maximum (clm agrees with rStats.js to 1e-9)",
  "glmnet.const_ridge": THRESH,
  "glmnet.const_binom": THRESH,
  "glmnet.const_pois": THRESH,
  "glmnet.multinom_const": THRESH,
  "glmnet.ref_ridge": THRESH,
  "glmnet.ref_binom": THRESH,
  "glmnet.ref_pois": THRESH,
  "glmnet.ref_multinom": THRESH,
  "polr_start.sep": "complete separation from given starting values: R's optim stops at its iteration limit (convergence 1, 11.8), rStats.js's Newton steps go on (no maximum; D0104)",
  "rq.n3": NONUNIQUE_VERTEX,
  "rq.n3_tau03": NONUNIQUE_VERTEX,
  "rq_path.t5": NONUNIQUE_VERTEX,
  "rq_path.t10": NONUNIQUE_VERTEX,
  "rq_path.t20": NONUNIQUE_VERTEX,
  "rq_path.t25": NONUNIQUE_VERTEX,
  "rq_path.t30": NONUNIQUE_VERTEX,
  "rq_path.t33": NONUNIQUE_VERTEX,
  "tobit.one": "one uncensored observation: the likelihood is unbounded (scale to 0); R runs out of its 30 iterations and warns, rStats.js stops where no Newton step is left (iteration 6) with the same warning; the estimates differ (where each stops)",
  "tobit.one_right": "one uncensored observation (right censoring): unbounded, as tobit.one",
  "lmer.no_between": UNBOUNDED,
  "lmer.no_between_ml": UNBOUNDED,
  "lmer.within_const": UNBOUNDED,
  "lmer.shift": UNBOUNDED,
  "lmer.within_const3": UNBOUNDED,
  "lmer.near":
    "D1000: within-group differences of 0.001, a finite maximum at a large theta: R's optimiser stops at 1825.66787 with \"unable to evaluate scaled gradient\" and a degenerate-Hessian warning; rStats.js converges to 1825.66349 without warnings, its REML criterion 2e-11 below R's (experiments/w147/w1num/c5-near.mts; since 1.35.1, before it failed with \"did not converge\")",
};

describe("the owner's decisions on X3's findings against R (experiments/degenerate134b-models.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
  it("glmnet: a constant column changes nothing but its coefficient 0 (as R's fits, bit for bit)", () => {
    const pairs: [Record<string, unknown>, number[]][] = [
      [{ alpha: 0, lambda: [0.5, 0.1] }, YG],
      [{ family: "binomial", lambda: [0.1, 0.01] }, [0, 1, 0, 0, 1, 1, 0, 1]],
      [{ family: "poisson", lambda: [0.1, 0.01] }, [1, 0, 2, 3, 1, 4, 3, 6]],
    ];
    for (const [options, y] of pairs) {
      const a = glmnet(X2.map((r) => [...r, 1]), y, options as never) as GlmnetScalarResult;
      const b = glmnet(X2, y, options as never) as GlmnetScalarResult;
      expect(a.a0).toEqual(b.a0);
      expect(a.beta).toEqual(b.beta.map((r) => [...r, 0]));
      expect(a.devRatio).toEqual(b.devRatio);
    }
  });
});
