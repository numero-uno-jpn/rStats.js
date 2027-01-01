import { type FrameOptions, type ModelFrameCode } from "./frame.js";
import type { Draft } from "./types.js";
export declare const LEVEL_ORDER = "where these labels hold strings, R sorts them by its locale, rStats.js by code point: the order of the groups can differ. Give their levels to fix the order.";
/** A note where labels written as they are can come in another order in the locale of R */
export declare function noteLocale(labels: readonly unknown[], variables: string[], draft: Draft): void;
/** A sample of numbers (missing ones allowed), or an R expression; undefined where the draft refuses it */
export declare function sampleCode(x: unknown, name: string, draft: Draft): string | undefined;
/** (an empty string is a label of its own, but among numbers: naLabels) */
export declare const isMissing: (v: unknown) => boolean;
/**
 * Group labels as a factor. Labels written out have their levels in the order of rStats.js (strings by code point),
 * whatever the locale of R; those behind an R expression get a note. `levels` is the option of that name, `{ g: [...] }`.
 */
export declare function groupCode(g: unknown, levels: unknown, draft: Draft, name?: string): string | undefined;
/** Labels as they are, but strings as a factor in the order of rStats.js; those behind an R expression get a note */
export declare function orderedCode(v: unknown, name: string, draft: Draft): string | undefined;
/** The columns of a data frame, strings as factors in the order of rStats.js */
export declare const factorColumns: (data: Record<string, unknown>) => Record<string, unknown>;
/**
 * The columns of long data that a function names by its options, as a data frame: an R expression as it is, or the
 * columns written out.
 */
export declare function columnsCode(data: unknown, names: readonly string[], draft: Draft): string | undefined;
/** The formula and the data of a test: those of a model, or the pairs "Pair(a, b) ~ 1" */
export declare function testFrameCode(formula: string, data: unknown, options: FrameOptions, draft: Draft): ModelFrameCode | undefined;
/** The formula "y ~ treatment | block" and its data */
export declare function blocksFrameCode(formula: string, data: unknown, draft: Draft): (ModelFrameCode & {
    names: string[];
}) | undefined;
