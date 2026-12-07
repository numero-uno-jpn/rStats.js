import { type Expr } from "./formulaExpr.js";
/** A node of a parsed formula. */
export type FormulaNode = 
/**
 * A variable: a column, or a call such as `log(x)` (`expr`, the name being its label as R deparses it); `special`
 * marks `offset()`, `strata()` and `cluster()`
 */
{
    type: "var";
    name: string;
    expr?: Expr;
    special?: "offset" | "strata" | "cluster" | "frailty";
} | {
    type: "dot";
} | {
    type: "num";
    value: number;
    text: string;
} | {
    type: "binary";
    op: "+" | "-" | "*" | "/" | ":" | "%in%" | "^";
    left: FormulaNode;
    right: FormulaNode;
} | {
    type: "unary";
    op: "+" | "-";
    arg: FormulaNode;
} | {
    type: "paren";
    arg: FormulaNode;
} | {
    type: "Error";
    arg: FormulaNode;
}
/** A random-effects term `lhs | group` (`double`: `lhs || group`) */
 | {
    type: "bar";
    double: boolean;
    lhs: FormulaNode;
    group: FormulaNode;
};
/** A parsed formula before expansion. */
export interface ParsedFormula {
    /** The response's name (undefined for `~ rhs`); for `cbind(a, b) ~ rhs`, the first column `a`. */
    response: string | undefined;
    /** The two columns of a response `cbind(a, b)` (only with `allowCbind`). */
    responseColumns?: [string, string];
    /** The right-hand side. */
    rhs: FormulaNode;
    /** A response that is a call or arithmetic (`log(y)`, `y / 10`, `Surv(time, status)`); `response` is its label. */
    responseExpr?: Expr;
}
/** The index of the top-level `~` of a formula (outside parentheses and strings), or -1 */
export declare function tildeIndex(s: string): number;
/**
 * Parses a formula string. Throws a SyntaxError whose message starts with "invalid formula" if it cannot be parsed
 * or uses something that is not supported (function calls other than Error(), backquoted names, ...).
 *
 * @param allowError Accept `Error(...)` terms (aov only).
 * @param allowBars Accept the random-effects terms `(lhs | group)` and `(lhs || group)` (mixed models only).
 * @param allowCbind Accept the response `cbind(a, b)` with two column names (generalised linear mixed models only).
 */
export declare function parseFormula(formula: string, allowError?: boolean, allowBars?: boolean, allowCbind?: boolean): ParsedFormula;
/** The `Error()` terms of a right-hand side (summands, possibly in parentheses) and the right-hand side without them. */
export declare function splitErrorTerms(rhs: FormulaNode): {
    treatment: FormulaNode | undefined;
    errors: FormulaNode[];
};
/** The random-effects terms of a right-hand side (summands, possibly in parentheses) and the right-hand side without them. */
export declare function splitBarTerms(rhs: FormulaNode): {
    fixed: FormulaNode | undefined;
    bars: Extract<FormulaNode, {
        type: "bar";
    }>[];
};
/**
 * A formula node as R deparses it: `+`, `-`, `*` and `%in%` with a space on each side, `:`, `/` and `^` without,
 * unary minus and plus without a space, parentheses as written.
 */
export declare function deparseFormula(n: FormulaNode): string;
/** Terms of a model: the variables of each term as indices into `variables`, in increasing order. */
export interface Terms {
    /** The variable names: the response first (if any), then in order of first appearance in the formula. */
    variables: string[];
    /** Index of the response in `variables` (0), or -1 without response. */
    response: number;
    /** The terms, sorted by degree (stably); each lists its variables' indices in increasing order. */
    terms: number[][];
    /** Labels of the terms (variable names joined by ':'). */
    termLabels: string[];
    /** Degree of each term. */
    order: number[];
    /** Whether the model has an intercept. */
    intercept: boolean;
    /** R's "factors" attribute: for each variable, one code per term (0 not in the term, 1 contrasts, 2 indicators). */
    factors: number[][];
    /** Index of the term that consists of the response alone (it gets no columns), or -1. */
    responseTerm: number;
    /** Warnings of the expansion. */
    warnings: string[];
    /** The variables that are offsets (`offset(...)`), as indices into `variables` (R's offset attribute). */
    offsets: number[];
}
/**
 * The variable names of a right-hand side, in order of first appearance (`.` stands for `dot`), whatever its
 * operators: R's variables of the model frame (aggregate's grouping variables).
 */
export declare function formulaVariables(rhs: FormulaNode, dot: readonly string[]): string[];
/**
 * Expands a right-hand side into terms (variable indices, increasing) and the intercept flag.
 *
 * @param index Variable index of a name.
 * @param dot The variables `.` stands for.
 */
export declare function expandRhs(rhs: FormulaNode | undefined, index: (name: string) => number, dot: readonly string[]): {
    terms: number[][];
    intercept: boolean;
};
/**
 * The columns `.` stands for: those of the data that are not variables of the response (both of cbind(a, b); all
 * those of a response that is a call or arithmetic: log(y) ~ . leaves y out). Variables used elsewhere on the
 * right-hand side stay (R: y ~ . + log(x) keeps x, and a variable only in offset() is in the dot).
 */
export declare function dotColumns(parsed: ParsedFormula, columns: readonly string[]): string[];
/** The right-hand side with `.` replaced by the sum of the columns it stands for (what a fit keeps for predictions) */
export declare function expandDot(n: FormulaNode, dot: readonly string[]): FormulaNode;
/**
 * The terms of a formula: expansion, sorting by degree, labels, and R's factor codes.
 *
 * @param columns The columns of the data (for `.`).
 * @param rhs The right-hand side to expand (default: the parsed formula's).
 */
export declare function termsOf(parsed: ParsedFormula, columns: readonly string[], rhs?: FormulaNode | undefined): Terms;
/** The labels of the `offset()` variables of a right-hand side, in order */
export declare function offsetVariables(rhs: FormulaNode | undefined): string[];
/** The calls of a formula (the response's and those of the right-hand sides given), by label */
export declare function formulaCalls(parsed: ParsedFormula, ...rhss: (FormulaNode | undefined)[]): Map<string, Expr>;
