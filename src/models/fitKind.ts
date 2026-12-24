// The kind of a fit, by the fields its result has (plain data, so a copy of a result is known as the result itself), for
// the messages of the functions that do not take every fit (drop1, step, extractAIC, predict, predictionBandData,
// simSlopes, johnsonNeyman and the functions of meta-analyses).
// An lm (or aov) result has no kind of its own: it is what none of these is.
//
// Written for rStats.js (no ported code).

const KINDS: readonly (readonly [string, readonly string[]])[] = [
  ["aov with Error() strata", ["multistratum"]],
  ["manova", ["residualSSP"]],
  ["glm", ["linearPredictors", "priorWeights"]],
  ["coxme", ["nevent", "varCorr"]],
  ["coxph", ["nevent", "logtest"]],
  ["tobit", ["distributionDf", "left"]],
  ["survreg", ["distributionDf"]],
  ["lmer", ["REML", "fixef"]],
  ["glmer", ["nAGQ", "fixef"]],
  ["clm", ["clmState"]],
  ["clmm", ["clmmState"]],
  ["polr", ["polrCovariance"]],
  ["multinom", ["columnNames", "parameterNames"]],
  ["nls", ["expression", "parameterNames"]],
  ["rlm", ["robustWeights"]],
  ["rq", ["rho"]],
  ["betareg", ["meanNames", "precisionNames"]],
  ["geeglm", ["corstr"]],
  ["loess", ["loessState"]],
  ["rma", ["beta", "yi"]],
  ["meta", ["TE.common", "seTE"]],
  ["survfit", ["nRisk"]],
];

/** The kind of a fit that is not an lm or aov fit, or undefined */
export function fitKind(fit: unknown): string | undefined {
  if (typeof fit !== "object" || fit === null) return undefined;
  // metafor's other fits name their model ("rma.mh", "rma.peto", "rma.glmm", "rma.mv")
  const model = (fit as { model?: unknown }).model;
  if (typeof model === "string" && model.startsWith("rma.")) return model;
  return KINDS.find(([, fields]) => fields.every((f) => f in fit))?.[0];
}

/** ", not a coxph fit" (empty where the kind is not known) */
export const notKind = (kind: string | undefined): string => (kind === undefined ? "" : `, not ${/^([aeiou]|r(ma|lm|q)|lm|nls)/.test(kind) ? "an" : "a"} ${kind} fit`);

/** The names of the kinds of meta-analysis for requireKind's message */
const WANTED: Readonly<Record<string, string>> = { rma: "rma", "rma.mv": "rmaMv", "rma.glmm": "rmaGlmm", "rma.mh": "rmaMh", "rma.peto": "rmaPeto", meta: "a meta function (metagen, metabin, ...)" };

/** Throws where `fit` is of a known kind that `fn` does not take (anything else is left to the function itself) */
export function requireKind(fn: string, fit: unknown, ...allowed: readonly string[]): void {
  const kind = fitKind(fit);
  if (kind !== undefined && !allowed.includes(kind)) throw new TypeError(`${fn} needs a fit of ${allowed.map((k) => WANTED[k] ?? k).join(" or ")}${notKind(kind)}`);
}
