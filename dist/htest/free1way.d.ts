/**
 * The link of {@link free1way}: the distribution G of the latent shift model.
 *
 * @category Hypothesis tests
 */
export type Free1wayLink = "logit" | "probit" | "cloglog" | "loglog";
/**
 * Options for {@link free1way}.
 *
 * @category Hypothesis tests
 */
export interface Free1wayOptions {
    /** The blocks (strata): each has its own control distribution. */
    blocks?: readonly (string | number)[];
    /** For right-censored responses: true for an event, false for a censored time. */
    event?: readonly boolean[];
    /** Case weights (non-negative, fractional allowed). */
    weights?: readonly number[];
    /** The link. Default `"logit"`. */
    link?: Free1wayLink;
    /** The shifts under the null hypothesis (one per group after the first; recycled). Default `0`. */
    mu?: number | readonly number[];
    /** The exact permutation distribution (two groups, one block, no censoring). Default `false`. */
    exact?: boolean;
    /**
     * Coarsen a numeric response into nbins + 1 classes of about equal size before the fit (as R's): the breaks are the
     * response's quantiles (R's default type 7) at the probabilities k / (nbins + 1), repeated values once, the classes
     * closed on the right; empty classes drop out (a large nbins keeps every distinct value). Not with censored data.
     */
    nbins?: number;
    /**
     * Penalise the likelihood by Jeffreys's prior (as R's `MPL_Jeffreys`): maximise l + 0.5 c log det I, I the observed
     * information of all the parameters (the shifts and every block's steps), c = 1 for `true` or the number given. The
     * covariance is then the inverse profile information at the penalised estimate, and only the Wald test is available.
     * Where a class has few observations the penalised likelihood can be flat or unbounded as two steps meet (c >= 1): R's
     * estimate there is wherever its optimiser stops; rStats.js's may differ (well-defined cases, such as tables with large
     * counts or c < 1, agree with R).
     */
    MPL_Jeffreys?: boolean | number;
    /**
     * The number of Monte Carlo permutations for the permutation p-value (0: asymptotic). Default `0`. The permutations
     * come from rStats.js's random stream (see {@link setSeed}) but not in R's way: the p-values differ from R's for the
     * same seed (R's use of its stream was not found).
     */
    B?: number;
}
/**
 * Result of {@link free1way}.
 *
 * @category Hypothesis tests
 */
export interface Free1wayResult {
    /** The shifts delta_2..delta_K less mu (R's coef). */
    coefficients: number[];
    /** Their names: the group variable's levels after the first. */
    coefNames: string[];
    /** The groups' levels. */
    levels: string[];
    /** The covariance of the coefficients (inverse of the profile observed information). */
    vcov: number[][];
    /** The log-likelihood at the maximum. */
    logLik: number;
    /** The log-likelihood at delta = mu. */
    logLikNull: number;
    /** The link. */
    link: Free1wayLink;
    /** The null shifts. */
    mu: number[];
    /** The permutation statistic: T - E, its covariance, and the Monte Carlo or exact p-value when asked. */
    perm: {
        /** The permutation statistic less its expectation (T - E), one per coefficient. */
        centred: number[];
        /** The covariance matrix of the permutation statistic. */
        covariance: number[][];
        /** The Monte Carlo permutation p-value; present when `B` is positive. */
        pValueMC?: number;
        /** The exact permutation p-value; present when `exact` was asked and is available. */
        pValueExact?: number;
    };
    /** The Rao score statistic and the score at the null. */
    rao: number;
    /** The method (R's title). */
    method: string;
    /** The number of blocks with information. */
    nBlocks: number;
    /** The Jeffreys penalty's factor c (0 without it). */
    jeffreys: number;
    /** Warnings. */
    warnings: string[];
    /** @internal the fitting state for confint. */
    fitAt: (mu: readonly number[], fixedIndex?: number) => {
        logLik: number;
        rao: number;
        perm?: {
            centred: number[];
            covariance: number[][];
        };
    };
}
/**
 * The semiparametric one-way layout: are the groups' distributions shifted on the latent scale of the link? A fit of
 * F_k(y) = G(theta(y) - delta_k) by empirical likelihood (blocks with their own theta), with Wald, likelihood ratio, Rao
 * score and permutation tests (see {@link free1waySummary}) and intervals ({@link free1wayConfint}). Equivalent to R's
 * `free1way()`. For the logit link the permutation test is the Wilcoxon or Kruskal-Wallis test (Friedman's with one
 * observation per group and block). Unlike R, fractional weights work (R fails), a separation gives an infinite estimate
 * with a warning (R reports a huge finite one), and infinite responses are a clear error.
 *
 * @example
 * ```ts
 * const v = [1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1, 2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5];
 * const g = [..."aaaaaaaabbbbbbb"];
 * free1way(v, g).coefficients; // [1.5393]
 * ```
 *
 * @throws RangeError for fewer than two groups or two response values, lengths that differ, negative weights, or
 *   infinite or missing values in the response.
 * @category Hypothesis tests
 */
