import { type LmerResult } from "./lmer.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options of {@link ranova}.
 *
 * @category Mixed models
 */
export interface RanovaOptions {
    /**
     * Reduce the terms (default `true`): each variable of a term's left-hand side is removed in turn (`(x | g)` to
     * `(1 | g)`), a term of the intercept alone is removed. With `false` each term is removed. R's `reduce.terms`.
     */
    reduceTerms?: boolean;
}
/**
 * Result of {@link ranova}: lmerTest's table of single term deletions of the random effects, the fit first.
 *
 * @category Mixed models
 */
export interface RanovaTable extends DataUsageResult {
    /** The rows: `"<none>"` (the fit), then each reduction, such as `"x in (x | g)"` or `"(1 | h)"` (R's row names). */
    terms: string[];
    /** The number of parameters of each model (fixed effects, θ and σ). */
    npar: number[];
    /** The log-likelihood of each model, by the fit's criterion (REML or ML; R's `logLik`). */
    logLik: number[];
    /** Akaike's information criterion, −2 logLik + 2 npar. */
    AIC: number[];
    /** The likelihood-ratio statistic 2 (logLik of the fit − logLik of the row's model) (NaN in the first row). */
    LRT: number[];
    /** The difference of the numbers of parameters (NaN in the first row). */
    Df: number[];
    /** R's `Pr(>Chisq)`: the upper tail of χ²(Df) at LRT (NaN in the first row). */
    pValue: number[];
    /** R's messages (none so far). */
    messages: string[];
    /** R's warnings (none so far). */
    warnings: string[];
}
/**
 * The likelihood-ratio tests of the random-effects terms of a linear mixed model fitted by {@link lmer}: lmerTest's
 * `ranova()`. Each term is reduced (or removed) in turn and the model refitted by the fit's criterion (REML or ML, on
 * the fit's rows, with its weights and offset); without random effects left, the reduced model is a linear model.
 * Equivalent to `lmerTest::ranova()` in R.
 *
 * @param fit A result of {@link lmer} (the object it returned, not a copy).
 * @param options `reduceTerms` (see {@link RanovaOptions}).
 * @returns The table: the fit, then one row per reduction.
 *
 * @example
 * ```ts
 * const data = {
 *   y: [3.1, 4.0, 5.2, 6.8, 7.1, 8.3, 2.2, 3.5, 3.9, 5.9, 6.1, 7.4, 4.4, 5.0, 6.9, 3.0, 4.1, 4.9],
 *   x: [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3],
 *   g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d", "e", "e", "e", "f", "f", "f"],
 * };
 * const t = ranova(lmer("y ~ x + (1 | g)", data));
 * t.terms; // ["<none>", "(1 | g)"]
 * t.Df;    // [NaN, 1]
 * ```
 *
 * @category Mixed models
 */
export declare function ranova(fit: LmerResult, options?: RanovaOptions): RanovaTable;
/**
 * Options of {@link lsMeans}.
 *
 * @category Mixed models
 */
export interface LsMeansOptions {
    /** The factor terms whose means to compute, such as `"A"` or `["A", "A:B"]` (default all; R's `which`). */
    which?: string | readonly string[];
    /** Differences of every pair of means of each term in place of the means (default `false`). */
    pairwise?: boolean;
    /** The degrees of freedom: `"Satterthwaite"` (default) or `"Kenward-Roger"` (REML fits only). */
    ddf?: "Satterthwaite" | "Kenward-Roger";
    /** The confidence level of the intervals (default 0.95). */
    level?: number;
}
/**
 * Result of {@link lsMeans}: lmerTest's least-squares means table.
 *
 * @category Mixed models
 */
export interface LsMeansTable extends DataUsageResult {
    /** The rows (R's row names): the term's variables with their levels, `"Ap"`, `"Ap:Bu"`, or pairs `"Bu - Bv"`. */
    terms: string[];
    /** R's `Estimate`. */
    estimate: number[];
    /** R's `Std. Error`. */
    stdError: number[];
    /** R's `df`. */
    df: number[];
    /** R's `t value`. */
    tValue: number[];
    /** The lower limit of the confidence interval (R's `lower`). */
    lower: number[];
    /** The upper limit (R's `upper`). */
    upper: number[];
    /** R's `Pr(>|t|)`, two-sided, without adjustment for multiplicity. */
    pValue: number[];
    /** The method of the degrees of freedom. */
    ddf: "Satterthwaite" | "Kenward-Roger";
    /** The confidence level. */
    level: number;
    /** R's messages (none so far). */
    messages: string[];
    /** R's warnings (none so far). */
    warnings: string[];
}
/**
 * The least-squares means of the factor terms of the fixed part of a linear mixed model fitted by {@link lmer}, with
 * their t-tests and confidence intervals: lmerTest's `ls_means()`. A term qualifies when all its variables are factors
 * (string, boolean or given `levels`); the means average over the other factors with equal weights, the covariates at
 * their means (one with two values too, where {@link emmeans} averages over the two), over the full grid of the levels (no nesting is detected; a mean over an empty
 * cell is not estimable, NaN, as lmerTest's NA): the estimates and standard errors are emmeans' estimated marginal means, the
 * degrees of freedom Satterthwaite's by default (emmeans' default for lmer fits is Kenward-Roger), and nothing is
 * adjusted for multiplicity. With `pairwise: true`, every difference of two means of a term. Equivalent to
 * `lmerTest::ls_means()` in R.
 *
 * @param fit A result of {@link lmer} (the object it returned, not a copy).
 * @param options `which`, `pairwise`, `ddf`, `level` (see {@link LsMeansOptions}).
 * @returns The table, one row per mean (or difference).
 *
 * @example
 * ```ts
 * const data = {
 *   y: [3.1, 4.0, 5.2, 6.8, 7.1, 8.3, 2.2, 3.5, 3.9, 5.9, 6.1, 7.4],
 *   A: ["p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q"],
 *   g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"],
 * };
 * const m = lsMeans(lmer("y ~ A + (1 | g)", data));
 * m.terms; // ["Ap", "Aq"]
 * ```
 *
 * @category Mixed models
 */
