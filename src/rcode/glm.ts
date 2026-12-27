// The R code of glm (rCode).
//
// Written for rStats.js (no ported code) from R's help pages of glm, family, glm.control and MASS's negative.binomial.

import type { GlmFamilyName } from "../models/glmFamily.js";
import { modelFrameCode } from "./frame.js";
import { isRef, rArg, rCall, rName, rScalar, rString, rVector } from "./text.js";
import type { Draft, RCodeFunction } from "./types.js";

/**
 * The links each family function of R takes by name (?family), its default first; any other link goes in as an object,
 * make.link("...")
 */
const LINKS: Record<GlmFamilyName, readonly string[]> = {
  gaussian: ["identity", "log", "inverse"],
  binomial: ["logit", "probit", "cauchit", "log", "cloglog"],
  quasibinomial: ["logit", "probit", "cauchit", "log", "cloglog"],
  poisson: ["log", "identity", "sqrt"],
  quasipoisson: ["log", "identity", "sqrt"],
  Gamma: ["inverse", "identity", "log"],
  "inverse.gaussian": ["1/mu^2", "inverse", "identity", "log"],
  quasi: ["identity", "logit", "probit", "cloglog", "inverse", "log", "1/mu^2", "sqrt"],
  "negative.binomial": ["log", "sqrt", "identity"],
};

const LINK_NAMES = new Set(["identity", "log", "inverse", "logit", "probit", "cauchit", "cloglog", "sqrt", "1/mu^2"]);
const VARIANCES = new Set(["constant", "mu(1-mu)", "mu", "mu^2", "mu^3"]);
const CONTRASTS = new Set(["contr.treatment", "contr.sum", "contr.helmert"]);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v) && !isRef(v);

/** The link as an argument of the family function; undefined where the draft refuses it */
function linkCode(name: GlmFamilyName, link: unknown, option: string, draft: Draft): string | undefined {
  if (isObject(link)) {
    const { power } = link;
    if ((name !== "quasi" && name !== "negative.binomial") || (typeof power !== "number" && !isRef(power)) || Object.keys(link).length !== 1) {
      return draft.refuse("value", `this link is not available for the ${name} family`, { option });
    }
    return rArg("link", rCall("power", [rScalar(power)]));
  }
  if (typeof link !== "string" || !LINK_NAMES.has(link)) return draft.refuse("value", "unknown link", { option });
  if (LINKS[name].includes(link)) return rArg("link", rString(link));
  if (name === "quasi") return draft.refuse("value", `the link "${link}" is not available for the quasi family`, { option });
  return rArg("link", rCall("make.link", [rString(link)]));
}

interface FamilyCode {
  /** undefined for an R expression */
  name?: GlmFamilyName;
  /** The argument of glm; undefined when neither a family nor a link is given */
  text?: string;
  /** The gaussian family with the identity link: no iterations */
  linear?: boolean;
}

function familyCode(family: unknown, linkGiven: unknown, draft: Draft): FamilyCode | undefined {
  if (isRef(family)) {
    if (linkGiven !== undefined) return draft.refuse("option", "with the family as an R expression, write the link in that expression", { option: "link" });
    return { text: family.text };
  }
  const spec = isObject(family) ? family : { family: family ?? "gaussian" };
  const name = spec.family as GlmFamilyName;
  if (typeof name !== "string" || !Object.hasOwn(LINKS, name)) return draft.refuse("value", "unknown family", { option: "family" });
  for (const key of Object.keys(spec)) {
    if (!["family", "link", "variance", "theta", "thetaEstimated"].includes(key)) return draft.refuse("option", `unknown option '${key}' of the family`, { option: `family.${key}` });
  }
  if (spec.thetaEstimated !== undefined && spec.thetaEstimated !== false) {
    return draft.refuse("option", "R's glm has no family with an estimated theta: its summary would estimate the dispersion", { option: "family.thetaEstimated" });
  }
  const args: string[] = [];
  if (name === "negative.binomial") {
    const { theta } = spec;
    if (!isRef(theta) && !(typeof theta === "number" && theta > 0 && theta < Infinity)) {
      return draft.refuse("value", "R's negative.binomial needs a positive, finite theta", { option: "family.theta" });
    }
    args.push(rArg("theta", rScalar(theta)));
    draft.packages.add("MASS");
  } else if (spec.theta !== undefined) return draft.refuse("option", `the ${name} family has no theta`, { option: "family.theta" });
  // (the option link overrides that of the family)
  const link = linkGiven ?? spec.link;
  if (link !== undefined) {
    const written = linkCode(name, link, linkGiven === undefined ? "family.link" : "link", draft);
    if (written === undefined) return undefined;
    args.push(written);
  }
  if (spec.variance !== undefined) {
    if (name !== "quasi" || !VARIANCES.has(spec.variance as string)) return draft.refuse("value", "this variance is not available for the family", { option: "family.variance" });
    args.push(rArg("variance", rString(spec.variance as string)));
  }
  const linear = name === "gaussian" && (link ?? "identity") === "identity";
  if (family === undefined && args.length === 0) return { name, linear };
  return { name, linear, text: rCall(name === "negative.binomial" ? "MASS::negative.binomial" : name, args) };
}

