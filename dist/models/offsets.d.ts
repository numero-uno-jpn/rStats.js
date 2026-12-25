import { type FormulaNode } from "./formula.js";
/** The offset of each row: the formula's offset() terms (Design.offset) plus the option's values of the same rows */
export declare function addOffsets(formula: readonly number[] | undefined, option: readonly number[] | undefined): number[] | undefined;
/** The offset() terms of a formula as written (`"offset(log(t))"`), for a refit whose formula is built from term labels */
export declare function offsetTerms(formula: string | FormulaNode | undefined): string[];
/** An error for a function without offsets, rather than a result that leaves them out */
export declare function rejectOffsets(formula: string | FormulaNode | undefined, fn: string): void;
