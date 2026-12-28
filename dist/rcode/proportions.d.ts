import type { Draft, RCodeFunction } from "./types.js";
/** simulate.p.value and B, with the note on the random numbers */
export declare function simulationOptions(options: Record<string, unknown>, draft: Draft): (string | undefined)[];
/** The note for a result that depends on random numbers which are the same in both */
export declare function randomNote(draft: Draft, option?: string): void;
/** chisqTest(counts or table, options) and chisqTest(x, y, options) */
export declare const chisqTestCode: RCodeFunction;
/** fisherTest(table, options) */
export declare const fisherTestCode: RCodeFunction;
/** boschlooTest(table, options) */
export declare const boschlooTestCode: RCodeFunction;
/** binomTest(x, n, options), also binomTest([successes, failures], options) */
export declare const binomTestCode: RCodeFunction;
/** mcnemarTest(table, options) and mcnemarTest(x, y, options) */
export declare const mcnemarTestCode: RCodeFunction;
/** stuartMaxwellTest(table) */
export declare const stuartMaxwellTestCode: RCodeFunction;
/** mantelhaenTest(strata, options): the strata are the third dimension of R's array */
export declare const mantelhaenTestCode: RCodeFunction;
/** propTrendTest(x, n, score) and propTrendTest(x, n, { score }) */
export declare const propTrendTestCode: RCodeFunction;
/** lblTest(table, options) */
export declare const lblTestCode: RCodeFunction;
