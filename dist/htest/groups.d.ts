import { type LevelsOption } from "../internal/levels.js";
import type { Sample } from "./types.js";
import { Usage } from "../internal/dataUsage.js";
/**
 * Group label: a number or a string. A missing label (NaN, or from JavaScript `null` or `undefined`) drops its
 * observation, as R's `NA` in a factor.
 *
 * @category Hypothesis tests
 */
export type GroupLabel = number | string;
/**
 * Labels as R's factor() takes them: numbers with the same 15-digit text as one (numberLevels), and all as text when
 * any label is a string (R coerces a mixed vector to character). NaN stays missing, and a null or undefined label
 * (outside the type, but what a JavaScript caller has for a missing value, as in a data frame) becomes NaN: R's NA in
 * a factor, whose observation is dropped (1.43.0; before, null was a group of its own)
 */
export declare function factorLabels(g: readonly GroupLabel[]): GroupLabel[];
/** The labels with null and undefined (missing values given by a JavaScript caller) as NaN */
export declare function missingLabels(g: readonly GroupLabel[]): GroupLabel[];
/** Order of levels (of one type after factorLabels): numbers numerically, strings by code point (C locale) */
export declare function compareLabels(a: GroupLabel, b: GroupLabel): number;
/**
 * The `levels` option of the tests on groups given as a sample and labels (x, g).
 *
 * @category Hypothesis tests
 */
export interface GroupLevelsOptions {
    /**
     * The order of the groups, `{ g: [...] }`, as R's `factor(g, levels = ...)` (values matched by their text, so `1` and
     * `"1"` are one value; the empty string is missing): the first is the control group of the many-to-one tests
     * (otherwise the first sorted label), and the order sets the pairs' direction and the order of the result. Every
     * label must be listed (any other is an error); a listed label without observations has no group.
     */
    levels?: LevelsOption;
}
/**
 * The labels of the groups with `levels.g` applied (1.46.0): the texts of the levels (NaN missing) and their order;
 * the labels as they are and no order without it. `keys` are the keys `levels` may have.
 */
export declare function groupLevels(g: readonly GroupLabel[], levels: LevelsOption | undefined, fn: string, name?: string, keys?: readonly string[]): {
    g: readonly GroupLabel[];
    order?: string[];
};
/** Groups with their labels: the sorted labels (x, g form) or the 1-based positions in the list (list form) */
export interface LabelledGroups {
    labels: string[];
    groups: number[][];
}
/**
 * Normalise the two input forms to groups with NaN removed, each with its label. In the x, g form a label whose
 * values are all missing has no group (as R drops an unused factor level). In the list form a group left empty is
 * dropped, or rejected with R's message when `emptyGroups` is `"error"` (kruskal.test, fligner.test).
 */
export declare function labelledGroups(x: Sample | readonly Sample[], g?: readonly GroupLabel[], emptyGroups?: "drop" | "error", order?: readonly string[]): LabelledGroups & {
    usage: Usage;
};
/** Normalise the two input forms to an array of non-empty groups with NaN removed (see {@link labelledGroups}) */
export declare function toGroups(x: Sample | readonly Sample[], g?: readonly GroupLabel[], emptyGroups?: "drop" | "error"): number[][];
/** Median (the mean of the two middle values for an even count) */
export declare function median(x: readonly number[]): number;
/**
 * Rows of a blocks x treatments table with any NaN dropped (R's complete.cases). The blocks dropped are recorded in
 * `sink` (dataUsage, 1.46.0, unit "block") as incomplete blocks
 */
export declare function completeRows(y: readonly (readonly number[])[], sink?: Usage): number[][];
