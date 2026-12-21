// The options a formula fit was given (weights, offset, family, contrasts, levels, ...), for the refits of step,
// drop1, add1 and mediate's bootstrap. Kept in the result, as its field `fitOptions` (a frozen shallow copy): plain
// data (the options are checked against their keys, none takes a function), so that a copy of the result (a spread,
// structuredClone, JSON) is refitted as the result itself, and a fit made by one bundle of rStats.js (dist/rstats.js)
// is recognised by another (dist/causal.js).
//
// Written for rStats.js (no ported code).

/** Records the options of a fit (a shallow copy, its field `fitOptions`) and returns the fit */
export function setFitOptions<T extends object>(fit: T, options: object): T {
  (fit as { fitOptions?: object }).fitOptions = Object.freeze({ ...options });
  return fit;
}

/** The options a fit was given, if it came from lm or glm with a formula */
export function fitOptions(fit: object): Readonly<Record<string, unknown>> | undefined {
  const o = (fit as { fitOptions?: unknown }).fitOptions;
  return typeof o === "object" && o !== null ? (o as Readonly<Record<string, unknown>>) : undefined;
}
