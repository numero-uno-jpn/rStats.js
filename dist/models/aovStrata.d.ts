import { type FormulaNode, type ParsedFormula } from "./formula.js";
import type { LmFormulaOptions } from "./lm.js";
import type { DataFrame } from "./modelFrame.js";
import type { ScaledTable } from "./scaledTables.js";
import type { StrataState } from "./aovStrataTables.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * The table of one error stratum, as `summary(aov(...))` prints it.
 *
 * @category Linear models and ANOVA
 */
export interface AovStratum {
    /** `"Error: id"`, `"Error: id:W"`, `"Error: Within"`. */
    stratum: string;
    /** R's column names: `"Df"`, `"Sum Sq"`, `"Mean Sq"`, and `"F value"`, `"Pr(>F)"` when there are residuals. */
    colNames: string[];
    /** Row names: the labels of the terms in the stratum, then `"Residuals"` when its df is positive. */
    rowNames: string[];
    /** One array per row; NaN where R prints nothing. */
    table: number[][];
}
/**
 * Result of {@link aov} with an `Error()` term.
 *
 * @category Linear models and ANOVA
 */
export interface AovStrataFit extends DataUsageResult {
    /** The formula. */
    formula: string;
    /** Always true: the fit has error strata (pass it to {@link aovSummary}). */
    multistratum: true;
    /** The tables of the strata, in order (the intercept stratum included when the model has one). */
    strata: AovStratum[];
    /** 0-based indices of the rows of `data` used. */
    rows: number[];
    /** R's warnings, such as `Error() model is singular`. */
    warnings: string[];
    /** The tables of the strata with their sums of squares in the units of the fit: the effect sizes use them. R has no such element. */
    scaledTable?: ScaledTable[];
    /** The treatment design and the bases of the strata, from which `proj`, `modelTables` and `seContrast` compute. R has no such element. */
    strataState?: StrataState;
    /** The warnings of `summary()` that `aovSummary` gives (on a stratum fitted essentially perfectly). R has no such element. */
    summaryWarnings?: string[];
}
/** The squared lengths of the columns of a design that STRATUM_TOL refers to: see the call in the fit */
export declare function strataColumnSquares(cols: readonly (readonly number[])[]): number[];
/**
 * The multistratum fit of `y ~ treatment + Error(e)`.
 *
 * @param treatment The right-hand side without the Error() term.
 * @param errorRhs The argument of Error().
 */
export declare function aovStrataFit(formula: string, parsed: ParsedFormula, treatment: FormulaNode | undefined, errorRhs: FormulaNode, data: DataFrame, options: LmFormulaOptions): AovStrataFit;
