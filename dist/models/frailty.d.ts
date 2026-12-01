import type { Expr } from "./formulaExpr.js";
type Call = Extract<Expr, {
    t: "call";
}>;
/** A frailty term as written */
export interface FrailtySpec {
    label: string;
    distribution: "gamma" | "gaussian";
    method: "em" | "reml" | "aic" | "df" | "fixed";
    theta?: number;
    df?: number;
    /** true, false, or the number of levels above which the sparse computation is used */
    sparse: boolean | number;
    eps: number;
}
/** The options of a frailty() call (its first argument is the grouping, read by the caller) */
export declare function frailtySpec(call: Call, label: string): FrailtySpec;
/**
 * The frailty part of a coxph fit.
 *
 * @category Survival analysis
 */
export interface CoxphFrailty {
    /** The term's label, such as `"frailty(litter)"`. */
    term: string;
    /** The frailty's distribution. */
    distribution: "gamma" | "gaussian";
    /** How θ was chosen. */
    method: "em" | "reml" | "aic" | "df" | "fixed";
    /** The variance of the random effect. */
    theta: number;
    /** The levels of the grouping. */
    levels: string[];
    /** The random coefficients (log frailties), one per level (R's `frail`). */
    frail: number[];
    /** The term's degrees of freedom. */
    df: number;
    /** The term's Wald test: chi-squared, degrees of freedom (`df`), upper tail (R's printout). */
    chisq: number;
    /** The upper chi-squared tail of `chisq` on `df`. */
    pValue: number;
    /** The penalty at the solution (R's `penalty[2]`: b'b/(2θ) + (q/2) log(2πθ) gaussian, Σ (e^b − b − 1)/θ gamma). */
    penalty: number;
    /** The gamma frailty's marginal log likelihood (R's "I-likelihood"); NaN for the gaussian frailty. */
    iLoglik: number;
    /** Whether the sparse computation was used. */
    sparse: boolean;
    /** Outer iterations (the values of θ tried) and the inner Newton-Raphson iterations in all (R's `iter`). */
    iter: [number, number];
}
/** What the frailty fit returns to coxph's formula interface */
export interface FrailtyFitResult {
    coefficients: number[];
    /** The variance of the fixed coefficients (H⁻¹) */
    var: number[][];
    /** H⁻¹ I H⁻¹ of the fixed coefficients (R's `var2`) */
    var2: number[][];
    /** Degrees of freedom of each fixed coefficient (var2 / var) */
    coefDf: number[];
    /** Standard errors of the fixed coefficients (from the scaled variance) */
    se: number[];
    loglik: [number, number];
    linearPredictors: number[];
    means: number[];
    n: number;
    nevent: number;
    frailty: CoxphFrailty;
    /** The likelihood-ratio test 2 (PL − null) on the total df */
    logtest: {
        statistic: number;
        df: number;
        pValue: number;
    };
    warnings: string[];
}
/**
 * The fit of a Cox model with one frailty term (internal): rows used, sorted inside
 *
 * @param x fixed covariates (rows used), possibly without columns
 * @param codes the level of each row
 */
export declare function fitFrailty(time: readonly number[], status: readonly number[], x: readonly (readonly number[])[], codes: readonly number[], levels: readonly string[], spec: FrailtySpec, options?: {
    start?: readonly number[];
    strata?: readonly number[];
    weights?: readonly number[];
    ties?: "efron" | "breslow";
    confLevel?: number;
}): FrailtyFitResult;
export {};
