/**
 * The labels with every number replaced by the value of its level (see the top of this file): numbers with the same
 * 15-digit text become the same number, the smallest of them; -0 becomes 0. NaN and labels that are not numbers are
 * unchanged
 */
export declare function numberLevels<T>(labels: ArrayLike<T>): T[];
/**
 * The text of a level as R writes it: a number as as.character does (15 significant digits, so 1e15 is "1e+15" and
 * 1/3 is "0.333333333333333"; Inf is "Inf"), anything else with String
 */
export declare function levelText(v: unknown): string;
/**
 * A value of a level in the `levels` option: matched by its text as R's `as.character` writes it, so `true` and
 * `"TRUE"` are the same value, as are `1` and `"1"`.
 *
 * @category Data frames
 */
export type LevelValue = string | number | boolean;
/**
 * The `levels` option: for each input, its values in order (R's `factor(x, levels = ...)`). In the array forms the
 * keys are the names of the arguments (`status`, `g`; a nested argument as `"pilot.status"`), in the formulas the
 * names of the columns. For a binary input the list is `[the value for 0, the value for 1]`; for a categorical input
 * the first value is the reference (the control group or base category) and the order is that of the result.
 *
 * @category Data frames
 */
export type LevelsOption = Readonly<Record<string, readonly LevelValue[]>>;
/**
 * The identifiers of the messages of the errors of the `levels` option, for a translation of their text (as the input
 * errors of rstats-ui): such an error is a RangeError whose `name` is `"LevelsError"`, with `messageId` (one of these)
 * and `params` (`fn`, `name`, `levels`, `found` and others by message).
 *
 * @category Data frames
 */
export type LevelsErrorId = "levels.unlisted" | "levels.duplicated" | "levels.binaryCount" | "levels.missingLevel" | "levels.empty" | "levels.notArray" | "levels.notObject" | "levels.unknownKey" | "levels.mixedTypes" | "levels.allMissing";
/**
 * An error of the `levels` option or of the values it codes: a RangeError (a TypeError's cases, a list that is not an
 * array or values of mixed types, are RangeErrors too, so that one class catches them) with the identifier of its
 * message and the parameters of the text, for a translation (the input errors of rstats-ui). The class is not exported:
 * catch a RangeError and tell it by its `name`, `"LevelsError"`, and its `messageId` (a {@link LevelsErrorId}).
 *
 * @category Data frames
 */
export declare class LevelsError extends RangeError {
    /** The identifier of the message, such as `"levels.unlisted"` */
    readonly messageId: LevelsErrorId;
    /** The parameters of the message: `fn`, `name`, `levels`, `found` and others by message */
    readonly params: Readonly<Record<string, unknown>>;
    constructor(message: string, messageId: LevelsErrorId, params: Readonly<Record<string, unknown>>);
}
/**
 * Marks a list of levels that a fit made from the values of a column, to be passed back as the `levels` of its
 * prediction: `""` is then the level it was at the fit, not a missing value (which it is in levels given by a caller)
 */
export declare function fittedLevels(levels: readonly string[]): string[];
/** fittedLevels for each factor of a fit */
export declare const fittedLevelsOf: (levels: Readonly<Record<string, readonly string[]>>) => Record<string, string[]>;
/** Whether `""` is a missing value beside these levels: beside levels a caller gave */
export declare const emptyIsMissingIn: (levels: object | undefined) => boolean;
/**
 * The text by which a value is matched against the levels (R's as.character): a boolean "TRUE" / "FALSE", a number
 * as R writes it (levelText), a string as it is; `null` for a missing value (null, undefined, NaN, and "" when
 * `emptyIsMissing`, the rule when levels are given). Other kinds of value (objects) return `undefined`.
 */
