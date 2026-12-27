// The R code of the meta-analyses of metafor (rCode): escalc, rma, confintRma, predictRma, regtest, ranktest, rmaMh
// and rmaPeto.
//
// Written for rStats.js (no ported code) from the help pages of metafor (escalc, rma.uni, confint.rma, predict.rma,
// regtest, ranktest, rma.mh, rma.peto).

import { expandRhs, parseFormula } from "../models/formula.js";
import { controlCode, toleranceCode, type VarianceRule } from "./control.js";
import { modelFrameCode } from "./frame.js";
import { booleanOption, callOf, choiceOption, exactly, numberOption, optionsOf } from "./options.js";
import { matrixCode } from "./tables.js";
import { isRef, isVector, rArg, rCall, rScalar, rString, rVector } from "./text.js";
import type { Draft, RCodeFunction } from "./types.js";

type Options = Record<string, unknown>;
const isGiven = (v: unknown): boolean => isRef(v) || isVector(v);

/** Vectors of the options, by the same names in R; a missing one is left out */
const vectorArguments = (options: Options, keys: readonly string[]): string[] =>
  keys.filter((key) => options[key] !== undefined).map((key) => rArg(key, rVector(options[key])));

/** The fit, which only an R expression can stand for */
export const fitCode = (fit: unknown, draft: Draft): string | undefined =>
  isRef(fit) ? fit.text : draft.refuse("form", "the fit must be an R expression, the name of the fit in R, as in ref(\"fit\")");

const GROUPS = ["ai", "bi", "ci", "di", "n1i", "n2i"] as const;
const RATES = ["x1i", "t1i", "x2i", "t2i"] as const;
const TO = ["only0", "all", "if0all", "none"] as const;
const written = <K extends string>(...keys: readonly K[]): Record<K, "written"> => Object.fromEntries(keys.map((k) => [k, "written"])) as Record<K, "written">;

const ESCALC = [...GROUPS, "m1i", "sd1i", "m2i", "sd2i", "ri", "ni", ...RATES, "xi", "mi", "ti"] as const;
const MEASURES = ["RR", "OR", "RD", "PETO", "IRR", "IRD", "PLO", "PLN", "PR", "IRLN", "MD", "SMD", "ZCOR"];

