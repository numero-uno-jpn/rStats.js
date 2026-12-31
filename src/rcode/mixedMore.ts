// The R code of the other mixed models (rCode): ordinal ones (clmm), Cox models with random effects (coxme),
// simulations and bootstraps of lme4 fits, Kenward and Roger's covariance.
//
// Written for rStats.js (no ported code) from the help pages of ordinal (clmm), coxme, lme4 (simulate.merMod, bootMer)
// and pbkrtest (vcovAdj).

import { formulaOption, modelFrameCode, newDataCode } from "./frame.js";
import { CONTRASTS } from "./glm.js";
import { callOf, contrastsOption, isObject, naActionOption, optionsOf, rowValuesCode } from "./options.js";
import { flag, kindCode, none, num, oneOf, simple, type Argument } from "./simple.js";
import { isRef, isVector, rArg, rCall, rScalar } from "./text.js";
import type { Draft, RCodeFunction } from "./types.js";

type Entry = RCodeFunction & { arity: number };
type Options = Record<string, unknown>;
type Written = Readonly<Record<string, Argument>>;

function written(table: Written, options: Options, draft: Draft, prefix = ""): (string | undefined)[] {
  return Object.entries(table).filter(([key]) => options[key] !== undefined).map(([key, a]) => {
    const text = options[key] === null ? "NULL" : kindCode(options[key], a.kind, key, draft, `${prefix}${key}`);
    return text === undefined ? undefined : rArg(a.name!, a.code === undefined ? text : a.code(text, options[key]));
  });
}
const ofFit = (r: string, pack: string, notes: { message: string; difference?: string }[] = []): Entry => simple({ r, args: ["fit"], data: [0], packages: [pack], setup: [`library(${pack})`], notes });
const FAR = { message: "a covariate far from 0 (a calendar year) with its square, products or a random slope can stop R's search early: centre it.", difference: "D1640" };

