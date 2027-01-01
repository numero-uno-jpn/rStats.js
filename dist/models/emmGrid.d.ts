import { deparseFormula, type FormulaNode } from "./formula.js";
import { compareCodePoints, type DataFrame } from "./modelFrame.js";
import { rowBasis } from "./emmLinalg.js";
import { type NullBasis } from "./emmEstimable.js";
import { type OrdinalInfo, type OrdinalMode } from "./emmOrdinal.js";
/**
 * The degrees-of-freedom methods for lmer fits (emmeans' `lmer.df`)
 *
 * @category Estimated marginal means
 */
export type LmerDfMethod = "kenward-roger" | "satterthwaite" | "asymptotic";
/**
 * A transformation of the linear predictor: its name (as emmeans labels it) and its inverse with the derivative
 *
 * @category Estimated marginal means
 */
export interface EmmTransform {
    /** The name in the messages ("logit", "log", "sqrt", "log(mu + 1)", ...) */
    name: string;
    /** The inverse of the transformation (η → μ) */
    linkinv: (eta: number) => number;
    /** dμ/dη */
    muEta: (eta: number) => number;
    /** Whether the inverse is decreasing (an inverse link: the interval limits swap) */
    decreasing?: boolean;
    /** The scale of contrasts on the response scale: "ratio" for log scales, "odds.ratio" for the logit */
    ratio?: "ratio" | "odds.ratio";
    /** @internal the base of a log response transformation (contrasts back-transform with its powers); e when not given */
    logBase?: number;
    /** @internal log μ in a stable form (regrid to the log scale: μ of 1e−348 underflows, its log is −800) */
    logInv?: (eta: number) => number;
    /** @internal d log μ / dη */
    dLogInv?: (eta: number) => number;
    /** @internal logit μ in a stable form (regrid to the logit scale) */
    logitInv?: (eta: number) => number;
    /** @internal its derivative */
    dLogitInv?: (eta: number) => number;
    /** @internal d²μ/dη² (the bias adjustment of the back-transformation, 1.35.0); numerical when not given */
    d2?: (eta: number) => number;
    /** @internal d³μ/dη³ (the standard error of a bias-adjusted estimate) */
    d3?: (eta: number) => number;
}
/** What emmeans needs from a fitted model */
export interface EmmModel {
    kind: "lm" | "glm" | "lmer" | "glmer" | "ordinal" | "cox" | "rma";
    /** The coefficients, one per column of the model matrix (0 for aliased columns) */
    bhat: number[];
    /** The names of the columns */
    coefNames: string[];
    /**
     * The covariance is V_ab = sd² 2^(−e_a − e_b) cov_ab with e = `covExp` (the scale kept apart, so that the squares of
     * extreme scales do not overflow or underflow: a covariate of 1e−300 has a coefficient variance of 1e600)
     */
    cov: number[][];
    covExp: number[];
    sd: number;
    /** The null basis of the model matrix in scaled columns (estimability of a linear function; empty when of full rank) */
    nullBasis: NullBasis;
    /** The data at the rows the fit used */
    data: DataFrame;
    /** The prior weights of those rows (lm's weights, glm's prior weights), which the frequencies of the grid sum (log 7.12) */
    rowWeights?: number[];
    /** The fixed part of the right-hand side */
    rhs: FormulaNode;
    /** The model-matrix rows and the offsets of new data */
    rowsOf: (newdata: DataFrame) => {
        x: number[][];
        offset: number[];
    };
    /** The mean of the fit's offset that is not a formula term (glm's `offset` argument), or 0 */
    staticOffset: number;
    /** That offset of each row of `data`, for the predictions of the observations themselves (counterfactuals) */
    rowOffsets?: number[];
    /** The degrees of freedom of linear functions (rows), and the joint df of a set of rows */
    df: (rows: readonly (readonly number[])[], method?: LmerDfMethod) => number[];
    /** The covariance for a df method (Kenward-Roger's adjusted one), as sd² × cov */
    covFor: (method?: LmerDfMethod) => {
        cov: number[][];
        sd: number;
        covExp: number[];
    };
    /** The link (glm, glmer) and the response transformation, outermost last */
    link?: EmmTransform;
    responseTransform?: EmmTransform;
    /** The label of the back-transformed estimate ("prob", "rate", "response") */
    invLabel: string;
    /** The model's terms (labels and variables), for joint_tests */
    terms: {
        label: string;
        variables: string[];
    }[];
    /** The residual SD (lm, lmer, gaussian glm; the bias adjustment's default sigma), else NaN */
    sigma: number;
    fn: string;
    /** A multivariate response (manova fits): the names of the responses; the coefficients are stacked by response */
    responses?: string[];
    /** An ordinal fit (clm, clmm, polr: 1.25.0) */
    ordinal?: OrdinalInfo;
    /** The levels of the fit's factors in the fit's order (its `levels` option): the grid's (experiments/debug144-log.md E1) */
    xlevels?: Record<string, readonly string[]>;
}
/** A covariance cov = r^-1 unit r^-T (r upper triangular) with the digits cov itself has lost, kept with `cov` */
export interface CovBasis {
    r: number[][];
    unit: number[][];
}
export declare const COV_BASIS = "covBasis";
/** The model of a fit (cached with the fit; `fn` is that of this call, not of the one that made the model: 1.49.3) */
export declare function emmModelOf(fn: string, fit: object): EmmModel;
/** Whether an object is a reference grid (or a result of emmeans or contrast) */
export declare const isEmmGrid: (x: unknown) => x is EmmGrid;
/** What {@link emmprep} returns: a meta-analysis fit with the settings of its reference grid (1.27.0)
 * @category Estimated marginal means
 */
