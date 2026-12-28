import type { Sample } from "../htest/types.js";
import { type LevelValue } from "../internal/levels.js";
/**
 * A data frame: an object of columns of equal length. `null` (and `NaN` in a numeric column) is a missing value.
 *
 * @category Data frames
 */
export type DataFrame = Record<string, readonly (number | string | boolean | null)[] | Float64Array>;
/** A variable of a model frame: numeric values, or a factor (level index per row). */
export type FrameVariable = {
    kind: "numeric";
    values: number[];
} | {
    kind: "factor";
    levels: string[];
    codes: number[];
}
/** A variable of several columns (poly(), ns(), bs()): one array of values per column, rows kept */
 | {
    kind: "matrix";
    colNames: string[];
    columns: number[][];
};
/** Result of {@link modelFrame}. */
export interface ModelFrame {
    /** 0-based indices of the rows of the data that were kept. */
    rows: number[];
    /** One entry per variable (in the order given), restricted to the rows kept. */
    variables: FrameVariable[];
    /** The weights of the rows kept (absent without weights). */
    weights?: number[];
}
/** Options for {@link modelFrame}. */
export interface ModelFrameOptions {
    /**
     * The order of the levels of factors (`factor(x, levels = ...)`); values not among them are missing. The levels are
     * matched by their text as R's as.character writes them (numbers with 15 digits, booleans "TRUE" / "FALSE"), so
     * numbers and booleans may be given as well as strings (1.46.0). A missing value (null, NaN, the empty string) is not
     * a level, and an empty string in the column is missing (the user's decision (a)-1 of 2026-12-16).
     */
    levels?: Readonly<Record<string, readonly LevelValue[]>>;
    /** Weights: an array parallel to the rows of the data, or the name of a numeric column. */
    weights?: Sample | string;
    /** Drop the levels of the columns with `levels` given that have no row left (not those of boolean columns). */
    dropUnusedLevels?: boolean;
    /** Variables of several columns (the calls poly(), ns(), bs() of a formula), by name; a row is missing when any column is NaN */
    matrices?: Record<string, {
        cols: readonly (readonly number[])[];
        names: readonly string[];
    }>;
    /**
     * Rows of variables made from a column with levels given (the survival formulas' Surv event, strata(), cluster(),
     * frailty()) that are missing because the value is not among those levels: dataUsage records them as "notInLevels"
     */
    notInLevels?: Readonly<Record<string, readonly boolean[]>>;
    /**
     * Values over all rows of arguments that are no variable of `names` (the mixed models' offset, mustart and
     * etastart), by the name R's model frame gives them ("(offset)"): a row is missing where one is NaN, and dataUsage
     * records it as "missing" in that name
     */
    missingIn?: Readonly<Record<string, readonly number[]>>;
}
/** Comparison of strings by code point (not by UTF-16 code unit) */
export declare function compareCodePoints(a: string, b: string): number;
/**
 * A factor variable of a model frame with only the levels that occur in its rows (in level order), for functions
 * that group the rows by it: a boolean column keeps both levels in the frame, but its groups are the values present.
 */
export declare function presentLevels(v: {
    levels: readonly string[];
    codes: readonly number[];
}): {
    levels: string[];
    codes: number[];
};
/**
 * The model frame of the given variables: each variable taken from the data, the rows with a missing value in any
 * of them (or in the weights) dropped.
 *
 * Errors as R: `object 'Q' not found` for a variable that is not a column, `variable lengths differ (found for 'x')`
 * for columns of different lengths.
 */
export declare function modelFrame(data: DataFrame, names: readonly string[], options?: ModelFrameOptions): ModelFrame;
