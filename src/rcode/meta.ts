// The R code of the meta-analyses of the package meta (rCode): metagen, metabin, metacont, metainc, metacor, metamean,
// metarate, metaprop, metainf, metacum, metabias, metareg, baujat and trimfill.
//
// Written for rStats.js (no ported code) from the help pages of meta (those functions).

import { controlCode, toleranceCode, type VarianceRule } from "./control.js";
import { fitCode } from "./metafor.js";
import { booleanOption, callOf, choiceOption, exactly, numberOption, optionsOf } from "./options.js";
import { matrixCode } from "./tables.js";
import { isRef, isVector, rArg, rString, rVector } from "./text.js";
import type { Draft, RCodeFunction } from "./types.js";

type Options = Record<string, unknown>;

const TAU = ["REML", "DL", "PM", "ML", "SJ", "HE", "EB", "HS"] as const;
const COMMON = { studlab: "written", methodTau: "written", methodRandomCi: "written", methodTauCi: "written", level: "written", levelMa: "written", levelPredict: "written", levelHetstat: "written" } as const;

/** Effects without a unit (log ratios, transformed proportions): tau^2 is of the order of 1 or less */
const UNITLESS: VarianceRule = { code: () => "", value: () => 0.01 };

/** The options of all fits, the control among them */
function commonArguments(options: Options, rule: VarianceRule, columns: readonly unknown[], draft: Draft): (string | undefined)[] {
  const method = exactly(options, "methodTau", TAU, draft);
  const { studlab } = options;
  draft.note("different-in-r", "R finds the limits of tau^2 and tau by a search with a coarse tolerance (about 1e-4, more in effect where tau^2 is small), which meta has no setting for; rStats.js solves for them exactly. All other values agree.", { difference: "D0668" });
  if (method === "REML" || method === "ML" || method === "EB") {
    draft.note("different-in-r", "where the studies differ by far more than their standard errors, R can stop with \"Fisher scoring algorithm did not converge\": stepadj = 0.5 or a larger threshold in the control helps.", { difference: "D0829" });
  }
  return [
    studlab === undefined ? "" : rArg("studlab", rVector(studlab)),
    options.methodTau === undefined ? "" : method && rArg("method.tau", rString(method)),
    choiceOption(options, "methodRandomCi", ["classic", "HK"], draft, "method.random.ci"),
    choiceOption(options, "methodTauCi", ["QP", "J", "BJ"], draft, "method.tau.ci"),
    numberOption(options, "level", "level", draft),
    numberOption(options, "levelMa", "level.ma", draft),
    numberOption(options, "levelPredict", "level.predict", draft),
    numberOption(options, "levelHetstat", "level.hetstat", draft),
    method && controlCode(method, rule === UNITLESS ? "1e-14" : toleranceCode(rule, columns)),
  ];
}

/** The columns of the data, all of one length */
function columnArguments(columns: readonly unknown[], names: readonly string[], draft: Draft): (string | undefined)[] {
  const lengths = new Set<number>();
  return columns.map((column, i) => {
    if (isRef(column)) return column.text;
    if (!isVector(column)) return draft.refuse("form", `${names[i]} must be an array or an R expression`);
    lengths.add(column.length);
    return lengths.size > 1 ? draft.refuse("value", "the arrays must have the same length") : rVector(column);
  });
}

interface Family {
  fn: string;
  /** The names of the data arguments */
  columns: readonly string[];
  /** The summary measures, the default first */
  measures: readonly string[];
  /** The variances of the measures that have a unit */
  rules?: Readonly<Record<string, VarianceRule>>;
  /** Options of its own */
  options?: RCodeFunction["options"];
  own?(options: Options, sm: string, draft: Draft): (string | undefined)[];
}

/** One of the fits of meta */
const family = ({ fn, columns, measures, rules = {}, options: more = {}, own }: Family): RCodeFunction => ({
  options: { ...COMMON, sm: "written", ...more },
  write(args, draft) {
    const options = optionsOf(args[columns.length], draft);
    const sm = options && exactly(options, "sm", measures, draft);
    if (options === undefined || sm === undefined) return undefined;
    const data = args.slice(0, columns.length);
    while (data.length < columns.length) data.push(undefined);
    const written = columnArguments(data, columns, draft);
    if (written.includes(undefined)) return undefined;
    draft.packages.add("meta");
    return callOf(`meta::${fn}`, [
      ...written,
      options.sm === undefined ? "" : rArg("sm", rString(sm)),
      ...(own?.(options, sm, draft) ?? []),
      ...commonArguments(options, rules[sm] ?? UNITLESS, data, draft),
    ]);
  },
});