export interface EmmprepObject extends DataUsageResult {
    /** Marks the object as prepared for `emmeans` (always `true`). */
    emmprep: true;
    /** The fit (rma, rmaMv or rmaGlmm, its moderators a formula) */
    fit: object;
    /** The coefficients, their covariance and names, in the order of the formula's model matrix */
    beta: number[];
    /** The covariance matrix of `beta`. */
    vb: number[][];
    /** The degrees of freedom (Infinity for z tests) */
    df: number;
    /** sqrt(tau2) (NaN when not known) */
    sigma: number;
    /** The back-transformation of the measure ("log" for ratios, "logit" for PLO), or none */
    transform?: "log" | "logit";
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the meta-analysis. emmprep
     * gives none of its own (experiments/meta127-misc1.json).
     */
    warnings: string[];
}
/** The derivatives of a named link's inverse (regrid's new scales) */
export declare function linkDerivatives(name: string): {
    d2: (e: number) => number;
    d3: (e: number) => number;
};
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * A value of a grid variable: a factor level (string) or a covariate value (number)
 *
 * @category Estimated marginal means
 */
export type GridValue = string | number;
/**
 * A reference grid or a result of emmeans, contrast, emtrends or regrid (R's emmGrid).
 *
 * @category Estimated marginal means
 */
