import { type MetaCommonOptions, type MetaResult } from "./metagen.js";
/**
 * The test of the pooled value of a single group (meta's `null.effect` of metaprop, metamean and metarate).
 *
 * @category Meta-analysis
 */
export interface MetaNullEffectOptions {
    /**
     * The value under the null hypothesis of the tests of the common and random effects, on the scale of the data (a
     * proportion, a mean or a rate; it is transformed as the studies are, e.g. by the logit for "PLOGIT"). Default NaN:
     * no test (`statistic.common`, `pval.common`, `statistic.random` and `pval.random` are NaN), as meta's
     * `null.effect = NA` (before 1.34.1 the pooled value was tested against 0 on the scale of `sm`).
     */
    nullEffect?: number;
}
/** Options specific to continuous-outcome meta-analysis. */
interface MetaContOptions extends MetaCommonOptions {
    /** Effect measure: mean difference (MD), Hedges' standardized mean difference (SMD), or log ratio of means (ROM). */
    sm?: "MD" | "SMD" | "ROM";
}
/**
 * Meta-analysis of continuous outcomes (meta's `metacont()`): sm "MD" (default), "SMD" (Hedges' g with the exact J;
 * variance 1/n1 + 1/n2 + (1 - (N - 4) / ((N - 2) J^2)) g^2, log 69) or "ROM" (log ratio of means).
 * A study with a standard deviation of 0 in either group gets no weight, as in meta: its seTE is NaN (R's NA; its TE
 * too with "SMD"), it is left out of the pooled values and of k, and R's note "Note, studies with non-positive values
 * for sd.e or sd.c get no weight in meta-analysis." is returned in `warnings` (before 1.34.0 its standard error was
 * formed from the other group's sd and the study was pooled). With "ROM", a study whose means have opposite signs
 * has TE and seTE NaN (R's NA, with R's warning "NaNs produced"; before 1.34.0 its seTE was a number) and no weight.
 * A study with a missing value (NaN) is left out of the pooled values and of k, as in meta (`dataUsage` records it as
 * missing; before 1.47.0 an error); with every study missing the pooled values are NaN and k is 0 (R's NA).
 * Equivalent to `meta::metacont()` in R.
 *
 * @param n1 Sample sizes in the first group, one value per study.
 * @param m1 Means in the first group, one value per study.
 * @param sd1 Standard deviations in the first group, one value per study.
 * @param n2 Sample sizes in the second group, one value per study.
 * @param m2 Means in the second group, one value per study.
 * @param sd2 Standard deviations in the second group, one value per study.
 * @param options Effect measure and common meta-analysis estimation settings.
 * @category Meta-analysis
 */
export declare function metacont(n1: readonly number[], m1: readonly number[], sd1: readonly number[], n2: readonly number[], m2: readonly number[], sd2: readonly number[], options?: MetaContOptions): MetaResult;
/** Options of {@link metainc}. */
interface MetaincOptions extends MetaCommonOptions {
    /** Effect measure: incidence-rate ratio (default) or incidence-rate difference. */
    sm?: "IRR" | "IRD";
    /** Pooling method: Mantel-Haenszel (default) or inverse variance. */
    method?: "MH" | "Inverse";
    /** Continuity correction for zero-event studies. Default 0.5.
   */
    incr?: number;
}
/**
 * Meta-analysis of incidence rates (meta's `metainc()`): events e1 / e2 in person-times t1 / t2; sm "IRR" (default) or
 * "IRD"; method "MH" (default; Greenland and Robins 1985, no increments) or "Inverse". Studies with a zero get 0.5 added
 * to the events for the study values (log 67). {@link metacum} and {@link metainf} pool the steps of an MH fit with MH,
 * as meta.
 * A study with a missing count or time (NaN) is left out of the pooled values and of k, as in meta (`dataUsage` records it as
 * missing; before 1.47.0 an error); with every study missing the pooled values are NaN and k is 0 (R's NA).
 * The Mantel-Haenszel estimate is then that of the other studies (meta's counts such a study in one of its two sums,
 * D1425).
 * Equivalent to `meta::metainc()` in R.
 *
 * @param e1 Number of events in the first group for each study.
 * @param t1 Person-time at risk in the first group for each study.
 * @param e2 Number of events in the second group for each study.
 * @param t2 Person-time at risk in the second group for each study.
 * @param options See {@link MetaincOptions} and {@link MetaCommonOptions}.
 * @category Meta-analysis
 */
