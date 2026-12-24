import { formulaCalls, type FormulaNode, type ParsedFormula } from "./formula.js";
import { type FormulaState } from "./formulaExpr.js";
import type { DataFrame } from "./modelFrame.js";
import { type ColumnPart, type Design, type DesignContrast } from "./modelMatrix.js";
/** What a formula fit keeps to build its model matrix on new data. */
export interface FormulaModelInfo {
    /** The right-hand side with `.` expanded (and without the parts the fit handles itself) */
    rhs: FormulaNode;
    intercept: boolean;
    state: FormulaState;
    /** The levels of the factors of the fit (plain columns and calls) */
    xlevels: Record<string, string[]>;
    contrasts?: Record<string, DesignContrast>;
    colNames: string[];
    /** The fit's offset argument when it named a column (evaluated on new data too, as R) */
    offsetColumn?: string;
    /** glm: the offset option was given as an array, whose values for new rows are not known */
    offsetArray?: boolean;
    /** The data frame given to the fit (the same object: the reference grids of emmeans read its variables) */
    data?: DataFrame;
    /** 0-based indices of the rows of `data` the fit used */
    rows?: number[];
}
/** The information of a fit's design for predictions (rhs as used, `.` expanded with the fit's data columns) */
export declare function formulaModelInfo(parsed: ParsedFormula, d: Design, data: DataFrame, contrasts?: Record<string, DesignContrast>, rhs?: FormulaNode | undefined): FormulaModelInfo;
/**
 * Keeps the information with a fit, as its field `formulaInfo` (plain data: a copy of the fit, by a spread or JSON,
 * has it too)
 */
export declare function attachFormulaInfo<T extends object>(fit: T, info: FormulaModelInfo): T;
/** The information kept with a fit, if it was fitted from a formula */
export declare function formulaInfoOf(fit: object): FormulaModelInfo | undefined;
/** Whether a value is a data frame (an object of columns) rather than a matrix or a vector */
export declare const isDataFrame: (v: unknown) => v is DataFrame;
/**
 * What each column of a fit's model matrix stands for (see {@link ColumnPart}) and which columns of the data each part
 * reads, from the data and rows of the fit. The columns are those of `colNames`, aliased ones included; `x` holds their
 * values, one array per row.
 */
export declare function fitColumns(info: FormulaModelInfo, data: DataFrame, rows: readonly number[]): {
    x: number[][];
    parts: ColumnPart[][];
    columnsOf: (variable: string) => readonly string[];
    calls: ReturnType<typeof formulaCalls>;
    offsets: string[];
};
/** The rows `rows` of a data frame (a column too short for them is left as it is) */
export declare function dataRows(data: DataFrame, rows: readonly number[]): DataFrame;
/**
 * New data with "" (an empty cell) as the missing value null wherever the fit cannot have met it as a value: a column
 * that the fit read as numbers, or a factor without the level "". `levels` are those of the fit's factors (by variable,
 * such as "g" or "factor(g)"), `data` the fit's data where it is at hand: a column of strings holding "" may be
 * compared with "" in a call, and stays; a fit that does not keep its data keeps the names of those columns instead
 * ({@link blankColumns}). `newdata` itself when there is nothing to change
 */
export declare function blankCells<T>(newdata: T, levels: Readonly<Record<string, readonly unknown[]>>, data: object | readonly string[] | undefined): T;
/** The columns of strings of a fit's data that hold "" as a value, as an option of the fit's model (none: no field) */
export declare function blankColumns(data: DataFrame): {
    blankColumns?: string[];
};
/** An error for a value of a factor's column in new data that is none of the fit's levels */
export declare function checkNewLevels(name: string, column: ArrayLike<unknown>, levels: readonly string[]): void;
/**
 * The rows of the fit's model matrix for new data (one per row of `newdata`, NaN where a value is missing) and the
 * offset of each row (0 without offset() terms, NaN where missing).
 */
export declare function predictionMatrix(info: FormulaModelInfo, newdata: DataFrame): {
    x: number[][];
    offset: number[];
    n: number;
    warnings: string[];
};
/**
 * Without an intercept the first factor of a formula has an indicator for every level and so holds the constant; the
 * columns left when that term is taken out of the fit's matrix are those of the later factors' contrasts, a space that
 * the formula without the term does not have (y ~ h + g - 1 without h would be "g with the mean of level a fixed at
 * 0"). This gives the model matrix of the formula with the terms `labels` alone (and no intercept) on the fit's rows,
 * when its column space is inside that of the fit's matrix `x` and differs from that of its columns `cols`; else
 * undefined, and the columns are the reduced model (R's drop1 and car's Anova take the columns in every case).
 * The rank is judged on the rows of positive weight.
 */
export declare function marginalDesign(fit: object, labels: readonly string[], x: readonly (readonly number[])[], cols: readonly number[], weights?: ArrayLike<number>): number[][] | undefined;
/** The variables of a fit's formula (columns and calls), those of each term, and the columns that a variable reads */
export declare function termVariables(info: FormulaModelInfo): {
    variables: string[];
    terms: string[][];
    columnsOf: (variable: string) => readonly string[];
};
/**
 * Keeps the state of a fit's calls with the fit, as its field `formulaState` (for the fits whose predictions rebuild
 * their own design; nothing for a fit without calls)
 */
export declare function setFormulaState<T extends object>(fit: T, state: FormulaState): T;
/** The design option that makes a prediction reuse the state of the fit's calls (none for a fit without calls) */
export declare function predictionState(fit: object): {
    formulaState?: FormulaState;
};
