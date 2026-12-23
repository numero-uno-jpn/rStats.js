// State kept with a result object that is not part of its data: caches (the same values can be computed again) and
// values that are not plain data (functions, the working state of an optimisation). A non-enumerable property under a
// registered symbol: not listed, not in JSON, not carried by a spread (`{ ...fit }`) or structuredClone, and the same
// key for every copy of the library on a page (dist/rstats.js and the per-area bundles). The state that later
// functions need and that is plain data is a field of the result instead (formulaInfo, usedRows, ...), so that a copy
// of a result (spread, JSON) works as the result itself.
//
// Written for rStats.js (no ported code).

const keyOf = (name: string): symbol => Symbol.for(`rstats.js:${name}`);

/**
 * The names of the fields of results that hold the state later functions need (plain data, see above). format()
 * does not show them: they are for the functions, not the reader, and the text of a result is as it was when they
 * were kept out of the result. Each name is used for such a field only (no result has a field of the name for
 * anything else).
 */
export const STATE_FIELDS: ReadonlySet<string> = new Set([
  "formulaInfo", "formulaState", "fitOptions", "inputRowCount", "usedRows", "weightExponent",
  // survival
  "survInfo", "logBfitj", "residualInputs", "coxFrame", "varUnits", "coxZphData", "formulaParts", "numericState", "waldState",
  // ordinal, likelihood and smoothing
  "clmState", "clmmState", "polrCovariance", "standardErrors", "loessState",
  // analysis-of-variance tables and sandwich covariances
  "scaledTable", "strataState", "summaryWarnings", "scaledVcov",
  // meta-analysis
  "refitInputs", "mhTables", "mvModel", "escalcMeasure",
  // ROC curves and time series
  "rocData", "timeRocData", "scaledFit", "arScale",
]);

/** A shallow copy of a plain object without the fields of STATE_FIELDS (the object itself when it has none) */
export function withoutStateFields<T extends object>(x: T): T {
  if (!Object.keys(x).some((k) => STATE_FIELDS.has(k))) return x;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(x)) if (!STATE_FIELDS.has(k)) out[k] = v;
  return out as T;
}

/**
 * Keeps `value` with `target` under `name` (not enumerable; replaces an earlier value). An object that cannot take a
 * property (frozen or sealed by the caller) keeps nothing: what it would keep is then computed again, or its absence
 * is the error of a copy
 */
export function attachState<T>(target: object, name: string, value: T): void {
  if (!Object.isExtensible(target)) return;
  Object.defineProperty(target, keyOf(name), { value, enumerable: false, configurable: true, writable: false });
}

/** The value kept with `target` under `name`, if any */
export function stateOf<T>(target: object, name: string): T | undefined {
  return (target as Record<symbol, T | undefined>)[keyOf(name)];
}
