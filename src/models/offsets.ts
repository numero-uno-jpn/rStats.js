// The offsets of a model formula, in one place (1.49.2: fits and the functions working on them lost offset() terms).
// design() (modelMatrix.ts) is the only code that evaluates them: Design.offset is the sum of the formula's distinct
// offset() terms (an offset() written twice counts once, as in R) over the rows of the model frame, in which a row with
// a missing offset is dropped. A fit takes its offsets from there; here are the sum with an `offset` option, the labels
// a refit must carry over into its formula, and the error of the functions that have no offsets.
//
// Written for rStats.js (no ported code).

import { offsetVariables, parseFormula, type FormulaNode } from "./formula.js";

/** The offset of each row: the formula's offset() terms (Design.offset) plus the option's values of the same rows */
export function addOffsets(formula: readonly number[] | undefined, option: readonly number[] | undefined): number[] | undefined {
  if (formula === undefined) return option?.slice();
  return option === undefined ? formula.slice() : option.map((o, i) => o + formula[i]!);
}

/** The offset() terms of a formula as written (`"offset(log(t))"`), for a refit whose formula is built from term labels */
export function offsetTerms(formula: string | FormulaNode | undefined): string[] {
  return offsetVariables(typeof formula === "string" ? parseFormula(formula, true, true, true).rhs : formula);
}

/** An error for a function without offsets, rather than a result that leaves them out */
export function rejectOffsets(formula: string | FormulaNode | undefined, fn: string): void {
  if (offsetTerms(formula).length > 0) throw new RangeError(`offset() terms are not supported by ${fn}`);
}