export declare function lsMeans(fit: LmerResult, options?: LsMeansOptions): LsMeansTable;
/**
 * Options of {@link lmerStep}.
 *
 * @category Mixed models
 */
export interface LmerStepOptions {
    /** The level above which a random-effects term is eliminated (default 0.1; R's `alpha.random`). */
    alphaRandom?: number;
    /** The level above which a fixed-effects term is eliminated (default 0.05; R's `alpha.fixed`). */
    alphaFixed?: number;
    /** Eliminate random-effects terms (default `true`; R's `reduce.random`). */
    reduceRandom?: boolean;
    /** Eliminate fixed-effects terms (default `true`; R's `reduce.fixed`). */
    reduceFixed?: boolean;
    /** Fixed-effects terms never eliminated, such as `["A"]` (R's `keep`). */
    keep?: readonly string[];
}
/**
 * The random-effects table of {@link lmerStep}: the rows of {@link RanovaTable} with the step at which each term was
 * eliminated (0: kept).
 *
 * @category Mixed models
 */
export interface LmerStepRandomTable extends Omit<RanovaTable, "dataUsage" | "messages" | "warnings"> {
    /** The step at which the row's term was eliminated (1, 2, ...), 0 for the terms kept; NaN in the first row. */
    eliminated: number[];
}
/**
 * The fixed-effects table of {@link lmerStep}: the eliminated terms in order, then the tests of the terms of the
 * final model that could be eliminated (not contained in another term).
 *
 * @category Mixed models
 */
export interface LmerStepFixedTable {
    /** `"lmer"`: Satterthwaite's F-tests (lmerTest's columns); `"lm"`: lm's drop1 F-tests (no random effects left). */
    kind: "lmer" | "lm";
    /** The terms (R's row names). */
    terms: string[];
    /** The step at which the term was eliminated (1, 2, ...), 0 for the terms kept. */
    eliminated: number[];
    /** `"lmer"`: R's `Sum Sq`; `"lm"`: R's `Sum of Sq`. */
    sumSq: number[];
    /** `"lmer"`: R's `Mean Sq` (NaN for `"lm"`). */
    meanSq: number[];
    /** `"lmer"`: R's `NumDF`; `"lm"`: R's `Df`. */
    numDF: number[];
    /** `"lmer"`: R's `DenDF`, Satterthwaite's; `"lm"`: the residual degrees of freedom of the model the term is dropped from. */
    denDF: number[];
    /** `"lm"`: R's `RSS`, of the model without the term (NaN for `"lmer"`). */
    RSS: number[];
    /** `"lm"`: R's `AIC` of the model without the term, as extractAIC (NaN for `"lmer"`). */
    AIC: number[];
    /** R's `F value`. */
    F: number[];
    /** R's `Pr(>F)`. */
    pValue: number[];
}
/**
 * Result of {@link lmerStep}.
 *
 * @category Mixed models
 */
export interface LmerStepResult extends DataUsageResult {
    /** The backward elimination of the random-effects terms. */
    random: LmerStepRandomTable;
    /** The backward elimination of the fixed-effects terms. */
    fixed: LmerStepFixedTable;
    /** The formula of the final model (R's `get_model()`; the fixed terms first, then the random-effects terms). */
    formula: string;
    /** The final model refitted by lmer, or undefined when no random-effects term is left (fit `formula` with lm). */
    model: LmerResult | undefined;
    /** R's messages (none so far). */
    messages: string[];
    /** R's warnings (none so far). */
    warnings: string[];
}
/**
 * Backward elimination of the random-effects terms and then of the fixed-effects terms of a linear mixed model fitted
 * by {@link lmer}: lmerTest's `step()`. The random part first: repeatedly the reduction of {@link ranova} with the
 * largest p-value is made while that p-value is above `alphaRandom`; then the fixed part: repeatedly the term with the
 * largest p-value of its Type III F-test (Satterthwaite's df; where columns of the model are aliased, the test of the model
 * without the term, NaN for a term whose removal leaves the same model), among the terms not contained in another term (and not
 * in `keep`, and with a test), is dropped while it is above `alphaFixed`. The last step's tests of the terms not contained
 * in another (those of `keep` and the aliased ones, NaN, too) are the table's rows with step 0. When no random-effects
 * term is left, the fixed terms are tested by lm's drop1 F-tests. Equivalent to `lmerTest::step()` in R.
 *
 * @param fit A result of {@link lmer} (the object it returned, not a copy).
 * @param options `alphaRandom`, `alphaFixed`, `reduceRandom`, `reduceFixed`, `keep` (see {@link LmerStepOptions}).
 * @returns The two tables, the final formula and model.
 *
 * @example
 * ```ts
 * const data = {
 *   y: [3.1, 4.0, 5.2, 6.8, 7.1, 8.3, 2.2, 3.5, 3.9, 5.9, 6.1, 7.4],
 *   x: [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3],
 *   g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"],
 * };
 * lmerStep(lmer("y ~ x + (1 | g)", data)).formula; // "y ~ x + (1 | g)"
 * ```
 *
 * @category Mixed models
 */
export declare function lmerStep(fit: LmerResult, options?: LmerStepOptions): LmerStepResult;
