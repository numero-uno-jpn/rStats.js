import { type DataFrame } from "../models/modelFrame.js";
import type { LevelsOption } from "../internal/levels.js";
/** A grouping variable as a factor: its levels and the 0-based level of each row. */
interface GroupFactor {
    levels: string[];
    codes: number[];
}
/** The data of a two-sample test's formula: one sample (`y ~ 1`), a pair (`Pair(a, b) ~ 1`) or two groups (`y ~ g`) */
export type TwoSampleData = {
    kind: "one";
    x: number[];
} | {
    kind: "paired";
    x: number[];
    y: number[];
} | {
    kind: "two";
    x: number[];
    y: number[];
    levels: [string, string];
};
/**
 * The samples of a two-sample test's formula. `oneSample` allows `y ~ 1` and `Pair(a, b) ~ 1` (t.test and
 * wilcox.test).
 */
export declare function twoSampleData(formula: string, data: DataFrame, oneSample: boolean, levels?: LevelsOption): TwoSampleData;
/**
 * A formula form's result with the warnings of the keys of `levels` that are no columns of the data (1.46.0, review
 * L3): appended to its warnings and passed to the handler (the inner call has passed its own).
 */
export declare function withLevelsKeyWarnings<T extends {
    warnings: string[];
}>(source: string, result: T, levels: unknown, data: object): T;
/** The two samples of a formula `y ~ g` whose group has two levels (var.test, ansari.test, mood.test, ks.test) */
export declare function twoGroupData(formula: string, data: DataFrame, levels?: LevelsOption): {
    x: number[];
    y: number[];
};
/**
 * The `levels` option of the two-sample tests with a formula `y ~ g`.
 *
 * @category Hypothesis tests
 */
export interface FormulaGroupLevelsOptions {
    /**
     * Formula form: the order of the grouping column's levels, `{ g: [<x level>, <y level>] }` keyed by the column's
     * name, as R's `y ~ factor(g, levels = ...)` (values matched by their text, so `1` and `"1"` are one value; the
     * empty string is missing): the first level is the sample x (the difference x - y). A value not listed is missing,
     * its row dropped, as in R. Not with the array form.
     */
    levels?: LevelsOption;
}
/**
 * The options of a test of the array form without `levels`, which applies to the formula form only (an error when
 * given with the array form)
 */
export declare function withoutLevels<O extends {
    levels?: LevelsOption;
}>(options: O, fn: string, formula: boolean): O;
/** The response and group of a formula `y ~ g` with one variable on the right (kruskal.test, fligner.test, bartlett.test) */
export declare function kSampleData(formula: string, data: DataFrame): {
    values: number[];
    group: GroupFactor;
};
/** The samples of each level, in the order of the levels */
export declare function samplesByLevel(values: readonly number[], group: GroupFactor): number[][];
/**
 * The response and groups of oneway.test's formula `y ~ A` or `y ~ A + B + ...`: with several factors the groups are
 * the combinations present in the data, numbered with the first factor varying fastest (R's interaction()).
 */
export declare function onewayData(formula: string, data: DataFrame): {
    values: number[];
    groups: number[];
};
/**
 * The matrix (one row per block, one column per group, levels in order) of a blocked design's formula `y ~ w | b`
 * (friedman.test, quade.test). Rows with a missing value are dropped first; every combination of group and block must
 * then occur exactly once.
 */
export declare function blockData(formula: string, data: DataFrame, keepMissingResponse?: boolean): number[][];
/** The two variables of cor.test's one-sided formula `~ x + z` */
export declare function correlationData(formula: string, data: DataFrame): {
    x: number[];
    y: number[];
};
export {};
