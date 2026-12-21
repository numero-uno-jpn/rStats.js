// lm and glm and their follow-up functions on degenerate data against R (1.34.0, X3; experiments/degenerate134-lmglm.R,
// experiments/check134-X3-log.md): a constant response or predictor, a perfect fit, as many observations as
// coefficients, one observation, a leverage of 1, weight on two rows, a factor with one level or an empty level; glm with
// perfect and quasi separation, all successes, all-zero counts, a group of zero counts, a Gaussian perfect fit, a
// constant Gamma response, one observation.
import { describe, it } from "vitest";
import {
  anova,
  confint,
  glm,
  glmAnova,
  glmConfint,
  glmCooksDistance,
  glmCovratio,
  glmDfbeta,
  glmDfbetas,
  glmDffits,
  glmHatvalues,
  glmPredict,
  glmResiduals,
  glmRstandard,
  glmRstudent,
  glmSummary,
  lm,
  lmCooksDistance,
  lmCovratio,
  lmDfbeta,
  lmDfbetas,
  lmDffits,
  lmHatvalues,
  lmRstandard,
  lmRstudent,
  predict,
} from "../src/entries/tests.js";
import type { GlmFamilyName, GlmResult, LmResult } from "../src/entries/tests.js";
import { checkDegenerate, rNumber, type DegenerateCase, type Fields } from "./helpers/degenerate.js";
import { experimentR } from "./helpers/experimentFixture.js";

const EXP = "degenerate134-lmglm";
const X = [1, 2, 3, 4, 5, 6];
const Y = [1.2, 1.9, 3.2, 3.8, 5.1, 6.3];
const G = ["a", "a", "b", "b", "b", "c"];

/** Column-major, as R's as.vector of a matrix */
/** The warnings a follow-up function adds to its fit's (CONTRIBUTING, design rule 10: it keeps the fit's) */
const own = (w: readonly string[], fit: readonly string[]): string[] => w.filter((v) => !fit.includes(v));
/**
 * rStats.js's own warning on separated data (differences D0104), which R does not give; left out of the comparison of
 * the warnings (the fits that get it are listed in SEPARATED)
 */
const SEPARATION = "glm.fit: the linear predictor was still changing at convergence: the data may be separated (no finite maximum likelihood estimates)";
const noSep = (w: readonly string[]): string[] => w.filter((v) => v !== SEPARATION);
const colMajor = (m: number[][]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));
const col = (t: { colNames: string[]; table: number[][] }, name: string): number[] => {
  const j = t.colNames.indexOf(name);
  return t.table.map((r) => r[j]!);
};

function lmSum(fit: LmResult): Fields {
  const r: Fields = {
    coef: fit.coefficients, est: fit.coefTable.estimate, se: fit.coefTable.stdError, t: fit.coefTable.tValue,
    p: fit.coefTable.pValue, sigma: fit.sigma, r2: fit.rSquared, adjr2: fit.adjRSquared, df: fit.dfResidual, rank: fit.rank,
    warnings: fit.warnings,
  };
  if (fit.fStatistic !== undefined) {
    r.f = [fit.fStatistic.value, fit.fStatistic.numdf, fit.fStatistic.dendf];
    r.fp = fit.fPValue;
  }
  return r;
}
const lmInfl = (fit: LmResult): Fields => ({
  hat: lmHatvalues(fit), rstandard: lmRstandard(fit), rstudent: lmRstudent(fit), cooks: lmCooksDistance(fit),
  dffits: lmDffits(fit), covratio: lmCovratio(fit), dfbeta: colMajor(lmDfbeta(fit)), dfbetas: colMajor(lmDfbetas(fit)), warnings: [],
});

