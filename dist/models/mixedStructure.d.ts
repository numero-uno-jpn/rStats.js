import { type FormulaNode, type ParsedFormula } from "./formula.js";
import { type DataFrame, type FrameVariable } from "./modelFrame.js";
import { type Design, type DesignContrast, type ModelMatrixOptions } from "./modelMatrix.js";
import type { LevelsOption } from "../internal/levels.js";
import { type StructureChecks } from "./mixedControl.js";
/** A random-effects term of a mixed model, after the expansion of its grouping expression and of `||`. */
export interface RandomEffectsTerm {
    /** The term as R deparses it, such as `"1 | g"`, `"0 + x | b:a"`. */
    label: string;
    /** Index of the term's grouping factor in `groups`. */
    group: number;
    /** Names of the columns of the term's left-hand side model matrix, such as `"(Intercept)"`, `"x"`, `"flo"`. */
    columns: string[];
    /** The left-hand side model matrix (array of rows, the rows kept). */
    matrix: number[][];
    /** Number of levels of the grouping factor. */
    nLevels: number;
    /** First column of the term in Z (0-based). */
    zOffset: number;
    /** First parameter of the term in θ (0-based). */
    thetaOffset: number;
}
/** A grouping factor of a mixed model. */
export interface GroupingFactor {
    /** Its name: the variables joined by `:`, such as `"g"`, `"b:a"`. */
    name: string;
    /** The levels present in the rows kept, in level order. */
    levels: string[];
    /** The level index (0-based) of each row kept. */
    codes: number[];
}
/** A sparse column: the rows (0-based, increasing) of its nonzero entries and their values. */
export interface SparseColumn {
    rows: number[];
    values: number[];
}
/** An entry of Λ_θ (0-based row and column), which holds θ[theta]. */
export interface CovarianceFactorEntry {
    row: number;
    col: number;
    theta: number;
}
/** The structure of a linear mixed model (nothing fitted). */
export interface MixedModelStructure {
    /** 0-based indices of the rows of the data kept (rows with a missing value in a variable of the formula dropped). */
    rows: number[];
    /** The sum of the formula's offset() terms (rows kept), if it has any. */
    formulaOffset?: number[];
    /** The response (rows kept). */
    y: number[];
    /**
     * The number of observations of the likelihood, when it is not the number of rows: a weighted lmer's rows of weight
     * 0 are rows of zeros in its whitened structure, kept in its outputs but not counted (src/models/lmer.ts).
     */
    nObs?: number;
    /** Names of the columns of X (aliased columns dropped). */
    xColNames: string[];
    /** The fixed-effects model matrix X (array of rows). */
    x: number[][];
    /** The term of each column of X (0 for the intercept, k for the k-th of `xTermLabels`), aliased columns dropped. */
    xAssign: number[];
    /** The labels of the terms of the fixed-effects part, in the formula's order (`"x"`, `"f"`, `"x:f"`). */
    xTermLabels: string[];
    /** The random-effects terms, in their final order. */
    terms: RandomEffectsTerm[];
    /** The distinct grouping factors, in order of first use by the terms. */
    groups: GroupingFactor[];
    /** Number of columns of Z. */
    q: number;
    /** Z (n × q) by columns, nonzero entries only. */
    z: SparseColumn[];
    /** The label of the level of each column of Z. */
    zColLevels: string[];
    /** The initial θ: 1 for the diagonal elements of the blocks, 0 for the others. */
    theta: number[];
    /** Lower bounds of θ: 0 for the diagonal elements, -Infinity for the others. */
    lower: number[];
    /** The entries of Λ_θ (lower triangular, q × q), by column then row. */
    lambda: CovarianceFactorEntry[];
    /** R's messages (rank deficiency of X). */
    messages: string[];
    /** R's warnings (predictors on very different scales). */
    warnings: string[];
    /**
     * The response variables of the model frame (rows kept), for a generalised model only: one, or the two columns of
     * `cbind(a, b)`. `y` is then the first one's values if it is numeric, zeros otherwise.
     */
    response?: FrameVariable[];
}
/**
 * The place of each column of a fit's X (aliased columns dropped) in the full design of its fixed part: by term and name,
 * as a level of a factor and a variable can give two columns of one name (a level "2" of G beside a variable G2)
 */
