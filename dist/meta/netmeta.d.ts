import type { DataUsage, DataUsageResult } from "../internal/dataUsage.js";
/**
 * A matrix with treatment names.
 *
 * @category Meta-analysis
 */
export interface TreatmentMatrix {
    /** The row treatment names. */
    rows: string[];
    /** The column treatment names. */
    cols: string[];
    /** The values: `values[i][j]` belongs to row treatment i and column treatment j. */
    values: number[][];
}
/**
 * The result of {@link netmeta} (R's element names).
 *
 * @category Meta-analysis
 */
export interface NetmetaResult extends DataUsageResult {
    /** The treatment names, sorted. */
    trts: string[];
    /** The study label of each contrast, as given. */
    studlab: string[];
    /** The first treatment of each contrast, as given. */
    treat1: string[];
    /** The second treatment of each contrast, as given. */
    treat2: string[];
    /** The contrast estimates (treat1 versus treat2), as given. */
    TE: number[];
    /** The standard errors of the contrasts, as given. */
    seTE: number[];
    /** The number of studies. */
    k: number;
    /** The number of treatments. */
    n: number;
    /** The number of contrasts (pairwise comparisons) in the data. */
    m: number;
    /**
     * The summary measure (`options.sm`, netmeta's `sm`; "" when not given, as netmeta). It only labels the results: with
     * a ratio measure (OR, RR, HR, IRR, ROM) {@link format} and {@link netleague} show the estimates exponentiated by
     * default, as netmeta's printouts with `backtransf = TRUE` (1.48.0).
     */
    sm: string;
    /** The common-effect network estimates (row treatment versus column treatment). */
    "TE.common": TreatmentMatrix;
    /** The standard errors of the common-effect network estimates. */
    "seTE.common": TreatmentMatrix;
    /** The lower bounds of the common-effect intervals (at `levelMa`). */
    "lower.common": TreatmentMatrix;
    /** The upper bounds of the common-effect intervals (at `levelMa`). */
    "upper.common": TreatmentMatrix;
    /** The random-effects network estimates (row treatment versus column treatment). */
    "TE.random": TreatmentMatrix;
    /** The standard errors of the random-effects network estimates. */
    "seTE.random": TreatmentMatrix;
    /** The lower bounds of the random-effects intervals (at `levelMa`). */
    "lower.random": TreatmentMatrix;
    /** The upper bounds of the random-effects intervals (at `levelMa`). */
    "upper.random": TreatmentMatrix;
    /** The lower bounds of the prediction intervals (at `levelPredict`; 0 on the diagonal; NaN when df.Q is below 2). */
    "lower.predict": TreatmentMatrix;
    /** The upper bounds of the prediction intervals (at `levelPredict`; 0 on the diagonal; NaN when df.Q is below 2). */
    "upper.predict": TreatmentMatrix;
    /** The direct (pairwise) common-effect estimates (NaN without direct evidence). */
    "TE.direct.common": TreatmentMatrix;
    /** The standard errors of the direct common-effect estimates. */
    "seTE.direct.common": TreatmentMatrix;
    /** The direct (pairwise) random-effects estimates (NaN without direct evidence). */
    "TE.direct.random": TreatmentMatrix;
    /** The standard errors of the direct random-effects estimates. */
    "seTE.direct.random": TreatmentMatrix;
    /** The total Q statistic of the common-effect model. */
    Q: number;
    /** Degrees of freedom of Q. */
    "df.Q": number;
    /** The p-value of Q (upper tail of chi-square; NaN without degrees of freedom). */
    "pval.Q": number;
    /** The between-study variance (NaN when it cannot be estimated). */
    tau2: number;
    /** I2 as a proportion, from Q and its degrees of freedom. */
    I2: number;
    /** The lower bound of the I2 interval (at `level`). */
    "lower.I2": number;
    /** The upper bound of the I2 interval (at `level`). */
    "upper.I2": number;
    /** Q within designs (NaN for a network of one design, as netmeta's NA; so are the next three). */
    "Q.heterogeneity": number;
    /** Degrees of freedom of the within-design Q. */
    "df.Q.heterogeneity": number;
    /** Q between designs (total Q minus the within-design Q). */
    "Q.inconsistency": number;
    /** Degrees of freedom of the between-design Q. */
    "df.Q.inconsistency": number;
    /** The common-effect weight of each contrast. */
    "w.common": number[];
    /** The random-effects weight of each contrast. */
    "w.random": number[];
    /**
     * The reference treatment, or null when none was given. The one given is matched to a treatment as netmeta does
     * (exactly, then ignoring case, then by a unique start); none matching is an error.
     */
    referenceGroup: string | null;
    /** The confidence level of the network intervals (`levelMa`, default 0.95). */
    level: number;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none), among them netmeta's warning for the
     * comparisons with a missing TE or seTE or a seTE of 0, which are left out as netmeta does.
     */
    warnings: string[];
}
/**
 * Options for a frequentist network meta-analysis.
 * @category Meta-analysis
 */