export declare function metainc(e1: readonly number[], t1: readonly number[], e2: readonly number[], t2: readonly number[], options?: MetaincOptions): MetaResult;
/**
 * Meta-analysis of correlations (meta's `metacor()`): sm "ZCOR" (Fisher's z, variance 1/(n - 3), default) or "COR"
 * (variance (1 - r^2)^2 / (n - 1)). With "ZCOR" a correlation of 1 or -1 is a RangeError: its Fisher z is infinite
 * (R pools it to an infinite estimate).
 * A study with a missing value (NaN) is left out of the pooled values and of k, as in meta (`dataUsage` records it as
 * missing; before 1.47.0 an error); with every study missing the pooled values are NaN and k is 0 (R's NA).
 * Equivalent to `meta::metacor()` in R.
 *
 * @param cor Study-level correlations, one per study.
 * @param n Sample sizes corresponding to `cor`.
 * @param options Effect-measure and meta-analysis settings; `sm` selects Fisher-z (`"ZCOR"`) or raw-correlation (`"COR"`) scale.
 * @category Meta-analysis
 */
export declare function metacor(cor: readonly number[], n: readonly number[], options?: MetaCommonOptions & {
    sm?: "ZCOR" | "COR";
}): MetaResult;
/**
 * Meta-analysis of single means (meta's `metamean()`): sm "MRAW" (default; variance sd^2/n) or "MLN" (log mean,
 * variance sd^2 / (n mean^2)). A study with a standard deviation of 0 gets no weight, as in meta: its seTE is NaN
 * (R's NA; before 1.34.0 it was 0), it is left out of the pooled values and of k, and R's note "Studies with
 * non-positive standard deviation get no weight in meta-analysis." is returned in `warnings`. A study with a missing n,
 * mean or sd (NaN) is left out of the pooled values and of k, as in meta (`dataUsage` records it as missing; in 1.46.0 a
 * missing mean was an error, before it the study was left out without a word); with every study missing the pooled
 * values are NaN and k is 0 (R's NA). An infinite mean is an error.
 * Equivalent to `meta::metamean()` in R.
 *
 * @param n Study sample sizes.
 * @param mean Study-level means, corresponding to `n`.
 * @param sd Study-level standard deviations, corresponding to `n`.
 * @param options Effect-measure, null-effect, and meta-analysis settings; `sm` selects raw means (`"MRAW"`) or log means (`"MLN"`).
 * @category Meta-analysis
 */
export declare function metamean(n: readonly number[], mean: readonly number[], sd: readonly number[], options?: MetaCommonOptions & MetaNullEffectOptions & {
    sm?: "MRAW" | "MLN";
}): MetaResult;
/**
 * Meta-analysis of single incidence rates (meta's `metarate()`): sm "IRLN" (log rate, default), "IR", "IRS" (square
 * root) or "IRFT" (Freeman-Tukey); 0.5 added to zero counts for IR and IRLN.
 * A study with a missing value (NaN) is left out of the pooled values and of k, as in meta (`dataUsage` records it as
 * missing; before 1.47.0 an error); with every study missing the pooled values are NaN and k is 0 (R's NA).
 * Equivalent to `meta::metarate()` in R.
 *
 * @param event Study-level event counts.
 * @param time Study-level person-time denominators, corresponding to `event`.
 * @param options Effect-measure, null-rate, and meta-analysis settings; `sm` selects the rate transformation and `incr` the zero-count correction.
 * @category Meta-analysis
 */
