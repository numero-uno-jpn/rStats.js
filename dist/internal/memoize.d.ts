/** f with its results kept: a vector with the same numbers (0 and -0 apart) gives the same result object */
export declare function memoizeVector<R>(f: (x: number[]) => R): (x: readonly number[]) => R;
