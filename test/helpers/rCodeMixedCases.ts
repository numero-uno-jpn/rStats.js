// The cases of rCode for the mixed models (src/rcode/mixed.ts): see rCodeCases.ts.
//
// Written for rStats.js.

import { ref } from "../../src/entries/r-code.js";
import type { Columns, MixedFunction, RCodeCase } from "./rCodeCases.js";

const d: Columns = {
  y: [5.058, 5.517, 6.05, 3.28, 6.122, 7.292, 5.399, 5.98, 4.663, 5.612, 6.218, 5.769, 3.173, 7.976, 4.924, 4.11, 6.504, 3.883, 7.69, 5.092, 6.147, 4.528, 2.697, 5.911, 4.257, 3.836, 4.01, 4.547, 7.344, 5.116, 4.753, 4.717, 7.611, 5.302, 5.83, 9.508, 6.152, 8.435, 5.829, 9.178, 3.646, 7.955, 6.641, 4.239, 7.067, 4.759, 5.327, 6.046, 5.451, 6.521, 4.605, 4.336, 4.275, 4.333, 5.155, 5.662, 7.496, 6.032, 6.662, 7.256, 7.634, 8.497, 6.843, 7.587, 7.176, 6.385, 6.709, 5.907, 7.249, 9.25],
  ym: [5.058, 5.517, 6.05, 3.28, null, 7.292, 5.399, 5.98, 4.663, 5.612, 6.218, 5.769, 3.173, 7.976, 4.924, 4.11, 6.504, 3.883, 7.69, 5.092, 6.147, 4.528, null, 5.911, 4.257, 3.836, 4.01, 4.547, 7.344, 5.116, 4.753, 4.717, 7.611, 5.302, 5.83, 9.508, 6.152, 8.435, 5.829, 9.178, 3.646, 7.955, 6.641, 4.239, 7.067, 4.759, 5.327, null, 5.451, 6.521, 4.605, 4.336, 4.275, 4.333, 5.155, 5.662, 7.496, 6.032, 6.662, 7.256, 7.634, 8.497, 6.843, 7.587, 7.176, 6.385, 6.709, 5.907, 7.249, 9.25],
  x: [1.31, 1.88, 1.53, 1.02, 2.51, 3.02, 0.48, 3.69, 2.32, 2.97, 0.07, 1.41, 2.45, 0.81, 2.08, 2.77, 2.25, 2.95, 1.36, 0.8, 1.26, 0.75, 3.93, 0.73, 0.34, 3.01, 0.27, 1.23, 0.57, 1.44, 2.27, 0.33, 3.75, 2.4, 2.15, 2.52, 0.14, 1.83, 1.78, 3.94, 0.48, 2.06, 0.86, 3.74, 1.88, 3.55, 1.59, 2.61, 0.03, 0.18, 0.49, 1.43, 1.61, 1.19, 0.57, 3.77, 2.72, 0.73, 1.42, 2.35, 0.57, 3.52, 2.1, 3.19, 2.29, 0.52, 2.56, 0.86, 2.93, 3.54],
  x2: [0.13, 0.36, 0.5, 0.35, 0.08, 0.01, 0.56, 0.25, 0.31, 0.09, 0.39, 0.81, 0.62, 0.2, 0.63, 0.37, 0.15, 0.01, 0.88, 0.81, 0.11, 0.75, 0.36, 0.19, 0.98, 0.32, 0.59, 0.39, 0.04, 0.81, 0.92, 0.28, 0.57, 0.04, 0.54, 0.09, 0.98, 0.17, 0.45, 0.34, 0.3, 0.37, 0.04, 0.24, 0.1, 0.04, 0.65, 0.08, 0.03, 0.13, 0.14, 0.66, 0.25, 0.65, 0.83, 0.1, 0.41, 0.32, 0.81, 0.27, 0.62, 0.29, 0.54, 0.26, 0.78, 0.12, 0.54, 0.08, 0.87, 0.63],
  A: ["a", "c", "b", "a", "c", "b", "a", "b", "a", "c", "b", "a", "c", "b", "c", "b", "a", "c", "b", "a", "c", "a", "c", "b", "a", "c", "b", "a", "b", "a", "c", "b", "a", "c", "b", "c", "b", "a", "c", "b", "a", "c", "a", "c", "b", "a", "c", "b", "a", "b", "a", "c", "b", "a", "c", "b", "c", "b", "a", "c", "b", "a", "c", "a", "c", "b", "a", "c", "b", "a"],
  g: ["g10", "g10", "g10", "g10", "g10", "g10", "g10", "g11", "g11", "g11", "g11", "g11", "g11", "g11", "g12", "g12", "g12", "g12", "g12", "g12", "g12", "g13", "g13", "g13", "g13", "g13", "g13", "g13", "g14", "g14", "g14", "g14", "g14", "g14", "g14", "g15", "g15", "g15", "g15", "g15", "g15", "g15", "g16", "g16", "g16", "g16", "g16", "g16", "g16", "g17", "g17", "g17", "g17", "g17", "g17", "g17", "g18", "g18", "g18", "g18", "g18", "g18", "g18", "g19", "g19", "g19", "g19", "g19", "g19", "g19"],
  h: ["h1", "h2", "h3", "h4", "h1", "h2", "h3", "h1", "h2", "h3", "h4", "h1", "h2", "h3", "h1", "h2", "h3", "h4", "h1", "h2", "h3", "h1", "h2", "h3", "h4", "h1", "h2", "h3", "h1", "h2", "h3", "h4", "h1", "h2", "h3", "h1", "h2", "h3", "h4", "h1", "h2", "h3", "h1", "h2", "h3", "h4", "h1", "h2", "h3", "h1", "h2", "h3", "h4", "h1", "h2", "h3", "h1", "h2", "h3", "h4", "h1", "h2", "h3", "h1", "h2", "h3", "h4", "h1", "h2", "h3"],
  z: [0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
  n: [3, 1, 3, 2, 3, 5, 2, 4, 2, 3, 4, 3, 2, 4, 3, 2, 2, 2, 5, 2, 2, 2, 1, 2, 2, 2, 2, 2, 3, 2, 2, 1, 6, 2, 4, 5, 3, 6, 3, 14, 3, 5, 4, 2, 3, 3, 4, 2, 3, 5, 2, 3, 3, 3, 2, 4, 6, 5, 4, 3, 6, 4, 4, 6, 3, 3, 4, 3, 5, 6],
  s: [1.761, 0.747, 0.995, 0.832, 1.468, 1.648, 0.783, 1.57, 0.521, 0.706, 1.03, 0.843, 0.634, 0.932, 1.055, 1.379, 2.005, 0.528, 1.463, 0.686, 0.746, 1.461, 0.396, 0.868, 0.935, 0.892, 0.487, 0.915, 0.915, 2.033, 1.34, 1.512, 2.062, 0.99, 2.605, 2.911, 0.691, 2.786, 3.186, 5.183, 1.298, 2.047, 1.157, 0.782, 2.304, 0.897, 1.1, 1.693, 1.091, 1.575, 0.449, 1.129, 1.127, 1.521, 1.193, 2.417, 1.779, 1.404, 1.787, 2.669, 2.231, 1.967, 1.156, 2.043, 1.547, 1.628, 1.764, 2.066, 3.015, 1.998],
  w: [1, 2, 1, 1, 2, 1, 1, 3, 2, 3, 2, 3, 3, 3, 3, 2, 2, 1, 3, 2, 1, 1, 3, 3, 1, 3, 2, 1, 3, 3, 3, 2, 1, 1, 2, 3, 2, 1, 3, 3, 1, 3, 2, 1, 1, 1, 1, 2, 1, 3, 3, 1, 3, 3, 2, 2, 2, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 3, 3, 1],
  k: [2, 1, 7, 0, 4, 7, 2, 4, 4, 4, 5, 8, 2, 9, 4, 2, 3, 0, 5, 2, 4, 6, 0, 3, 1, 0, 1, 1, 5, 4, 6, 1, 8, 3, 4, 12, 3, 7, 4, 8, 2, 9, 3, 2, 4, 2, 3, 8, 6, 5, 1, 1, 2, 3, 2, 3, 7, 5, 7, 10, 10, 10, 11, 11, 2, 8, 7, 5, 4, 7],
  m: [4, 8, 7, 9, 3, 4, 6, 4, 9, 9, 4, 6, 9, 4, 3, 11, 4, 9, 4, 4, 7, 6, 7, 6, 7, 9, 5, 8, 3, 6, 8, 5, 3, 10, 2, 2, 8, 4, 3, 0, 9, 3, 5, 11, 5, 11, 8, 6, 3, 5, 11, 5, 5, 3, 5, 6, 1, 3, 6, 3, 2, 2, 1, 3, 8, 2, 7, 3, 4, 1],
  total: [6, 9, 14, 9, 7, 11, 8, 8, 13, 13, 9, 14, 11, 13, 7, 13, 7, 9, 9, 6, 11, 12, 7, 9, 8, 9, 6, 9, 8, 10, 14, 6, 11, 13, 6, 14, 11, 11, 7, 8, 11, 12, 8, 13, 9, 13, 11, 14, 9, 10, 12, 6, 7, 6, 7, 9, 8, 8, 13, 13, 12, 12, 12, 14, 10, 10, 14, 8, 8, 8],
};
d.p = d.k!.map((k, i) => (k as number) / (d.total![i] as number));

type Fit = [fn: "lmer" | "glmer", formula: string, options?: Record<string, unknown>];
const fitted = ([fn, formula, options]: Fit): [fn: MixedFunction, ...args: unknown[]] => [fn, formula, ref("d"), ...(options === undefined ? [] : [options])];
/** How far the values agree: lme4 stops short of the optimum, glmer further away */
const tolerance = { lmer: 1e-6, glmer: 1e-4 };

/** A fit */
const fit = (id: string, ...of: Fit): RCodeCase => {
  const [fn, ...args] = fitted(of);
  return { id: `mixed-${id}`, fn, args, frames: { d }, tolerance: tolerance[of[0]] };
};
/** A function of a fit */
const of = (id: string, fn: MixedFunction, model: Fit, ...rest: unknown[]): RCodeCase => ({
  id: `mixed-${id}`, fn, args: [ref("fit"), ...rest], frames: { d }, made: { fit: fitted(model) }, tolerance: tolerance[model[0]],
});
/** A comparison of fits */
const several = (id: string, fn: MixedFunction, models: Fit[], ...rest: unknown[]): RCodeCase => ({
  id: `mixed-${id}`, fn, args: [models.map((_, i) => ref(`fit${i}`)), ...rest], frames: { d },
  made: Object.fromEntries(models.map((m, i) => [`fit${i}`, fitted(m)])), tolerance: tolerance[models[0]![0]],
});

/** The rows of the smaller x, but the first few */
const partly = d.x!.map((x, i) => i > 2 && (x as number) > 0.8 && (x as number) < 3.4);
const RANDOM = "y ~ A + x + (1 | g)";
const levels = { A: ["c", "a", "b"] };
const one: Fit = ["lmer", RANDOM, { levels }];
const slope: Fit = ["lmer", "y ~ A + x + (x | g)", { levels }];
const interaction: Fit = ["lmer", "y ~ A * x + (1 | g)", { levels }];
const crossed: Fit = ["lmer", "y ~ A + x + (1 | g) + (1 | h)", { levels }];
const ml: Fit = ["lmer", RANDOM, { REML: false, levels }];
const poisson: Fit = ["glmer", "n ~ A + x + (1 | g)", { family: "poisson" }];
const binomial: Fit = ["glmer", "cbind(k, m) ~ A + x + (1 | g)", { family: "binomial" }];
const gamma: Fit = ["glmer", "s ~ A + x + (1 | g)", { family: "Gamma", link: "log" }];
/** lme4's settings of the optimiser, which change nothing here */
const OPTIMISER = {
  optimizer: "nloptwrap", restart_edge: true, "boundary.tol": 1e-5, "calc.derivs": true, "use.last.params": false, sparseX: false, "standardize.X": false, autoscale: false,
  "check.conv.nobsmax": 1e4, "check.conv.nparmax": 10, "check.conv.grad": "ignore", "check.conv.hess": "ignore", optCtrl: {},
};
const CHECKS = {
  "check.nobs.vs.rankZ": "ignore", "check.nobs.vs.nlev": "warning", "check.nlev.gtreq.5": "ignore", "check.nlev.gtr.1": "stop", "check.nobs.vs.nRE": "stop",
  "check.rankX": "silent.drop.cols", "check.scaleX": "ignore", "check.formula.LHS": "stop", "check.conv.singular": { action: "ignore", tol: 1e-5 },
};
const newdata = { A: ["a", "b", "c"], x: [1, 2.5, 3], x2: [0.2, 0.4, 0.6], g: ["g10", "g11", "g12"], h: ["h1", "h2", "h3"] };
const L = [[0, 1, 0, 0], [0, 0, 1, 0]];
const DDF = ["Satterthwaite", "Kenward-Roger"] as const;

export const mixedCases = (): RCodeCase[] => [
  fit("lmer", "lmer", RANDOM),
  fit("lmer-slope", ...slope),
  fit("lmer-independent", "lmer", "y ~ x + (x || g)"),
  fit("lmer-crossed", ...crossed),
  fit("lmer-nested", "lmer", "y ~ x + (1 | A/g)"),
  fit("lmer-calls", "lmer", "y ~ log(x + 1) + poly(x2, 2) + offset(x2) + (1 | g)"),
  fit("lmer-ml", ...ml),
  fit("lmer-weights", "lmer", RANDOM, { weights: "w" }),
  fit("lmer-offset", "lmer", RANDOM, { offset: "x2" }),
  fit("lmer-offset-values", "lmer", RANDOM, { offset: d.x2 }),
  fit("lmer-subset", "lmer", RANDOM, { subset: d.x!.map((x) => (x as number) > 0.8) }),
  fit("lmer-subset-rows", "lmer", RANDOM, { subset: d.x!.map((_, i) => i).filter((i) => i % 6 !== 2) }),
  ...["contr.sum", "contr.helmert", "contr.poly"].map((c) => fit(`lmer-${c}`, "lmer", RANDOM, { contrasts: { A: c } })),
  fit("lmer-levels", ...one),
  fit("lmer-start", "lmer", RANDOM, { start: [0.4] }),
  fit("lmer-start-theta", "lmer", RANDOM, { start: { theta: [2] } }),
  ...["omit", "exclude"].map((naAction) => fit(`lmer-${naAction}`, "lmer", "ym ~ A + x + (1 | g)", { naAction })),
  fit("lmer-control", "lmer", RANDOM, { control: { ...OPTIMISER, ...CHECKS, "mod.type": "lmer" } }),
  fit("lmer-control-singular", "lmer", RANDOM, { control: { "check.conv.singular": "warning" } }),
  { ...fit("lmer-inline", "lmer", "y ~ A + x + (1 | g)"), args: ["y ~ A + x + (1 | g)", { y: d.y, A: d.A, x: d.x, g: d.g }] },
  // (the bases are those of all the rows, before the subset)
  ...["poly(x, 2)", "ns(x, 3)", "bs(x, df = 4)", "scale(x)", "scale(x, scale = FALSE)", "log(x + 1)", "poly(log(x + 1), 2)", "A * scale(x)", "I(2 * scale(x))"].map((term, i) =>
    fit(`lmer-subset-basis-${i}`, "lmer", `y ~ ${term} + (1 | g)`, { subset: partly })),
  fit("lmer-subset-basis-rows", "lmer", "y ~ ns(x, 3) + poly(x2, 2) + (1 | g)", { subset: d.x!.map((_, i) => i).filter((i) => i % 5 !== 2), weights: "w" }),
  fit("glmer-subset-basis", "glmer", "n ~ poly(x, 2) + (1 | g)", { family: "poisson", subset: partly }),
  fit("glmer-subset-basis-ns", "glmer", "n ~ ns(x, 3) + (1 | g)", { family: "poisson", subset: partly }),
  of("lmer-subset-basis-predict", "lmerPredict", ["lmer", "y ~ bs(x, df = 4) + (1 | g)", { subset: partly }], { newdata, seFit: true }),
  of("lmer-subset-basis-summary", "lmerSummary", ["lmer", "y ~ poly(x, 2) + (1 | g)", { subset: partly }]),
  several("lmer-subset-basis-compare", "lmerAnova", [["lmer", "y ~ x + (1 | g)", { subset: partly }], ["lmer", "y ~ ns(x, 3) + (1 | g)", { subset: partly }]]),
  of("lmer-subset-basis-ranova", "ranova", ["lmer", "y ~ poly(x, 2) + (1 | g) + (1 | h)", { subset: partly }]),
  fit("glmer-poisson", ...poisson),
  fit("glmer-binomial", ...binomial),
  fit("glmer-zero-one", "glmer", "z ~ x + (1 | g)", { family: "binomial" }),
  fit("glmer-gamma", ...gamma),
  fit("glmer-gamma-inverse", "glmer", "s ~ A + (1 | g)", { family: "Gamma" }),
  fit("glmer-inverse-gaussian", "glmer", "s ~ A + (1 | g)", { family: "inverse.gaussian", link: "log" }),
  fit("glmer-gaussian", "glmer", "s ~ A + x + (1 | g)", { family: "gaussian", link: "log" }),
  ...["probit", "cloglog"].map((link) => fit(`glmer-${link}`, "glmer", "cbind(k, m) ~ A + x + (1 | g)", { family: "binomial", link })),
  fit("glmer-sqrt", "glmer", "n ~ A + (1 | g)", { family: "poisson", link: "sqrt" }),
  fit("glmer-crossed", "glmer", "n ~ x + (1 | g) + (1 | h)", { family: "poisson" }),
  fit("glmer-fast", "glmer", "z ~ x + (1 | g)", { family: "binomial", nAGQ: 0 }),
  fit("glmer-quadrature", "glmer", "z ~ x + (1 | g)", { family: "binomial", nAGQ: 9 }),
  fit("glmer-weights", "glmer", "p ~ A + x + (1 | g)", { family: "binomial", weights: "total" }),
  fit("glmer-offset", "glmer", "n ~ A + x + (1 | g)", { family: "poisson", offset: "x2" }),
  fit("glmer-offset-term", "glmer", "n ~ A + x + offset(x2) + (1 | g)", { family: "poisson" }),
  fit("glmer-start", "glmer", "n ~ x + (1 | g)", { family: "poisson", start: { theta: [0.4], fixef: [1, 0.1] } }),
  fit("glmer-mustart", "glmer", "n ~ x + (1 | g)", { family: "poisson", mustart: d.n!.map((n) => (n as number) + 0.5) }),
  fit("glmer-etastart", "glmer", "n ~ x + (1 | g)", { family: "poisson", etastart: d.n!.map((n) => Math.log((n as number) + 0.5)) }),
  fit("glmer-options", "glmer", "n ~ A + x + (1 | g)", { family: "poisson", subset: d.x!.map((x) => (x as number) > 0.5), contrasts: { A: "contr.sum" }, levels, naAction: "exclude" }),
  fit("glmer-control", "glmer", "n ~ A + x + (1 | g)", { family: "poisson", control: { ...OPTIMISER, ...CHECKS, "mod.type": "glmer", tolPwrss: 1e-7, compDev: true, nAGQ0initStep: true, "check.response.not.const": "stop" } }),
  of("lmer-summary", "lmerSummary", one),
  ...[...DDF, "lme4"].flatMap((ddf) => [of(`lmer-summary-${ddf}`, "lmerSummary", slope, { ddf }), of(`lmer-summary-crossed-${ddf}`, "lmerSummary", crossed, { ddf })]),
  of("glmer-summary", "glmerSummary", poisson),
  of("glmer-summary-binomial", "glmerSummary", binomial),
  of("glmer-summary-gamma", "glmerSummary", gamma),
  of("lmer-anova", "lmerAnova", one),
  ...["I", "II", "III", 1, 2, 3].map((type) => of(`lmer-anova-${type}`, "lmerAnova", interaction, { type })),
  ...DDF.map((ddf) => of(`lmer-anova-${ddf}`, "lmerAnova", slope, { ddf })),
  several("lmer-compare", "lmerAnova", [["lmer", "y ~ x + (1 | g)", { levels }], one, interaction]),
  several("lmer-compare-options", "lmerAnova", [slope, one], { refit: false, names: ["slope", "one"] }),
  of("glmer-anova", "glmerAnova", poisson),
  several("glmer-compare", "glmerAnova", [["glmer", "n ~ x + (1 | g)", { family: "poisson" }], poisson]),
  several("glmer-compare-options", "glmerAnova", [poisson, ["glmer", "n ~ x + (1 | g)", { family: "poisson" }]], { refit: true, names: ["large", "small"] }),
  ...DDF.flatMap((ddf) => [
    of(`lmer-contest-${ddf}`, "lmerContest", one, L, { ddf }),
    of(`lmer-contest-rows-${ddf}`, "lmerContest", one, L, { ddf, joint: false, rhs: 0.5, level: 0.9, confint: true }),
    of(`lmer-means-${ddf}`, "lsMeans", interaction, { ddf }),
    of(`lmer-means-pairwise-${ddf}`, "lsMeans", one, { ddf, pairwise: true, which: "A", level: 0.9 }),
  ]),
  of("lmer-contest-vector", "lmerContest", one, [0, 1, -1, 0]),
  of("lmer-contest-values", "lmerContest", one, L, { rhs: [0.2, 0.6] }),
  of("lmer-contest-no-limits", "lmerContest", one, L, { joint: false, confint: false }),
  of("lmer-means-terms", "lsMeans", one, { which: ["A"] }),
  of("lmer-ranova", "ranova", slope),
  of("lmer-ranova-whole", "ranova", slope, { reduceTerms: false }),
  of("lmer-ranova-crossed", "ranova", crossed),
  of("lmer-step", "lmerStep", ["lmer", "y ~ A * x + x2 + (1 | g) + (1 | h)", { levels }]),
  of("lmer-step-options", "lmerStep", ["lmer", "y ~ A * x + x2 + (1 | g) + (1 | h)", { levels }], { alphaRandom: 0.2, alphaFixed: 0.01, keep: ["x2"], reduceRandom: false, reduceFixed: true }),
  ...([["lmer", "lmerPredict", slope], ["glmer", "glmerPredict", poisson]] as [string, MixedFunction, Fit][]).flatMap(([name, fn, model]) => [
    of(`${name}-predict`, fn, model),
    of(`${name}-predict-response`, fn, model, { type: "response" }),
    of(`${name}-predict-link`, fn, model, { type: "link", reForm: null }),
    of(`${name}-predict-fixed`, fn, model, { reForm: "~0" }),
    of(`${name}-predict-false`, fn, model, { reForm: false }),
    of(`${name}-predict-term`, fn, model, { reForm: "~(1 | g)" }),
    of(`${name}-predict-new`, fn, model, { newdata }),
    of(`${name}-predict-new-fixed`, fn, model, { newdata, reForm: "~0", seFit: true }),
    of(`${name}-predict-new-level`, fn, model, { newdata: { ...newdata, g: ["g10", "new", "g12"] }, allowNewLevels: true }),
    of(`${name}-predict-random`, fn, model, { randomOnly: true }),
    of(`${name}-predict-error`, fn, model, { seFit: true }),
  ]),
  of("glmer-predict-offset-term", "glmerPredict", ["glmer", "n ~ A + x + offset(x2) + (1 | g)", { family: "poisson" }], { newdata, type: "response" }),
  of("lmer-predict-exclude", "lmerPredict", ["lmer", "ym ~ A + x + (1 | g)", { naAction: "exclude" }]),
  ...([["lmer", "confintLmer", one], ["glmer", "confintGlmer", poisson]] as [string, MixedFunction, Fit][]).flatMap(([name, fn, model]) => [
    of(`${name}-confint`, fn, model, { method: "Wald" }),
    of(`${name}-confint-options`, fn, model, { method: "Wald", level: 0.9, parm: "beta_", signames: false }),
    of(`${name}-confint-positions`, fn, model, { method: "Wald", parm: [3, 5] }),
    of(`${name}-confint-name`, fn, model, { method: "Wald", parm: "x" }),
    ...["perc", "basic", "norm"].map((bootType) => of(`${name}-confint-${bootType}`, fn, model, { method: "boot", nsim: 40, seed: 5, bootType })),
  ]),
];
