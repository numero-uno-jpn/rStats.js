import type { Draft } from "./types.js";
/** Functions a formula may call for other models only (survival) */
export declare const OTHER_MODELS: Set<string>;
/** Refuses a formula with a name that R reads as something else; false where it did */
export declare function namesAllowed(names: readonly string[], draft: Draft, option?: string): boolean;
/** A formula given as an option, checked, as R code; undefined where the draft refuses it */
export declare function formulaOption(formula: string, option: string, bars: boolean, draft: Draft): string | undefined;
/** The formula and the data as the first arguments of a model function */
export interface ModelFrameCode {
    formula: string;
    data: string;
}
/** What the options say about the columns */
export interface FrameOptions {
    levels?: unknown;
    /** Columns named by other options (weights, offset) */
    columns?: readonly string[];
    /** Whether the response may be a factor (a binomial model) */
    factorResponse?: boolean;
    /** A formula with random-effects terms, (x | g) */
    bars?: boolean;
    /** A formula with Error() terms (aov) */
    error?: boolean;
    /** Functions of OTHER_MODELS that have a meaning here (survival) */
    allowed?: readonly string[];
    /** The response is Surv(...): the levels of its last variable code the event, [censored, event] */
    survival?: boolean;
    /** A formula without a response (moderators) */
    oneSided?: boolean;
}
/** The event of Surv() from its two values, [censored, event]: 0, 1, or missing */
export declare function eventCode(column: string, levels: unknown): string;
/** Names that data.frame() takes as its own arguments */
export declare const FRAME_ARGUMENTS: Set<string>;
/**
 * Writes the formula and the data. With the data as the name of a data frame (ref("data")) the levels become lines of
 * `setup` (data$y <- factor(...)); data given as columns are written out, the columns used only, with their levels.
 */
export declare function modelFrameCode(formula: unknown, data: unknown, options: FrameOptions, draft: Draft): ModelFrameCode | undefined;
/**
 * The new data of a prediction: an R expression, or its columns written out. Strings stay strings: R's predict takes
 * the levels of the fit.
 */
export declare function newDataCode(newdata: unknown, draft: Draft): string | undefined;
