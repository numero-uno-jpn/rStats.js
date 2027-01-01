import type { Draft, RCodeFunction } from "./types.js";
/** wilcoxTest(x, y, options), wilcoxTest(x, options) and wilcoxTest(formula, data, options) */
export declare const wilcoxTestCode: RCodeFunction;
/** brunnerMunzelTest(x, y, options) */
export declare const brunnerMunzelTestCode: RCodeFunction;
/** An array of samples as an R list */
export declare function samplesCode(groups: unknown, draft: Draft): string | undefined;
/** The k-sample tests (x, g), (samples) and (formula, data, { naAction }) of R */
export declare const kSampleCode: (fn: string) => RCodeFunction;
/** The tests of a matrix of blocks by treatments, or of "y ~ w | b" */
export declare const blockTestCode: (fn: string) => RCodeFunction;
/** jonckheereTest(x, g, options) */
export declare const jonckheereTestCode: RCodeFunction;
/** pageTest(matrix, options), pageTest(formula, data, options) and pageTest(x, groups, blocks, options) */
export declare const pageTestCode: RCodeFunction;
/** The all-pairs tests of mean ranks with a method of adjustment */
export declare const allPairsRanksCode: (fn: string, methods?: readonly string[]) => RCodeFunction;
/** kwAllPairsNemenyiTest(x, g, options) */
export declare const nemenyiTestCode: RCodeFunction;
/** pairwiseWilcoxTest(x, g, options) */
export declare const pairwiseWilcoxTestCode: RCodeFunction;
