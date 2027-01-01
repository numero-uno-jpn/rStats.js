import { type LevelsOption } from "../internal/levels.js";
import { type FormulaNode, type ParsedFormula } from "./formula.js";
import { type Expr, type Value } from "./formulaExpr.js";
import type { DataFrame } from "./modelFrame.js";
import { type Design, type DesignContrast } from "./modelMatrix.js";
type Call = Extract<Expr, {
    t: "call";
}>;
/** The value labels of a value, and its rows' level indices (−1 missing), levels sorted as R's factor() */
export declare function levelsOf(v: Value): {
    levels: string[];
    codes: number[];
    unlisted?: boolean[];
};
/**
 * The crossing of several labelled variables: per row the index of its combination (−1 missing) and the names of
 * the combinations present, "a=1, b=x", ordered by the first variable, then the next
 */
export declare function crossLabels(parts: readonly {
    prefix: string;
    levels: string[];
    codes: number[];
}[], n: number): {
    codes: number[];
    names: string[];
};
/** Options of the formula frame */
export interface SurvFrameOptions {
    weights?: readonly (number | null)[] | Float64Array | string;
    /** Subject identifiers (coxph's id, 1.46.0): one per row of the data, or the name of a column; a missing one drops the row */
    id?: readonly unknown[] | string;
    /** Levels given for columns (1.46.0): the event column of Surv() (two values), factors, strata and groups */
    levels?: LevelsOption;
    contrasts?: Record<string, DesignContrast>;
    /** Whether cluster() is accepted (coxph, survreg) */
    allowCluster?: boolean;
    /** Whether the model has an intercept column (survreg) or not (coxph drops it) */
    keepIntercept?: boolean;
    /** Whether a frailty() term is accepted (coxph) */
    allowFrailty?: boolean;
}
/** A survival formula read into arrays (rows with a missing value dropped) */
export interface SurvFrame {
    parsed: ParsedFormula;
    time: number[];
    status: number[];
    start?: number[];
    /** The contrasts given (the model matrix of new data is built with them) */
    contrasts?: Record<string, DesignContrast>;
    /** The model matrix without the intercept column (and whether the formula has an intercept) */
    x: number[][];
    intercept: boolean;
    colNames: string[];
    /** The term of each column (1-based, as R's assign) */
    assign: number[];
    termLabels: string[];
    /** 0-based rows of the data used */
    rows: number[];
    /** Stratum index per row used, and the strata's names */
    strata?: {
        codes: number[];
        names: string[];
        short?: string[];
    };
    /** Cluster label per row used */
    cluster?: string[];
    /** The subject identifier per row used (the option id), as text */
    id?: string[];
    /** The identifiers in the order of the values given (numbers by size, not as text) */
    idLevels?: string[];
    /** The cluster labels in R's factor order (the order of coxphResiduals' collapsed rows) */
    clusterLevels?: string[];
    /** The frailty() term: its call, label, and the level of each row used */
    frailty?: {
        call: Call;
        label: string;
        levels: string[];
        codes: number[];
    };
    /** The strata() terms crossed into one call (for new data) */
    strataCall?: Call;
    weights?: number[];
    design: Design;
    /** Warnings of reading the formula (R's "Invalid status value, converted to NA", the calls' warnings) */
    warnings: string[];
    /** The right-hand side of the model matrix (dot expanded), for predictions */
    rhs: FormulaNode;
    data: DataFrame;
}
/** Reads `Surv(...) ~ rhs` on the data. */
export declare function survFrame(formula: string, data: DataFrame, options?: SurvFrameOptions): SurvFrame;
/** The groups of a survfit formula's right-hand side: each variable (a column or a call) labelled "name=level" */
export declare function survfitGroups(formula: string, data: DataFrame, levels?: LevelsOption): {
    frame: SurvFrame;
    groups?: {
        codes: number[];
        names: string[];
    };
};
/** What the formula fits of survival keep (their field `survInfo`) */
export interface SurvFormulaInfo {
    coefNames: string[];
    termLabels: string[];
    assign: number[];
    strataNames?: string[];
    strataCall?: Call;
}
/** The stratum names of the rows of new data (null where a value is missing) */
export declare function strataNamesOf(info: SurvFormulaInfo, newdata: DataFrame): (string | null)[] | undefined;
/** Keeps the formula information with a survival fit (its field `survInfo`), and the prediction information */
export declare function attachSurvInfo<T extends object>(fit: T, f: SurvFrame): T;
export declare function survInfoOf(fit: object): SurvFormulaInfo | undefined;
export {};
