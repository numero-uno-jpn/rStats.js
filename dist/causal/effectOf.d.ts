import { fitColumns, type FormulaModelInfo } from "../models/formulaPredict.js";
import type { DataFrame } from "../models/modelFrame.js";
/**
 * The model with the coefficients' variables `names` that are expressions as columns of the data, under their names. A
 * place of the model has the expression where it stands by itself: as a term or in a product of terms, as the argument of
 * a call, or in its own parentheses (`I((M - pre) * G)`, `offset(M - pre)`), but not as a part of a longer sum or product
 * (`I(M - pre + C)`). Column names, `I(M)` and `factor(M)` are spellings of the column M and stay, as do the columns of
 * poly(), ns() and bs()
 */
export declare function asColumns(info: FormulaModelInfo, data: DataFrame, rows: readonly number[], names: readonly string[]): {
    info: FormulaModelInfo;
    data: DataFrame;
};
/** A model as the functions of the data that its columns are */
export interface EffectModel {
    info: FormulaModelInfo;
    /** The data on the rows of the fit */
    data: DataFrame;
    n: number;
    /** The columns by row, and last the offset where the model has one */
    x: number[][];
    parts: ReturnType<typeof fitColumns>["parts"];
    columnsOf: (variable: string) => readonly string[];
    /** The columns with an estimated coefficient, in order */
    kept: number[];
    /** The place of the offset among the columns (-1 without one) */
    offset: number;
}
export declare function effectModel(info: FormulaModelInfo, data: DataFrame, rows: readonly number[], coefficients: ArrayLike<number>): EffectModel;
/** Whether a column of the data holds numbers (booleans and strings are the levels of factors) */
export declare const isNumeric: (model: EffectModel, name: string) => boolean;
/** The columns of the data that a column of the model reads */
export declare const readsOf: (model: EffectModel, j: number) => string[];
/** The name of a column of the model, by its variables */
export declare const labelOf: (model: EffectModel, j: number | undefined) => string;
/**
 * The result of {@link effectOf}: the other columns that change with the column in proportion, with these proportions, and
 * those that are another function of it alone; or the terms with which it has no single effect
 */
export type Effect = {
    ok: true;
    proportions: Map<number, number>;
    curved: number[];
} | {
    ok: false;
    terms: number[];
};
/**
 * The effect of the column j by the definition at the top of the file. `apart` are columns that the caller accounts for
 * itself (the interaction with the moderator); `held` is a column of the data that is held (the moderator): an interaction
 * with it is none
 */
export declare function effectOf(model: EffectModel, j: number, options?: {
    apart?: readonly number[];
    held?: string;
}): Effect;
/**
 * Whether the columns `js` are combinations of the model's estimated columns as functions of the data, not only on the
 * rows of the fit: x beside I(x - z) and z, but not x:z where z is constant in the data
 */
export declare function isCombination(model: EffectModel, js: readonly number[]): boolean;
/**
 * The change of the columns `ks` of the model for one unit of the column j, with `fixed` at given values: the weights of
 * the coefficients in the effect of j, 0 for all other columns. Undefined where it differs between rows or values of j
 */
export declare function effectWeights(model: EffectModel, j: number, ks: readonly number[], fixed: Readonly<Record<string, number>>): number[] | undefined;
