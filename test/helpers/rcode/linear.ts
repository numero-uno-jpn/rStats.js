// The cases of the correlation test, the linear models and the ordinal regression (src/rcode/linear.ts).
//
// Written for rStats.js.

import type { CorTestResult } from "../../../src/htest/cor.js";
import type { AnovaTable, AovStrataSummary } from "../../../src/models/anovaSequential.js";
import type { InfluenceMeasures, LmInfluence } from "../../../src/models/influenceMeasures.js";
import type { LmFormulaResult } from "../../../src/models/lm.js";
import type { PolrResult } from "../../../src/models/polr.js";
import type { AddDropTable, StepResult } from "../../../src/models/step.js";
import { ref, type AreaCase, type Columns } from "./area.js";

const x = [1.83, 0.5, 1.62, 2.48, 1.68, 1.88, 1.55, 3.06, 1.3, 2.2];
const y = [0.878, 0.647, 0.598, 2.05, 1.06, 1.29, 1.07, 3.14, 1.31, 1.4];
const tied = [3, 5, 5, 2, 8, 7, 5, 9, 4, 6];
const n = 24;
const wave = (k: number, m: number): number[] => Array.from({ length: n }, (_, i) => ((i * k + 3) % m) / m + i / 40);
const data: Columns = {
  y: wave(7, 11).map((v, i) => 3 + 2 * v + (i % 3) * 0.7), x: wave(5, 13), z: wave(3, 7), g: Array.from({ length: n }, (_, i) => "abc"[i % 3]!), h: Array.from({ length: n }, (_, i) => (i % 4 < 2 ? "p" : "q")),
  w: Array.from({ length: n }, (_, i) => 1 + (i % 5) / 2), m: wave(7, 11).map((v, i) => (i === 4 ? null : v)), id: Array.from({ length: n }, (_, i) => `s${Math.floor(i / 4)}`),
  k: Array.from({ length: n }, (_, i) => i % 5), b: Array.from({ length: n }, (_, i) => ((i * 7) % 11 > 5 ? 1 : 0)), n: Array.from({ length: n }, (_, i) => (i * 5) % 7),
};
const ordinal: Columns = {
  r: [..."llmllmlmlmmhmmhmmhhhhhmh"].map((c) => ({ l: "low", m: "medium", h: "high" })[c]!), x: Array.from({ length: n }, (_, i) => 1 + Math.floor(i / 4)), g: data.h!, w: data.w!, z: data.z!,
};
const rLevels = { r: ["low", "medium", "high"] };
const frames = { data };

