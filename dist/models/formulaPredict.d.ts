import { type FormulaNode, type ParsedFormula } from "./formula.js";
import type { FormulaState } from "./formulaExpr.js";
import type { DataFrame } from "./modelFrame.js";
import { type Design, type DesignContrast } from "./modelMatrix.js";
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
 * Keeps the state of a fit's calls with the fit, as its field `formulaState` (for the fits whose predictions rebuild
 * their own design; nothing for a fit without calls)
 */
export declare function setFormulaState<T extends object>(fit: T, state: FormulaState): T;
/** The design option that makes a prediction reuse the state of the fit's calls (none for a fit without calls) */
export declare function predictionState(fit: object): {
    formulaState?: FormulaState;
};
