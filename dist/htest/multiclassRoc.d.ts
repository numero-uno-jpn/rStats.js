import { type RocDirection, type RocResponseValue, type RocResult } from "./roc.js";
import type { Sample } from "./types.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link multiclassRoc}.
 *
 * @category Hypothesis tests
 */
export interface MulticlassRocOptions {
    /**
     * The classes compared (at least two), in their order: default all the response's levels, sorted as {@link roc}
     * sorts them. With scores per class, the classes are those with a column, in the columns' order (a class without
     * scores and a column that is not a class are left out with pROC's warnings).
     */
    levels?: readonly RocResponseValue[];
    /**
     * One predictor: `"auto"` (default; each pair's direction by pROC's median rule), `"<"` or `">"`. Scores per class:
     * `">"` (default; a class's own score is higher for its members) or `"<"`.
     */
    direction?: "auto" | RocDirection;
}
/**
 * A pair of classes of {@link multiclassRoc}.
 *
 * @category Hypothesis tests
 */
export interface MulticlassRocPair {
    /** The two classes, in the order of `levels`. */
    levels: [string, string];
    /** The pair's AUC: of its curve (one predictor), or the mean of the two one-sided AUCs (scores per class). */
    auc: number;
    /**
     * One predictor: the curve of the pair (controls the first class). Scores per class: the curves of the first
     * class's score and of the second's, each with the class whose score it is as the controls.
     */
    curves: RocResult[];
}
/**
 * Result of {@link multiclassRoc}.
 *
 * @category Hypothesis tests
 */
export interface MulticlassRocResult extends DataUsageResult {
    /** The multi-class AUC: the mean of the pairs' AUCs. */
    auc: number;
    /** The classes compared. */
    levels: string[];
    /** Every pair of classes, in the order of `levels` (first with second, first with third, ...). */
    pairs: MulticlassRocPair[];
    /** Whether the predictor was a score per class. */
    multivariate: boolean;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * The multi-class area under the ROC curve of Hand and Till (2001). Equivalent to `pROC::multiclass.roc()` in R.
 *
 * With one predictor, every pair of classes gives a ROC curve (the first class of the pair the controls), with its own
 * direction by pROC's median rule unless `direction` is given, and the multi-class AUC is the mean of their AUCs. With a
 * score per class (an object of columns named by the classes, such as predicted probabilities), each pair (i, j) gives
 * A(i|j), the probability that the score of class i is higher for a member of i than for a member of j (ties half),
 * and A(j|i), and the multi-class AUC is the mean over the pairs of (A(i|j) + A(j|i))/2 (direction `"<"`: of the
 * complements). Observations with a missing class or predictor are dropped (with scores per class, a missing score
 * only from the curves of its class's column, as pROC).
 *
 * @param response The class of each observation (numbers, strings or booleans; `null` or `NaN` for a missing one).
 * @param predictor One predictor, or the scores of the classes as an object of columns named by the classes.
 * @param options See {@link MulticlassRocOptions}.
 * @throws RangeError with fewer than two classes or score columns none of which is a class; roc's Error for a class
 * of `levels` without observations (one predictor).
 *
 * @example
 * ```ts
 * const y = ["a", "a", "b", "b", "c", "c", "a", "b", "c"];
 * multiclassRoc(y, [1, 2, 3, 5, 6, 8, 4, 2.5, 7]).auc; // 0.9259259259259259
 * multiclassRoc(y, { a: [0.8, 0.7, 0.2, 0.1, 0.1, 0.2, 0.5, 0.3, 0.2], b: [0.1, 0.2, 0.6, 0.7, 0.3, 0.2, 0.3, 0.5, 0.3],
 *   c: [0.1, 0.1, 0.2, 0.2, 0.6, 0.6, 0.2, 0.2, 0.15] }).auc; // 0.9259259259259259
 * ```
 *
 * @category Hypothesis tests
 */
export declare function multiclassRoc(response: readonly RocResponseValue[] | Float64Array, predictor: Sample | Readonly<Record<string, Sample>>, options?: MulticlassRocOptions): MulticlassRocResult;
