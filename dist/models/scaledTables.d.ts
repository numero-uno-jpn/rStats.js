/**
 * A table with the columns of the returned one, its sums of squares in the units of the fit (the field `scaledTable`
 * of the results of `anova`, `aovSummary`, `aovEz` and `aov` with `Error()`).
 *
 * @category Linear models and ANOVA
 */
export interface ScaledTable {
    colNames: string[];
    rowNames: string[];
    table: number[][];
}
/**
 * The scaled table of anova(), aovSummary() and aovEz() results; the scaled strata of aov() with Error() and its
 * summary (the field `scaledTable`), if the object has one
 */
export declare function scaledTableOf(x: unknown): ScaledTable | ScaledTable[] | undefined;
