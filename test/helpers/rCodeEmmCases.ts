// The cases of rCode for the estimated marginal means (src/rcode/emmeans.ts): see rCodeCases.ts.
//
// Written for rStats.js.

import { ref } from "../../src/entries/r-code.js";
import type { Columns, EmmFunction, RCodeCase } from "./rCodeCases.js";

const d: Columns = {
  y: [4.89, 5.51, 5.49, 4.67, 6.2, 7.38, 5.88, 6.06, 7.76, 5.66, 4.63, 5.41, 5.2, 6.1, 5.48, 7.55, 6.36, 6.02, 4.95, 4.23, 6.79, 4.66, 5.61, 7.63, 7.24, 7.6, 6.16, 7.27, 5.15, 6.12, 5.5, 6.36, 5.25, 4.38, 6.29, 6.33],
  y2: [4.29, 1.87, 2.61, 3.22, 2.08, 0.48, 1.19, 2.14, 0.19, 0.37, 3.55, 2.51, 2.97, 1.38, 3.22, 1.24, 1.17, 2.4, 0.84, 3.37, 1.63, 2.68, 3.13, 1.25, 0.11, 0.97, 1.72, 0.85, 1.92, 2.09, 2.2, 1.56, 3.75, 3.47, 1.55, 1.87],
  z: [0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1],
  k: [1, 3, 3, 2, 4, 3, 3, 2, 6, 5, 3, 2, 2, 1, 3, 5, 5, 3, 1, 2, 4, 2, 4, 5, 3, 4, 4, 5, 3, 5, 0, 3, 1, 0, 5, 2],
  o: ["o1", "o3", "o1", "o1", "o1", "o3", "o3", "o2", "o3", "o3", "o1", "o1", "o1", "o1", "o1", "o3", "o2", "o2", "o2", "o1", "o2", "o2", "o1", "o2", "o3", "o3", "o2", "o3", "o2", "o3", "o1", "o3", "o2", "o2", "o3", "o2"],
  A: ["a1", "a2", "a3", "a1", "a2", "a3", "a2", "a1", "a3", "a3", "a2", "a1", "a1", "a3", "a3", "a3", "a3", "a3", "a3", "a1", "a3", "a1", "a1", "a3", "a3", "a3", "a2", "a3", "a3", "a3", "a1", "a2", "a1", "a1", "a2", "a2"],
  B: ["b1", "b2", "b1", "b2", "b1", "b2", "b2", "b2", "b2", "b2", "b1", "b2", "b2", "b1", "b1", "b2", "b2", "b2", "b1", "b2", "b2", "b2", "b2", "b2", "b2", "b2", "b2", "b2", "b1", "b1", "b2", "b2", "b2", "b1", "b2", "b1"],
  x: [2.62, 3.37, 2.28, 2.34, 3.86, 3.58, 3.27, 3.94, 4.4, 4.92, 3.01, 3.54, 2.28, 2.4, 2.01, 3.58, 2.48, 2.35, 3.51, 2.1, 2.79, 3.04, 3.78, 3.38, 3.65, 3.72, 4.24, 3.84, 3.36, 4.26, 4.03, 3.6, 2.63, 2.44, 3.37, 3.34],
  w: [0, 7.9, 9.6, 2.8, 3.2, 5.1, 1.5, 7.3, 1.2, 7.3, 9.1, 2.9, 1.4, 7.4, 6.9, 7.5, 6.3, 8.4, 0.4, 3.3, 2.5, 4.5, 9.3, 8.4, 0.5, 1.7, 8.6, 8.4, 7.4, 6.4, 2.6, 4, 0.8, 0.7, 1.1, 0],
  g: ["g1", "g2", "g3", "g4", "g5", "g6", "g1", "g2", "g3", "g4", "g5", "g6", "g1", "g2", "g3", "g4", "g5", "g6", "g1", "g2", "g3", "g4", "g5", "g6", "g1", "g2", "g3", "g4", "g5", "g6", "g1", "g2", "g3", "g4", "g5", "g6"],
};
/** Every drug has one route: drug is nested in route */
const nested: Columns = {
  resp: [34, 35, 34, 44, 43, 36, 33, 36, 32, 26, 25, 25, 24, 24],
  route: ["injection", "injection", "injection", "injection", "injection", "oral", "oral", "oral", "oral", "oral", "oral", "oral", "oral", "oral"],
  drug: ["Bo", "Bo", "Bo", "Ch", "Ch", "An", "An", "An", "An", "He", "He", "Mo", "Mo", "Mo"],
};