const LM_DATA: Record<string, { y: number[]; x: number[] }> = {
  const_y: { y: [2.5, 2.5, 2.5, 2.5, 2.5, 2.5], x: X },
  const_y0: { y: [0, 0, 0, 0, 0, 0], x: X },
  const_x: { y: Y, x: [1, 1, 1, 1, 1, 1] },
  perfect: { y: X.map((v) => 1 + 2 * v), x: X },
  perfect3: { y: [1, 2, 3], x: [1, 2, 3] },
  n_eq_p: { y: Y.slice(0, 2), x: X.slice(0, 2) },
  n3: { y: Y.slice(0, 3), x: X.slice(0, 3) },
  two_x: { y: Y, x: [0, 0, 0, 1, 1, 1] },
};

const cases: DegenerateCase[] = [];
for (const [nm, d] of Object.entries(LM_DATA)) {
  const fit = (): LmResult => lm("y ~ x", d);
  cases.push(
    { path: `lm.${nm}.summary`, call: () => lmSum(fit()) },
    { path: `lm.${nm}.confint`, call: () => ({ ...confint(fit()), warnings: [] }) },
    {
      path: `lm.${nm}.predict`,
      call: () => {
        const p = predict(fit(), { x: [7] }, { interval: "prediction" });
        return { fit: p.fit, lwr: p.lwr, upr: p.upr, se: p.seFit, warnings: p.warnings ?? [] };
      },
    },
    {
      path: `lm.${nm}.anova`,
      call: () => {
        const f = fit();
        const a = anova(f as never);
        return { df: col(a, "Df"), ss: col(a, "Sum Sq"), f: col(a, "F value"), p: col(a, "Pr(>F)"), warnings: own(a.warnings, f.warnings) };
      },
    },
    { path: `lm.${nm}.influence`, call: () => lmInfl(fit()) },
  );
}
cases.push(
  { path: "lm.one.summary", call: () => lmSum(lm("y ~ 1", { y: [1.2] })) },
  { path: "lm.one.confint", call: () => ({ ...confint(lm("y ~ 1", { y: [1.2] })), warnings: [] }) },
  { path: "lm.one.influence", call: () => lmInfl(lm("y ~ 1", { y: [1.2] })) },
  { path: "lm.two_intercept.summary", call: () => lmSum(lm("y ~ 1", { y: [1.2, 1.9] })) },
  { path: "lm.lev1.summary", call: () => lmSum(lm("y ~ g", { y: Y, g: G })) },
  { path: "lm.lev1.influence", call: () => lmInfl(lm("y ~ g", { y: Y, g: G })) },
  {
    path: "lm.lev1.anova",
    call: () => {
      const f = lm("y ~ g", { y: Y, g: G });
      const a = anova(f);
      return { df: col(a, "Df"), ss: col(a, "Sum Sq"), f: col(a, "F value"), p: col(a, "Pr(>F)"), warnings: own(a.warnings, f.warnings) };
    },
  },
  { path: "lm.w2.summary", call: () => lmSum(lm("y ~ x", { y: Y, x: X }, { weights: [1, 1, 0, 0, 0, 0] })) },
  { path: "lm.w2.influence", call: () => lmInfl(lm("y ~ x", { y: Y, x: X }, { weights: [1, 1, 0, 0, 0, 0] })) },
  { path: "lm.factor1.summary", call: () => lmSum(lm("y ~ f", { y: Y, f: ["a", "a", "a", "a", "a", "a"] })) },
  {
    path: "lm.empty_level.summary",
    call: () => lmSum(lm("y ~ f", { y: Y, f: ["a", "a", "a", "c", "c", "c"] }, { levels: { f: ["a", "b", "c"] } })),
  },
);

