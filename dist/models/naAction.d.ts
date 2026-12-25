import { Usage, type DataUsageResult } from "../internal/dataUsage.js";
/**
 * A missing-value action: R's `na.omit` (the default), `na.exclude` or `na.fail`.
 *
 * @category Linear models and ANOVA
 */
export type NaAction = "omit" | "exclude" | "fail";
/**
 * The rows of the input left out of a fit for a missing value (R's attribute `na.action`), absent from a result when
 * no row was left out.
 *
 * @category Linear models and ANOVA
 */
export interface NaActionInfo {
    /** `"omit"` (the per-row outputs have one value per row used) or `"exclude"` (padded with NaN to the input rows) */
    type: "omit" | "exclude";
    /** The 0-based indices of the input rows left out */
    omitted: number[];
    /** The number of input rows */
    nInput: number;
}
/**
 * The option of the fitting functions for the rows with a missing value.
 *
 * @category Linear models and ANOVA
 */
export interface NaActionOptions {
    /**
     * The rows with a missing value (NaN, or null in a data frame) in a variable of the model: `"omit"` (default)
     * leaves them out, `"exclude"` leaves them out and pads the per-row outputs of the extractors (residuals, fitted
     * values, influence measures, predictions without new data) with NaN at those rows, `"fail"` throws "missing
     * values in object". R's `na.action = na.omit`, `na.exclude`, `na.fail`.
     */
    naAction?: NaAction;
}
/**
 * The option of the formula forms of the tests for the rows with a missing value (a test has no per-row output, so
 * there is no `"exclude"`).
 *
 * @category Hypothesis tests
 */
export interface TestNaActionOptions {
    /**
     * With a formula: the rows with a missing value in a variable of the formula are left out (`"omit"`, default) or
     * make the test throw "missing values in object" (`"fail"`). R's `na.action = na.omit` and `na.fail`. Not used
     * with vectors.
     */
    naAction?: "omit" | "fail";
}
/**
 * The field of a fit that records the rows left out for a missing value.
 *
 * @category Linear models and ANOVA
 */
export interface NaActionResult extends DataUsageResult {
    /** The input rows left out for a missing value and the action (absent when none was left out). R's `na.action`. */
    naAction?: NaActionInfo;
}
/** The option `naAction` checked (default "omit"); the tests take only "omit" and "fail" (no per-row output) */
export declare function naActionOption(value: unknown, fn: string, withExclude?: boolean): NaAction;
/** R's na.fail: an error when rows were dropped for a missing value (`kept` rows of `nInput`) */
export declare function naFail(action: NaAction, kept: number, nInput: number | undefined): void;
/**
 * The input rows (0-based) of weight 0 that a fit leaves out of its estimation although no value is missing (nls),
 * recorded in its dataUsage as "zeroWeight". Kept under a symbol, out of the fit's fields. An output that leaves them
 * out (one value per row of positive weight) is padded with NaN there by naResid under "exclude", so that it keeps
 * one value per input row; nls's own residuals and fitted values keep those rows since 1.47.0, as R's (D1447).
 */
export declare const ZERO_WEIGHT_ROWS: unique symbol;
/**
 * Records the rows dropped (those of `0..nInput-1` not in `rows`) in the field `naAction` of a fit and the counts of
 * the rows used and left out in its field `dataUsage` (1.46.0, with the reasons recorded in `sink`, by default the
 * sink set by withUsage), and returns it. Without `nInput` (a fit of vectors given without their number), the rows used
 * are all the input.
 */
export declare function recordNaAction<T extends object>(fit: T, action: NaAction, rows: readonly number[], nInput: number | undefined, sink?: Usage | undefined): T;
/** The 0-based input rows a fit used, from its field `rows` or `model.rows` (undefined when it has neither) */
export declare function rowsUsed(fit: object): readonly number[] | undefined;
/** The number of rows of a data frame (its first column), or undefined */
export declare function frameRows(data: object): number | undefined;
/**
 * The action applied after a fit whose rows used are known (`rows`, or found by rowsUsed): "fail" throws when a row
 * was left out, otherwise the rows left out are recorded. The fit is returned.
 */
