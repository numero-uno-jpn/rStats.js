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

/** The text between quotes: the backslash, the quote and the control characters escaped */
function escaped(s: string, quote: string): string {
  // (R has no string with the character U+0000)
  if (s.includes("\0")) throw new NotWritable("a string with the character U+0000 cannot be written in R");
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\\"`\u0001-\u001f\u007f]/g, (c) => {
    if (c === '"' || c === "`") return c === quote ? `\\${c}` : c;
    return ESCAPES[c] ?? `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`;
  });
}

/** A string constant */
export const rString = (s: string): string => `"${escaped(s, '"')}"`;

/** A name, in backticks where R would not read it as one */
export const rName = (s: string): string => {
  if (s === "") throw new NotWritable("a column with an empty name cannot be written in R");
  return isName(s) && !RESERVED.has(s) && !/^\.\.[0-9]+$/.test(s) ? s : `\`${escaped(s, "`")}\``;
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
  return `c(${Array.from(v, rScalar).join(", ")})`;
}

/** A call of an R function; the arguments are written already, undefined ones left out */
export const rCall = (fn: string, args: readonly (string | undefined)[]): string =>
  `${fn}(${args.filter((a) => a !== undefined).join(", ")})`;

/** A named argument */
export const rArg = (name: string, value: string): string => `${name} = ${value}`;