type Model = NonNullable<RCodeCase["models"]>[string] & { frame?: Columns };
const MODELS = {
  lm: { r: "lm(y ~ A * B + x + w, d)", js: ["lm", "y ~ A * B + x + w", ref("d")] },
  add: { r: "lm(y ~ A + B + x, d)", js: ["lm", "y ~ A + B + x", ref("d")] },
  slope: { r: "lm(y ~ A * x + B, d)", js: ["lm", "y ~ A * x + B", ref("d")] },
  curve: { r: "lm(y ~ A + x + I(x^2), d)", js: ["lm", "y ~ A + x + I(x^2)", ref("d")] },
  both: { r: "lm(y ~ A + x + w + I(w * x), d)", js: ["lm", "y ~ A + x + w + I(w * x)", ref("d")] },
  log: { r: "lm(log(y) ~ A + B + x, d)", js: ["lm", "log(y) ~ A + B + x", ref("d")] },
  binomial: { r: "glm(z ~ A + B + x, binomial, d)", js: ["glm", "z ~ A + B + x", ref("d"), { family: "binomial" }] },
  poisson: { r: "glm(k ~ A * B + x, poisson, d)", js: ["glm", "k ~ A * B + x", ref("d"), { family: "poisson" }] },
  lmer: { r: "lme4::lmer(y ~ A * B + x + (1 | g), d)", js: ["lmer", "y ~ A * B + x + (1 | g)", ref("d")] },
  clm: { r: "ordinal::clm(o ~ A + B + x, data = transform(d, o = factor(o)))", js: ["clm", "o ~ A + B + x", ref("d")] },
  scale: { r: "ordinal::clm(o ~ x, scale = ~ B, data = transform(d, o = factor(o)))", js: ["clm", "o ~ x", ref("d"), { scale: "~ B" }] },
  manova: { r: "lm(cbind(y, y2) ~ A + x, d)", js: ["manova", "cbind(y, y2) ~ A + x", ref("d")] },
  nested: { r: "lm(resp ~ route + drug, d)", js: ["lm", "resp ~ route + drug", ref("d")], frame: nested },
} satisfies Record<string, Model>;
type Of = keyof typeof MODELS;

/** How far R's own iterations let the values agree */
const toleranceOf = (model: Of): { tolerance?: number } => (model === "lmer" ? { tolerance: 1e-5 } : model === "clm" || model === "scale" ? { tolerance: 1e-5 } : {});
/** (R differentiates the back-transformation numerically for the bias adjustment: D1044) */
const base = (model: Of, rest: unknown[]): Pick<RCodeCase, "frames" | "models" | "tolerance"> => {
  const { frame = d, ...fit } = MODELS[model] as Model;
  return { frames: { d: frame }, models: { fit }, ...toleranceOf(model), ...(JSON.stringify(rest).includes("biasAdjust") ? { tolerance: 1e-7 } : {}) };
};
/** A function of the fit */
const fit = (id: string, fn: EmmFunction, model: Of, ...rest: unknown[]): RCodeCase => ({ id: `emm-${id}`, fn, args: [ref("fit"), ...rest], ...base(model, rest) });
/** A function of the marginal means */
const means = (id: string, fn: EmmFunction, model: Of, specs: unknown, ...rest: unknown[]): RCodeCase => ({
  id: `emm-${id}`, fn, args: [ref("emm"), ...rest], ...base(model, rest), made: { emm: ["emmeans", ref("fit"), specs] },
});
/** A function of their pairwise differences */
const differences = (id: string, fn: EmmFunction, model: Of, specs: unknown, ...rest: unknown[]): RCodeCase => ({
  id: `emm-${id}`, fn, args: [ref("con"), ...rest], ...base(model, rest), made: { emm: ["emmeans", ref("fit"), specs], con: ["pairs", ref("emm")] },
});