export declare function keptColumns(s: MixedModelStructure, design: {
    colNames: readonly string[];
    assign: readonly number[];
}): number[];
/** Options of {@link mixedModelStructure}: those of the fixed-effects model matrix (contr.poly accepted too). */
export type MixedModelStructureOptions = Omit<ModelMatrixOptions, "contrasts"> & {
    contrasts?: Record<string, DesignContrast>;
    /**
     * The model frame's weights: NaN marks a row to drop after the formula's calls are evaluated (a missing weight), 0 a
     * row that the rank of X does not count
     */
    dropMask?: readonly number[];
    /** The other arguments that drop a row where NaN (offset, mustart, etastart; the model frame's option missingIn) */
    missingIn?: Readonly<Record<string, readonly number[]>>;
    /** The checks of lme4's control (src/models/mixedControl.ts; default lme4's defaults) */
    checks?: StructureChecks;
};
/** The fixed-effects part of a mixed model's formula on its data (see {@link fixedPartDesign}) */
export interface FixedPartDesign {
    /** The parsed formula */
    parsed: ParsedFormula;
    /** Its random-effects terms as written */
    bars: Extract<FormulaNode, {
        type: "bar";
    }>[];
    /** The model matrix of the fixed-effects part, on the model frame of every variable of the formula */
    fixedDesign: Design;
    /** The variables of that model frame, in its order (those of the fixed part first) */
    variables: string[];
    /** The options of the model frame of every model matrix of the structure */
    frameOptions: {
        levels?: LevelsOption;
        dropUnusedLevels: true;
        weights?: readonly number[];
        missingIn?: Readonly<Record<string, readonly number[]>>;
    };
    /** The option of a generalised model's response (any type) */
    responseOptions: {
        anyResponse?: true;
    };
}
/**
 * The fixed-effects part of a mixed model (internal, also for prediction): the formula without the random-effects
 * terms, `response ~ fixed part`, as lm codes it (the order of its variables names the interaction columns); its model
 * frame has the variables of the whole formula too, so that every model matrix of the structure uses the same rows.
 */
export declare function fixedPartDesign(formula: string, data: DataFrame, options?: MixedModelStructureOptions, generalised?: boolean): FixedPartDesign;
/** A random-effects term after the expansion of `||` and of its grouping expression (internal, also for prediction) */
export interface ExpandedRandomTerm {
    /** The left-hand side */
    lhs: FormulaNode;
    /** The index of its bar term in the formula */
    bar: number;
    /** The variables of the grouping factor, in the order of its name */
    groupVariables: string[];
}
/**
 * The random-effects terms `bars` of a formula expanded (internal): `(lhs || group)` split into one term per term of
 * lhs, then each term by the grouping factors of its expression; `noColumns` is the first bar term (in the formula's
 * order) that `||` leaves without columns.
 */
export declare function expandRandomTerms(parsed: ParsedFormula, columns: readonly string[], bars: readonly Extract<FormulaNode, {
    type: "bar";
}>[]): {
    expanded: ExpandedRandomTerm[];
    noColumns: number | undefined;
};
/** The structure without the column `column` of the random-effects term `term`, or without the term where it has no other */
export declare function withoutEffect<S extends MixedModelStructure>(s: S, term: number, column: number): S;
/**
 * The structure of a linear mixed model `response ~ fixed part + (lhs | group) + ...`: the model frame, X, Z, the
 * layout of Λ_θ, the initial θ and its lower bounds, with lme4's checks, errors, messages and warnings
 * (oracle/lmer-behaviour.md, stage 1a). Internal: not exported from the package.
 *
 * @param formula A formula such as `"y ~ x + (x | g)"`, `"y ~ (1 | a/b)"` or `"y ~ (x || g)"`.
 * @param data The data frame: an object of columns.
 * @param options The contrasts (fixed-effects part only) and the level order of factors.
 * @param generalised The structure of a generalised model (glmer): its checks, a response of any type or `cbind(a, b)`.
 */
export declare function mixedModelStructure(formula: string, data: DataFrame, options?: MixedModelStructureOptions, generalised?: boolean): MixedModelStructure;
