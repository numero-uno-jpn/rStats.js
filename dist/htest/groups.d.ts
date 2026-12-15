import type { Sample } from "./types.js";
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
export declare function labelledGroups(x: Sample | readonly Sample[], g?: readonly GroupLabel[], emptyGroups?: "drop" | "error"): LabelledGroups;
/** Normalise the two input forms to an array of non-empty groups with NaN removed (see {@link labelledGroups}) */
export declare function toGroups(x: Sample | readonly Sample[], g?: readonly GroupLabel[], emptyGroups?: "drop" | "error"): number[][];
/** Median (the mean of the two middle values for an even count) */
export declare function median(x: readonly number[]): number;
/** Rows of a blocks x treatments table with any NaN dropped (R's complete.cases) */
export declare function completeRows(y: readonly (readonly number[])[]): number[][];