const AB = "~ A * B";
const GIVEN: [name: string, model: Of, specs: unknown, options: Record<string, unknown>][] = [
  ["by", "lm", "A", { by: "B" }], ["at", "lm", ["A", "x"], { at: { x: [2, 3.5], B: ["b1"] } }],
  ["reduce", "lm", "A", { covReduce: "median" }], ["reduce-each", "lm", ["A", "w"], { covReduce: { w: "range", x: "median" } }],
  ["reduce-formula", "add", "A", { covReduce: { x: "x ~ B" } }], ["keep", "slope", ["A", "x"], { covKeep: ["x"], at: { x: [2, 4] } }], ["keep-count", "lm", "A", { covKeep: 3 }],
  ["nuisance", "add", "A", { nuisance: ["B"], wtNuis: "proportional" }], ["offset", "poisson", "A", { offset: 0.5 }], ["df", "lm", "A", { df: 12 }],
  ["df-infinite", "lm", "A", { df: Infinity }], ["response", "poisson", "A", { type: "response" }], ["bias", "log", "A", { type: "response", biasAdjust: true, sigma: 0.7 }],
  ["weights-given", "lm", "A", { weights: [1, 3] }], ["adjust", "lm", "A", { adjust: "bonferroni" }], ["no-nesting", "lm", "A", { nesting: null }],
  ["nesting", "nested", "drug", { nesting: "drug %in% route" }], ["nesting-list", "nested", "drug", { nesting: { drug: "route" } }], ["nesting-found", "nested", "route", {}],
  ["counterfactuals", "binomial", "A", { counterfactuals: "A" }], ["components", "manova", ["A", "part"], { multName: "part" }],
  ["components-levels", "manova", ["A", "time"], { multLevs: { time: ["t1", "t2"] } }], ["rescale", "clm", "A", { rescale: [1, 2] }],
  ...(["equal", "proportional", "outer", "cells", "flat"].map((weights) => [`weights-${weights}`, "poisson", "A", { weights }]) as [string, Of, unknown, Record<string, unknown>][]),
  ...(["kenward-roger", "satterthwaite", "asymptotic"].map((lmerDf) => [lmerDf, "lmer", "A", { lmerDf }]) as [string, Of, unknown, Record<string, unknown>][]),
  ...(["response", "log", "logit", "probit", "cloglog", "sqrt", "identity"].map((regrid) => [`regrid-${regrid}`, "binomial", "A", { regrid }]) as [string, Of, unknown, Record<string, unknown>][]),
  ...(["latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class"].map((mode) => [`mode-${mode}`, "clm", /cum|exc|linear/.test(mode) ? ["A", "cut"] : mode === "prob" ? ["A", "o"] : "A", { mode }]) as [string, Of, unknown, Record<string, unknown>][]),
  ["mode-scale", "scale", "B", { mode: "scale" }],
];
const METHODS = ["pairwise", "revpairwise", "consec", "poly", "eff", "del.eff", "mean_chg", "identity"];
const CONTROL = ["trt.vs.ctrl", "trt.vs.ctrl1", "trt.vs.ctrlk", "dunnett"];
const GRID_ONLY: [name: string, model: Of, options: Record<string, unknown>][] = [
  ["at", "lm", { at: { x: [2, 3.5] } }], ["reduce", "lm", { covReduce: "range" }], ["reduce-formula", "slope", { covReduce: { x: "x ~ B" } }], ["reduce-formula-nuisance", "add", { covReduce: { x: "x ~ B" }, nuisance: ["B"] }], ["keep", "slope", { covKeep: 2 }], ["nuisance", "add", { nuisance: ["B"], wtNuis: "equal" }],
  ["offset", "poisson", { offset: 0.5 }], ["satterthwaite", "lmer", { lmerDf: "satterthwaite" }], ["df", "lm", { df: 12 }], ["type", "binomial", { type: "response" }], ["regrid", "poisson", { regrid: "response" }],
  ["components", "manova", { multName: "part" }], ["mode", "clm", { mode: "mean.class" }], ["rescale", "clm", { rescale: [1, 2] }], ["nesting", "nested", { nesting: "drug %in% route" }],
  ["bias", "log", { type: "response", sigma: 0.7, biasAdjust: true }], ["levels", "manova", { multLevs: { time: ["t1", "t2"] } }], ["counterfactuals", "binomial", { counterfactuals: "A" }],
];
const TRENDS: [name: string, model: Of, options: Record<string, unknown>][] = [
  ["step", "slope", { deltaVar: 0.01 }], ["degree", "curve", { maxDegree: 2 }], ["by", "slope", { by: "B" }], ["weights", "slope", { weights: "proportional" }], ["adjust", "slope", { adjust: "sidak" }],
  ["at", "curve", { at: { x: [2, 4] } }], ["reduce", "curve", { covReduce: "median" }], ["reduce-formula", "curve", { covReduce: { x: "x ~ A" } }], ["reduce-formula-log", "slope", { var: "log(x)", covReduce: { x: "x ~ B" } }], ["reduce-formula-other", "both", { covReduce: { w: "w ~ x" } }], ["reduce-formula-degree", "curve", { covReduce: { x: "x ~ A" }, maxDegree: 2 }], ["keep", "slope", { covKeep: 2 }], ["nuisance", "slope", { nuisance: ["B"], wtNuis: "proportional" }],
  ["asymptotic", "lmer", { lmerDf: "asymptotic" }], ["df", "slope", { df: 12 }], ["type", "binomial", { type: "link" }], ["regrid", "binomial", { regrid: "response" }], ["components", "manova", { multName: "part" }],
  ["mode", "clm", { mode: "mean.class" }], ["rescale", "clm", { rescale: [1, 2] }], ["nesting", "slope", { nesting: null }], ["bias", "log", { sigma: 0.7, biasAdjust: true }],
  ["levels", "manova", { multLevs: { time: ["t1", "t2"] } }],
];
const JOINT: [name: string, model: Of, options: Record<string, unknown>][] = [
  ["by", "lm", { by: "B" }], ["showconf", "lm", { showconf: false }], ["at", "lm", { at: { x: [2, 4] } }], ["reduce", "slope", { covReduce: "range" }], ["reduce-formula", "add", { covReduce: { x: "x ~ B" } }], ["keep", "slope", { covKeep: 2 }],
  ["nuisance", "slope", { nuisance: ["B"], wtNuis: "proportional" }], ["offset", "poisson", { offset: 0.5 }], ["satterthwaite", "lmer", { lmerDf: "satterthwaite" }], ["df", "lm", { df: 12 }], ["type", "binomial", { type: "response" }],
  ["components", "manova", { multName: "part" }], ["mode", "clm", { mode: "latent" }], ["rescale", "clm", { rescale: [1, 2] }], ["bias", "log", { sigma: 0.7, biasAdjust: true }],
  ["levels", "manova", { multLevs: { time: ["t1", "t2"] } }],
];
/** Options of the three summaries, on differences */
const SUMMARIES: [name: string, options: Record<string, unknown>][] = [
  ["level", { level: 0.9 }], ["sidak", { adjust: "sidak" }], ["scheffe", { adjust: "scheffe" }], ["holm", { adjust: "holm" }], ["null", { null: 0.5 }], ["left", { side: "<" }], ["right", { side: 1 }],
  ["equivalence", { delta: 0.4, side: "equivalence" }], ["noninferiority", { delta: 0.4, side: "noninferiority" }], ["df", { df: 9 }], ["type", { type: "link" }],
];

