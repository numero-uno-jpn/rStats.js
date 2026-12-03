import { deparseFormula, type FormulaNode } from "./formula.js";
import { compareCodePoints, type DataFrame } from "./modelFrame.js";
import { rowBasis } from "./emmLinalg.js";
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
    /** @internal log μ in a stable form (regrid to the log scale: μ of 1e−348 underflows, its log is −800) */
    logInv?: (eta: number) => number;
    /** @internal d log μ / dη */
    dLogInv?: (eta: number) => number;
    /** @internal logit μ in a stable form (regrid to the logit scale) */
    logitInv?: (eta: number) => number;
    /** @internal its derivative */
    dLogitInv?: (eta: number) => number;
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
    nullBasis: {
        basis: number[][];
        scales: number[];
    };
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
    /** The residual SD (for lm and lmer), else NaN */
    sigma: number;
    fn: string;
    /** A multivariate response (manova fits): the names of the responses; the coefficients are stacked by response */
    responses?: string[];
    /** An ordinal fit (clm, clmm, polr: 1.25.0) */
    ordinal?: OrdinalInfo;
}
/** The null basis of a full-rank model */
export declare const NO_NULL: {
    basis: number[][];
    scales: number[];
};
/** The model of a fit (cached with the fit) */
export declare function emmModelOf(fn: string, fit: object): EmmModel;
/** Whether an object is a reference grid (or a result of emmeans or contrast) */
export declare const isEmmGrid: (x: unknown) => x is EmmGrid;
/** What {@link emmprep} returns: a meta-analysis fit with the settings of its reference grid (1.27.0)
 * @category Estimated marginal means
 */
export interface EmmprepObject {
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
/**
 * The null basis of a model matrix of full column count p with aliased columns (those with NaN coefficients), in the
 * space of the columns divided by powers of two near their largest values (where the estimability of a linear function
 * does not depend on the columns' units): for each aliased column j the vector with 1 at j and −b at the kept columns, b
 * the least-squares coefficients of column j on the kept ones. A linear function l is estimable when (l / scale) · n = 0
 * for every such n (log 7.8: x + 1e15 aliased with the intercept makes its slope non-estimable).
 */
export declare function nullBasisOf(x: readonly (readonly number[])[], aliased: readonly boolean[]): {
    basis: number[][];
    scales: number[];
};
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
export interface EmmGrid {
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
    /** @internal */
    model: EmmModel;
    /** @internal The coefficients and their covariance (sd² 2^(−e_a − e_b) cov_ab), after regrid too */
    bhat: number[];
    /** @internal */
    cov: number[][];
    /** @internal */
    covExp: number[];
    /** @internal */
    sd: number;
    /** @internal After regrid: the df of each row of the new coefficients, else undefined */
    rowDf?: number[];
    /** @internal The predict.type ("response") given to ref_grid or emmeans */
    type?: "link" | "response";
    /** @internal The null basis of the model matrix (scaled columns), for the estimability of the rows */
    nullBasis: {
        basis: number[][];
        scales: number[];
    };
    /** @internal Whether the grid is a regridded one (no model-matrix structure) */
    regridded: boolean;
    /** R's messages at the construction (the note on interactions). */
    messages?: string[];
    /** @internal The label columns of a contrast grid */
    labelVars?: string[];
    /** @internal Contrasts of a transformation without a ratio scale: its name (the note of the summaries) */
    stillOn?: string;
    /** @internal The variables counted as factors (factors and covariates kept) */
    factorVars?: string[];
    /** The nesting: each nested factor with its grouping factors (R's `nesting`, `drug %in% route`). */
    nesting?: Record<string, string[]>;
    /** @internal The family of each row for tukey (the number of means of its by group, contrasts of uneven groups) */
    rowFam?: number[];
}
/**
 * How a covariate is reduced: a function name, a function, or the values
 *
 * @category Estimated marginal means
 */
export type CovReduce = "mean" | "median" | "range" | ((x: number[]) => number | number[]);
/**
 * Options of {@link refGrid}.
 *
 * @category Estimated marginal means
 */
export interface RefGridOptions {
    /** Values of variables: factor levels or covariate values (R's `at`). */
    at?: Record<string, readonly GridValue[]>;
    /** How covariates are reduced: one for all, or per covariate (others by the mean). Default "mean". */
    covReduce?: CovReduce | Record<string, CovReduce>;
    /**
     * Covariates kept as factors: names, or a number n so that a covariate with at most n distinct values is kept
     * (default 2, as R's `cov.keep = "2"`).
     */
    covKeep?: number | readonly (string | number)[];
    /** Factors averaged over and left out of the grid (R's `nuisance`). */
    nuisance?: readonly string[];
    /** The weights of the nuisance factors ("equal" or "proportional"; R's `wt.nuis`). Default "equal". */
    wtNuis?: "equal" | "proportional";
    /** An offset replacing the model's (R's `offset`, a number). */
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
     * in the term's factors that have one).
     */
    nesting?: string | readonly string[] | Readonly<Record<string, string | readonly string[]>> | null;
}
/**
 * The transformations of {@link regrid}
 *
 * @category Estimated marginal means
 */
export type RegridTransform = "response" | "log" | "logit" | "probit" | "cloglog" | "sqrt" | "identity";
/** The mean with a correction pass (accurate for values with a large common part) */
export declare function accurateMean(x: readonly number[]): number;
/**
 * The reference grid of a fitted model: every combination of the levels of its factors with its covariates reduced
 * (by default to their means; a covariate with at most two distinct values is kept as a factor), as R's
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
 * regrid() of src/models/emmeans.ts, which sets it when it is loaded (internal: buildGrid's `regrid` option, without
 * an import cycle between the two modules, which changed the order in which the type checker resolves their option
 * types)
 */
export declare const gridHooks: {
    regrid?: (g: EmmGrid, transform: RegridTransform) => EmmGrid;
};
/** The reference grid (see refGrid); `fn` names the caller in messages */
export declare function buildGrid(fn: string, fit: object, options: RefGridOptions, extra?: {
    covAt?: Record<string, number[]>;
}): EmmGrid;
/** R's text of a nesting: "state %in% country, city %in% (country*state)" */
export declare function nestingText(nest: Readonly<Record<string, readonly string[]>>): string;
/** Averages a grid over some of its variables (the nuisance factors) and drops them */
declare function averageOut(g: EmmGrid, drop: readonly string[], wt: "equal" | "proportional"): EmmGrid;
export { averageOut, rowBasis, compareCodePoints, deparseFormula };
