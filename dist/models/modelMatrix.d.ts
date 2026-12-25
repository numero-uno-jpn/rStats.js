import { type FormulaNode, type ParsedFormula, type Terms } from "./formula.js";
import { type Expr, type FormulaState } from "./formulaExpr.js";
import { type DataFrame, type FrameVariable, type ModelFrame } from "./modelFrame.js";
import type { Sample } from "../htest/types.js";
import type { LevelsOption } from "../internal/levels.js";
/**
 * A contrast of a factor: R's `contr.treatment`, `contr.sum` or `contr.helmert`.
 *
 * @category Linear models and ANOVA
 */
export type ContrastName = "contr.treatment" | "contr.sum" | "contr.helmert";
/**
 * Options for {@link modelMatrix}.
 *
 * @category Linear models and ANOVA
 */
export interface ModelMatrixOptions {
    /**
     * A contrast per factor (default `"contr.treatment"`); a boolean variable takes it too. A name that is not a
     * variable of the formula gives the warning `variable 'B' is absent, its contrast will be ignored`; a numeric
     * variable (the response too) is an error.
     */
    contrasts?: Record<string, ContrastName>;
    /**
     * The order of the levels of a factor (`{ A: ["c", "a", "b"] }`), as `factor(x, levels = ...)` in R: values not
     * among them are missing (their rows dropped). Values are matched by their text as R's `as.character` writes them,
     * so numbers and booleans may be given (`{ dose: [10, 1, 5] }`, `{ smoker: [true, false] }`); the empty string is
     * missing and cannot be a level.
     */
    levels?: LevelsOption;
}
/**
 * Result of {@link modelMatrix}.
 *
 * @category Linear models and ANOVA
 */
export interface ModelMatrixResult {
    /** Column names, such as `"(Intercept)"`, `"Ab"`, `"Ab:Bq"`, `"x"`. */
    colNames: string[];
    /** The term of each column (0 for the intercept, 1 for the first term). */
    assign: number[];
    /** The model matrix (array of rows). */
    x: number[][];
    /** 0-based indices of the rows of the data used (rows with a missing value are dropped). */
    rows: number[];
    /** Labels of the terms (variables joined by `:`). */
    termLabels: string[];
    /** Degree of each term. */
    order: number[];
    /** Whether the model has an intercept. */
    intercept: boolean;
    /** The variables of the formula, the response first. */
    variables: string[];
    /** R's factors attribute: one array per variable, one code per term (0 not in it, 1 contrasts, 2 indicators). */
    factors: number[][];
    /** R's warnings. */
    warnings: string[];
}
/**
 * A contrast the internal model-matrix code accepts: those of {@link ContrastName} and R's `contr.poly` (orthogonal
 * polynomials in the level scores 1, 2, ..., columns `.L`, `.Q`, `.C`, `^4`, ...), which lmer's fixed effects may use.
 *
 * @category Regression
 */