/** Weights or an offset: the name of a column, an array or an R expression */
const rowValuesCode = (v: unknown): string => (typeof v === "string" ? rName(v) : rVector(v));

/** The notes on data for which R's fit differs */
function fitNotes({ name, linear }: FamilyCode, weighted: boolean, draft: Draft): void {
  const binomial = name === "binomial" || name === "quasibinomial";
  if (binomial || name === "poisson" || name === "quasipoisson" || name === undefined) {
    draft.note("different-in-r", "on separated data (no finite maximum likelihood estimates) the coefficients of both are only where the iterations stopped, and differ.", { difference: "D0104" });
  }
  // (any family and link, but for the linear model, which takes one step: cauchit with 0/1 data, quasi with 0/1 data)
  if (linear !== true) {
    draft.note("different-in-r", "where a step of the iterations increases the deviance, R accepts it, rStats.js halves it (a warning of the fit says so): R then stops at slightly different values, or at a wrong fit.", { difference: "D0087" });
  }
  if ((name === "gaussian" || name === undefined) && weighted) {
    draft.note("different-in-r", "with rows of weight 0 the AIC of a gaussian fit is Inf in R.", { difference: "D0101" });
  }
}

/** glm(formula, data, options) */
export const glmCode: RCodeFunction = {
  options: {
    family: "written", link: "written", levels: "written", contrasts: "written", weights: "written", offset: "written", start: "written",
    epsilon: "written", maxit: "written", naAction: "written", intercept: "refused",
    "family.family": "written", "family.link": "written", "family.variance": "written", "family.theta": "written", "family.thetaEstimated": "refused",
    "family.link.power": "written", "link.power": "written",
  },
  write([formula, data, given], draft) {
    if (isRef(given)) return draft.refuse("form", "the options must be an object, not an R expression");
    const { family, link, levels, contrasts, weights, offset, start, epsilon, maxit, naAction, intercept } = (given ?? {}) as Record<string, unknown>;
    if (intercept !== undefined) return draft.refuse("option", "with a formula the intercept is the formula's (y ~ x - 1)", { option: "intercept" });

    const fam = familyCode(family, link, draft);
    if (fam === undefined) return undefined;
    const factorResponse = fam.name === undefined || fam.name === "binomial" || fam.name === "quasibinomial";
    const columns = [weights, offset].filter((v): v is string => typeof v === "string");
    const frame = modelFrameCode(formula, data, { levels, columns, factorResponse }, draft);
    if (frame === undefined) return undefined;

    let contrastsText: string | undefined;
    if (contrasts !== undefined) {
      if (isRef(contrasts)) contrastsText = contrasts.text;
      else if (!isObject(contrasts) || !Object.values(contrasts).every((c) => isRef(c) || CONTRASTS.has(c as string))) {
        return draft.refuse("value", "the contrasts must be an object, the name of a contrast per variable", { option: "contrasts" });
      } else contrastsText = rCall("list", Object.entries(contrasts).map(([name, c]) => rArg(rName(name), rScalar(c))));
    }
    const actions: Record<string, string> = { omit: "na.omit", exclude: "na.exclude", fail: "na.fail" };
    if (naAction !== undefined && !isRef(naAction) && !Object.hasOwn(actions, naAction as string)) return draft.refuse("value", "unknown naAction", { option: "naAction" });
    const control = [
      epsilon === undefined ? undefined : rArg("epsilon", rScalar(epsilon)),
      maxit === undefined ? undefined : rArg("maxit", rScalar(maxit)),
    ];
    fitNotes(fam, weights !== undefined, draft);
    return rCall("glm", [
      frame.formula,
      rArg("data", frame.data),
      fam.text === undefined ? undefined : rArg("family", fam.text),
      weights === undefined ? undefined : rArg("weights", rowValuesCode(weights)),
      offset === undefined ? undefined : rArg("offset", rowValuesCode(offset)),
      contrastsText === undefined ? undefined : rArg("contrasts", contrastsText),
      start === undefined ? undefined : rArg("start", rVector(start)),
      control.every((c) => c === undefined) ? undefined : rArg("control", rCall("glm.control", control)),
      naAction === undefined ? undefined : rArg("na.action", isRef(naAction) ? naAction.text : actions[naAction as string]!),
    ]);
  },
};