// glm
const GLM_DATA: Record<string, { y: number[]; x: number[]; family: GlmFamilyName }> = {
  sep: { y: [0, 0, 0, 1, 1, 1], x: X, family: "binomial" },
  quasi: { y: [0, 0, 0, 1, 1, 1], x: [1, 2, 3, 3, 4, 5], family: "binomial" },
  all1: { y: [1, 1, 1, 1, 1, 1], x: X, family: "binomial" },
  pois0: { y: [0, 0, 0, 0, 0, 0], x: X, family: "poisson" },
  pois1: { y: [0, 0, 0, 0, 0, 3], x: X, family: "poisson" },
  gauss_perfect: { y: X.map((v) => 1 + 2 * v), x: X, family: "gaussian" },
  gamma_const: { y: [2, 2, 2, 2, 2, 2], x: X, family: "Gamma" },
  const_x: { y: [0, 1, 0, 1, 1, 0], x: [2, 2, 2, 2, 2, 2], family: "binomial" },
  n_eq_p: { y: [0, 1], x: [1, 2], family: "binomial" },
  pois_n_eq_p: { y: [2, 5], x: [1, 2], family: "poisson" },
};
function glmFit(f: GlmResult): Fields {
  const s = glmSummary(f);
  return {
    coef: f.coefficients, se: s.stdError, stat: s.statistic, p: s.pValue, dispersion: s.dispersion, deviance: f.deviance,
    null: f.nullDeviance, aic: f.aic, df: f.dfResidual, iter: f.iter, converged: f.converged, boundary: f.boundary,
    fitted: f.fittedValues, warnings: noSep([...new Set([...f.warnings, ...s.warnings])]),
  };
}
const glmInfl = (f: GlmResult): Fields => ({
  hat: glmHatvalues(f), rstandard: glmRstandard(f), rstudent: glmRstudent(f), cooks: glmCooksDistance(f),
  dffits: glmDffits(f), covratio: glmCovratio(f), dfbeta: colMajor(glmDfbeta(f)), dfbetas: colMajor(glmDfbetas(f)),
  deviance: glmResiduals(f, "deviance"), pearson: glmResiduals(f, "pearson"), working: glmResiduals(f, "working"),
  response: glmResiduals(f, "response"), warnings: [],
});
for (const [nm, d] of Object.entries(GLM_DATA)) {
  const fit = (): GlmResult => glm("y ~ x", { y: d.y, x: d.x }, { family: d.family });
  cases.push(
    { path: `glm.${nm}.fit`, call: () => glmFit(fit()) },
    { path: `glm.${nm}.influence`, call: () => glmInfl(fit()) },
    {
      path: `glm.${nm}.predict`,
      call: () => {
        const f = fit();
        const p = glmPredict(f, { newdata: { x: [7] } });
        const pr = glmPredict(f, { newdata: { x: [7] }, type: "response" });
        return { fit: p.fit, se: p.seFit, fitr: pr.fit, ser: pr.seFit, warnings: [...new Set([...(p.warnings ?? []), ...(pr.warnings ?? [])])] };
      },
    },
    // R interpolates its profile on a grid (up to about 5e-4 standard errors from the exact limits, D0514)
    { path: `glm.${nm}.confint`, call: () => ({ ...glmConfint(fit()), warnings: [] }), options: { tol: 1e-3, warnings: false } },
    {
      path: `glm.${nm}.anova`,
      call: () => {
        const a = glmAnova(fit(), { test: "Chisq" });
        return { df: col(a, "Df"), dev: col(a, "Deviance"), rdf: col(a, "Resid. Df"), rdev: col(a, "Resid. Dev"), p: col(a, "Pr(>Chi)"), warnings: noSep(a.warnings) };
      },
    },
  );
}
const GZ = { y: [3, 5, 4, 0, 0, 0], g: ["a", "a", "a", "b", "b", "b"] };
cases.push(
  { path: "glm.pois_group0.fit", call: () => glmFit(glm("y ~ g", GZ, { family: "poisson" })) },
  { path: "glm.pois_group0.confint", call: () => ({ ...glmConfint(glm("y ~ g", GZ, { family: "poisson" })), warnings: [] }), options: { tol: 1e-3, warnings: false } },
  { path: "glm.one.fit", call: () => glmFit(glm("y ~ 1", { y: [1] }, { family: "binomial" })) },
  { path: "glm.one_pois.fit", call: () => glmFit(glm("y ~ 1", { y: [3] }, { family: "poisson" })) },
);