export type DesignContrast = ContrastName | "contr.poly";
/** A contrast matrix (one row per level) and its column names */
export declare function contrastMatrix(levels: readonly string[], contrast: DesignContrast | "indicators"): {
    m: number[][];
    names: string[];
};
/** The part of a column of a model matrix that one variable of its term gives (see {@link Design.columnParts}) */
export interface ColumnPart {
    /** The variable: a column of the data or a call */
    variable: string;
    /** The part's name, as in the column's name (`x`, `gB`, `poly(x, 2)1`) */
    name: string;
    /** The place of the column among those of the variable */
    index: number;
    /** For a factor: its levels, the column's value for each, and whether the coding has one indicator per level */
    factor?: {
        levels: string[];
        values: number[];
        indicators: boolean;
    };
}
/** A model matrix with what the fits need. */
export interface Design {
    terms: Terms;
    frame: ModelFrame;
    /** The model matrix (array of rows) */
    x: number[][];
    colNames: string[];
    assign: number[];
    /** The response's values (rows kept), if the formula has one */
    y?: number[];
    warnings: string[];
    /**
     * The rows of this model matrix for other values of the variables (prediction): one entry per variable of `frame`
     * (`undefined` for those that no term with columns uses), a factor's codes indexing this frame's levels, a negative
     * code (or NaN) for a missing value, which makes that row's columns of the variable NaN. The terms, codes and
     * contrasts are this design's.
     */
    rowsOf: (variables: readonly (FrameVariable | undefined)[], nRows: number) => number[][];
    /**
     * The parts of each column, in the order of `colNames` (none for the intercept): what a column stands for, which its
     * name does not tell (`G2` is a numeric column or the level "2" of `G`, and a level may hold ":")
     */
    columnParts: () => ColumnPart[][];
    /** What the calls of the formula learned from the data (poly, scale, ns, bs, factor): reused for predictions */
    formulaState: FormulaState;
    /** The sum of the `offset()` variables (rows kept), if the formula has any */
    offset?: number[];
    /** The number of rows of the data the frame was formed from (that of the variables used: {@link usedRowCount}) */
    rowCount: number;
}
/** Options of {@link design} */
export interface DesignOptions extends Omit<ModelMatrixOptions, "contrasts"> {
    /** A contrast per factor, as {@link ModelMatrixOptions.contrasts} (`contr.poly` too) */
    contrasts?: Record<string, DesignContrast>;
    weights?: Sample | string;
    dropUnusedLevels?: boolean;
    /** Rows not among the given levels of an inner column, by variable (the model frame's option notInLevels) */
    notInLevels?: Readonly<Record<string, readonly boolean[]>>;
    /** Arguments whose NaN drops a row (the model frame's option missingIn) */
    missingIn?: Readonly<Record<string, readonly number[]>>;
    /** Contrast used for every factor instead of `contrasts` (the error model of aov) */
    allContrasts?: DesignContrast;
    /** The intercept flag to use instead of the formula's (the error model of aov) */
    intercept?: boolean;
    /** More variables whose missing values drop rows (the rest of the formula, for the error model of aov) */
    extraVariables?: readonly string[];
    /** The part of the formula whose calls among `extraVariables` are evaluated (the treatment part, for aov) */
    extraCallsRhs?: FormulaNode;
    /**
     * The variables a name of `contrasts` may refer to without the warning that it is absent (default: the variables
     * of the whole formula, the response included; lmer passes those of the fixed-effects part, aov with Error() those
     * of the formula without the Error() term)
     */
    contrastVariables?: readonly string[];
    /** Accept a response of any type, without `y` unless it is numeric (modelMatrix, as R's model.matrix) */
    anyResponse?: boolean;
    /** Variables of several columns given directly (as modelFrame's `matrices`) */
    matrices?: Record<string, {
        cols: readonly (readonly number[])[];
        names: readonly string[];
    }>;
    /**
     * The state of a fit's calls: the data are new data for a prediction, the calls reuse what they learned in the fit
     * (safe prediction), factor() levels not seen in the fit are an error, and infinite values are allowed
     */
    formulaState?: FormulaState;
}
/** A data frame with the values of the calls of a formula added as columns (and matrices), as R's model.frame */
export interface EvaluatedCalls {
    data: DataFrame;
    matrices: Record<string, {
        cols: number[][];
        names: string[];
    }>;
    levels: Record<string, string[]>;
    state: FormulaState;
    warnings: string[];
    /** The labels of the calls evaluated */
    labels: string[];
}
/**
 * The number of rows of the variables `names` of a model frame (a call, by its label in `calls`, by the columns it
 * reads): the length of the first that is a column of the data; undefined when none is
 */
export declare function usedRowCount(names: readonly string[], calls: ReadonlyMap<string, Expr>, data: DataFrame): number | undefined;
/**
 * Evaluates the calls (by label) on the data: each becomes a column (numbers, logicals, strings, or a factor with
 * its levels) or a matrix (poly, ns, bs), over all the rows of the data (R evaluates them before dropping the rows
 * with missing values). With `state`, the calls reuse it (prediction); otherwise they record what they learn.
 */
export declare function evaluateCalls(calls: ReadonlyMap<string, Expr>, data: DataFrame, state?: FormulaState, names?: readonly string[], columnLevels?: DesignOptions["levels"]): EvaluatedCalls;
/**
 * The model matrix of a parsed formula on the data.
 *
 * @param rhs The right-hand side to use (default: the formula's; aov passes it without the Error() term).
 */
export declare function design(parsed: ParsedFormula, data: DataFrame, options?: DesignOptions, rhs?: FormulaNode | undefined): Design;
/**
 * The model matrix of a formula on a data frame, with the attributes of R's `terms()`. Equivalent to R's
 * `model.matrix(formula, data)`. With `contrasts.arg`, together with `attr(terms(formula), ...)`.
 *
 * Rows with a missing value (`null`, or `NaN` in a numeric column) in any variable of the formula are dropped first.
 * Strings are factors of the values in the rows kept (sorted by code point), unless `levels` gives the levels, which
 * are then all kept even without a row (their columns are 0); booleans are factors with always the two levels FALSE
 * and TRUE; numbers are numeric. The response may be of any type: it only drops its rows with a missing value.
 *
 * @param formula A formula such as `"y ~ A * B"`, `"y ~ x + A - 1"` or `"~ A"`.
 * @param data The data frame: an object of columns.
 * @param options See {@link ModelMatrixOptions}.
 *
 * @example
 * ```ts
 * const m = modelMatrix("y ~ A", { y: [1, 2, 3, 4], A: ["a", "b", "a", "b"] });
 * m.colNames; // ["(Intercept)", "Ab"]
 * m.x;        // [[1, 0], [1, 1], [1, 0], [1, 1]]
 * ```
 *
 * @category Linear models and ANOVA
 */
export declare function modelMatrix(formula: string, data: DataFrame, options?: ModelMatrixOptions): ModelMatrixResult;