interface NetmetaOptions {
    /** Treatment used as the reference for relative treatment effects. */
    referenceGroup?: string;
    /** Confidence level used for heterogeneity intervals. */
    level?: number;
    /** Confidence level used for network common- and random-effects estimates. */
    levelMa?: number;
    /** Confidence level used for prediction intervals. */
    levelPredict?: number;
    /** Prespecified between-study heterogeneity variance; when omitted it is estimated from the network. */
    tau2?: number;
    /**
     * The summary measure of TE, as netmeta's `sm` ("OR", "RR", "HR", "MD", "SMD", ...; 1.48.0). It does not change the
     * fit; with a ratio measure (OR, RR, HR, IRR, ROM) TE is on the log scale and {@link format} and {@link netleague}
     * show the estimates exponentiated by default (netmeta's `backtransf = TRUE`). Default "" (none).
     */
    sm?: string;
}
/**
 * Frequentist network meta-analysis (netmeta's `netmeta()`): contrasts TE (treat1 versus treat2) with standard errors
 * seTE from studies studlab; the common effects by weighted least squares on the network graph (Ruecker 2012; multi-arm
 * studies by the effective resistances of their comparisons), Q on sum(arms - 1) - (n - 1) df, tau2 by the DL
 * generalisation of Jackson, White and Riley (2012), the random effects with seTE^2 + tau2, the direct estimates, the
 * prediction interval (t on df.Q), and Q split into heterogeneity (within designs) and inconsistency (between).
 * Equivalent to `netmeta::netmeta()` in R.
 *
 * @param TE Direct treatment-effect estimates, each comparing the treatment in `treat1` with the treatment in `treat2`.
 * @param seTE Standard errors corresponding to the direct treatment-effect estimates in `TE`.
 * @param treat1 First treatment label for each direct comparison.
 * @param treat2 Second treatment label for each direct comparison.
 * @param studlab Study identifier for each direct comparison; comparisons with the same identifier belong to the same study.
 * @param options Reference treatment, confidence levels, and optional prespecified heterogeneity variance.
 * @category Meta-analysis
 */
export declare function netmeta(TE: readonly number[], seTE: readonly number[], treat1: readonly string[], treat2: readonly string[], studlab: readonly string[], options?: NetmetaOptions): NetmetaResult;
/**
 * P-scores (netmeta's `netrank()`, Ruecker and Schwarzer 2015): for each treatment the mean over the others of the
 * probability that it is better, pnorm((TE_j - TE_i) / se_ij) when small values are desirable (default) or
 * pnorm((TE_i - TE_j) / se_ij) when undesirable.
 * Equivalent to `netmeta::netrank()` in R.
 *
 * @param fit Result returned by {@link netmeta}.
 * @param options Selects common or random effects and whether smaller or larger values are desirable.
 * @category Meta-analysis
 */
export declare function netrank(fit: NetmetaResult, options?: {
    random?: boolean; /** Whether smaller or larger treatment values are desirable; default `"desirable"`. */
    smallValues?: "desirable" | "undesirable";
}): Record<string, number>;
/**
 * One column of {@link netsplit}.
 *
 * @category Meta-analysis
 */
