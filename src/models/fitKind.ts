// The kind of a fit, by the fields its result has (plain data, so a copy of a result is known as the result itself), for
// the messages of the functions that do not take every fit (drop1, step, extractAIC, predict, predictionBandData).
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
  ["meta-analysis", ["tau2", "QE"]],
  ["survfit", ["nRisk"]],
];

/** The kind of a fit that is not an lm or aov fit, or undefined */
export function fitKind(fit: unknown): string | undefined {
  if (typeof fit !== "object" || fit === null) return undefined;
  return KINDS.find(([, fields]) => fields.every((f) => f in fit))?.[0];
}

/** ", not a coxph fit" (empty where the kind is not known) */
export const notKind = (kind: string | undefined): string => (kind === undefined ? "" : `, not ${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind} fit`);
