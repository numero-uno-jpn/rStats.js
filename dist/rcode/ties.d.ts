import type { Draft } from "./types.js";
/** The binomial test of x successes in n trials */
export declare const binomialAdds: (x: number, n: number, p: number) => boolean;
/** The Poisson test of the count x at the mean m */
export declare const poissonAdds: (x: number, m: number) => boolean;
type Table = readonly (readonly number[])[];
/** Fisher's test of a 2 x 2 table at the odds ratio `or` */
export declare function fisherAdds([[a, b], [c, d]]: Table & {
    0: readonly number[];
    1: readonly number[];
}, or?: number): boolean;
/** The exact Mantel-Haenszel test of 2 x 2 tables; undefined where the distribution is long */
export declare function strataAdd(tables: readonly Table[]): boolean | undefined;
/** Fisher's test of a larger table: every table with its margins; undefined where they are many */
export declare function largerFisherAdds(rows: Table): boolean | undefined;
/** Whether the options ask for the two-sided test (`alternative` can be abbreviated; an R expression can be it) */
export declare const isTwoSided: ({ alternative }: Record<string, unknown>) => boolean;
/** The note, where R's p-value is larger (`adds` true) or can be (undefined: the counts are not known here, or too large) */
export declare function tieNote(draft: Draft, adds: boolean | undefined): void;
export {};