// An exact fit's residuals are rounding residue: R's QR leaves about 1e-16 (or exactly 0), rStats.js's double-double
// least squares about 1e-32, so the ratios built on them (t, R², F, rstandard, Cook's distance) are residue in both
// and differ; summary warns "essentially perfect fit" in both (proposed differences entry, X3 report)
const EXACT = "an exact fit: ratios of rounding residue in R and in rStats.js (proposed entry, X3 report)";
// confint (lm) has no warnings: R's "essentially perfect fit" (from summary) and "NaNs produced" (qt with 0 df)
const CONFINT_WARN = "confint has no warnings field: R's warnings of summary.lm and of qt(df = 0) (proposed entry, X3 report)";
const SEP = "separated data: coefficients where the iterations stopped, rStats.js goes on with the exact logit and log links (D0104, D0517)";
const KNOWN: Record<string, string> = {
  "lm.const_y.summary": EXACT,
  "lm.const_y.confint": CONFINT_WARN,
  "lm.const_y.anova": "R's F from rounding residue, rStats.js's NaN (0 / 0) (D0119)",
  "lm.const_y.influence": EXACT,
  "lm.perfect.summary": EXACT,
  "lm.perfect.confint": CONFINT_WARN,
  "lm.perfect.anova": "R's F from rounding residue, rStats.js's Inf (D0119)",
  "lm.perfect.influence": EXACT,
  "lm.perfect3.summary": EXACT,
  "lm.perfect3.confint": CONFINT_WARN,
  "lm.perfect3.influence": EXACT,
  "lm.n_eq_p.confint": CONFINT_WARN,
  "lm.n_eq_p.predict": "predict's NaN limits with 0 residual degrees of freedom without R's \"NaNs produced\" (proposed entry, X3 report)",
  "lm.n3.influence": "one residual degree of freedom: R's sigma(i) is rounding noise (D0892, D0823)",
  "lm.one.confint": CONFINT_WARN,
  "glm.sep.fit": SEP,
  "glm.sep.influence": SEP,
  "glm.sep.predict": SEP,
  "glm.sep.confint": "R's limits on separated data are artifacts of its grid; rStats.js's are infinite in the direction of the separation (a flat profile, D1500) and NaN where its refits fail (D0470)",
  "glm.quasi.confint": "R's limits on separated data are artifacts of its grid; rStats.js's are infinite in the direction of the separation (a flat profile, D1500)",
  "glm.all1.confint": "R fails (its spline has too few points); rStats.js NaN for limits that do not exist (D0470)",
  "glm.pois0.confint": "R fails to refit; rStats.js NaN (D0470)",
  "glm.pois1.fit": SEP,
  "glm.pois1.influence": SEP,
  "glm.pois1.predict": SEP,
  "glm.pois1.confint": "R fails to refit; rStats.js NaN where the profile is not computed (D0470; from 1.47.0 also where the computed profile jumps over the cutoff far out, D1500: were -4.7e14 and 8.2e13)",
  "glm.gamma_const.fit": "the AIC of an exact fit is n log of a dispersion of rounding residue (D0517, there for gaussian)",
  "glm.gamma_const.confint":
    "an exact Gamma fit: R's profile fails; the deviance (dispersion 1e-31) cannot resolve the profile, rStats.js gives the Wald limits, which the profile's tend to (D1500, 1.47.0)",
  "glm.n_eq_p.influence": "deviance residuals without residual degrees of freedom: R 0, rStats.js each row's contribution (D0102)",
  "glm.n_eq_p.confint": "R's limits on separated data are artifacts of its grid; rStats.js's are NaN where its refits fail (D0470) and infinite in the direction of the separation (D1500)",
  "glm.pois_group0.confint": "R fails to refit; rStats.js NaN (D0470)",
};

describe("lm and glm on degenerate data against R (experiments/degenerate134-lmglm.R)", () => {
  it("the R data are the test's", () => {
    const r = experimentR(EXP) as { x: string[]; y: string[] };
    if (JSON.stringify(r.x.map(rNumber)) !== JSON.stringify(X) || JSON.stringify(r.y.map(rNumber)) !== JSON.stringify(Y)) throw new Error("data differ");
  });
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
