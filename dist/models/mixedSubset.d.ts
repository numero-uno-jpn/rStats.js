import type { DataFrame } from "./modelFrame.js";
/**
 * The rows of a fit's data to use (lme4's `subset`): booleans, one per row of the data (`true` keeps the row; `false`,
 * `null` and `undefined` drop it), or 0-based row indices (in any order, repeats allowed, as R's 1-based indices).
 *
 * @category Mixed models
 */
export type MixedSubset = readonly (boolean | null)[] | readonly number[];
/** The 0-based rows a subset selects, with its checks */
export declare function subsetRows(subset: unknown, n: number, fn: string): number[];
/**
 * The data and the options of a fit with `subset` applied (internal: lmer and glmer): the restricted data and the
 * options without `subset`, the arrays of `weights`, `offset` and glmer's `mustart` and `etastart` restricted to the same
 * rows (the starting values were left whole until 1.48.0 B3b, and the fit was the error "variable lengths differ").
 * Without `subset` the data and the options as they are.
 */
export declare function withSubset<T extends {
    subset?: unknown;
    weights?: unknown;
    offset?: unknown;
    mustart?: unknown;
    etastart?: unknown;
}>(data: DataFrame, options: T | undefined, fn: string): {
    data: DataFrame;
    options: T | undefined;
};