const nullEffect = (options: Options, draft: Draft): string | undefined => numberOption(options, "nullEffect", "null.effect", draft);
const incr = (options: Options, draft: Draft): string | undefined => numberOption(options, "incr", "incr", draft);

/** metagen(TE, seTE, options): the measure is only a label */
export const metagenCode: RCodeFunction = {
  options: { ...COMMON, sm: "written" },
  write([te, se, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    const { sm } = options;
    if (sm !== undefined && typeof sm !== "string") return draft.refuse("value", "'sm' must be a string", { option: "sm" });
    const written = columnArguments([te, se], ["the estimates", "the standard errors"], draft);
    if (written.includes(undefined)) return undefined;
    draft.packages.add("meta");
    return callOf("meta::metagen", [
      ...written,
      sm === undefined ? "" : rArg("sm", rString(sm)),
      ...commonArguments(options, { code: (s) => `${s}^2`, value: (s) => s! ** 2 }, [se], draft),
    ]);
  },
};

export const metabinCode = family({
  fn: "metabin",
  columns: ["event.e", "n.e", "event.c", "n.c"],
  measures: ["RR", "OR", "RD"],
  options: { method: "written", incr: "written", methodIncr: "written", allstudies: "written", MHexact: "written", QCochrane: "written" },
  own(options, sm, draft) {
    const method = exactly(options, "method", ["MH", "Inverse", "Peto"], draft);
    if (method === "Peto" && sm !== "OR") return [draft.refuse("value", "Peto's method is for the odds ratio (sm \"OR\")", { option: "method" })];
    return [
      options.method === undefined ? "" : method && rArg("method", rString(method)),
      incr(options, draft),
      choiceOption(options, "methodIncr", ["only0", "all", "if0all"], draft, "method.incr"),
      booleanOption(options, "allstudies", "allstudies", draft),
      booleanOption(options, "MHexact", "MH.exact", draft),
      booleanOption(options, "QCochrane", "Q.Cochrane", draft),
    ];
  },
});

export const metacontCode = family({
  fn: "metacont",
  columns: ["n.e", "mean.e", "sd.e", "n.c", "mean.c", "sd.c"],
  measures: ["MD", "SMD", "ROM"],
  rules: { MD: { code: (n1, _m1, s1, n2, _m2, s2) => `${s1}^2 / ${n1} + ${s2}^2 / ${n2}`, value: (n1, _m1, s1, n2, _m2, s2) => s1! ** 2 / n1! + s2! ** 2 / n2! } },
});

export const metaincCode = family({
  fn: "metainc",
  columns: ["event.e", "time.e", "event.c", "time.c"],
  measures: ["IRR", "IRD"],
  rules: { IRD: { code: (e1, t1, e2, t2) => `(${e1} + 0.5) / ${t1}^2 + (${e2} + 0.5) / ${t2}^2`, value: (e1, t1, e2, t2) => (e1! + 0.5) / t1! ** 2 + (e2! + 0.5) / t2! ** 2 } },
  options: { method: "written", incr: "written" },
  own: (options, _sm, draft) => [choiceOption(options, "method", ["MH", "Inverse"], draft), incr(options, draft)],
});

export const metacorCode = family({ fn: "metacor", columns: ["cor", "n"], measures: ["ZCOR", "COR"] });

export const metameanCode = family({
  fn: "metamean",
  columns: ["n", "mean", "sd"],
  measures: ["MRAW", "MLN"],
  rules: { MRAW: { code: (n, _m, s) => `${s}^2 / ${n}`, value: (n, _m, s) => s! ** 2 / n! } },
  options: { nullEffect: "written" },
  own: (options, _sm, draft) => [nullEffect(options, draft)],
});

/** (the square roots of rates: variance 1 / (4 time)) */
const ROOT_RATE: VarianceRule = { code: (_e, t) => `1 / (4 * ${t})`, value: (_e, t) => 1 / (4 * t!) };
export const metarateCode = family({
  fn: "metarate",
  columns: ["event", "time"],
  measures: ["IRLN", "IR", "IRS", "IRFT"],
  rules: { IR: { code: (e, t) => `(${e} + 0.5) / ${t}^2`, value: (e, t) => (e! + 0.5) / t! ** 2 }, IRS: ROOT_RATE, IRFT: ROOT_RATE },
  options: { nullEffect: "written", incr: "written" },
  own: (options, _sm, draft) => [incr(options, draft), nullEffect(options, draft)],
});

/** metaprop(event, n, options): R's default is a logistic model, which rStats.js has as metapropGlmm */
export const metapropCode = family({
  fn: "metaprop",
  columns: ["event", "n"],
  measures: ["PLOGIT", "PFT", "PAS", "PRAW", "PLN"],
  options: { nullEffect: "written", incr: "written" },
  own: (options, _sm, draft) => [rArg("method", rString("Inverse")), incr(options, draft), nullEffect(options, draft)],
});

const STEPS = "each step uses the control of the fit: a fit made in R without that of rCode's code gives slightly other values where tau^2 is estimated by REML, ML, EB or PM.";
const REFITTED = { methodTau: "refused", methodRandomCi: "refused", methodTauCi: "refused", level: "refused", levelMa: "refused", levelPredict: "refused", levelHetstat: "refused" } as const;

/** metainf(fit, options) and metacum(fit, options) */
const sequence = (fn: string): RCodeFunction => ({
  options: { ...REFITTED, pooled: "written" },
  write([fit, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    const other = Object.keys(REFITTED).find((key) => options[key] !== undefined);
    if (other !== undefined) return draft.refuse("option", `R's ${fn} keeps the settings of the fit: give '${other}' there`, { option: other });
    const pooled = exactly(options, "pooled", ["common", "random"], draft);
    draft.packages.add("meta");
    draft.note("different-in-r", STEPS, { difference: "D0829" });
    // (written also where it is the default: R's follows the fit)
    return callOf(`meta::${fn}`, [fitCode(fit, draft), pooled && rArg("pooled", rString(pooled))]);
  },
});
export const metainfCode = sequence("metainf");
export const metacumCode = sequence("metacum");

/** metabias(fit, options): R takes the counts from the fit, and refuses fewer than 10 studies unless told */
export const metabiasCode: RCodeFunction = {
  options: { method: "written", counts: "written", "counts.e1": "written", "counts.n1": "written", "counts.e2": "written", "counts.n2": "written" },
  write([fit, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    const method = exactly(options, "method", ["Egger", "Begg", "Thompson", "Harbord", "Peters"], draft);
    const { counts } = options;
    if (counts !== undefined && options.method === undefined) return draft.refuse("option", "with counts the test depends on the measure of the fit: give 'method'", { option: "method" });
    if (method === "Harbord" || method === "Peters") {
      if (counts === undefined) return draft.refuse("option", "this test needs the counts", { option: "counts" });
      draft.note("different-in-r", "R takes the counts from the fit, which must be one of metabin with the same counts.", { option: "counts" });
    }
    if (method === "Thompson") {
      draft.note("different-in-r", "R's meta-regression uses the control of the fit, rStats.js stops where tau^2 changes by less than 1e-5: for tau^2 by REML, ML or EB the test can differ by about 1e-4 of its value, more for effects in small units.", { option: "method", difference: "D0806" });
    }
    draft.packages.add("meta");
    return callOf("meta::metabias", [fitCode(fit, draft), method && rArg("method.bias", rString(method)), rArg("k.min", "3")]);
  },
};

/** metareg(fit, moderators) */
export const metaregCode: RCodeFunction = {
  options: {},
  optionsAt: () => 2,
  write([fit, mods], draft) {
    let x: string | undefined;
    if (isRef(mods)) x = mods.text;
    else if (!isVector(mods) || mods.length === 0) return draft.refuse("form", "the moderators must be an array, an array of rows or an R expression");
    else x = isVector(mods[0]) ? matrixCode(mods, draft, "the matrix of the moderators", Number.isFinite)?.code : rVector(mods);
    draft.packages.add("meta");
    draft.note("different-in-r", "for a fit whose tau^2 is by PM, EB or ML R's meta-regression stops a little short of the solution (its argument control = list(threshold = 1e-14, tol = 1e-13, maxiter = 1000) helps); by REML both stop alike, unless the effects are in small units.", { difference: "D0806" });
    // (values in the formula itself: R reads a long one in pieces, and stops)
    if (x !== undefined && !isRef(mods)) {
      draft.setup.push(`moderators <- ${x}`);
      x = "moderators";
      draft.note("overwrites", "the setup makes a variable 'moderators' and overwrites one of that name.", { variables: ["moderators"] });
    }
    return callOf("meta::metareg", [fitCode(fit, draft), x && `~ ${x}`]);
  },
};

/** baujat(fit): the coordinates without the plot */
export const baujatCode: RCodeFunction = {
  options: {},
  optionsAt: () => 1,
  write([fit], draft) {
    draft.packages.add("meta");
    return callOf("meta::baujat", [fitCode(fit, draft), rArg("plot", "FALSE")]);
  },
};

export const trimfillCode: RCodeFunction = {
  options: { ...REFITTED, side: "refused", maxiter: "refused" },
  write: (_args, draft) =>
    draft.refuse("different-in-r", "R's trimfill fits the filled studies with its default tolerance, whatever the control: tau^2 and its limits differ.", { difference: "D0829" }),
};
