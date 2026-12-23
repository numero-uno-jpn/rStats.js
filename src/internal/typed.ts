// Typed arrays in the place of arrays, where the generated lines of missing.ts do not reach (arguments whose types hold
// labels, null, data frames or objects): the functions read the same numbers from them as from arrays.
//
// Written for rStats.js, no ported code.

const isTyped = (v: unknown): v is ArrayLike<number> => ArrayBuffer.isView(v) && !(v instanceof DataView);

/** A typed array, also as a row of an array, as a plain array; anything else as it is (null stays null) */
export function plainArrays<T>(x: T): T {
  if (Array.isArray(x)) return x.some((v) => typeof v !== "number" && (isTyped(v) || Array.isArray(v))) ? (x.map(plainArrays) as T) : x;
  return isTyped(x) ? (Array.from(x) as T) : x;
}

/**
 * A column of a data frame: a Float64Array stays one (the data functions keep it), another typed array (Int32Array,
 * ...) becomes a Float64Array; anything else as it is
 */
export function float64Column<T>(x: T): T {
  return isTyped(x) && !(x instanceof Float64Array) ? (Float64Array.from(x) as T) : x;
}

/** A data frame with its typed columns as Float64Array (float64Column); itself when there is none to change */
export function float64Columns<T>(data: T): T {
  if (typeof data !== "object" || data === null || Array.isArray(data) || ArrayBuffer.isView(data)) return float64Column(data);
  let out: Record<string, unknown> | undefined;
  for (const [k, v] of Object.entries(data)) {
    const w = float64Column(v);
    if (w !== v) (out ??= { ...(data as Record<string, unknown>) })[k] = w;
  }
  return (out ?? data) as T;
}

/** A record of columns (covariates) with its typed columns as plain arrays; itself when there is none */
export function plainColumns<T>(data: T): T {
  if (typeof data !== "object" || data === null || Array.isArray(data) || ArrayBuffer.isView(data)) return data;
  let out: Record<string, unknown> | undefined;
  for (const [k, v] of Object.entries(data)) if (isTyped(v)) (out ??= { ...(data as Record<string, unknown>) })[k] = Array.from(v);
  return (out ?? data) as T;
}

/**
 * A matrix given as a matrix object of this library ({ rows, cols, values }, as the points of cmdscale): its values as
 * plain arrays (the names are not carried); anything else as it is
 */
export function matrixValues<T>(x: T): T {
  const t = x as { rows?: unknown; cols?: unknown; values?: unknown } | null;
  if (typeof t !== "object" || t === null || Array.isArray(t) || t.rows === undefined || t.cols === undefined || !Array.isArray(t.values)) return x;
  return t.values.every((r) => Array.isArray(r) || isTyped(r)) ? (plainArrays(t.values) as T) : x;
}