const COR = { r: "function(x) c(x$statistic, x$parameter, x$p.value, x$estimate, x$conf.int)", js: (r: CorTestResult) => [r.statistic, ...(r.parameter === undefined ? [] : [r.parameter]), r.pValue, r.estimate, ...(r.confInt === undefined ? [] : [r.confInt])] };
const cor = (id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => ({ id: `corTest-${id}`, fn: "corTest", args, ...COR, ...more });
const FIT = {
  r: "function(x) { s <- summary.lm(x); c(t(coef(s)), s$sigma, s$r.squared, x$df.residual, x$fitted.values, x$residuals) }",
  js: (r: LmFormulaResult) => { const { estimate: e, stdError: s, tValue: t, pValue: p } = r.coefTable; return [e.map((v, i) => [v, s[i], t[i], p[i]]), r.sigma, r.rSquared, r.dfResidual, r.fittedValues, r.residuals]; },
};
const lm = (id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => ({ id: `lm-${id}`, fn: "lm", args, frames, ...FIT, ...more });
const TABLE = { r: "function(x) t(as.matrix(x))", js: (r: AnovaTable) => r.table };
const SUMMARY = { r: "function(x) t(as.matrix(x[[1]]))", js: TABLE.js };
const fitted = (formula: string, fn = "lm", options?: Record<string, unknown>): NonNullable<AreaCase["made"]> => ({ fit: { fn, args: [formula, ref("data"), ...(options === undefined ? [] : [options])] } });
const of = (fn: string, id: string, made: NonNullable<AreaCase["made"]>, options: Record<string, unknown> | undefined, more: Pick<AreaCase, "r" | "js"> & Partial<AreaCase>): AreaCase =>
  ({ id: `${fn}-${id}`, fn, args: [ref("fit"), ...(options === undefined ? [] : [options])], made, frames, ...more });
const plain = fitted("y ~ x + g");
const weighted = fitted("y ~ x + z", "lm", { weights: "w" });
const poisson = fitted("n ~ x + z", "glm", { family: "poisson" });
const binomial = fitted("b ~ x + z", "glm", { family: "binomial" });
const VECTOR = { r: "function(x) x", js: (r: unknown) => r };
const ROWS = { r: "function(x) t(x)", js: (r: unknown) => r };
const COVARIANCE = { r: "function(x) t(x)", js: (r: { vcov: number[][] }) => r.vcov };
const TESTS = { r: "function(x) c(x)", js: (r: { estimate: number[]; stdError: number[]; statistic: number[]; pValue: number[] }) => [r.estimate, r.stdError, r.statistic, r.pValue] };
const LIMITS = { r: "function(x) c(x)", js: (r: { lower: number[]; upper: number[] }) => [r.lower, r.upper] };
const PREDICTION = { r: "function(x) c(x$fit, x$se.fit)", js: (r: { fit: number[]; lwr?: number[]; upr?: number[]; seFit: number[] }) => [r.fit, ...(r.lwr === undefined ? [] : [r.lwr, r.upr]), r.seFit] };
const MEASURES = { r: "function(x) t(x$infmat)", js: (r: InfluenceMeasures) => r.dffit.map((v, i) => [r.dfbetas[i], v, ...(r.covRatio.length > 0 ? [r.covRatio[i]] : []), r.cookD[i], r.hat[i]]) };
const INFLUENCE = { r: "function(x) c(x$hat, t(x$coefficients), x$sigma, x$wt.res)", js: (r: LmInfluence) => [r.hat, r.coefficients, r.sigma, r.wtRes] };
const TERMS = {
  r: "function(x) { p <- grep('^Pr', names(x)); s <- grep('^(F value|scaled dev.|LRT)$', names(x)); c(x$Df, if (is.null(x$RSS)) x$Deviance else x$RSS, if (is.null(x$AIC)) x$Cp else x$AIC, if (length(p)) c(x[[s]], x[[p]])) }",
  js: (r: AddDropTable) => [r.df, r.deviance, r.aic, ...(r.statistic === undefined ? [] : [r.statistic, r.pValue])],
};
const SEARCH = { r: "function(x) c(coef(x), as.matrix(x$anova[-1]))", js: (r: StepResult) => [(r.fit as { coefficients: number[] }).coefficients, r.anova.df, r.anova.deviance, r.anova.residDf, r.anova.residDeviance, r.anova.aic] };
const single = (fn: string, id: string, made: NonNullable<AreaCase["made"]>, options: Record<string, unknown> | undefined, more: Pick<AreaCase, "r" | "js"> & Partial<AreaCase>): AreaCase =>
  ({ ...of(fn, id, made, options, more), args: [ref("fit"), ref("data"), ...(options === undefined ? [] : [options])] });
const POLR = { r: "function(x) c(coef(x), x$zeta, x$deviance, x$edf, x$nobs)", js: (r: PolrResult) => [Object.values(r.coefficients), Object.values(r.zeta), r.deviance, r.edf, r.nobs], tolerance: 1e-5, absolute: 1e-6 };
const polr = (id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => ({ id: `polr-${id}`, fn: "polr", args, frames: { ordinal }, ...POLR, ...more });
const polrFit = { fit: { fn: "polr", args: ["r ~ x + g", ref("ordinal"), { levels: rLevels }] } };
const newdata = { x: [0.2, 1.1], g: ["a", "c"] };

export const linearCases: AreaCase[] = [
  cor("pearson", [x, y]),
  cor("level", [x, y, { confLevel: 0.9, alternative: "greater" }]),
  cor("abbreviated", [x, y, { alternative: "l" }]),
  cor("kendall", [x, y, { method: "kendall" }]),
  cor("kendall-ties", [tied, y, { method: "kendall", continuity: true }]),
  cor("kendall-approximate", [x, y, { method: "kendall", exact: false }]),
  cor("spearman", [x, y, { method: "spearman" }]),
  cor("spearman-ties", [tied, y, { method: "spearman", continuity: true }]),
  cor("spearman-approximate", [x, y, { method: "spearman", exact: false, alternative: "greater" }]),
  cor("missing", [[...x, null], [...y, 3]]),
  cor("ref", [ref("data$x"), ref("data$m")], { frames }),
  cor("formula", ["~ x + m", ref("data"), { naAction: "omit" }], { frames }),
  cor("formula-written", ["~ x + z", data, { method: "kendall" }]),
  lm("plain", ["y ~ x + g", ref("data")]),
  lm("written", ["y ~ x * h", data]),
  lm("calls", ["log(y) ~ poly(x, 2) + I(z^2) + factor(k)", ref("data")]),
  lm("missing", ["m ~ x + offset(z)", ref("data"), { naAction: "omit" }]),
  lm("excluded", ["m ~ x", ref("data"), { naAction: "exclude" }]),
  lm("weights-name", ["y ~ x + g", ref("data"), { weights: "w" }]),
  lm("weights-array", ["y ~ x", data, { weights: data.w }]),
  lm("options", ["y ~ g * h", ref("data"), { contrasts: { g: "contr.sum", h: "contr.helmert" }, levels: { g: ["c", "a", "b"] } }]),
  lm("no-intercept", ["y ~ g + x - 1", ref("data")]),
  { id: "aov-formula", fn: "aov", args: ["y ~ g * h", ref("data"), { weights: "w", contrasts: { g: "contr.sum" }, levels: { h: ["q", "p"] }, naAction: "omit" }], frames, ...FIT },
  { id: "aov-samples", fn: "aov", args: [[x, y, tied]], ...FIT },
  { id: "aov-labels", fn: "aov", args: [data.y, data.g], ...FIT },
  of("aovSummary", "plain", fitted("y ~ g * h", "aov"), undefined, SUMMARY),
  of("aovSummary", "strata", fitted("y ~ h + g + Error(id)", "aov"), undefined, { r: "function(x) unlist(lapply(x, function(s) t(as.matrix(s[[1]]))))", js: (r: AovStrataSummary) => r.strata.map((s) => s.table) }),
  ...([["samples", [[x, y, tied]]], ["samples-level", [[x, y, tied], { confLevel: 0.9 }]], ["labels", [data.y, data.g]], ["levels", [data.y, data.g, { levels: { g: ["c", "a", "b"] }, confLevel: 0.99 }]]] as const).map(([id, args]): AreaCase => (
    { id: `TukeyHSD-${id}`, fn: "TukeyHSD", args: [...args], r: "function(x) c(x[[1]])", js: (r: { diff: number[]; lwr: number[]; upr: number[]; pAdj: number[] }) => [r.diff, r.lwr, r.upr, r.pAdj], tolerance: 1e-6, absolute: 1e-9 })), // (D0120)
  of("anova", "one", plain, undefined, TABLE),
  { ...of("anova", "two", { fit: { fn: "lm", args: ["y ~ x", ref("data")] }, fit2: { fn: "lm", args: ["y ~ x + g + z", ref("data")] } }, undefined, TABLE), args: [ref("fit"), ref("fit2")] },
  of("Anova", "two", fitted("y ~ g * h + x"), undefined, TABLE),
  of("Anova", "three", fitted("y ~ g * h + x", "lm", { contrasts: { g: "contr.sum", h: "contr.sum" } }), { type: 3 }, TABLE),
  of("Anova", "roman", plain, { type: "II" }, TABLE),
  of("confint", "plain", plain, undefined, LIMITS),
  of("confint", "level", weighted, { level: 0.9 }, LIMITS),
  { ...of("predict", "plain", plain, undefined, PREDICTION), args: [ref("fit"), newdata] },
  { ...of("predict", "confidence", plain, undefined, PREDICTION), args: [ref("fit"), newdata, { interval: "confidence", level: 0.9 }] },
  { ...of("predict", "prediction", plain, undefined, PREDICTION), args: [ref("fit"), ref("data"), { interval: "prediction" }] },
  { ...of("predict", "none", weighted, undefined, PREDICTION), args: [ref("fit"), ref("data"), { interval: "none" }] },
  ...["lmRstandard", "lmRstudent", "lmHatvalues", "lmCooksDistance", "lmCovratio", "lmDffits"].flatMap((fn) => [of(fn, "plain", plain, undefined, VECTOR), of(fn, "weighted", weighted, undefined, VECTOR)]),
  of("lmRstandard", "predictive", plain, { type: "predictive" }, VECTOR),
  of("lmRstandard", "sd", plain, { type: "sd.1" }, VECTOR),
  ...["lmDfbeta", "lmDfbetas"].flatMap((fn) => [of(fn, "plain", plain, undefined, ROWS), of(fn, "weighted", weighted, undefined, ROWS)]),
  of("lmInfluence", "plain", weighted, undefined, INFLUENCE),
  of("lmInfluenceMeasures", "plain", plain, undefined, MEASURES),
  ...["glmHatvalues", "glmCooksDistance", "glmRstandard", "glmRstudent"].flatMap((fn) => [of(fn, "poisson", poisson, undefined, VECTOR), of(fn, "binomial", binomial, undefined, VECTOR)]),
  of("glmCooksDistance", "dispersion", poisson, { dispersion: 2 }, VECTOR),
  of("glmRstandard", "deviance", poisson, { type: "deviance" }, VECTOR),
  of("glmRstandard", "pearson", poisson, { type: "pearson" }, VECTOR),
  of("glmDfbeta", "plain", poisson, undefined, ROWS),
  of("glmInfluence", "plain", poisson, undefined, { r: "function(x) c(x$hat, t(x$coefficients), x$sigma)", js: (r: LmInfluence) => [r.hat, r.coefficients, r.sigma] }),
  of("glmInfluenceMeasures", "plain", poisson, undefined, MEASURES),
  ...["HC3", "const", "HC", "HC0", "HC1", "HC2", "HC4", "HC4m", "HC5"].map((type) => of("vcovHC", type, type === "HC1" ? poisson : plain, { type }, COVARIANCE)),
  of("vcovHC", "plain", weighted, undefined, COVARIANCE),
  of("vcovHC", "omega", plain, { omega: data.w }, COVARIANCE),
  of("vcovHC", "meat", plain, { sandwich: false }, COVARIANCE),
  of("vcovCL", "plain", plain, undefined, COVARIANCE),
  of("vcovCL", "ref", plain, { cluster: ref("data$id") }, COVARIANCE),
  of("vcovCL", "glm", poisson, { cluster: data.id }, COVARIANCE),
  of("vcovCL", "two", plain, { cluster: [data.id, data.k], fix: true }, COVARIANCE),
  of("vcovCL", "two-ref", plain, { cluster: [ref("data$id"), ref("data$k")], multi0: true, cadjust: false }, COVARIANCE),
  of("vcovCL", "meat", plain, { cluster: data.id, sandwich: false }, COVARIANCE),
  ...["HC0", "HC1", "HC2", "HC3"].map((type) => of("vcovCL", type, fitted("y ~ x + z"), { cluster: data.id, type }, COVARIANCE)),
  of("coeftest", "plain", plain, undefined, TESTS),
  of("coeftest", "glm", poisson, undefined, TESTS),
  of("coeftest", "robust", { ...plain, v: { fn: "vcovHC", args: [ref("fit"), { type: "HC2" }] } }, { vcov: ref("v") }, TESTS),
  of("coeftest", "matrix", fitted("y ~ x"), { vcov: [[0.04, -0.01], [-0.01, 0.09]], df: 12 }, TESTS),
  of("coeftest", "normal", plain, { df: Infinity }, TESTS),
  of("coefci", "robust", { ...plain, v: { fn: "vcovHC", args: [ref("fit")] } }, { vcov: ref("v"), level: 0.9 }, LIMITS),
  of("coefci", "clustered", { ...poisson, v: { fn: "vcovCL", args: [ref("fit"), { cluster: ref("data$id") }] } }, { vcov: ref("v") }, LIMITS),
  of("coefci", "matrix", fitted("y ~ x"), { vcov: [[0.04, -0.01], [-0.01, 0.09]] }, LIMITS),
  { id: "partialR-three", fn: "partialR", args: [x.map((v, i) => [v, y[i]!, tied[i]!]), 0, 1], ...VECTOR },
  { id: "partialR-four", fn: "partialR", args: [ref("m"), 3, 1], values: { m: x.map((v, i) => [v, y[i]!, tied[i]!, (i * 3) % 7]) }, ...VECTOR },
  { id: "partialR-two", fn: "partialR", args: [x.map((v, i) => [v, y[i]!]), 0, 1], ...VECTOR },
  ...["step", "stepAIC"].flatMap((fn) => [
    single(fn, "plain", fitted("y ~ x + z + g + h"), undefined, SEARCH),
    single(fn, "both", fitted("y ~ x"), { scope: { lower: "~ x", upper: "~ x + g + h" }, direction: "both", k: 3, steps: 2 }, SEARCH),
    single(fn, "forward", fitted("n ~ x", "glm", { family: "poisson" }), { scope: "~ x + z + g", direction: "forward" }, SEARCH),
    single(fn, "scale", fitted("y ~ x + z + g"), { scale: 0.4 }, SEARCH),
  ]),
  single("drop1", "plain", plain, undefined, TERMS),
  single("drop1", "test", plain, { test: "F", k: 3 }, TERMS),
  single("drop1", "glm", poisson, { test: "Chisq" }, TERMS),
  single("drop1", "scope", plain, { scope: "~ g", scale: 0.4, test: "none" }, TERMS),
  single("add1", "plain", fitted("y ~ x"), { scope: "~ x + g + h", test: "F" }, TERMS),
  single("add1", "glm", fitted("n ~ x", "glm", { family: "poisson" }), { scope: "~ x + z + g", test: "LRT", k: 4 }, TERMS),
  single("add1", "scale", fitted("y ~ x"), { scope: "~ x + g", scale: 0.4 }, TERMS),
  of("extractAIC", "lm", plain, undefined, VECTOR),
  of("extractAIC", "options", plain, { k: 3, scale: 0.4 }, VECTOR),
  polr("plain", ["r ~ x + g", ref("ordinal"), { levels: rLevels }]),
  polr("weights", ["r ~ x", ref("ordinal"), { levels: rLevels, weights: "w", method: "probit" }]),
  polr("loglog", ["r ~ x + g", ordinal, { levels: rLevels, method: "loglog" }]),
  polr("cloglog", ["r ~ x + offset(z)", ref("ordinal"), { levels: rLevels, method: "cloglog", start: [0.5, 1, 3], naAction: "omit" }]),
  polr("control", ["r ~ x", ref("ordinal"), { levels: rLevels, maxit: 500, reltol: 1e-14, method: "logistic" }]),
  of("polrSummary", "plain", polrFit, undefined, { frames: { ordinal }, r: "function(x) t(coef(x))", js: (r: { values: number[][] }) => r.values, tolerance: 1e-3 }),
  of("polrConfint", "wald", polrFit, { method: "wald" }, { frames: { ordinal }, r: "function(x) t(x)", js: (r: { values: number[][] }) => r.values, tolerance: 1e-3 }),
  of("polrConfint", "wald-one", polrFit, { method: "wald", level: 0.9, parm: 2 }, { frames: { ordinal }, r: "function(x) t(x)", js: (r: { values: number[][] }) => r.values, tolerance: 1e-3 }),
  of("polrPredict", "class", polrFit, undefined, { frames: { ordinal }, r: "function(x) as.integer(x)", js: (r: { values?: string[] } | string[]) => (Array.isArray(r) ? r : r.values!).map((v) => rLevels.r.indexOf(v) + 1) }),
  of("polrPredict", "probs", polrFit, { type: "probs", newdata: { x: [2, 3.5], g: ["p", "q"] } }, { frames: { ordinal }, r: "function(x) t(x)", js: (r: { values: number[][] }) => r.values, tolerance: 1e-5 }),
];