export declare function levelKey(v: unknown, emptyIsMissing?: boolean): string | null | undefined;
/** What applyLevels needs to know of the call, for the messages */
export interface LevelsCall {
    /** The function's name */
    fn: string;
    /** The argument's name, the key of `levels` (`"status"`, `"pilot.status"`) */
    name: string;
    /** Exactly two levels, [the value for 0, the value for 1] */
    binary?: boolean;
    /** The input is the status of survival data: the message names cuminc and crr for more than two kinds of event */
    survival?: boolean;
}
/**
 * The checked list of levels of one input: an array of numbers, strings or booleans with no missing value and no two
 * of the same text, of two values for a binary input (at least one otherwise). Returns the texts of the levels.
 */
export declare function levelList(list: unknown, call: LevelsCall): string[];
/** The result of applyLevels */
export interface LevelCodes {
    /** For each value, its position among the levels (0 based: for a binary input 0 or 1); NaN for a missing value */
    codes: number[];
    /** The texts of the levels, as R writes them (`as.character`) */
    levels: string[];
}
/**
 * Codes the values of an input of an array form by the levels given (see the head of this section): each value its
 * position in `list`, NaN for a missing value. A value that is not missing and not among the levels, values of
 * mixed kinds (numbers and strings: a JavaScript array can mix them, an R vector cannot) and an input with no
 * value that is not missing are errors (LevelsError), as is a bad list (levelList).
 */
export declare function applyLevels(values: ArrayLike<unknown>, list: unknown, call: LevelsCall): LevelCodes;
/**
 * The list of levels given for `name` in a `levels` option, or `undefined` when there is none. `levels` must be an
 * object (keyed by name); a key whose value is `undefined` is not given.
 */
export declare function levelsOf(levels: unknown, name: string, fn: string): unknown;
/**
 * The warnings of a formula form's `levels` whose keys are neither columns of the data nor variables of the formula (a
 * call such as `factor(dose)`): a misspelt column had been ignored silently, leaving the default order (1.46.0, review
 * L3). A warning, not an error (the user's decision): one list of levels may serve several data sets, as a column the
 * formula does not use may (step and drop1 refit the same options with fewer terms). Not an R warning (R has no
 * levels option). Not for new data in a prediction, which may lack the response.
 */
export declare function levelsKeyWarnings(levels: unknown, data: object, names?: readonly string[]): string[];
/**
 * Checks that every key of a `levels` option of an array form is one of `known` (the arguments that take levels):
 * a misspelt key would otherwise be ignored.
 */
export declare function checkLevelsKeys(levels: unknown, known: readonly string[], fn: string): void;
/**
 * The values of an input with the levels given for `name` applied, when they are: for a binary input the numbers 0
 * and 1 (NaN missing), for a categorical input the texts of the levels (NaN missing) with the order of the levels.
 * Returns `undefined` when no levels are given for `name` (the function's own rules apply).
 */
export declare function binaryLevels(values: ArrayLike<unknown>, levels: unknown, call: Omit<LevelsCall, "binary">): number[] | undefined;
/**
 * A categorical input with the levels given for `name`: each value replaced by the text of its level (NaN for a
 * missing value) and the order of the levels; `undefined` when no levels are given for `name`.
 */
export declare function orderedLevels(values: ArrayLike<unknown>, levels: unknown, call: Omit<LevelsCall, "binary">): {
    labels: (string | number)[];
    order: string[];
} | undefined;
/**
 * The order of the labels of a categorical input: by their position in `order` (the texts of the levels given) when
 * given, else `otherwise` (the function's own sort)
 */
export declare function levelComparator<T>(order: readonly string[] | undefined, otherwise: (a: T, b: T) => number): (a: T, b: T) => number;
/**
 * The texts of a list of levels given to a function that had `levels` before 1.46.0 (the formulas, xtabs, loglm,
 * balTab, naiveBayes): numbers and booleans are written as R's as.character writes them (so the type widened from
 * strings keeps the meaning of the strings). A missing value is an error (it cannot be a level), as is a list that
 * is not an array; duplicates are left to the function's own check. `undefined` stays `undefined`.
 */
export declare function givenLevelTexts(list: readonly LevelValue[] | undefined, name: string): string[] | undefined;
/** givenLevelTexts for every key of a `levels` option (`undefined` stays `undefined`) */
export declare function givenLevelsTexts(levels: LevelsOption | undefined): Record<string, string[]> | undefined;