/** escalc(measure, options) */
export const escalcCode: RCodeFunction = {
  options: written(...ESCALC, "add", "to", "drop00"),
  write([measure, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    if (typeof measure !== "string" || !MEASURES.includes(measure)) return draft.refuse("value", "unknown measure");
    draft.packages.add("metafor");
    return callOf("metafor::escalc", [
      rArg("measure", rString(measure)),
      ...vectorArguments(options, ESCALC),
      numberOption(options, "add", "add", draft),
      choiceOption(options, "to", TO, draft),
      booleanOption(options, "drop00", "drop00", draft),
    ]);
  },
};

/** The estimates and their variances: given, or the result of escalc (`atOptions`: the place of the options then) */
function estimatesCode(yi: unknown, vi: unknown, draft: Draft): { yi: string; vi: string; variances: unknown } | undefined {
  if (isGiven(vi)) {
    if (!isGiven(yi)) return draft.refuse("form", "the estimates must be an array or an R expression");
    if (isVector(yi) && isVector(vi) && yi.length !== vi.length) return draft.refuse("value", "the estimates and the variances must have the same length");
    return { yi: rVector(yi), vi: rVector(vi), variances: vi };
  }
  if (isRef(yi)) return { yi: `${yi.text}$yi`, vi: `${yi.text}$vi`, variances: { ...yi, text: `${yi.text}$vi` } };
  const result = yi as { yi?: unknown; vi?: unknown } | null | undefined;
  if (typeof yi !== "object" || !isVector(result?.yi) || !isVector(result?.vi)) return draft.refuse("form", "the variances are missing");
  return { yi: rVector(result.yi), vi: rVector(result.vi), variances: result.vi };
}
/** Whether the second argument holds the options (the first is an escalc result, or a fit) */
const optionsSecond = (args: readonly unknown[]): boolean => !isGiven(args[1]);
const optionsAt = (args: readonly unknown[]): number => (optionsSecond(args) ? 1 : 2);

const ESTIMATORS = ["REML", "EE", "FE", "DL", "HE", "HS", "HSk", "SJ", "ML", "EB", "PM", "PMM", "GENQ", "GENQM"] as const;
const AS_GIVEN: VarianceRule = { code: (v) => v!, value: (v) => v! };
const NO_INTERCEPT = "without an intercept metafor computes the residual heterogeneity, and tau^2 from it, as if the estimates had been centred: they differ from those of the model.";

/** The moderators as arguments of rma; `free`: a model without an intercept agrees (rma.mv, rma.glmm) */
export function moderatorArguments({ mods, data, intercept }: Options, draft: Draft, free = false): (string | undefined)[] {
  if (intercept !== undefined && typeof intercept !== "boolean") return [draft.refuse("value", "'intercept' must be true or false", { option: "intercept" })];
  if (mods === undefined || (isVector(mods) && mods.length === 0)) return [];
  if (typeof mods === "string") {
    // (rma takes a formula without its tilde too)
    const formula = mods.includes("~") ? mods : `~ ${mods}`;
    if (data === undefined) return [draft.refuse("form", "a formula for the moderators needs their data", { option: "data" })];
    const frame = modelFrameCode(formula, data, { oneSided: true }, draft);
    if (frame === undefined) return [undefined];
    const { rhs } = parseFormula(formula);
    if (/\boffset\s*\(/.test(formula)) return [draft.refuse("formula", "the formula of the moderators takes no offset", { option: "mods" })];
    if (/(^|[^\w.])\.($|[^\w.])/.test(formula)) return [draft.refuse("formula", "a dot in the formula of the moderators has no code: name the variables", { option: "mods" })];
    const names: string[] = [];
    const { intercept: has, terms } = expandRhs(rhs, (name) => (names.includes(name) ? names.indexOf(name) : names.push(name) - 1), []);
    if (!has && !free) return [draft.refuse("different-in-r", NO_INTERCEPT, { option: "mods", difference: "D1518" })];
    return terms.length === 0 ? [] : [rArg("mods", frame.formula), rArg("data", frame.data)];
  }
  if (intercept === false && free) return [...moderatorArguments({ mods, data }, draft), "intercept = FALSE"];
  if (intercept === false) return [draft.refuse("different-in-r", NO_INTERCEPT, { option: "intercept", difference: "D1518" })];
  if (isRef(mods)) return [rArg("mods", mods.text)];
  if (!isVector(mods)) return [draft.refuse("form", "the moderators must be a formula, an array, an array of rows or an R expression", { option: "mods" })];
  if (isVector(mods[0])) {
    const matrix = matrixCode(mods, draft, "the matrix of the moderators", Number.isFinite);
    return [matrix && rArg("mods", matrix.code)];
  }
  return [rArg("mods", rVector(mods))];
}

const CONTROL: Readonly<Record<string, string>> = { tau2Init: "tau2.init", threshold: "threshold", maxiter: "maxiter", stepadj: "stepadj" };

/** The control of rma: that of the call where the estimator uses it, and the tolerance of those rStats.js solves exactly */
function rmaControl(method: string, given: unknown, variances: unknown, draft: Draft): string | undefined {
  if (given !== undefined && (typeof given !== "object" || given === null || isGiven(given))) return draft.refuse("form", "'control' must be an object", { option: "control" });
  const control = (given ?? {}) as Options;
  for (const [key, v] of Object.entries(control)) {
    if (!Object.hasOwn(CONTROL, key) && key !== "tol" && key !== "tau2Max") return draft.refuse("option", `unknown option '${key}' of the control`, { option: `control.${key}` });
    if (v !== undefined && (typeof v !== "number" || Number.isNaN(v))) return draft.refuse("value", `'${key}' must be a number`, { option: `control.${key}` });
  }
  if (method === "REML" || method === "ML") {
    if (control.threshold === undefined) {
      draft.note("different-in-r", "R stops where tau^2 changes by less than 1e-5. rStats.js stops there too, unless the likelihood is still visibly below its maximum (estimates in small units) or tau^2 is 0: R's tau^2 is then a little off.", { difference: "D0806" });
    }
    const args = Object.entries(CONTROL).filter(([key]) => control[key] !== undefined).map(([key, name]) => rArg(name, rScalar(control[key])));
    return args.length === 0 ? "" : rArg("control", rCall("list", args));
  }
  const tolerance = toleranceCode(AS_GIVEN, [variances]);
  if (method !== "PM" && method !== "PMM") return controlCode(method, tolerance);
  const { tol, tau2Max } = control;
  if (typeof tol === "number" && tol > 1e-10) return draft.refuse("different-in-r", "with a coarse tolerance the two searches stop at different values.", { option: "control.tol", difference: "D0666" });
  if (tau2Max !== undefined) draft.note("different-in-r", "where the solution is above this value, R stops with \"Value of 'tau2.max' too low\"; rStats.js searches further.", { option: "control.tau2Max" });
  return tau2Max === undefined ? controlCode(method, tolerance) : rArg("control", rCall("list", [rArg("tol", tolerance), rArg("tau2.max", rScalar(tau2Max))]));
}

/** rma(yi, vi, options) or rma(the result of escalc, options) */
export const rmaCode: RCodeFunction = {
  options: {
    ...written("method", "mods", "data", "intercept", "test", "level", "control", "weights"),
    ...written("control.tau2Init", "control.threshold", "control.maxiter", "control.stepadj", "control.tol", "control.tau2Max"),
  },
  optionsAt,
  write(args, draft) {
    const options = optionsOf(args[optionsAt(args)], draft);
    if (options === undefined) return undefined;
    if (optionsSecond(args) && args[2] !== undefined) return draft.refuse("form", "the variances must be an array or an R expression");
    const method = exactly(options, "method", ESTIMATORS, draft);
    const estimates = estimatesCode(args[0], args[1], draft);
    if (method === undefined || estimates === undefined) return undefined;
    if (method === "GENQM") return draft.refuse("different-in-r", "R's search for this estimate stops short of the solution (at about 1e-8 of its value at best).", { option: "method", difference: "D1055" });
    draft.packages.add("metafor");
    const { weights } = options;
    return callOf("metafor::rma", [
      estimates.yi,
      estimates.vi,
      weights === undefined ? "" : rArg("weights", rVector(weights)),
      ...moderatorArguments(options, draft),
      options.method === undefined ? "" : rArg("method", rString(method)),
      choiceOption(options, "test", ["z", "t", "knha"], draft),
      numberOption(options, "level", "level", draft),
      rmaControl(method, options.control, estimates.variances, draft),
    ]);
  },
};

/** confintRma(fit, options) */
export const confintRmaCode: RCodeFunction = {
  options: written("type", "level"),
  write([fit, given], draft) {
    const options = optionsOf(given, draft);
    const code = options && fitCode(fit, draft);
    if (options === undefined || code === undefined) return undefined;
    const type = options.type === undefined ? undefined : exactly(options, "type", ["QP", "GENQ", "PL", "HT"], draft);
    const generalized = "R's limits of the generalized Q-statistic interval are off by up to 1e-3 of their value, whatever the tolerance.";
    if (options.type !== undefined && type === undefined) return undefined;
    if (type === "GENQ") return draft.refuse("different-in-r", generalized, { option: "type", difference: "D1055" });
    if (type === undefined) draft.note("different-in-r", `for a fit by the estimators GENQ and GENQM: ${generalized}`, { difference: "D1055" });
    draft.note("different-in-r", "an upper limit of tau^2 beyond a million times the median variance (possible with two or three studies) is given as that value by R, exactly by rStats.js.", { difference: "D1027" });
    draft.packages.add("metafor");
    return callOf("confint", [
      code,
      type === undefined ? "" : rArg("type", rString(type)),
      numberOption(options, "level", "level", draft),
      type === "HT" ? "" : rArg("control", rCall("list", [rArg("tol", `1e-12 * median(${code}$vi)`), rArg("tau2.max", `1e6 * median(${code}$vi)`)])),
    ]);
  },
};

/** predictRma(fit, options) */
export const predictRmaCode: RCodeFunction = {
  options: written("newmods", "predtype", "level"),
  write([fit, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    const { newmods } = options;
    const rows = isVector(newmods) && isVector(newmods[0]) ? matrixCode(newmods, draft, "the new moderators", Number.isFinite)?.code : newmods === undefined ? "" : rVector(newmods);
    draft.packages.add("metafor");
    return callOf("predict", [
      fitCode(fit, draft),
      rows && rArg("newmods", rows),
      choiceOption(options, "predtype", ["default", "riley"], draft),
      numberOption(options, "level", "level", draft),
    ]);
  },
};

/** regtest(fit, options) or regtest(yi, vi, options) */
export const regtestCode: RCodeFunction = {
  options: written("model", "predictor", "ni", "retFit", "level"),
  optionsAt,
  write(args, draft) {
    const options = optionsOf(args[optionsAt(args)], draft);
    if (options === undefined) return undefined;
    const [x, vi] = args;
    if (optionsSecond(args) && args[2] !== undefined) return draft.refuse("form", "the variances must be an array or an R expression");
    const from = optionsSecond(args) ? [fitCode(x, draft)] : [rVector(x), rArg("vi", rVector(vi))];
    draft.packages.add("metafor");
    if (options.model !== "lm") {
      draft.note("different-in-r", "for estimates by REML or ML R stops where tau^2 changes by less than 1e-5, rStats.js at 0 or nearer to the maximum where that matters: the test is then a little off.", { difference: "D0806" });
    }
    return callOf("metafor::regtest", [
      ...from,
      choiceOption(options, "model", ["rma", "lm"], draft),
      choiceOption(options, "predictor", ["sei", "vi", "ni", "ninv", "sqrtni", "sqrtninv"], draft),
      ...vectorArguments(options, ["ni"]),
      booleanOption(options, "retFit", "ret.fit", draft),
      numberOption(options, "level", "level", draft),
    ]);
  },
};

/** ranktest(fit) or ranktest(yi, options) */
export const ranktestCode: RCodeFunction = {
  options: written("vi", "sei"),
  write([x, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    draft.packages.add("metafor");
    const spread = options.vi !== undefined ? "vi" : options.sei !== undefined ? "sei" : undefined;
    if (spread === undefined) return callOf("metafor::ranktest", [isVector(x) ? draft.refuse("form", "the variances 'vi' or the standard errors 'sei' are missing") : fitCode(x, draft)]);
    if (!isGiven(x)) return draft.refuse("form", "the estimates must be an array or an R expression");
    return callOf("metafor::ranktest", [rVector(x), ...vectorArguments(options, [spread])]);
  },
};

/** An option of the tables: one value, or two (for the estimates and for the method) */
function oneOrTwo(options: Options, key: string, ok: (v: unknown) => boolean, draft: Draft): string | undefined {
  const v = options[key];
  if (v === undefined) return "";
  if (isRef(v)) return rArg(key, v.text);
  const values = isVector(v) ? Array.from(v) : [v];
  if (values.length < 1 || values.length > 2 || !values.every(ok)) return draft.refuse("value", `'${key}' must be one value or two that are allowed`, { option: key });
  return rArg(key, isVector(v) ? rVector(v) : rScalar(v));
}
const tableOptions = (options: Options, draft: Draft): (string | undefined)[] => [
  oneOrTwo(options, "add", (v) => typeof v === "number" && !Number.isNaN(v), draft),
  oneOrTwo(options, "to", (v) => (TO as readonly unknown[]).includes(v), draft),
  oneOrTwo(options, "drop00", (v) => typeof v === "boolean", draft),
  numberOption(options, "level", "level", draft),
  ...vectorArguments(options, ["slab"]),
];

/** rmaMh(options) */
export const rmaMhCode: RCodeFunction = {
  options: written(...GROUPS, ...RATES, "measure", "add", "to", "drop00", "level", "slab", "correct"),
  write([given], draft) {
    const options = optionsOf(given, draft);
    const measure = options && exactly(options, "measure", ["OR", "RR", "RD", "IRR", "IRD"], draft);
    if (options === undefined || measure === undefined) return undefined;
    draft.packages.add("metafor");
    return callOf("metafor::rma.mh", [
      rArg("measure", rString(measure)),
      ...vectorArguments(options, [...GROUPS, ...RATES]),
      ...tableOptions(options, draft),
      booleanOption(options, "correct", "correct", draft),
    ]);
  },
};

/** rmaPeto(options) */
export const rmaPetoCode: RCodeFunction = {
  options: written(...GROUPS, "add", "to", "drop00", "level", "slab"),
  write([given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    draft.packages.add("metafor");
    return callOf("metafor::rma.peto", [...vectorArguments(options, GROUPS), ...tableOptions(options, draft)]);
  },
};