export declare function finishNaAction<T extends object>(fit: T, action: NaAction, nInput: number | undefined, rows?: readonly number[] | undefined, sink?: Usage | undefined): T;
/**
 * finishNaAction with the option read from the options and the number of input rows from the data frame. `fit` is the
 * fit, or a function that fits (1.46.0): run with a sink of dataUsage, so that the reasons of the rows its model frame
 * leaves out are known.
 */
export declare function withNaAction<T extends object>(fit: T | (() => T), options: {
    naAction?: unknown;
} | undefined, data: object, fn: string, rows?: readonly number[] | (() => readonly number[] | undefined), explain?: (sink: Usage) => void): T;
/**
 * Runs f (the part of a fit that makes its model frame) with a sink of dataUsage, whose number of input rows is that of
 * the first model frame made
 */
export declare function frameUsage<T>(f: (sink: Usage) => T): {
    value: T;
    sink: Usage;
};
/** The options without naAction, for a fitting function's inner calls (which check their keys) */
export declare function withoutNaAction<T extends object | undefined>(options: T): T;
/** The same for a fit that records the rows used as booleans per input row (glm's usedRows) */
export declare function recordNaActionMask<T extends object>(fit: T, action: NaAction, used: readonly boolean[] | undefined, sink?: Usage): T;
/**
 * Pads a per-row output of a fit with missing values at the input rows that the fit left out, when the fit was made
 * with `naAction: "exclude"`; otherwise returns the values as they are (a copy). A vector gets NaN, an array of rows
 * a row of NaN (of the width of the first row), an array of strings or labels `null`. Values whose length is not the
 * number of rows used are returned unchanged. Equivalent to R's `naresid()`.
 *
 * @param fit A fitted model (its field `naAction`).
 * @param values One value (or one row) per row used in the fit.
 * @returns One value per input row.
 *
 * @example
 * ```ts
 * const fit = lm("y ~ x", { x: [1, 2, 3, 4], y: [2, NaN, 5, 8] }, { naAction: "exclude" });
 * naResid(fit, [0.1, -0.2, 0.1]); // [0.1, NaN, -0.2, 0.1]
 *
 * ```
 * @category Linear models and ANOVA
 */
export declare function naResid<T>(fit: object, values: ArrayLike<T>): (T | number | null)[];
/** The value of a row left out: given (R pads hat values and dfbeta with 0), or chosen by the type */
type PadFill = number | boolean | null;
/**
 * The output of a per-row extractor padded for a fit made with "exclude": an array of one value (or row) per row used.
 * Anything else is returned as it is (an object's per-row fields are padded by padFields, named). `fill` is the value
 * of the rows left out (default NaN; R's hat values and dfbeta(s) have 0). `weights` (one per row used) are given for
 * an output that also leaves out the rows of weight 0.
 */
export declare function padOut<T>(fit: object, value: T, fill?: PadFill, weights?: ArrayLike<number>): T;
/** padOut for a prediction: padded only without new data (R's napredict); an object's fields `fit` and `seFit` */
export declare function padPrediction<T>(fit: object, newdata: unknown, value: T): T;
/** naResid for a numeric vector, typed */
export declare const padRows: (fit: object, values: ArrayLike<number>) => number[];
/** naResid for an array of rows, typed */
export declare const padRowArrays: (fit: object, values: readonly (readonly number[])[]) => number[][];
/**
 * Pads the named per-row fields of an object (a copy; fields absent or of another length are left as they are), with
 * padOut's `fill` and `weights`. The fields are named, never guessed by their length (a field of another kind, such as
 * the names of the coefficients, can have the length of the rows, 1.43.0 review).
 */
export declare function padFields<T extends object>(fit: object, obj: T, fields: readonly (keyof T)[], fill?: PadFill, weights?: ArrayLike<number>): T;
/** The line of a summary about the rows left out (R's naprint), or undefined when none were */
export declare function naPrintCount(fit: object): number | undefined;
export {};