export declare function free1way(yIn: readonly number[], groups: readonly (string | number)[], options?: Free1wayOptions): Free1wayResult;
/**
 * A test of {@link free1waySummary}.
 *
 * @category Hypothesis tests
 */
export type Free1wayTest = "Permutation" | "Wald" | "LRT" | "Rao";
/**
 * Result of {@link free1waySummary}.
 *
 * @category Hypothesis tests
 */
export interface Free1waySummary {
    /** The coefficient table: estimate, standard error, z, p. */
    coefficients: {
        /** The coefficient's name (a group level after the first). */
        name: string;
        /** The estimated shift. */
        estimate: number;
        /** The standard error, from the covariance of the fit. */
        se: number;
        /** The Wald statistic, estimate / se. */
        z: number;
        /** The two-sided p-value of `z` from the normal distribution. */
        pValue: number;
    }[];
    /** The test asked for: its statistic (z for one coefficient with Permutation or Wald, else chi-squared), df, p. */
    test?: {
        /** The name of the statistic (for example "Wald chi-squared" or "Perm Z"). */
        name: string;
        /** The value of the statistic. */
        statistic: number;
        /** The degrees of freedom of the chi-squared statistic; absent for a z statistic. */
        df?: number;
        /** The p-value of the test. */
        pValue: number;
        /** The alternative used: "two.sided", "less" or "greater". */
        alternative: string;
        /** The fit's `method` (the test's title). */
        method: string;
    };
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit. summary gives none
     * of its own (experiments/check134-C2-misc.json).
     */
    warnings: string[];
}
/**
 * The coefficient table of a {@link free1way} fit and, with `test`, one of the four tests of delta = mu. Equivalent to
 * R's `summary()`. For free1way fits. For one coefficient the permutation statistic is z, the Wald statistic z for a
 * one-sided alternative and chi-squared otherwise, the likelihood ratio and Rao's chi-squared. With mu other than 0 the
 * permutation statistic is that of the null model's residuals with the offset mu; R's differs (its rule was not found
 * from its output: experiments/rest133-free1way-mu.json), and so does the permutation interval of
 * {@link free1wayConfint}.
 *
 * @example
 * ```ts
 * const v = [1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1, 2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5];
 * free1waySummary(free1way(v, [..."aaaaaaaabbbbbbb"]), { test: "Permutation" }).test!.statistic; // 1.5045
 * ```
 *
 * @throws RangeError for a one-sided alternative with several coefficients.
 * @category Hypothesis tests
 */
export declare function free1waySummary(fit: Free1wayResult, options?: {
    test?: Free1wayTest;
    alternative?: "two.sided" | "less" | "greater";
}): Free1waySummary;
/**
 * Options for {@link free1wayConfint}.
 *
 * @category Hypothesis tests
 */
export interface Free1wayConfintOptions {
    /** The test inverted. Default `"Permutation"` (two groups only), but `"Wald"` for a fit penalised by Jeffreys's prior (`MPL_Jeffreys`), where only `"Wald"` is available. */
    test?: Free1wayTest;
    /** The confidence level. Default `0.95`. */
    level?: number;
    /** The scale: "shift" (delta, default), "PI" (= "AUC": the probability that the second group is larger on the latent scale), "OVL" (the overlap of the latent densities). */
    what?: "shift" | "PI" | "AUC" | "OVL";
}
/**
 * Confidence intervals for the coefficients of a {@link free1way} fit by inverting a test (or the Wald interval), on
 * the shift scale or mapped to PI/AUC or OVL. Equivalent to R's `confint()`. For free1way fits.
 *
 * @example
 * ```ts
 * const v = [1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1, 2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5];
 * free1wayConfint(free1way(v, [..."aaaaaaaabbbbbbb"]), { test: "Wald" }); // [[-0.38172, 3.4604]]
 * ```
 *
 * @throws RangeError for the permutation interval with more than two groups.
 * @category Hypothesis tests
 */
export declare function free1wayConfint(fit: Free1wayResult, options?: Free1wayConfintOptions): number[][];
/**
 * Options of {@link rfree1way} and {@link powerFree1wayTest}: the design of a semiparametric one-way layout.
 *
 * @category Hypothesis tests
 */