export interface NetsplitPart {
    /** The comparison labels, "treatment:treatment". */
    comparison: string[];
    /** The estimate of each comparison. */
    TE: number[];
    /** The standard error of each estimate. */
    seTE: number[];
    /** The lower bound of each interval (at the fit's `level`). */
    lower: number[];
    /** The upper bound of each interval (at the fit's `level`). */
    upper: number[];
    /** The z statistic of each estimate (estimate / standard error). */
    z: number[];
    /** The two-sided p-value of each z. */
    p: number[];
}
/**
 * Direct and indirect evidence for each comparison (netmeta's `netsplit()`, back-calculation): the direct estimate (the
 * inverse-variance pooling of the comparison's contrasts), the indirect one from the network estimate and the direct
 * one, their difference, and the direct evidence proportion v_network / v_direct. The comparisons are the pairs of
 * treatments in treatment order, "first:second", except that a pair with the reference group (the first treatment
 * when the fit has none) is written "other:reference", as netmeta.
 * Equivalent to `netmeta::netsplit()` in R.
 *
 * @param fit Result returned by {@link netmeta}.
 * @category Meta-analysis
 */
export declare function netsplit(fit: NetmetaResult): Record<"direct.random" | "indirect.random" | "compare.random" | "direct.common" | "indirect.common" | "compare.common", NetsplitPart> & {
    /** The direct evidence proportion of each comparison, random effects (v_network / v_direct; 0 without direct evidence). */
    "prop.random": number[];
    /** The direct evidence proportion of each comparison, common effect (v_network / v_direct; 0 without direct evidence). */
    "prop.common": number[];
    /** The summary measure of the fit (its `sm`; 1.48.0): with a ratio measure {@link format} shows the estimates exponentiated. */
    sm: string;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit. netmeta gives none
     * of its own here (experiments/check134-C-net.json).
     */
    warnings: string[];
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
/**
 * The connected components of a network (netmeta's `netconnection()`): the number of subnets, the numbers of
 * studies k, treatments n and comparisons, and the distance matrix (shortest path lengths; Infinity between subnets).
 * Equivalent to `netmeta::netconnection()` in R.
 *
 * @param treat1 First treatment label for each study contrast.
 * @param treat2 Second treatment label for each study contrast, parallel to `treat1`.
 * @param studlab Optional study labels, parallel to the treatment vectors; defaults to one distinct label per contrast.
 * @category Meta-analysis
 */
export declare function netconnection(treat1: readonly string[], treat2: readonly string[], studlab?: readonly string[]): {
    /** The number of connected subnetworks. */
    "n.subnets": number;
    /** The number of studies. */
    k: number;
    /** The number of treatments. */
    n: number;
    /** The number of comparisons (contrasts). */
    m: number;
    /** The distance matrix: shortest path lengths between treatments (Infinity between subnets). */
    D: TreatmentMatrix;
    /** The subnet number (from 1) of each treatment. */
    subnet: Record<string, number>;
};
/**
 * The result of {@link decompDesign}.
 *
 * @category Meta-analysis
 */
export interface DecompDesignResult extends DataUsageResult {
    /** Total, within designs, between designs. */
    "Q.decomp": {
        /** The Q values (total, within designs, between designs). */
        Q: number[];
        /** The degrees of freedom of those Q values. */
        df: number[];
        /** The p-values of those Q values (NaN without degrees of freedom). */
        pval: number[];
    };
    /** Q within each design. */
    "Q.het.design": {
        /** The design names (treatments sorted and joined by ":"). */
        design: string[];
        /** The Q of each design. */
        Q: number[];
        /** The degrees of freedom of each design's Q. */
        df: number[];
        /** The p-value of each design's Q (NaN without degrees of freedom). */
        pval: number[];
    };
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit. netmeta gives none
     * of its own here (experiments/check134-C-net.json).
     */
    warnings: string[];
}
/**
 * Q decomposed by design (netmeta's `decomp.design()`): the Q of each design = that of the network fitted to its
 * studies alone, df (studies - 1)(arms - 1); within = their sum, between = total - within. Designs are listed by their
 * number of arms, then alphabetically.
 * Equivalent to `netmeta::decomp.design()` in R.
 *
 * @param fit Result returned by {@link netmeta}.
 * @category Meta-analysis
 */
export declare function decompDesign(fit: NetmetaResult): DecompDesignResult;
/**
 * Network measures (netmeta's `netmeasures()`): the direct evidence proportion of each comparison, v_network / v_direct
 * (0 without direct evidence), for the random-effects model (default, as netmeta when the fit has one) or the
 * common-effect model. netmeta's mean path length and minimal parallelism are not provided (log 101: not reproduced).
 * Equivalent to `netmeta::netmeasures()` in R.
 *
 * @param fit Result returned by {@link netmeta}.
 * @param options Selects random effects (default) or common effects.
 * @category Meta-analysis
 */
export declare function netmeasures(fit: NetmetaResult, options?: {
    random?: boolean;
}): {
    /** The direct evidence proportion of each comparison "treatment:treatment" (0 without direct evidence). */
    proportion: Record<string, number>;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit. netmeta gives none
     * of its own here (experiments/check134-C-net.json).
     */
    warnings: string[];
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
/**
 * Contrasts from arm-level data (netmeta's `pairwise()`): every pair of arms of each study (treat1 the earlier arm),
 * the studies in the order of their sorted labels. A contrast without a finite estimate is NaN, and so is a standard
 * error of 0 or infinite (as netmeta's NA).
 * Binary outcomes (`event`, `n`; sm "RR" by default, as netmeta, "OR" or "RD"): all arms of a study get `incr` (0.5;
 * at least 0) when any arm has 0 or n events (log 74); continuous (`mean`, `sd`, `n`; sm "MD").
 * Equivalent to `netmeta::pairwise()` in R.
 *
 * @param data Arm-level study data: treatment labels and study labels, with sample sizes and either event counts or means and standard deviations.
 * @param options Selects the effect measure for binary or continuous outcomes and the continuity correction for zero cells.
 * @category Meta-analysis
 */
export declare function pairwise(data: {
    treat: readonly string[];
    studlab: readonly string[];
    n: readonly number[];
    event?: readonly number[];
    mean?: readonly number[];
    sd?: readonly number[];
}, options?: {
    sm?: "OR" | "RR" | "RD" | "MD"; /** Continuity correction for zero or all-event cells; default `0.5`. */
    incr?: number;
}): {
    /** The contrast estimates (treat1 versus treat2): log odds ratio, log risk ratio, risk difference or mean difference. */
    TE: number[];
    /** The standard errors of the contrasts. */
    seTE: number[];
    /** The first treatment of each contrast. */
    treat1: string[];
    /** The second treatment of each contrast. */
    treat2: string[];
    /** The study label of each contrast. */
    studlab: string[];
};
/**
 * The result of {@link netcomb} / {@link discomb}.
 *
 * @category Meta-analysis
 */
export interface NetcombResult extends DataUsageResult {
    /** The component names (without the `inactive` one), sorted. */
    comps: string[];
    /** The common-effect estimate of each component (NaN for a component the comparisons do not identify, as netmeta's NA). */
    "Comp.common": number[];
    /** The standard error of each common-effect component estimate. */
    "seComp.common": number[];
    /** The random-effects estimate of each component. */
    "Comp.random": number[];
    /** The standard error of each random-effects component estimate. */
    "seComp.random": number[];
    /** The treatment (combination) names, sorted. */
    trts: string[];
    /** The common-effect estimate of each treatment, the sum of its components (NaN when one of them is not identified). */
    "Comb.common": number[];
    /** The standard error of each common-effect treatment estimate. */
    "seComb.common": number[];
    /** The random-effects estimate of each treatment, the sum of its components. */
    "Comb.random": number[];
    /** The standard error of each random-effects treatment estimate. */
    "seComb.random": number[];
    /** Q of the additive model (weighted residual sum of squares). */
    "Q.additive": number;
    /** Degrees of freedom of the additive Q (the sum over studies of arms - 1, minus the rank of the design matrix). */
    "df.Q.additive": number;
    /** The between-study variance. */
    tau2: number;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * Options for the additive component network meta-analysis.
 */
interface DiscombOptions {
    /** Treatment label whose component is treated as inactive and omitted from the component estimates. */
    inactive?: string;
    /** Separator used to split combination-treatment labels into component names. */
    sep?: string;
}
/**
 * The additive component network meta-analysis (netmeta's `netcomb()` / `discomb()`, Ruecker et al. 2020; the network
 * may be disconnected): treatments are "+"-joined components; the components' effects by weighted least squares on
 * X = B C (C treatment by component, the `inactive` treatment left out), Q.additive the weighted residual sum of squares
 * on sum(arms - 1) - rank(X) df, tau2 by the DL generalisation with the additive hat matrix and the correlation of a
 * multi-arm study's contrasts (log 77). Every multi-arm study must have all its comparisons.
 * Equivalent to `netmeta::discomb()` in R.
 *
 * @param TE Direct treatment-effect estimates for each comparison.
 * @param seTE Standard errors corresponding to the treatment-effect estimates.
 * @param treat1 First treatment label for each comparison; combination labels are split into components.
 * @param treat2 Second treatment label for each comparison; combination labels are split into components.
 * @param studlab Study identifier for each direct comparison.
 * @param options Inactive component and separator used in combination-treatment labels.
 * @category Meta-analysis
 */
export declare function discomb(TE: readonly number[], seTE: readonly number[], treat1: readonly string[], treat2: readonly string[], studlab: readonly string[], options?: DiscombOptions): NetcombResult;
/**
 * {@link discomb} for a fitted network (netmeta's `netcomb()`). Equivalent to `netmeta::netcomb()` in R.
 *
 * @param fit Result returned by {@link netmeta}.
 * @param options Controls the display of inactive treatments and comparison labels.
 * @category Meta-analysis
 */
export declare function netcomb(fit: NetmetaResult, options?: {
    inactive?: string; /** Separator used to split combination-treatment labels into component names; default `"+"`. */
    sep?: string;
}): NetcombResult;
/** Options of {@link netleague}. */
interface NetleagueOptions {
    /** Use random-effects (default) or common-effect network estimates. */
    random?: boolean;
    /** Number of decimal places for estimates and interval limits. Default 2. */
    digits?: number;
    /** Opening bracket for confidence intervals. Default "(". */
    bracket?: "(" | "[";
    /** Separator between lower and upper confidence limits. Default " to ".
   */
    separator?: string;
    /**
     * The scale of the estimates and their limits (1.48.0), as {@link format}'s `exponentiate`: `"auto"` (default)
     * exponentiates them when the fit's `sm` is a ratio measure (OR, RR, HR, IRR, ROM), as netmeta's `backtransf = TRUE`;
     * `"always"` exponentiates them whatever the measure; `"never"` keeps the scale of TE (netmeta's `backtransf = FALSE`).
     */
    exponentiate?: "auto" | "always" | "never";
}
/**
 * The league table (netmeta's `netleague()`): the diagonal the treatments, the lower triangle [i][j] the network
 * estimate of the column treatment against the row treatment (TE[j][i]) with its interval, the upper triangle the direct
 * estimates (TE[i][j]; "." where there is none); "est (lower to upper)" by default (netmeta's defaults are "[", "; " and
 * 4 digits), the estimate with `digits` decimals (default 2) and the bounds as netmeta prints them: rounded to `digits` and formatted as R's format() does
 * a vector, one for the lower bounds and one for the upper bounds of the network estimates (all pairs, both ways, the
 * diagonal 0) and of the direct ones (all pairs, both ways, NA on the diagonal and where there is no direct evidence):
 * common decimals with trailing zeros dropped, a common width, scientific notation where it is narrower (1e+08).
 * Equivalent to `netmeta::netleague()` in R.
 *
 * @param fit A fitted network meta-analysis returned by {@link netmeta}.
 * @param options See {@link NetleagueOptions}.
 * @category Meta-analysis
 */
export declare function netleague(fit: NetmetaResult, options?: NetleagueOptions): string[][];
/**
 * The partial order of treatments over several outcomes (netmeta's `netposet()`): P the treatments by outcomes matrix of
 * ranking scores; M0 the covering relation (Hasse diagram) of "i at least as good as j in every outcome and better in
 * one" (M0[i][j] = 1: i directly above j).
 * Equivalent to `netmeta::netposet()` in R.
 *
 * @param P Matrix of treatment ranking scores, with treatments in rows and outcomes in columns; scores must lie in [0, 1] or be missing.
 * @category Meta-analysis
 */
export declare function netposet(P: readonly (readonly number[])[]): number[][];
export {};