const clmm: Entry = {
  arity: 3,
  options: Object.fromEntries(["link", "threshold", "weights", "nAGQ", "start", "contrasts", "levels", "naAction"].map((k) => [k, "written" as const])),
  write([formula, data, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    const { link, weights, nAGQ, start, contrasts, levels, naAction } = options;
    const frame = modelFrameCode(formula, data, { levels, columns: typeof weights === "string" ? [weights] : [], factorResponse: true, bars: true }, draft);
    const terms = typeof formula === "string" ? (formula.match(/\|/g) ?? []).length : 0;
    if ((link === "loglog" || link === "cloglog") && terms === 1) return draft.refuse("different-in-r", "for one random term R's clmm fits \"cloglog\" where \"loglog\" is asked for, and the other way round.", { option: "link", difference: "D1096" });
    if (start !== undefined && terms > 1) return draft.refuse("different-in-r", "with two random terms R's clmm refuses a start.", { option: "start", difference: "D1098" });
    if (typeof nAGQ === "number" && Math.abs(Math.round(nAGQ)) >= 99) return draft.refuse("different-in-r", "R's clmm stops with so many quadrature points.", { option: "nAGQ", difference: "D1478" });
    draft.packages.add("ordinal");
    if (link === "cauchit" && !(typeof nAGQ === "number" && Math.abs(nAGQ) > 1)) draft.note("different-in-r", "R's search can end on a peak that only the Laplace approximation has, where rStats.js fits in another way and warns.", { option: "link", difference: "D1720" });
    draft.note("different-in-r", FAR.message, { difference: FAR.difference });
    draft.note("different-in-r", "on separated data both are only where the iterations stopped, and R gives no covariance.", { difference: "D1001" });
    return frame && callOf("ordinal::clmm", [
      frame.formula, rArg("data", frame.data), weights === undefined ? "" : rArg("weights", rowValuesCode(weights)),
      ...written({ link: oneOf("link", "logit", "probit", "cloglog", "loglog", "cauchit"), threshold: oneOf("threshold", "flexible", "symmetric", "symmetric2", "equidistant"), nAGQ: num("nAGQ"), start: { kind: "sample", name: "start" } }, options, draft),
      contrastsOption(contrasts, new Set([...CONTRASTS, "contr.poly"]), draft), naActionOption(naAction, draft), "Hess = TRUE", "control = ordinal::clmm.control(gradTol = 1e-10, rel.tol = 1e-15, eval.max = 5000, iter.max = 5000)",
    ]);
  },
};

/** vfixed or vinit: a list with an entry per random term */
function variancesCode(v: unknown, option: string, draft: Draft): string | undefined {
  if (isRef(v)) return v.text;
  if (!isVector(v)) return draft.refuse("value", `'${option}' must be an array with an entry per random term`, { option });
  const entries = Array.from(v as ArrayLike<unknown>);
  if (entries.some((e) => e === null)) return draft.refuse("option", "a term to estimate beside fixed ones is given by the names of the list in R: write it as an R expression", { option });
  if (entries.some(isVector)) return draft.refuse("option", "the matrix of a correlated term must be written in R: list(matrix(...))", { option });
  return rCall("list", entries.map((e) => rScalar(e)));
}

const coxme: Entry = {
  arity: 3,
  options: Object.fromEntries(["ties", "weights", "contrasts", "levels", "vfixed", "vinit", "sparse", "control", "control.iterMax", "naAction"].map((k) => [k, k === "contrasts" ? "refused" as const : "written" as const])),
  write([formula, data, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    const { weights, contrasts, levels, vfixed, vinit, sparse, control, naAction } = options;
    if (contrasts !== undefined) return draft.refuse("option", "coxme has no argument for contrasts: set them on the factor in R, contrasts(data$g) <- contr.sum(3)", { option: "contrasts" });
    if (control !== undefined && !isObject(control)) return draft.refuse("value", "'control' must be an object", { option: "control" });
    const frame = modelFrameCode(formula, data, { levels, columns: typeof weights === "string" ? [weights] : [], allowed: ["Surv", "strata"], survival: true, bars: true }, draft);
    draft.packages.add("coxme").add("survival");
    draft.setup.push("library(survival)", "library(coxme)");
    draft.note("different-in-r", "where the largest likelihood is at a variance of 0, R stops at a small positive one.", { difference: "D0865" });
    draft.note("different-in-r", "with 50 or more groups R's iterations stop a little before the maximum.", { difference: "D1404" });
    const settings = written({ iterMax: num("iter.max") }, control ?? {}, draft, "control.");
    const variances = (["vfixed", "vinit"] as const).map((key) => (options[key] === undefined ? "" : ((c) => c && rArg(key, c))(variancesCode(key === "vfixed" ? vfixed : vinit, key, draft))));
    return frame && callOf("coxme", [
      frame.formula, rArg("data", frame.data), weights === undefined ? "" : rArg("weights", rowValuesCode(weights)), ...written({ ties: oneOf("ties", "efron", "breslow") }, options, draft), ...variances,
      sparse === undefined ? "" : rArg("sparse", sparse === false ? "c(1e6, 0.02)" : kindCode(sparse, "sample", "sparse", draft, "sparse") ?? ""),
      naActionOption(naAction, draft), settings.length === 0 ? "" : settings.includes(undefined) ? undefined : rArg("control", rCall("coxme.control", settings)),
      'optpar = list(method = "BFGS", control = list(reltol = 1e-14))',
    ]);
  },
};

/** re.form: null, "NA", "~0" or a formula */
function reFormCode(v: unknown, draft: Draft): string | undefined {
  if (v === null) return "re.form = NULL";
  if (isRef(v)) return rArg("re.form", v.text);
  if (v === "NA" || v === "~0") return `re.form = ${v}`;
  if (typeof v !== "string" || !/^\s*~[\p{L}\p{N}\s_.()|+:/*01-]+$/u.test(v)) return draft.refuse("value", "'reForm' must be null, \"NA\", \"~0\" or a formula", { option: "reForm" });
  draft.note("different-in-r", "for a fit with two random terms of which the first is kept, lme4 draws the second one with the variance of the first.", { option: "reForm", difference: "D1105" });
  const formula = formulaOption(v, "reForm", true, draft);
  return formula && rArg("re.form", formula);
}
const DRAWS: Written = { nsim: num("nsim"), seed: num("seed"), useU: { kind: "scalar", name: "use.u", code: (c, v) => (typeof v === "number" ? (v === 0 ? "FALSE" : "TRUE") : c) } };
const WEIGHTED = "for a fit with weights lme4 draws every residual with the same variance.";
const randomNote = (seed: unknown, draft: Draft): void => {
  draft.note("level-order", "the random effects are drawn for the levels of the grouping factors in turn: where these hold strings, R sorts them by its locale, rStats.js by code point, and the draws can go to other groups. Make them factors with levels in the order of rStats.js for the same values.", { difference: "D0450" });
  if (seed === undefined || seed === null) draft.note("random", "The values are drawn at random: set.seed() before the call and setSeed() of rStats.js with the same number give the same ones.");
};

const simulate = (generalised: boolean): Entry => ({
  arity: 2,
  options: Object.fromEntries(["nsim", "seed", "useU", "reForm", "newdata", "newparams", "newparams.theta", "newparams.beta", "newparams.sigma", "allowNewLevels"].map((k) => [k, "written" as const])),
  nullable: ["seed", "reForm"],
  write([fit, given], draft) {
    const options = optionsOf(given, draft);
    const name = kindCode(fit, "fit", "fit", draft);
    if (options === undefined || name === undefined) return undefined;
    const { seed, reForm, newdata, newparams } = options;
    if (newparams !== undefined && !isObject(newparams)) return draft.refuse("value", "'newparams' must be an object", { option: "newparams" });
    draft.packages.add("lme4");
    draft.setup.push("library(lme4)");
    randomNote(seed, draft);
    draft.note("different-in-r", WEIGHTED, { difference: "D1568" });
    if (generalised && newdata !== undefined) draft.note("different-in-r", "for a response cbind(a, b) lme4 takes the numbers of trials from the fit, not from the new data.", { option: "newdata", difference: "D1053" });
    const parameters = newparams === undefined ? [] : written({ theta: { kind: "numbers", name: "theta" }, beta: { kind: "numbers", name: "beta" }, sigma: num("sigma") }, newparams, draft, "newparams.");
    return callOf("simulate", [
      name, ...written(DRAWS, options, draft), reForm === undefined ? "" : reFormCode(reForm, draft), newdata === undefined ? "" : ((c) => c && rArg("newdata", c))(newDataCode(newdata, draft)),
      parameters.length === 0 ? "" : parameters.includes(undefined) ? undefined : rArg("newparams", rCall("list", parameters)), ...written({ allowNewLevels: flag("allow.new.levels") }, options, draft),
    ]);
  },
});

const bootMer: Entry = {
  arity: 3,
  optionsAt: () => 2,
  data: [0, 1],
  options: Object.fromEntries(["nsim", "seed", "useU", "reForm", "type"].map((k) => [k, "written" as const])),
  nullable: ["seed", "reForm"],
  write([fit, statistic, given], draft) {
    const options = optionsOf(given, draft);
    const name = kindCode(fit, "fit", "fit", draft);
    if (options === undefined || name === undefined) return undefined;
    const { seed, reForm } = options;
    draft.packages.add("lme4");
    randomNote(seed, draft);
    draft.note("different-in-r", WEIGHTED, { difference: "D1573" });
    return callOf("lme4::bootMer", [name, kindCode(statistic, "function", "statistic", draft), ...written({ ...DRAWS, type: oneOf("type", "parametric", "semiparametric") }, options, draft), reForm === undefined ? "" : reFormCode(reForm, draft)]);
  },
};

export const MIXED_MORE: Record<string, Entry> = {
  clmm,
  clmmSummary: ofFit("summary", "ordinal"),
  clmmVcov: ofFit("vcov", "ordinal"),
  clmmAnova: simple({ r: "anova", args: [], rest: "fit", packages: ["ordinal"], setup: ["library(ordinal)"] }),
  clmmPredict: none(2, ["newdata", "type", "conditional"], "ordinal has no predict method for clmm fits."),
  coxme,
  coxmePredict: simple({ r: "predict", args: ["fit", { ...oneOf("type", "lp", "risk"), optional: true }], data: [0], packages: ["coxme"], setup: ["library(coxme)"] }),
  coxmeAnova: simple({ r: "anova", args: [], rest: "fit", packages: ["coxme"], setup: ["library(coxme)"], notes: [{ message: "where the largest likelihood is at a variance of 0, R's statistics differ a little.", difference: "D0865" }] }),
  simulateLmer: simulate(false),
  simulateGlmer: simulate(true),
  bootMerLmer: bootMer,
  bootMerGlmer: bootMer,
  kenwardRoger: ofFit("pbkrtest::vcovAdj", "lme4", [{ message: "for a fit with weights pbkrtest's quantities are other ones.", difference: "D1570" }]),
  emmprep: simple({ r: "metafor::emmprep", args: ["fit"], data: [0], options: { df: num("df"), sigma: num("sigma"), measure: { kind: "string", name: "measure" } }, notes: [{ message: "metafor stops for a fit made without its argument 'data'." }] }),
};