export interface EmmGrid extends DataUsageResult {
    /** Marks the object as a grid. */
    emmGrid: true;
    /** The variables of the grid, in order (the first varies fastest), with their levels. */
    variables: {
        /** The variable's name. */
        name: string;
        /** Its levels (factor levels, or the covariate's values). */
        levels: GridValue[];
    }[];
    /** The value of each variable on each row. */
    grid: Record<string, GridValue[]>;
    /** The covariates predicted by a formula of `covReduce`: their value depends on the row, so that they have no levels to take means at @internal */
    predicted?: string[];
    /** The frequencies of each row in the data (R's `.wgt.`). */
    weights: number[];
    /** The offset of each row (R's `.offset.`). */
    offset: number[];
    /** The linear functions of the coefficients, one row per grid row (R's `linfct`). */
    linfct: number[][];
    /** The `by` variables. */
    by: string[];
    /** The name of the estimate ("prediction", "emmean", "estimate", "x.trend"). */
    estName: string;
    /** The kind of estimate ("prediction", "contrast", "pairs" for pairwise comparisons). */
    estType: "prediction" | "contrast" | "pairs";
    /** The parts of simple contrasts as one family (contrast's `combine`) @internal */
    combined?: boolean;
    /** The default p-value adjustment. */
    adjust: string;
    /** The number of means a family of pairwise comparisons compares (tukey). */
    famSize: number;
    /** The transformation of the estimates (undefined: none). */
    tran?: EmmTransform;
    /** The label of back-transformed estimates. */
    invLabel: string;
    /** The variables averaged over. */
    avgdOver: string[];
    /** The nuisance factors among them (R's `nuisance`; its summaries count them, "1 nuisance factors"). */
    nuisance?: string[];
    /** The method's description ("pairwise differences", ...). */
    methDesc?: string;
    /** The df method for lmer fits. */
    lmerDf: LmerDfMethod;
    /** A fixed df for every row (the `df` option), if given. */
    df?: number;
    /** The confidence level (default 0.95). */
    level: number;
    /** R's messages (notes) to report with the summaries. */
    notes: string[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit the grid comes from.
     * emmeans gives none of its own in the situations rStats.js reproduces (its notes are messages, in `notes`;
     * experiments/check134-C2-log.md).
     */
    warnings: string[];
    /**
     * What emmeans needs from the fitted model (EmmModel), kept for the functions that work further on the grid
     * @internal
     */
    model: EmmModel;
    /** The coefficients and their covariance (sd² 2^(−e_a − e_b) cov_ab), after regrid too @internal */
    bhat: number[];
    /**
     * The scaled covariance of `bhat`: the covariance of the coefficients a and b is sd² 2^(−e_a − e_b) cov_ab with e =
     * `covExp` (after regrid too)
     * @internal
     */
    cov: number[][];
    /**
     * The binary exponents e of the scaling of `cov`, one per coefficient (kept apart so that extreme scales do not
     * overflow or underflow)
     * @internal
     */
    covExp: number[];
    /** The common factor of `cov` (its square multiplies every element) @internal */
    sd: number;
    /** After regrid: the df of each row of the new coefficients, else undefined @internal */
    rowDf?: number[];
    /** The predict.type ("response") given to ref_grid or emmeans @internal */
    type?: "link" | "response";
    /** The null basis of the model matrix (scaled columns), for the estimability of the rows @internal */
    nullBasis: {
        basis: number[][];
        scales: number[];
    };
    /** Whether the grid is a regridded one (no model-matrix structure) @internal */
    regridded: boolean;
    /** R's messages at the construction (the note on interactions). */
    messages?: string[];
    /** The label columns of a contrast grid @internal */
    labelVars?: string[];
    /** Contrasts of a transformation without a ratio scale: its name (the note of the summaries) @internal */
    stillOn?: string;
    /** The variables counted as factors (factors and covariates kept) @internal */
    factorVars?: string[];
    /** The nesting: each nested factor with its grouping factors (R's `nesting`, `drug %in% route`). */
    nesting?: Record<string, string[]>;
    /** The family of each row for tukey (the number of means of its by group, contrasts of uneven groups) @internal */
    rowFam?: number[];
    /**
     * The error SD of the bias adjustment of back-transformed estimates (R's `misc$sigma`): the fit's residual SD for lm,
     * lmer and gaussian glm fits or the `sigma` given, NaN when there is none (other families, contrasts, regridded
     * grids). A grid regridded by the `regrid` option of the call that made it keeps its sigma where that regrid made no
     * bias adjustment (no transformation to undo, or no valid sigma), as R's; where it made one, its summaries do not
     * adjust again (`biasAdjust` false; R's do: D1560).
     */
    sigma: number;
    /** Whether the summaries adjust back-transformed estimates for bias by default (the `biasAdjust` given). */
    biasAdjust?: boolean;
    /**
     * Counterfactual grids (1.35.0): the counterfactual variables (each with its "actual_" factor when it is a
     * factor) and the model's variables averaged over the observations (for R's note on interactions)
     * @internal
     */
    counterfactuals?: {
        vars: string[];
        actual: Record<string, string>;
        averaged: string[];
    };
    /** The factors of a multivariate response (rep.meas, or those of multLevs) @internal */
    multVars?: string[];
    /**
     * A grid whose estimates are values (an ordinal fit's probability modes, a regridded grid): the
     * coefficients they come from (the model's), their covariance, and the Jacobian of `bhat` in them, so that emtrends
     * can take the differences of the values with their delta-method covariance (1.47.0 W4)
     * @internal
     */
    valueBase?: {
        bhat: number[];
        jac: number[][];
        cov: number[][];
        covExp: number[];
        sd: number;
        nullBasis: EmmGrid["nullBasis"];
    };
    /**
     * Contrast's `simple: "each"`: the rows of each variable's simple contrasts (the summaries' families and notes)
     * @internal
     */
    simpleParts?: number[][];
}
/**
 * How a covariate is reduced: a function name, a function, or the values
 *
 * @category Estimated marginal means
 */
export type CovReduce = "mean" | "median" | "range" | (string & {}) | ((x: number[]) => number | number[]);
/**
 * Options of {@link refGrid}.
 *
 * @category Estimated marginal means
 */
export interface RefGridOptions {
    /** Values of variables: factor levels or covariate values, one or several (R's `at`). */
    at?: Record<string, GridValue | readonly GridValue[]>;
    /** How covariates are reduced: one for all, or per covariate (others by the mean). Default "mean". A two-sided formula string such as `"z ~ B"` (R's `cov.reduce = z ~ B`): the covariate is predicted by its regression on B at each row of the grid. */
    covReduce?: CovReduce | Record<string, CovReduce>;
    /**
     * Covariates kept as factors: names, or a number n so that a covariate with at most n distinct values is kept
     * (default 2, as R's `cov.keep = "2"`).
     */
    covKeep?: number | readonly (string | number)[];
    /** Factors averaged over and left out of the grid (R's `nuisance`). */
    nuisance?: readonly string[] | string;
    /** The weights of the nuisance factors ("equal" or "proportional"; R's `wt.nuis`). Default "equal". */
    wtNuis?: "equal" | "proportional";
    /**
     * An offset replacing the model's (R's `offset`, a number). Ordinal fits: in the modes latent and linear.predictor it
     * takes the place of o in eta = theta - x beta - o (a larger offset raises the latent mean and lowers eta; R adds it
     * to theta - x beta instead); the probability modes leave it out.
     */
    offset?: number;
    /** The df method of lmer fits (R's `lmer.df`). Default "kenward-roger". */
    lmerDf?: LmerDfMethod;
    /** A fixed df (R's `df`), Infinity for asymptotic results. */
    df?: number;
    /** "response" makes summaries back-transform by default (R's `type`). */
    type?: "link" | "response";
    /** Regrid at once (R's `regrid`): "response", "log", "logit", ... */
    regrid?: RegridTransform;
    /** The name of the factor of a multivariate response's components (R's `mult.names`). Default "rep.meas". */
    multName?: string;
    /**
     * Ordinal fits (clm, clmm, polr): the scale of the grid, `"latent"` (default), `"linear.predictor"`, `"cum.prob"`,
     * `"exc.prob"`, `"prob"`, `"mean.class"` or `"scale"` (clm with a scale model). Not for other fits.
     */
    mode?: OrdinalMode;
    /** Ordinal fits, mode `"latent"`: the latent values times `rescale[1]` plus `rescale[0]`. Default [0, 1]. */
    rescale?: readonly [number, number];
    /**
     * Nested factors (R's `nesting`): "B %in% A", "C %in% (A*B)" (several separated by commas, or an array), a record
     * `{ B: "A", C: ["A", "B"] }`, or null for none. Default: detected from the data (a factor whose every level occurs
     * with a single level of another) and from the terms (in an interaction, a factor without a main effect is nested
     * in the term's factors that have one; a covariate with two values or more in the grid counts as a factor there, as
     * R: `y ~ A + A:x` with x at two values has x %in% A).
     */
    nesting?: string | readonly string[] | Readonly<Record<string, string | readonly string[]>> | null;
    /**
     * The error SD for the bias adjustment of back-transformed estimates (R's `sigma`), replacing the fit's residual SD
     * (lm, lmer and gaussian glm fits; the other fits have none).
     */
    sigma?: number;
    /**
     * Adjust back-transformed estimates for bias by default in the summaries (R's `bias.adjust`: the summaries'
     * option `biasAdjust`); with `regrid`, the regridded estimates are bias-adjusted.
     */
    biasAdjust?: boolean;
    /**
     * The factors of a multivariate response (manova fits), replacing its single factor (R's `mult.levs`): each name
     * with its levels, the combinations (the first fastest) one per response. Not with `multName`.
     */
    multLevs?: Readonly<Record<string, readonly GridValue[]>>;
    /**
     * Counterfactual variables (R's `counterfactuals`, G-computation): the grid holds, for each combination of their
     * levels and of the actual levels of the factors among them ("actual_A"), the mean response-scale prediction of
     * the observations with those actual levels, each observation's variables set to the combination; the other
     * variables keep their observed values, so `at` may name only counterfactual variables.
     */
    counterfactuals?: string | readonly string[];
}
/**
 * The transformations of {@link regrid}
 *
 * @category Estimated marginal means
 */
export type RegridTransform = "response" | "log" | "logit" | "probit" | "cloglog" | "sqrt" | "identity";
/** The place of a value among a variable's levels (0 for one level: a predicted covariate has other values in the grid) */
export declare const levelIndex: (v: {
    levels: readonly GridValue[];
}, value: GridValue) => number;
/** The variables of a right-hand side's terms (the data variables inside calls), in order of appearance */
export declare function gridVariables(rhs: FormulaNode): {
    name: string;
    factorCall: boolean;
}[];
/** The mean with a correction pass (accurate for values with a large common part) */
export declare function accurateMean(x: readonly number[]): number;
/**
 * The reference grid of a fitted model: every combination of the levels of its factors with its covariates reduced
 * (by default to their means over the rows of positive weight; a covariate with at most two distinct values is kept as a factor), as R's
 * `ref_grid(fit)`. The rows are ordered with the first variable varying fastest; `weights` are the frequencies of the
 * rows' factor combinations in the data. Summaries give R's `prediction` (see {@link emmSummary}). Equivalent to `emmeans::ref_grid()` in R.
 *
 * @param fit A fitted model from a formula (lm, aov, glm, manova, lmer, glmer, clm, clmm, polr, coxph or coxme) or
 *   the result of {@link emmprep} (the object returned, not a copy).
 * @param options See {@link RefGridOptions}.
 * @returns The grid.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"], x: [1, 2, 1, 3, 2, 4] };
 * const rg = refGrid(lm("y ~ g + x", d));
 * rg.grid; // { g: ["a", "b", "c"], x: [2.1667, 2.1667, 2.1667] }
 * ```
 *
 * @category Estimated marginal means
 */
export declare function refGrid(fit: object, options?: RefGridOptions): EmmGrid;
/**
 * @internal The grids returned by refGrid (and regrid of them), whose summaries show neither intervals nor tests by
 * default, as R's `summary(ref_grid(fit))` (1.35.1, check1351 emmixed log)
 */
export declare const REFERENCE_GRIDS: WeakSet<EmmGrid>;
/**
 * regrid() of src/models/emmeans.ts, which sets it when it is loaded (internal: buildGrid's `regrid` option, without
 * an import cycle between the two modules, which changed the order in which the type checker resolves their option
 * types)
 */
export declare const gridHooks: {
    regrid?: (g: EmmGrid, transform: RegridTransform, biasAdjust?: boolean) => EmmGrid;
    counterfactuals?: (fn: string, model: EmmModel, vars: CounterfactualVar[], gridNames: readonly string[], options: RefGridOptions, warnings: string[]) => EmmGrid;
};
/** A counterfactual variable: its levels in the grid, whether its column is numeric, its actual levels (factors) */
export interface CounterfactualVar {
    name: string;
    levels: GridValue[];
    numeric: boolean;
    actual?: GridValue[];
}
/** The reference grid (see refGrid); `fn` names the caller in messages */
export declare function buildGrid(fn: string, fit: object, options: RefGridOptions, extra?: {
    covAt?: Record<string, number[]>;
    covShift?: Record<string, number>;
}): EmmGrid;
/** A data value as the grid's level text (booleans as R's TRUE and FALSE) */
export declare const keyText: (val: unknown) => string;
/** R's text of a nesting: "state %in% country, city %in% (country*state)" */
export declare function nestingText(nest: Readonly<Record<string, readonly string[]>>): string;
/** The link and the response transformation as one (a response transformation of a glm applies after its link) */
export declare function combinedTransform(m: EmmModel): EmmTransform | undefined;
/**
 * The second and third derivatives of a transformation's inverse (the bias adjustment of the back-transformation,
 * 1.35.0): the closed forms where the transformation has them, else central differences of dμ/dη (power links, the
 * ordinal links)
 */
export declare function transformDerivatives(t: EmmTransform): [(eta: number) => number, (eta: number) => number];
/** Averages a grid over some of its variables (the nuisance factors) and drops them */
declare function averageOut(g: EmmGrid, drop: readonly string[], wt: "equal" | "proportional"): EmmGrid;
export { averageOut, rowBasis, compareCodePoints, deparseFormula };
