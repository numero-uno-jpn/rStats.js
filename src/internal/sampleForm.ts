// Errors for data given to a test in another test's form (an array of groups where two samples are taken, group
// labels where numbers are taken): they gave NaN, another number or an error from deep inside.
//
// Written for rStats.js, no ported code.

/** A label among the values: a string that is not the text of a number */
const isLabel = (v: unknown): boolean => typeof v === "string" && v !== "" && v !== "NA" && v !== "NaN" && Number.isNaN(Number(v));

/**
 * Throws unless `v` is a sample: not a string (the key of a Map's forEach), an array without arrays in it and without strings that are no numbers. `form` says
 * how the function takes its data.
 */
export function checkSample(v: unknown, name: string, form: string): void {
  if (v === undefined || typeof v === "string" || (Array.isArray(v) && v.some((e) => Array.isArray(e) || ArrayBuffer.isView(e) || isLabel(e)))) {
    throw new TypeError(`'${name}' must be an array of numbers: ${form}`);
  }
}

/** Throws when the group labels, one per value, are not given */
export function checkLabels(g: unknown, form: string): void {
  if (!Array.isArray(g) && !ArrayBuffer.isView(g)) throw new TypeError(`'g' is required, one group label per value: ${form}`);
}

/** Throws unless `y` is a matrix: an array of rows */
export function checkBlocks(y: unknown, fn: string): void {
  if (!Array.isArray(y) || (y.length > 0 && !Array.isArray(y[0]))) {
    throw new TypeError(`'y' must be a matrix, one row per block and one column per group: ${fn}(y), or ${fn}("y ~ g | b", data)`);
  }
}
