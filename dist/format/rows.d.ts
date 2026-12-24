import { type Obj } from "./shape.js";
/** Vectors of one length that share their rows, with the names of the rows where the result has them */
export interface RowSet {
    keys: string[];
    names?: string[];
}
/** The vectors `keys` of `x`, all of length n, by the rows they belong to; those of no known set are left out */
export declare function rowSets(x: Obj, keys: readonly string[], n: number): RowSet[];
/** The names of the rows or of the columns (n of them) of the matrix `k` of `x`, where the result has them */
export declare function matrixNames(x: Obj, k: string, n: number, side: "rows" | "columns"): string[] | undefined;
