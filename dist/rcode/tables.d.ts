import type { Draft, RCodeFunction } from "./types.js";
interface Matrix {
    /** The R code */
    code: string;
    /** The values, unless an R expression stands for them */
    rows?: number[][];
}
/** A matrix given as an array of rows, or an R expression; the entries must pass `ok` */
export declare function matrixCode(given: unknown, draft: Draft, what: string, ok: (v: number) => boolean, size?: {
    rows?: number;
    columns?: number;
}): Matrix | undefined;
/** binomCI(x, n, options) */
export declare const binomCICode: RCodeFunction;
/** binomDiffCI(x1, n1, x2, n2, options) */
export declare const binomDiffCICode: RCodeFunction;
/** binomRatioCI(x1, n1, x2, n2, options) */
export declare const binomRatioCICode: RCodeFunction;
/** oddsRatio(table, options): Wald's only; the default of both, the mid-p, is found by a coarse search in R */
export declare const oddsRatioCode: RCodeFunction;
/** diagnosticTests(table, options) */
export declare const diagnosticTestsCode: RCodeFunction;
/** goodmanKruskalGamma(table, options): DescTools gives the interval only with conf.level */
export declare const goodmanKruskalGammaCode: RCodeFunction;
/** kappa2(ratings, options) */
export declare const kappa2Code: RCodeFunction;
/** kappamFleiss(ratings, options) */
export declare const kappamFleissCode: RCodeFunction;
/** polychor(table, options) or polychor(x, y, options): the two-step estimate only */
export declare const polychorCode: RCodeFunction;
/** esH(p1, p2) */
export declare const esHCode: RCodeFunction;
/** esW2(p) */
export declare const esW2Code: RCodeFunction;
export {};
