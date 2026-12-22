import { type GroupLabel, type GroupLevelsOptions } from "./groups.js";
import { type LevelsOption } from "../internal/levels.js";
import { type PMCMRResult } from "./multipleComparisons.js";
import { type PAdjustMethod } from "./pAdjust.js";
import { type Alternative, type Sample } from "./types.js";
/**
 * Options of the Conover tests (`p.adjust.method`).
 *
 * @category Multiple comparisons
 */
export interface ConoverTestOptions extends GroupLevelsOptions {
    /**
     * `"single-step"` (the default: the studentized range for all pairs, the multivariate t or normal for many-to-one)
     * or a {@link pAdjust} method applied to the t-distribution p-values.
     */
    pAdjustMethod?: "single-step" | PAdjustMethod | (string & {});
}
/**
 * Options of {@link kwManyOneConoverTest}.
 *
 * @category Multiple comparisons
 */
export interface KwManyOneConoverTestOptions extends ConoverTestOptions {
    /** Alternative hypothesis of each group against the control. Default `"two.sided"`. */
    alternative?: Alternative | "two" | "l" | "g";
}
/**
 * Options of {@link kwAllPairsNemenyiTest}.
 *
 * @category Multiple comparisons
 */
export interface KwAllPairsNemenyiTestOptions extends GroupLevelsOptions {
    /** `"Tukey"` (default: the studentized range) or `"Chisquare"` (k − 1 df, corrected for ties). */
    dist?: "Tukey" | "Chisquare" | (string & {});
}
/**
 * Options of {@link frdManyOneNemenyiTest}.
 *
 * @category Multiple comparisons
 */
export interface FrdManyOneNemenyiTestOptions {
    /** Alternative hypothesis of each group against the control. Default `"two.sided"`. */
    alternative?: Alternative | "two" | "l" | "g";
    /**
     * The long form (y, groups, blocks): the order of the groups, `{ groups: [...] }`, as R's `factor(groups, levels =
     * ...)` (values matched by their text; the empty string is missing): the first is the control group (otherwise the
     * first sorted label). Every label must be listed.
     */
    levels?: LevelsOption;
}
/**
 * Conover's all-pairs comparison of mean ranks after a Kruskal-Wallis test. Equivalent to
 * `PMCMRplus::kwAllPairsConoverTest()` in R. With `pAdjustMethod` `"single-step"` (the default) the statistic is t√2
 * and the p-values come from the studentized range with k means and N − k df; otherwise the statistic is t and the
 * two-sided t-distribution p-values on N − k df are adjusted by {@link pAdjust}.
 *
 * @param x Response values (missing values are dropped).
 * @param g Group labels, parallel to `x` (groups in the order of the sorted labels).
 * @param options See {@link ConoverTestOptions}.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * kwAllPairsConoverTest(x, g).pValue; // [[0.024229053412425584, NaN], [0.0007942179104906261, 0.024229053412425584]]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function kwAllPairsConoverTest(x: Sample, g: readonly GroupLabel[], options?: ConoverTestOptions): PMCMRResult;
/**
 * Conover's many-to-one comparison of mean ranks against the control (the first group). Equivalent to
 * `PMCMRplus::kwManyOneConoverTest()` in R. With `pAdjustMethod` `"single-step"` (the default) the p-values are the
 * exact simultaneous probabilities of the multivariate t with N − k df and Dunnett's correlations (R integrates them
 * at random); two-sided as P(max |T_i| ≥ |t|). With two groups (R: an error) the single comparison is the t test.
 *
 * @param x Response values (missing values are dropped).
 * @param g Group labels, parallel to `x` (groups in the order of the sorted labels; the first is the control).
 * @param options See {@link KwManyOneConoverTestOptions}.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * kwManyOneConoverTest(x, g).pValue; // [[0.018423785554187288], [0.0005886946524896095]]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function kwManyOneConoverTest(x: Sample, g: readonly GroupLabel[], options?: KwManyOneConoverTestOptions): PMCMRResult;
/**
 * Nemenyi's all-pairs comparison of mean ranks after a Kruskal-Wallis test (the Tukey-Kramer-Nemenyi test).
 * Equivalent to `PMCMRplus::kwAllPairsNemenyiTest()` in R. With `dist` `"Tukey"` (the default) the statistic is
 * |R̄_i − R̄_j| / √(N (N + 1)/12 (1/n_i + 1/n_j)) × √2 with p-values from the studentized range (k means, infinite df),
 * not corrected for ties (as R, with its warning); with `"Chisquare"` it is the square of the unscaled statistic
 * divided by Sachs's tie factor 1 − Σ(t³ − t)/(N³ − N), on k − 1 df.
 *
 * @param x Response values (missing values are dropped).
 * @param g Group labels, parallel to `x` (groups in the order of the sorted labels).
 * @param options See {@link KwAllPairsNemenyiTestOptions}.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * kwAllPairsNemenyiTest(x, g).pValue; // [[0.37205920891493427, NaN], [0.019945177821606208, 0.37205920891493427]]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function kwAllPairsNemenyiTest(x: Sample, g: readonly GroupLabel[], options?: KwAllPairsNemenyiTestOptions): PMCMRResult;
/**
 * Conover's all-pairs comparison of rank sums after a Friedman test (an unreplicated complete block design).
 * Equivalent to `PMCMRplus::frdAllPairsConoverTest()` in R. t = (R_j − R_i) / √(2 (b A₁ − Σ R_j²) / ((b − 1)(k − 1)))
 * for row i and column j (ranks within blocks, A₁ their sum of squares; computed exactly from the integer doubled
 * ranks). With `pAdjustMethod` `"single-step"` (the default) the statistic is t√2 with p-values from the studentized
 * range with k means and infinite df (as R); otherwise t with two-sided p-values on (b − 1)(k − 1) df, adjusted.
 *
 * @param y A blocks-by-groups matrix (rows the blocks; the groups are labelled "1", "2", ...), or the responses with
 *   `groups` and `blocks`.
 *
 * @param options See {@link ConoverTestOptions}; `pAdjustMethod` controls the simultaneous or adjusted p-values.
 *
 * @example
 * ```ts
 * const y = [[1.2, 3.4, 2.2], [0.8, 2.9, 1.9], [1.5, 3.1, 2.5], [2.0, 3.3, 2.1], [0.9, 2.2, 3.0]];
 * frdAllPairsConoverTest(y).statistic; // [[-9, NaN], [-6, 3]]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function frdAllPairsConoverTest(y: readonly (readonly number[])[], options?: ConoverTestOptions): PMCMRResult;
/**
 * Conover's all-pairs test from long data: responses, group labels and block labels (each combination once).
 * @param y Response values, one per block-by-group combination.
 * @param groups Group label for each response.
 * @param blocks Block label for each response; each group/block combination occurs once.
 * @param options See {@link ConoverTestOptions}; its `levels` takes the key `groups` here (`{ groups: [...] }`, the
 *   order of the groups, as {@link frdManyOneNemenyiTest}).
 */
