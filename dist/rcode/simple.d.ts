import type { Draft, RCodeFunction, RCodeNoteCode } from "./types.js";
/**
 * A kind of value. "number"; "numbers": one or an array; "sample": an array of numbers; "vector": an array of any plain
 * values, "values": one or an array of them; "scalar": one plain value; "matrix": an array of rows; "table": a matrix
 * or an array of numbers; "operand": a number too; "frame": a data frame, every column; "contingency": a table of
 * counts, a matrix or { counts, dim, names, levels }; "boolean"; "string"; "fit": only an R expression; "function": a
 * function of R, only as an R expression; "functions": or an object of them; "scalars": one plain value or an object of
 * them; "columns": an array, a matrix or a data frame; "data": an array of any plain values or a data frame; "names": a string or an array of them, also an empty one; an array
 * of strings: one of them
 */
export type Kind = "names" | "functions" | "scalars" | "columns" | "data" | "operand" | "frame" | "contingency" | "function" | "number" | "numbers" | "sample" | "vector" | "values" | "scalar" | "matrix" | "table" | "boolean" | "string" | "fit" | readonly string[];
export interface Argument {
    kind: Kind;
    /** R's name of it; without one it goes by its place */
    name?: string;
    optional?: boolean;
    /** Rewrites the code of the value: `1 - x`, `x + 1` */
    code?: (code: string, value: unknown) => string;
}
export type SimpleOption = Argument
/** No code with it */
 | {
    refused: string;
    code?: "option" | "not-in-r" | "different-in-r";
    difference?: string;
}
/** Options of their own, a list in R: control = list(maxit = 50) */
 | {
    name: string;
    nested: Readonly<Record<string, Argument | {
        refused: string;
        code?: "option" | "not-in-r" | "different-in-r";
        difference?: string;
    }>>;
}
/** No effect on the values: left out of the code */
 | {
    ignored: true;
};
export interface SimpleSpec {
    /** The R function, "package::function" */
    r: string;
    args: readonly (Kind | Argument)[];
    /** Any number of further arguments of this kind */
    rest?: Kind;
    options?: Readonly<Record<string, SimpleOption>>;
    /** Options that go into one list in R: method.args = list(eps = 1e-4) */
    group?: {
        name: string;
        keys: readonly string[];
    };
    nullable?: readonly string[];
    /** Positions of objects that are data, not options */
    data?: readonly number[];
    /** The place of the options, where an object can be data too */
    optionsAt?: (args: readonly unknown[]) => number;
    /** Arguments always written, after the others: "exact = FALSE" */
    always?: readonly string[];
    /** Packages needed besides the function's own */
    packages?: readonly string[];
    setup?: readonly string[];
    notes?: readonly {
        code?: RCodeNoteCode;
        message: string;
        difference?: string;
        option?: string;
    }[];
    /** Further checks and notes; false where it refused */
    check?: (args: readonly unknown[], options: Record<string, unknown>, draft: Draft) => boolean | undefined;
    /** Rewrites the call: (call) => `${call}$p.value` */
    wrap?: (call: string, options: Record<string, unknown>) => string;
}
/** A value of a kind as R code; undefined where the draft refuses it */
export declare function kindCode(v: unknown, kind: Kind, what: string, draft: Draft, option?: string): string | undefined;
/** The options with the abbreviated choices in full: what the checks compare */
export declare const inFull: <T extends Record<string, unknown>>(table: Readonly<Record<string, SimpleOption>>, options: T) => T;
/** The entry of a function from its specification; its options come after the arguments */
export declare function simple(spec: SimpleSpec): RCodeFunction & {
    arity: number;
};
/** Options that are true or false, or numbers, under R's names */
export declare const flag: (name: string) => Argument;
export declare const num: (name: string, code?: (code: string) => string) => Argument;
export declare const oneOf: (name: string, ...choices: string[]) => Argument;
/** A function that always refuses */
export declare const none: (arity: number, options: readonly string[], message: string, more?: {
    code?: "not-in-r" | "different-in-r" | "form";
    difference?: string;
}) => RCodeFunction & {
    arity: number;
};