export interface Free1wayDesign {
    /**
     * The control distribution of each block: the probabilities of its ordered classes (one array, or one per block).
     * Default: continuous controls, uniform on (0, 1) (rfree1way), or n equally likely classes (powerFree1wayTest, R's
     * rep(1 / n, n)).
     */
    prob?: readonly number[] | readonly (readonly number[])[];
    /** The size of each but the first group relative to the control group (recycled). Default `1`. */
    allocRatio?: number | readonly number[];
    /** The number of blocks. Default: the number of `prob` arrays, or 1. */
    blocks?: number;
    /** The size of each block after the first relative to the first (recycled over the blocks after the first, as R). Default `1`. */
    strataRatio?: number | readonly number[];
    /** The true shifts of the groups after the first (one per group). Default `0` (two groups). */
    delta?: number | readonly number[];
    /** The link. Default `"logit"`. */
    link?: Free1wayLink;
}
/**
 * Samples from a semiparametric one-way layout: in each block the control group's outcomes are uniform on (0, 1), or
 * classes with the probabilities `prob`, and group k's are G(Q(U) + delta_k) for a uniform U (a latent shift on the
 * link's scale). Equivalent to R's `rfree1way()`. The outcomes come from rStats.js's random stream in R's order (one
 * uniform per row: the groups in order, within them the blocks), so they are R's after the same {@link setSeed}.
 * Returns the columns: y (numbers, or the class labels "Y1", "Y2", ...), groups ("Control", "B", "C", ...) and blocks
 * ("block1", ...) when there are several. ({@link free1way} sorts string groups, "B" before "Control": give it the
 * groups as numbers, Control 1, to keep the control as the reference, as R's factor does.)
 *
 * @example
 * ```ts
 * setSeed(29);
 * rfree1way(15, { delta: Math.log(3), allocRatio: 2 }).y.length; // 45
 * ```
 *
 * @throws RangeError for sizes that are not positive integers, or an unknown link.
 * @category Hypothesis tests
 */
export declare function rfree1way(n: number, options?: Free1wayDesign): {
    /** The outcomes: numbers, or the class labels "Y1", "Y2", ... when `prob` is given. */
    y: (number | string)[];
    /** The group of each outcome: "Control", "B", "C", ... */
    groups: string[];
    /** The block of each outcome ("block1", ...); present only with several blocks. */
    blocks?: string[];
};
/**
 * Options for {@link powerFree1wayTest}.
 *
 * @category Hypothesis tests
 */
export interface PowerFree1wayOptions extends Free1wayDesign {
    /** The shifts under the null hypothesis. Default `0`. */
    mu?: number | readonly number[];
    /** The significance level. Default `0.05`. */
    sigLevel?: number;
    /** The power to reach: give it without `n` (or without `delta`) to solve for that. */
    power?: number;
    /** "two.sided" (default), "less" or "greater" (one shift only). */
    alternative?: "two.sided" | "less" | "greater";
}
/**
 * The power of the Wald test of free1way's shifts, or the control group's size or the shift for a given power.
 * Equivalent to R's `power.free1way.test()`. The power comes from the expected (Fisher) information at the true shifts,
 * computed exactly from the design's class probabilities (the steps of each block profiled out), where R approximates
 * that information by `nsim` simulated data sets: R's values vary with the seed by about 1 % and approach rStats.js's as
 * nsim grows. Two groups: the normal approximation with ncp (delta - mu) sqrt(I); more groups: the noncentral
 * chi-squared with ncp (delta - mu)' I (delta - mu). Solving for n gives the smallest integer n reaching the power.
 *
 * @example
 * ```ts
 * powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2 }).power; // 0.4884 (R, nsim = 100: 0.4881)
 * powerFree1wayTest(null, { delta: Math.log(3), power: 0.8 }).n; // the control group's size for 80 %
 * ```
 *
 * @throws RangeError for a design that is not valid, or n and power both missing.
 * @category Hypothesis tests
 */
export declare function powerFree1wayTest(n: number | null, options?: PowerFree1wayOptions): {
    /** The size of the control group (given, or solved for). */
    n: number;
    /** The true shifts of the groups after the first (given, or solved for). */
    delta: number[];
    /** The shifts under the null hypothesis, one per shift in `delta`. */
    mu: number[];
    /** The significance level. */
    sigLevel: number;
    /** The power (given, or reached). */
    power: number;
    /** The alternative: "two.sided", "less" or "greater". */
    alternative: string;
    /** The link used. */
    link: Free1wayLink;
    /** R's warnings: always an empty array (power.free1way.test gives none; experiments/check134-C2-misc.json). */
    warnings: string[];
};