export declare function frdAllPairsConoverTest(y: Sample, groups: readonly GroupLabel[], blocks: readonly GroupLabel[], options?: ConoverTestOptions): PMCMRResult;
/**
 * Nemenyi's all-pairs comparison of mean ranks after a Friedman test (Nemenyi, Wilcoxon and Wilcox). Equivalent to
 * `PMCMRplus::frdAllPairsNemenyiTest()` in R. The statistic is q = |R̄_i − R̄_j| / √(k (k + 1)/(12 b)) with p-values from the
 * studentized range (k means, infinite df).
 *
 * @param y A blocks-by-groups matrix (rows the blocks; the groups are labelled "1", "2", ...), or the responses with
 *   `groups` and `blocks`.
 *
 * @example
 * ```ts
 * const y = [[1.2, 3.4, 2.2], [0.8, 2.9, 1.9], [1.5, 3.1, 2.5], [2.0, 3.3, 2.1], [0.9, 2.2, 3.0]];
 * frdAllPairsNemenyiTest(y).pValue; // [[0.012310463300776785, NaN], [0.1394046428889691, 0.6094107155484216]]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function frdAllPairsNemenyiTest(y: readonly (readonly number[])[]): PMCMRResult;
/**
 * Nemenyi's all-pairs test from long data: responses, group labels and block labels (each combination once).
 * @param y Response values, one per block-by-group combination.
 * @param groups Group label for each response.
 * @param blocks Block label for each response; each group/block combination occurs once.
 */
export declare function frdAllPairsNemenyiTest(y: Sample, groups: readonly GroupLabel[], blocks: readonly GroupLabel[]): PMCMRResult;
/**
 * Nemenyi's many-to-one comparison of mean ranks against the control (the first group) after a Friedman test
 * (Nemenyi, Wilcoxon, Wilcox and Miller). Equivalent to `PMCMRplus::frdManyOneNemenyiTest()` in R. The statistic is
 * z = (R̄_i − R̄_0) / √(k (k + 1)/(6 b)), with the exact simultaneous normal probabilities for the correlation ½
 * (R integrates them at random, to about 1e−4); two-sided as P(max |Z_i| ≥ |z|). With two groups (R: an error) the
 * single comparison is the normal test.
 *
 * @param y A blocks-by-groups matrix (rows the blocks; the groups are labelled "1", "2", ...; the first column is the
 *   control), or the responses with `groups` and `blocks`.
 *
 * @param options See {@link FrdManyOneNemenyiTestOptions}; `alternative` sets the direction of each comparison with the first group.
 *
 * @example
 * ```ts
 * const y = [[1.2, 3.4, 2.2], [0.8, 2.9, 1.9], [1.5, 3.1, 2.5], [2.0, 3.3, 2.1], [0.9, 2.2, 3.0]];
 * frdManyOneNemenyiTest(y).pValue; // [[0.008530012672072035], [0.10423199550935365]]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function frdManyOneNemenyiTest(y: readonly (readonly number[])[], options?: FrdManyOneNemenyiTestOptions): PMCMRResult;
/**
 * Nemenyi's many-to-one test from long data: responses, group labels and block labels (each combination once).
 * @param y Response values, one per block-by-group combination.
 * @param groups Group label for each response.
 * @param blocks Block label for each response; each group/block combination occurs once.
 * @param options See {@link FrdManyOneNemenyiTestOptions}.
 */
export declare function frdManyOneNemenyiTest(y: Sample, groups: readonly GroupLabel[], blocks: readonly GroupLabel[], options?: FrdManyOneNemenyiTestOptions): PMCMRResult;
