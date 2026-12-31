/**
 * An R expression that stands for an argument in {@link rCode}, made by {@link ref}. Plain data, so that a copy (JSON,
 * a message to a worker) works as the original.
 *
 * @category R code
 */
export interface RRef {
    /** Marks the object as an R expression. */
    readonly kind: "r-expression";
    /** The expression, written into the code as it is. */
    readonly text: string;
}
/**
 * An R expression to write in place of an argument, or of the value of an option, of {@link rCode}: the name of a data
 * frame (`ref("data")`), a column (`ref("data$age")`) or an earlier result (`ref("fit")`). The text is not checked: it
 * goes into the code as it is.
 * Not an R function.
 *
 * @param text The R expression.
 *
 * @example
 * ```ts
 * rCode("glm", ["y ~ age", ref("data"), { family: "poisson" }]).call;
 * // "glm(y ~ age, data = data, family = poisson())"
 * ```
 *
 * @category R code
 */
export declare function ref(text: string): RRef;
/** Whether a value is an R expression made by ref (or a copy of one) */
export declare const isRef: (v: unknown) => v is RRef;
/** A value that has no form in R code */
export declare class NotWritable extends Error {
}
/** A string constant */
export declare const rString: (s: string) => string;
/** Whether a formula can use the name as it is: R reads its reserved words (TRUE, Inf, if) as something else */
export declare const isFormulaName: (s: string) => boolean;
/**
 * A formula that has been parsed, as R code: white space other than R's (the no-break space) as a space, and in its
 * strings the characters of the direction of text as escapes.
 */
export declare const formulaText: (s: string) => string;
/** A name, in backticks where R would not read it as one */
export declare const rName: (s: string) => string;
/** One value; null, undefined and NaN are missing */
export declare function rScalar(v: unknown): string;
/** Whether a value is a vector: an array or a typed array */
export declare const isVector: (v: unknown) => v is ArrayLike<unknown>;
/** A vector, `c(...)` (also of one value, so that it is seen to be one), or an R expression */
export declare function rVector(v: unknown): string;
/** A call of an R function; the arguments are written already, undefined ones left out */
export declare const rCall: (fn: string, args: readonly (string | undefined)[]) => string;
/** The code of a value as a part of a larger expression: in parentheses where an operator could take a part of it */
export declare const operand: (code: string) => string;
/** A named argument */
export declare const rArg: (name: string, value: string) => string;