export const emmCases = (): RCodeCase[] => [
  ...(["lm", "add", "slope", "log", "binomial", "poisson", "lmer", "clm", "manova"] as const).map((model) => fit(`means-${model}`, "emmeans", model, "A")),
  ...["~ A | B", AB, "~ 1", "pairwise ~ A", "pairwise ~ A | B", "consec ~ A"].map((specs, i) => fit(`specs-${i}`, "emmeans", "lm", specs)),
  fit("specs-array", "emmeans", "lm", ["A", "B"]),
  fit("specs-adjust", "emmeans", "lm", "trt.vs.ctrl ~ A", { adjust: "holm" }),
  ...GIVEN.map(([name, model, specs, options]) => fit(`means-${name}`, "emmeans", model, specs, options)),
  ...(["lm", "binomial", "lmer"] as const).map((model) => fit(`grid-${model}`, "refGrid", model)),
  ...GRID_ONLY.map(([name, model, options]) => fit(`grid-${name}`, "refGrid", model, options)),
  means("contrast", "contrast", "lm", "A"),
  ...METHODS.map((method) => means(`contrast-${method}`, "contrast", "lm", "A", method)),
  ...CONTROL.map((method) => means(`contrast-${method}`, "contrast", "lm", "A", method, { adjust: "sidak" })),
  means("contrast-given", "contrast", "lm", "A", { p: [1, -1, 0], "q r": [0.5, 0.5, -1] }, { adjust: "bonferroni" }),
  means("contrast-ref", "contrast", "lm", "A", "trt.vs.ctrl", { ref: 2, adjust: "none" }),
  means("contrast-ref-name", "contrast", "lm", "A", "trt.vs.ctrl", { ref: "a2", reverse: true, adjust: "none" }),
  means("contrast-pairwise-reverse", "contrast", "lm", "A", "pairwise", { reverse: true }),
  means("contrast-by", "contrast", "lm", AB, "eff", { by: "B" }),
  means("contrast-by-null", "contrast", "lm", "~ A | B", "eff", { by: null }),
  means("contrast-exclude", "contrast", "lm", "A", "eff", { exclude: "a2" }),
  means("contrast-include", "contrast", "lm", "A", "pairwise", { include: [1, 3] }),
  means("contrast-simple", "contrast", "lm", AB, "eff", { simple: "A" }),
  means("contrast-combine", "contrast", "lm", AB, "consec", { simple: "each", combine: true }),
  means("contrast-interaction", "contrast", "lm", AB, undefined, { interaction: "pairwise" }),
  means("contrast-interactions", "contrast", "lm", AB, "eff", { interaction: ["poly", "consec"], adjust: "holm" }),
  ...(["lm", "binomial", "poisson", "lmer", "clm"] as const).map((model) => means(`pairs-${model}`, "pairs", model, "A")),
  ...["tukey", "scheffe", "sidak", "bonferroni", "mvt", "none", "holm", "hochberg", "hommel", "BH", "BY", "fdr"].map((adjust) => means(`pairs-${adjust}`, "pairs", "lm", "A", { adjust })),
  means("pairs-reverse", "pairs", "lm", "A", { reverse: true }),
  means("pairs-by", "pairs", "lm", AB, { by: "B" }),
  means("pairs-by-null", "pairs", "lm", "~ A | B", { by: null }),
  means("pairs-ref", "pairs", "lm", "A", { ref: 2 }),
  means("pairs-exclude", "pairs", "lm", "A", { exclude: ["a2"] }),
  means("pairs-include", "pairs", "lm", "A", { include: ["a1", "a3"] }),
  means("pairs-simple", "pairs", "lm", AB, { simple: "B" }),
  means("pairs-simple-each", "pairs", "lm", AB, { simple: "each" }),
  means("pairs-simple-list", "pairs", "lm", AB, { simple: [["A", "B"], ["A"]] }),
  means("pairs-combine-tukey", "pairs", "lm", AB, { simple: "each", combine: true, adjust: "tukey" }),
  means("pairs-combine-one", "pairs", "lm", "A", { simple: "each", combine: true }),
  means("pairs-combine-one-tukey", "pairs", "lm", "A", { simple: [["A"]], combine: true, adjust: "tukey" }),
  means("pairs-combine", "pairs", "lm", AB, { simple: "each", combine: true, adjust: "holm" }),
  ...(["emmSummary", "emmConfint", "emmTest"] as const).flatMap((fn) => [
    means(`${fn}-means`, fn, "lm", "A"),
    differences(`${fn}-differences`, fn, "binomial", "A"),
    ...SUMMARIES.map(([name, options]) => differences(`${fn}-${name}`, fn, "lm", "A", options)),
    means(`${fn}-response`, fn, "binomial", "A", { type: "response" }),
    means(`${fn}-bias`, fn, "binomial", "A", { type: "response", biasAdjust: true, sigma: 0.8 }),
    differences(`${fn}-by`, fn, "lm", "~ A | B", { by: null, adjust: "bonferroni" }),
    differences(`${fn}-cross`, fn, "lm", "~ A | B", { crossAdjust: "bonferroni", adjust: "none" }),
  ]),
  differences("infer", "emmSummary", "lm", "A", { infer: true }),
  differences("infer-two", "emmSummary", "lm", "A", { infer: [true, false] }),
  means("infer-nulls", "emmSummary", "lm", "A", { infer: true, null: [5, 5.5, 6] }),
  ...(["lm", "binomial", "lmer"] as const).map((model) => differences(`joint-${model}`, "emmTest", model, "A", { joint: true })),
  differences("joint-by", "emmTest", "lm", "~ A | B", { joint: true }),
  means("joint-by-option", "emmTest", "lm", AB, { joint: true, by: "B" }),
  means("joint-null", "emmTest", "lm", "A", { joint: true, null: 5 }),
  ...(["slope", "binomial", "poisson", "lmer"] as const).map((model) => fit(`trends-${model}`, "emtrends", model, "A", { var: "x" })),
  fit("trends-log", "emtrends", "slope", "A", { var: "log(x)" }),
  fit("trends-pairwise", "emtrends", "slope", "pairwise ~ A", { var: "x" }),
  ...TRENDS.map(([name, model, options]) => fit(`trends-${name}`, "emtrends", model, name === "at" ? ["A", "x"] : "A", { var: "x", ...options })),
  ...(["lm", "add", "slope", "binomial", "poisson", "lmer", "clm"] as const).map((model) => fit(`terms-${model}`, "jointTests", model)),
  ...JOINT.map(([name, model, options]) => fit(`terms-${name}`, "jointTests", model, options)),
  means("regrid", "regrid", "binomial", "A"),
  ...["response", "log", "logit", "probit", "cloglog", "sqrt", "identity"].map((transform) => means(`regrid-${transform}`, "regrid", "binomial", "A", { transform })),
  means("regrid-bias", "regrid", "log", "A", { biasAdjust: true, sigma: 0.7 }),
];
