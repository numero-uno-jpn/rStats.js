import { type TableMargins, type WideIntegral } from "./noncentralHypergeometric.js";
/** The model matrix on an orthogonal basis of its columns, centred beside a column of 1 */
interface Coordinates {
    q: number[][];
    deficient: boolean;
    /** The coefficients of the columns given from those of the basis, and their covariance matrix */
    beta(g: readonly number[]): number[];
    cov(v: readonly (readonly number[])[]): number[][];
}
export declare function coordinatesOf(X: readonly (readonly number[])[]): Coordinates;
/**
 * Whether the likelihood rises without end in a direction of the coefficients ("separated"), or does not depend on some
 * direction of them ("undetermined": the tables given all inform about their own odds ratio only)
 */
export declare function direction(tables: readonly TableMargins[], q: readonly (readonly number[])[], deficient: boolean): "separated" | "undetermined" | undefined;
/**
 * Tables all at an end of their range (or with one possible value) and not separated: the best point (g, tau) of the likelihood on a grid of tau
 * where it exceeds its supremum for tau -> Inf, so that there is a finite maximum; undefined if there is none.
 * `atZero` is the maximum of the log-likelihood at tau = 0.
 */
export declare function aboveTheLimit(tables: readonly TableMargins[], allIntegrals: readonly WideIntegral[], rows: readonly (readonly number[])[], atZero: number): {
    g: number[];
    tau: number;
} | "at 0" | undefined;
export {};