export declare function metarate(event: readonly number[], time: readonly number[], options?: MetaCommonOptions & MetaNullEffectOptions & {
    sm?: "IRLN" | "IR" | "IRS" | "IRFT"; /** Continuity correction added to zero event counts for `"IRLN"` and `"IR"`; default `0.5`. */
    incr?: number;
}): MetaResult;
/**
 * Meta-analysis of single proportions by the inverse variance (meta's `metaprop(method = "Inverse")`): sm "PLOGIT"
 * (default; (x + 0.5)/(n + 1) for 0 or n events), "PFT" (Freeman-Tukey), "PAS" (arcsine), "PRAW" or "PLN"
 * (log((x + 0.5)/(n + 0.5)) for 0; for n events the variance 1/x - 1/(n + 0.5)). The default method of meta, the GLMM, is {@link metapropGlmm}.
 * A study with a missing value (NaN) is left out of the pooled values and of k, as in meta (`dataUsage` records it as
 * missing; before 1.47.0 an error); with every study missing the pooled values are NaN and k is 0 (R's NA).
 * (meta stops on a missing n: "'n' must be a positive integer >= 'x'", D1425.)
 * Equivalent to `meta::metaprop()` in R.
 *
 * @param event Study-level event counts.
 * @param n Study sample sizes corresponding to `event`.
 * @param options Effect-measure, null-proportion, and meta-analysis settings; `sm` selects the proportion transformation and `incr` the continuity correction.
 * @category Meta-analysis
 */
export declare function metaprop(event: readonly number[], n: readonly number[], options?: MetaCommonOptions & MetaNullEffectOptions & {
    sm?: "PLOGIT" | "PFT" | "PAS" | "PRAW" | "PLN"; /** Continuity correction for boundary event counts; default `0.5`. */
    incr?: number;
}): MetaResult;
/**
 * The result of {@link metapropGlmm}: as {@link MetaResult}, with Q, df.Q and pval.Q as [Wald, LRT].
 *
 * @category Meta-analysis
 */
export type MetapropGlmmResult = Omit<MetaResult, "Q" | "df.Q" | "pval.Q"> & {
    /** The heterogeneity statistic as [Wald, LRT]. */
    Q: [number, number];
    /** The degrees of freedom of Q as [Wald, LRT] (both k - 1). */
    "df.Q": [number, number];
    /** The p-values of Q as [Wald, LRT] (upper tail of the chi-squared distribution). */
    "pval.Q": [number, number];
};
/**
 * Meta-analysis of single proportions by a random intercept logistic model (meta's `metaprop()` default, method
 * "GLMM"; log 75-76): glmer(x/n ~ 1 + (1 | study), binomial, weights n, nAGQ = 7) for the random effect and tau2,
 * glm(x/n ~ 1) for the common effect; Q = [Wald, LRT]: the Wald test of equal study effects in glm(x/n ~ study) and the
 * common glm's deviance; H and I2 from the Wald Q. Study values are the PLOGIT ones. A study with a missing count is
 * left out of the fits, with metafor's notes (meta stops on a missing n, D1425); with every study missing the pooled
 * values are NaN and k is 0 (R's NA; before 1.47.0 an error). With equal proportions in every study tau2 is 0 and the
 * random effect is the common one, the maximum of the likelihood.
 * Equivalent to `meta::metaprop()` in R.
 *
 * @param event Study-level event counts.
 * @param n Study sample sizes corresponding to `event`.
 * @param options GLMM estimation and confidence-interval settings.
 * @category Meta-analysis
 */
export declare function metapropGlmm(event: readonly number[], n: readonly number[], options?: Omit<MetaCommonOptions, "methodTau" | "methodTauCi">): MetapropGlmmResult;
export {};
