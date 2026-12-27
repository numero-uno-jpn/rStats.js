// Values of JavaScript written as R code, for rCode (briefs/r-code-1.51.ja.md): numbers, strings, vectors, names and
// data frames. What cannot be written is a NotWritable, which rCode turns into an entry of `unsupported`.
//
// Written for rStats.js (no ported code).

import { isName } from "../models/formulaExpr.js";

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
export function ref(text: string): RRef {
  if (typeof text !== "string" || text.trim() === "") throw new TypeError("ref: the R expression must be a string that is not empty");
  return { kind: "r-expression", text };
}

/** Whether a value is an R expression made by ref (or a copy of one) */
export const isRef = (v: unknown): v is RRef =>
  typeof v === "object" && v !== null && (v as RRef).kind === "r-expression" && typeof (v as RRef).text === "string";

/** A value that has no form in R code */
export class NotWritable extends Error {}

/** R's reserved words: names that need backticks although they look like names */
const RESERVED = new Set([
  "if", "else", "repeat", "while", "function", "for", "next", "break", "in", "TRUE", "FALSE", "NULL", "Inf", "NaN", "NA",
  "NA_integer_", "NA_real_", "NA_character_", "NA_complex_", "...",
]);

const ESCAPES: Record<string, string> = { "\\": "\\\\", "\n": "\\n", "\r": "\\r", "\t": "\\t" };

/** Characters that change the direction of the text around them: R's parser takes them only as escapes */
const BIDI = "\\u202a-\\u202e\\u2066-\\u2069";
const ESCAPED = new RegExp(`[\\\\"\`\\u0001-\\u001f\\u007f${BIDI}]`, "g");

/** The text between quotes: the backslash, the quote, the control characters and those of the direction escaped */
function escaped(s: string, quote: string): string {
  // (R has no string with the character U+0000)
  if (s.includes("\0")) throw new NotWritable("a string with the character U+0000 cannot be written in R");
  return s.replace(ESCAPED, (c) => {
    if (c === '"' || c === "`") return c === quote ? `\\${c}` : c;
    // (R has no \u escapes between backticks)
    if (ESCAPES[c] === undefined && quote === "`") throw new NotWritable("a name with a control character cannot be written in R");
    return ESCAPES[c] ?? `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`;
  });
}

/** A string constant */
export const rString = (s: string): string => `"${escaped(s, '"')}"`;

/** ..1, ..2: arguments of a function, also between backticks */
const isDots = (s: string): boolean => /^\.\.[0-9]+$/.test(s);

/** Whether a formula can use the name as it is: R reads its reserved words (TRUE, Inf, if) as something else */
export const isFormulaName = (s: string): boolean => isName(s) && !RESERVED.has(s) && !isDots(s);

const DIRECTION = new RegExp(`[${BIDI}]`, "g");

/**
 * A formula that has been parsed, as R code: white space other than R's (the no-break space) as a space, and in its
 * strings the characters of the direction of text as escapes.
 */
export const formulaText = (s: string): string =>
  s.trim().replace(/"(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*'|[^\S \n]/g, (part) =>
    /^["']/.test(part) ? part.replace(DIRECTION, (c) => `\\u${c.charCodeAt(0).toString(16)}`) : " ");

/** A name, in backticks where R would not read it as one */
export const rName = (s: string): string => {
  if (s === "") throw new NotWritable("a column with an empty name cannot be written in R");
  if (isDots(s)) throw new NotWritable(`the name '${s}' cannot be used in R`);
  return isName(s) && !RESERVED.has(s) ? s : `\`${escaped(s, "`")}\``;
};

/** A number: the shortest decimal that reads back as the same double */
function rNumber(x: number): string {
  if (Number.isNaN(x)) return "NA";
  if (!Number.isFinite(x)) return x > 0 ? "Inf" : "-Inf";
  return Object.is(x, -0) ? "-0" : String(x);
}

/** One value; null, undefined and NaN are missing */
export function rScalar(v: unknown): string {
  if (isRef(v)) return v.text;
  switch (typeof v) {
    case "number":
      return rNumber(v);
    case "string":
      return rString(v);
    case "boolean":
      return v ? "TRUE" : "FALSE";
    case "undefined":
      return "NA";
    default:
      if (v === null) return "NA";
      throw new NotWritable(`a value of type ${typeof v} cannot be written in R`);
  }
}

/** Whether a value is a vector: an array or a typed array */
export const isVector = (v: unknown): v is ArrayLike<unknown> => Array.isArray(v) || (ArrayBuffer.isView(v) && !(v instanceof DataView));

/** A vector, `c(...)` (also of one value, so that it is seen to be one), or an R expression */
export function rVector(v: unknown): string {
  if (isRef(v)) return v.text;
  if (!isVector(v)) throw new NotWritable("an array was expected");
  // (c() is NULL, which R takes for "not given")
  if (v.length === 0) throw new NotWritable("an empty array has no R code");
  return `c(${Array.from(v, rScalar).join(", ")})`;
}

/** A call of an R function; the arguments are written already, undefined ones left out */
export const rCall = (fn: string, args: readonly (string | undefined)[]): string =>
  `${fn}(${args.filter((a) => a !== undefined).join(", ")})`;

/** The code of a value as a part of a larger expression: in parentheses where an operator could take a part of it */
export const operand = (code: string): string => (/^[\p{L}\p{N}._$]+$/u.test(code.trim()) ? code : `(${code})`);

/** A named argument */
export const rArg = (name: string, value: string): string => `${name} = ${value}`;
