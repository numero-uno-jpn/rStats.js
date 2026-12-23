import type { Text } from "./ir.js";
export type Obj = Record<string, unknown>;
export interface WalkOptions {
    /** Significant digits of numbers (default 4) */
    digits: number;
    /** Show long vectors and nested objects too (default false: they are listed under "not shown") */
    full: boolean;
    /** Add the properties' explanations where the locale has them (default false) */
    explain: boolean;
    /** How logarithmic meta-analysis measures are exponentiated for display. */
    exponentiate: "auto" | "always" | "never";
    /**
     * `exponentiate` was given as "always" or "never" (or `backtransf: false`): a result whose layout does not use it is
     * an error (1.48.0), not shown as if it had been
     */
    exponentiateExplicit?: boolean;
}
/** What the layouts and the generic walk share: the options, the number formats and the objects already visited */
export interface Ctx {
    o: WalkOptions;
    num: (v: number) => string;
    pval: (p: number) => Text;
    seen: WeakSet<object>;
    /** A layout read `exponentiate` (an effect of a meta-analysis shown on its scale; 1.48.0) */
    exponentiateUsed?: boolean;
}
export declare function makeCtx(o: WalkOptions): Ctx;
export declare const isObj: (v: unknown) => v is Obj;
export declare const isNumArray: (v: unknown) => v is ArrayLike<number>;
export declare const isStrArray: (v: unknown) => v is string[];
export declare const isBoolArray: (v: unknown) => v is boolean[];
export declare const isMatrix: (v: unknown) => v is ArrayLike<number>[];
export declare const isScalar: (v: unknown) => v is number | string | boolean;
/** A p-value by its name (pValue, p, pval, pAdj, pval.Q, Pr(>F), ...): printed as "< 0.0001" below the floor */
export declare const isPName: (k: string) => boolean;
/** A matrix given with its names (metafor's coefficient matrices: { dim, rowNames, colNames, rows }) */
export declare function namedMatrix(v: Obj): {
    rows: ArrayLike<number>[];
    rowNames?: string[];
    colNames?: string[];
} | undefined;
/** Arrays whose values name the entries of other properties of the same length, in the order they are preferred */
export declare const NAME_ARRAYS: string[];
/** The names of the entries of a given length, from the arrays of names in an object */
export declare function namesByLength(x: Obj): Map<number, {
    key: string;
    names: string[];
}>;
/** A table given by columns: an object whose values are arrays of one length (numbers, strings, booleans or nulls) */
export declare function columnTable(v: Obj): {
    keys: string[];
    n: number;
} | undefined;
/** A scalar as text: numbers formatted, booleans as yes or no, a missing value as NA */
export declare function scalarText(v: unknown, ctx: Ctx): Text;
/** Equal numeric arrays (the same values under two names, as se and stdError) */
export declare function sameArray(a: ArrayLike<number>, b: ArrayLike<number>): boolean;
