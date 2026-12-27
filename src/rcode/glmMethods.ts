// The R code of the functions that take a glm fit (rCode): glmSummary, glmAnova, glmPredict, glmResiduals, glmConfint
// and coefci.
//
// Written for rStats.js (no ported code) from R's help pages of summary.glm, anova.glm, predict.glm, glm.summaries and
// lmtest's coefci.

import { newDataCode } from "./frame.js";
import { isRef, isVector, rArg, rCall, rScalar, rString, rVector } from "./text.js";
import type { Draft, RCodeFunction } from "./types.js";

/** The fit, which only an R expression can stand for */
const fitCode = (fit: unknown, draft: Draft): string | undefined =>
  isRef(fit) ? fit.text : draft.refuse("form", "the fit must be an R expression, the name of the fit in R, as in ref(\"fit\")");

/** The options object; undefined where the draft refuses it */
const optionsOf = (given: unknown, draft: Draft): Record<string, unknown> | undefined =>
  isRef(given) || (given !== undefined && (typeof given !== "object" || given === null || isVector(given)))
    ? draft.refuse("form", "the options must be an object")
    : ((given ?? {}) as Record<string, unknown>);

/** An option that is a number, as a named argument; "" when it is not given, undefined where the draft refuses it */
function numberOption(options: Record<string, unknown>, key: string, name: string, draft: Draft): string | undefined {
  const v = options[key];
  if (v === undefined) return "";
  if (!isRef(v) && (typeof v !== "number" || Number.isNaN(v))) return draft.refuse("value", `'${key}' must be a number`, { option: key });
  return rArg(name, rScalar(v));
}

/** An option that is one of some strings, as numberOption */
function choiceOption(options: Record<string, unknown>, key: string, choices: readonly string[], draft: Draft): string | undefined {
  const v = options[key];
  if (v === undefined) return "";
  if (isRef(v)) return rArg(key, v.text);
  if (typeof v !== "string" || !choices.includes(v)) return draft.refuse("value", `unknown '${key}'`, { option: key });
  return rArg(key, rString(v));
}

/** The call, or undefined when an argument was refused; arguments not given ("") are left out */
const callOf = (fn: string, args: readonly (string | undefined)[]): string | undefined =>
  args.includes(undefined) ? undefined : rCall(fn, args.filter((a) => a !== ""));

/** glmSummary(fit, options) */
export const glmSummaryCode: RCodeFunction = {
  options: { dispersion: "written" },
  write([fit, given], draft) {
    const options = optionsOf(given, draft);
    return options && callOf("summary", [fitCode(fit, draft), numberOption(options, "dispersion", "dispersion", draft)]);
  },
};

/** glmAnova(fit or fits, options) */
export const glmAnovaCode: RCodeFunction = {
  options: { test: "written", dispersion: "written" },
  write([fits, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    const list: unknown[] = Array.isArray(fits) ? fits : [fits];
    if (list.length === 0) return draft.refuse("form", "there is no fit");
    const { test } = options;
    if (test === undefined) {
      draft.note("r-version", "R chooses a test by itself since R 4.4.0; an older R gives the table without a test. Give 'test' for the same table in both.", { option: "test" });
    }
    if (list.length > 1) {
      draft.note("different-in-r", "for fits with different offsets R gives a test, rStats.js none (NaN): such fits need not be nested.", { difference: "D0292" });
    } else {
      draft.note("different-in-r", "the table refits the model term by term: where a step of the iterations increases the deviance, R accepts it, rStats.js halves it.", { difference: "D0087" });
    }
    return callOf("anova", [
      ...list.map((fit) => fitCode(fit, draft)),
      test === false ? rArg("test", rScalar(false)) : choiceOption(options, "test", ["Chisq", "LRT", "Rao", "F", "Cp"], draft),
      numberOption(options, "dispersion", "dispersion", draft),
    ]);
  },
};

/** glmPredict(fit, options): R gives the standard errors only with se.fit = TRUE */
export const glmPredictCode: RCodeFunction = {
  options: { newdata: "written", newoffset: "refused", type: "written", dispersion: "written" },
  write([fit, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    const { newdata, newoffset } = options;
    if (newoffset !== undefined) return draft.refuse("option", "R's predict has no offset for new data", { option: "newoffset" });
    const data = newdata === undefined ? "" : newDataCode(newdata, draft);
    return callOf("predict", [
      fitCode(fit, draft),
      data === undefined || data === "" ? data : rArg("newdata", data),
      choiceOption(options, "type", ["link", "response"], draft),
      rArg("se.fit", rScalar(true)),
      numberOption(options, "dispersion", "dispersion", draft),
    ]);
  },
};

/** glmResiduals(fit, type) or glmResiduals(fit, { type }) */
export const glmResidualsCode: RCodeFunction = {
  options: { type: "written" },
  write([fit, given], draft) {
    const options = typeof given === "string" ? { type: given } : optionsOf(given, draft);
    return options && callOf("residuals", [fitCode(fit, draft), choiceOption(options, "type", ["deviance", "pearson", "working", "response"], draft)]);
  },
};

/** glmConfint: never the same values (R interpolates the profile, rStats.js solves for the limits) */
export const glmConfintCode: RCodeFunction = {
  options: { parm: "refused", level: "refused", test: "refused" },
  write: (_args, draft) =>
    draft.refuse("different-in-r", "R's confint interpolates the profile of the likelihood; rStats.js computes its limits exactly, so the values differ.", { difference: "D0514" }),
};

/** coefci(fit, options): the Wald intervals */
export const coefciCode: RCodeFunction = {
  options: { parm: "written", level: "written", vcov: "refused", df: "written" },
  write([fit, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    const { parm, vcov } = options;
    if (vcov !== undefined) return draft.refuse("option", "no R code for a covariance matrix given with 'vcov' yet", { option: "vcov" });
    let which = "";
    if (isRef(parm)) which = rArg("parm", parm.text);
    else if (parm !== undefined) {
      const list: unknown[] = isVector(parm) ? Array.from(parm) : [parm];
      // R counts the coefficients from 1
      if (list.every((v) => Number.isInteger(v) && (v as number) >= 0)) which = rArg("parm", rVector(list.map((v) => (v as number) + 1)));
      else if (list.every((v) => typeof v === "string")) which = rArg("parm", rVector(list));
      else return draft.refuse("value", "'parm' must hold 0-based indices or names", { option: "parm" });
    }
    draft.packages.add("lmtest");
    return callOf("lmtest::coefci", [fitCode(fit, draft), which, numberOption(options, "level", "level", draft), numberOption(options, "df", "df", draft)]);
  },
};
