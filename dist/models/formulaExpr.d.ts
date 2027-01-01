import { type LevelValue } from "../internal/levels.js";
/** A syntactic name (as src/models/formula.ts) */
export declare const nameSource: string;
export declare const NAME: RegExp;
/** Whether a text is a variable name as the formulas read one (as lm: letters of any script) */
export declare const isName: (s: string) => boolean;
/** An expression inside a formula call. */
export type Expr = {
    t: "num";
    v: number;
} | {
    t: "str";
    v: string;
} | {
    t: "bool";
    v: boolean;
} | {
    t: "name";
    v: string;
} | {
    t: "call";
    fn: string;
    args: {
        name?: string;
        value: Expr;
    }[];
} | {
    t: "un";
    op: "-" | "+" | "!";
    arg: Expr;
} | {
    t: "bin";
    op: string;
    l: Expr;
    r: Expr;
} | {
    t: "paren";
    arg: Expr;
};
/**
 * The depth of the tree of a formula or an expression, bounded: the functions that read the tree call themselves for its
 * parts, and a tree too deep ended in the engine's "Maximum call stack size exceeded". Each parser counts the parentheses,
 * calls and signs within one another (`enter` and `leave`), and the operators of one chain (a - b - c is (a - b) - c)
 */
export declare class TreeDepth {
    private readonly most;
    private readonly fail;
    private level;
    /** The height of the tree read last */
    height: number;
    constructor(most: number, fail: (text: string) => Error);
    private check;
    enter(): void;
    leave(): void;
    /** A leaf, or a node over the tree of `height` (parentheses, a call, a sign) */
    leaf(): void;
    over(height: number): void;
    /** An operator over the trees of the heights `left` and of the one read last */
    link(left: number): number;
}
/** Operators of one chain in an expression */
export declare const EXPR_DEPTH = 4000;
/** Parses an R expression (a call's text, or a left-hand side). */
export declare function parseExpr(src: string): Expr;
/** An expression as R deparses it (the label of a call in a formula). */
export declare function deparseExpr(e: Expr): string;
/** The column names an expression uses, in order of first appearance */
export declare function exprVariables(e: Expr, out?: string[]): string[];
/** A value of an expression: numbers (NaN missing), logicals or strings (null missing), a factor, or a matrix. */
export type Value = {
    k: "num";
    v: number[];
} | {
    k: "lgl";
    v: (boolean | null)[];
} | {
    k: "str";
    v: (string | null)[];
} | {
    k: "fac";
    levels: string[];
    codes: number[]; /** rows missing because the value is not among the levels given (dataUsage "notInLevels") */
    unlisted?: boolean[];
} | {
    k: "mat";
    cols: number[][];
    names: string[];
};
/**
 * poly()'s coefficients: R's alpha and norm2, here of the recurrence on (x − center) / scale (the orthonormal basis
 * does not change under that map; it keeps the recurrence in range for x of 1e±300 and accurate for x = 1e15 + small
 * differences, where R overflows or loses digits: oracle/formula-behaviour.md, log 5)
 */
export interface PolyCoefs {
    alpha: number[];
    norm2: number[];
    center: number;
    scale: number;
}
/** What a data-dependent call learned from the data it was fitted on (the state of safe prediction). */
export type CallState = {
    kind: "poly";
    raw: boolean;
    degree: number[];
    coefs?: PolyCoefs[];
}
/** (`origin` + `offset` is the centre: the deviations from a value of the data, exact for 1e15 + x; log 6) */
 | {
    kind: "scale";
    center: number | null;
    scale: number | null;
    origin?: number;
    offset?: number;
}
/** (`origin`: the knots computed and kept as differences from the smallest x, `relKnots`, `relBoundary`; log 6) */
 | {
    kind: "ns" | "bs";
    knots: number[];
    boundary: [number, number];
    degree: number;
    intercept: boolean;
    origin?: number;
    relKnots?: number[];
    relBoundary?: [number, number];
} | {
    kind: "factor";
    levels: string[];
    given: boolean;
};
/** The states of the calls of a formula, by the call's label. A plain object, kept in the fits. */
export type FormulaState = Record<string, CallState>;
/** The context of an evaluation */
export interface EvalContext {
    data: Readonly<Record<string, ArrayLike<unknown>>>;
    /** Rows (the length of the columns) */
    n: number;
    /** The states learned so far (fit) or given (prediction) */
    state: FormulaState;
    /** Whether `state` comes from a fit (prediction: reuse, and new factor levels are an error) */
    predicting: boolean;
    /** Whether `state` has what scale(), poly(), ns() and bs() learned from all the rows, for a subset of them */
    subset?: boolean;
    warnings: string[];
    /**
     * Levels given for columns (the `levels` option of the survival formulas, 1.46.0): such a column is a factor with
     * these levels (R's factor(x, levels = ...)); a value not among them, and an empty string, is missing
     */
    levels?: Readonly<Record<string, readonly LevelValue[]>>;
}
/** Evaluates an expression on the context's data. */
export declare function evalExpr(e: Expr, ctx: EvalContext): Value;
/** The functions a formula may call */
export declare const KNOWN_FUNCTIONS: Set<string>;
/** Throws a SyntaxError ("invalid formula: ...") for a call of a function a formula may not use */
export declare function checkFunctions(e: Expr): void;
/** The calls that are only allowed as a whole term or response of some functions */
export declare const SPECIALS: Set<string>;
/** Whether an expression has a call whose values depend on all the rows: scale(), poly(), ns() or bs() */
export declare function hasBasis(e: Expr): boolean;
/**
 * The orthogonal polynomial basis of x (degree columns) by the three-term recurrence on u = (x − center) / scale,
 * with the coefficients (given: a prediction with the fit's)
 */
export declare function polyOrthogonal(x: readonly number[], degree: number, coefs?: PolyCoefs): {
    cols: number[][];
    coefs: PolyCoefs;
};
/**
 * The values (or the `deriv`-th derivatives) of all the B-splines of order `ord` on the knots `t` at u, for u in
 * [t[ord-1], t[ncol]] (the interval containing u, the last closed on the right): de Boor's recurrence.
 */
export declare function bsplineValues(t: readonly number[], ord: number, u: number, deriv?: number): number[];
/** The ns() or bs() basis of x with the given knots (NaN rows stay NaN) */
export declare function splineBasis(kind: "ns" | "bs", xGiven: readonly number[], s: {
    knots: number[];
    boundary: [number, number];
    degree: number;
    intercept: boolean;
    origin?: number;
    relKnots?: number[];
    relBoundary?: [number, number];
}): {
    cols: number[][];
    outside: boolean;
};
/** The number of rows of a value (for recycling a constant to the data) */
export declare function valueLength(v: Value): number;
