import type { MixedModelStructure } from "./mixedStructure.js";
/** The log determinant part and the penalised residual sum of squares, and the gradient of `a + w prss` in theta */
export interface CriterionParts {
    a: number;
    prss: number;
    g?: number[];
    /** With one random effect per group: the derivative of prss in theta^2, given with the gradient */
    slope?: number;
}
/** `weight`: w of the gradient as a function of the penalised residual sum of squares; without it no gradient */
export type PartsAt = (theta: readonly number[], weight?: (prss: number) => number) => CriterionParts | undefined;
/** Householder reduction of the `cols` first columns of `a` (rows x width, by rows) to a triangle, in place */
export declare function triangularise(a: Float64Array, rows: number, width: number, cols: number): void;
/** The parts of the criterion of a structure (see the header): undefined where the factorisation fails */
export declare function criterionParts(s: MixedModelStructure, reml: boolean): PartsAt;
