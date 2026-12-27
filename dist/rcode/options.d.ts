import type { Draft } from "./types.js";
/** The options object; undefined where the draft refuses it */
export declare const optionsOf: (given: unknown, draft: Draft) => Record<string, unknown> | undefined;
/** An option that is a number, as a named argument; "" when it is not given, undefined where the draft refuses it */
export declare function numberOption(options: Record<string, unknown>, key: string, name: string, draft: Draft): string | undefined;
/** An option that is one of some strings, as numberOption */
export declare function choiceOption(options: Record<string, unknown>, key: string, choices: readonly string[], draft: Draft, name?: string): string | undefined;
/** An option that is true or false, as numberOption */
export declare function booleanOption(options: Record<string, unknown>, key: string, name: string, draft: Draft): string | undefined;
/**
 * The value in full of an option that is one of some strings or an unambiguous abbreviation, the first where it is not
 * given; undefined where the draft refuses it. Not an R expression: whether R agrees depends on the value.
 */
export declare function chosen<T extends string>(options: Record<string, unknown>, key: string, choices: readonly T[], draft: Draft): T | undefined;
/** The value of an option that is exactly one of some strings; not an R expression, as chosen */
export declare function exactly<T extends string>(options: Record<string, unknown>, key: string, choices: readonly T[], draft: Draft): T | undefined;
/** The call, or undefined when an argument was refused; arguments not given ("") are left out */
export declare const callOf: (fn: string, args: readonly (string | undefined)[]) => string | undefined;
export declare const isObject: (v: unknown) => v is Record<string, unknown>;
/** Weights or an offset: the name of a column, an array or an R expression */
export declare const rowValuesCode: (v: unknown) => string;
/** The option contrasts of a model, as numberOption */
export declare function contrastsOption(contrasts: unknown, names: ReadonlySet<string>, draft: Draft): string | undefined;
/** The option naAction of a model, as numberOption */
export declare function naActionOption(naAction: unknown, draft: Draft): string | undefined;
