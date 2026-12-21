// The follow-up functions of fits on degenerate data against R (1.34.0, X3; experiments/degenerate134-followups.R,
// experiments/check134-X3-log.md): geeglm with clusters of one and with one cluster (vcov, predict, anova, QIC), polr
// with a constant column dropped, multinom with two levels (and a constant column), glmnet with only constant columns,
// cv.glmnet leave-one-out on eight rows, betareg on three observations, survreg with one event.
import { describe, it } from "vitest";
import {
  betareg,
  betaregPredict,
  betaregResiduals,
  cvGlmnet,
  geeAnova,
  geeglm,
  geePredict,
  geeQIC,
  geeVcov,
  glmnet,
  glmnetCoef,
  glmnetPredict,
  multinom,
  multinomConfint,
  multinomPredict,
  multinomVcov,
  polr,
  polrConfint,
  polrPredict,
  polrVcov,
  type GlmnetScalarResult,
} from "../src/entries/regression.js";
import { survreg, survregPredict } from "../src/entries/tests.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134-followups";
const X = [1, 2, 3, 4, 5, 6, 7, 8];
const Y = [1.2, 1.9, 3.2, 3.8, 5.1, 6.3, 6.8, 8.4];
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
/** R's as.vector of a matrix given as rows: column-major */
const colMajor = (m: readonly (readonly (number | null)[])[]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j] ?? NaN)));

const gfu = (id: number[], corstr: "exchangeable" | "independence"): Fields => {
  const f = geeglm("y ~ x", { y: Y, x: X, id }, { id: "id", corstr });
  const a = geeAnova(f);
  const q = geeQIC(f);
  return {
    vcov: colMajor(geeVcov(f).values), predict: geePredict(f, { newdata: { x: [2, 9] } }), anova: a.values.map((r) => r[1]!),
    QIC: [q.QIC, q.QICu], warnings: [...new Set([...f.warnings, ...a.warnings, ...q.warnings])],
  };
};
// the one cluster's sandwich is rounding residue (1e-32), and so is its Wald statistic (4.7e36)
add("gee.singletons_ex", () => gfu(X, "exchangeable"), { tol: 1e-6 });
add("gee.one_cluster_ind", () => gfu(X.map(() => 1), "independence"), { tol: 1e-6, skip: ["vcov", "anova"] });
add("polr", () => {
  const d = { y: ["a", "b", "a", "c", "b", "c", "a", "c"], x: [1, 2, 3, 4, 5, 6, 2.5, 5.5], k: X.map(() => 3) };
  const f = polr("y ~ x + k", d);
  const probs = polrPredict(f, { newdata: { x: [2, 6], k: [3, 3] }, type: "probs" }) as { values: (number | null)[][] };
  return { vcov: colMajor(polrVcov(f).values), confint: colMajor(polrConfint(f).values), probs: probs.values.flat() as number[], warnings: f.warnings };
});
const MD = { y: ["a", "b", "a", "b", "b", "a", "b", "a"], x: [1, 2, 3, 4, 5, 6, 2.5, 5.5], k: X.map(() => 3) };
add("multinom", () => {
  const f = multinom("y ~ x", MD);
  const ci = multinomConfint(f);
  const probs = multinomPredict(f, { newdata: { x: [2, 6] }, type: "probs" }) as number[][];
  return {
    vcov: colMajor(multinomVcov(f).vcov), confint: [...ci.lower.flat(), ...ci.upper.flat()], probs: probs.map((r) => r[r.length - 1]!),
    warnings: f.warnings,
  };
}, { tol: 1e-5 });
add("multinom_const", () => {
  const f = multinom("y ~ x + k", MD);
  const probs = multinomPredict(f, { newdata: { x: [2, 6], k: [3, 3] }, type: "probs" }) as number[][];
  // rStats.js leaves the constant column out with its own warning (D0741); R keeps it, not identified
  return { probs: probs.map((r) => r[r.length - 1]!), deviance: f.deviance };
}, { tol: 1e-5, warnings: false });
add("glmnet_const", () => {
  const xc = X.map(() => [1, 2]);
  const f = glmnet(xc, Y, { lambda: [0.5, 0.1] }) as GlmnetScalarResult;
  return { coef: glmnetCoef(f, 0.3).flat(), predict: (glmnetPredict(f, xc.slice(0, 2), { s: 0.3 }) as number[][]).flat(), warnings: f.warnings };
});
add("cv_loo", () => {
  const x2 = X.map((v, i) => [v, [2, 1, 4, 3, 6, 5, 8, 7][i]!]);
  const f = cvGlmnet(x2, Y, { foldid: X, lambda: [1, 0.5, 0.1] });
  return { cvm: f.cvm, cvsd: f.cvsd, nzero: f.nzero, warnings: f.warnings };
}, { tol: 1e-5 });
add("betareg_n3", () => {
  const f = betareg("y ~ x", { y: [0.21, 0.33, 0.29], x: [1, 2, 3] });
  return {
    predict: betaregPredict(f, { newdata: { x: [1.5, 4] } }) as number[], pearson: betaregResiduals(f, { type: "pearson" }),
    sweighted2: betaregResiduals(f), warnings: f.warnings,
  };
}, { tol: 1e-4 });
add("survreg_one", () => {
  const f = survreg("Surv(t, s) ~ x", { t: [2, 3, 5, 7, 8, 10, 12, 15], s: [0, 0, 1, 0, 0, 0, 0, 0], x: [0.5, 1.2, -0.3, 0.8, 2.1, -1, 0.4, 1.5] });
  // R's default type is "response"; rStats.js's is "lp" (reported, X3)
  const p = survregPredict(f, { newdata: { x: [0, 1] }, seFit: true, type: "response" }) as { fit: number[]; seFit: number[]; warnings: string[] };
  return { fit: p.fit, se: p.seFit, warnings: f.warnings };
}, { tol: 1e-4 });

const KNOWN: Record<string, string> = {
  polr: "a dropped constant column: R's confint fails (\"missing value where TRUE/FALSE needed\"), rStats.js profiles the kept coefficients",
  cv_loo: "leave-one-out on two nearly collinear columns at lambda 0.1: a flat direction, R's coordinate descent stops at thresh (cvm 0.4 % apart; as models2 glmnet.binom_sep)",
};

describe("follow-up functions of degenerate fits against R (experiments/degenerate134-followups.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
