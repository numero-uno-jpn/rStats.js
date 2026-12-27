// The result of rCode, and what the functions of its table (glm.ts, ...) give and use.
//
// Written for rStats.js (no ported code).

/**
 * Why {@link rCode} gives no code: `"function"` (no function of rStats.js of this name with
 * R code), `"not-in-r"` (R has nothing that computes the same), `"form"` (this form of the call, such
 * as a matrix), `"formula"` (the formula cannot be read), `"option"` (no such setting in R, or none here yet),
 * `"value"` (this value of an argument or a setting) or `"different-in-r"` (R's result differs).
 *
 * @category R code
 */
export type RCodeUnsupportedCode = "function" | "not-in-r" | "form" | "formula" | "option" | "value" | "different-in-r";

/**
 * What to know about the code {@link rCode} gives: `"level-order"` (the order of the levels of these variables can
 * depend on R's locale), `"string-response"` (a response of strings must be made a factor in R), `"factor-column"`
 * (a column of new data must be a factor or strings in R), `"r-version"` (an older R gives another result),
 * `"overwrites"` (`setup` overwrites variables of these names), `"random"` (the result depends on random numbers) or `"different-in-r"` (R's result differs for some
 * data).
 *
 * @category R code
 */
export type RCodeNoteCode = "level-order" | "string-response" | "factor-column" | "r-version" | "overwrites" | "random" | "different-in-r";

/**
 * One entry of `unsupported` or `notes` in the result of {@link rCode}.
 *
 * @category R code
 */
export interface RCodeRemark<Code extends string = string> {
  /** What it is about, for programs. */
  code: Code;
  /** The option concerned, nested ones as `"family.theta"`. */
  option?: string;
  /** The variables of the formula concerned (`"."` stands for the columns a dot in the formula takes). */
  variables?: string[];
  /** The entry of the list of differences from R, such as `"D0104"`. */
  difference?: string;
  /** The same in words (English). */
  message: string;
}

/**
 * Result of {@link rCode}.
 *
 * @category R code
 */
export interface RCodeResult {
  /** Lines of R code to run before `call`, in order. */
  setup: string[];
  /** The call as one R expression, or null when there is no R code with the same result (see `unsupported`). */
  call: string | null;
  /** The R packages needed. */
  packages: string[];
  /** Why there is no code; empty when `call` is given. */
  unsupported: RCodeRemark<RCodeUnsupportedCode>[];
  /** Where R can still give another result for some data. */
  notes: RCodeRemark<RCodeNoteCode>[];
}

/** The code of a call while it is written */
export class Draft {
  readonly setup: string[] = [];
  readonly packages = new Set<string>();
  readonly unsupported: RCodeRemark<RCodeUnsupportedCode>[] = [];
  readonly notes: RCodeRemark<RCodeNoteCode>[] = [];

  /** No code can be given, and why */
  refuse(code: RCodeUnsupportedCode, message: string, more: { option?: string; difference?: string } = {}): undefined {
    this.unsupported.push({ code, ...more, message });
    return undefined;
  }

  note(code: RCodeNoteCode, message: string, more: { option?: string; variables?: string[]; difference?: string } = {}): void {
    this.notes.push({ code, ...more, message });
  }
}

/** A function of the table */
export interface RCodeFunction {
  /**
   * The options, nested ones by their path ("family.theta"): "written" in the R code, or "refused" (no code is given
   * with them). test/rCode.test.ts compares the keys with the options the function takes.
   */
  options: Readonly<Record<string, "written" | "refused">>;
  /** Positions of objects that are data, not options (for the tests) */
  data?: readonly number[];
  /** The options for which null is a value of its own ("none") */
  nullable?: readonly string[];
  /** The place of the options among the arguments, where it is not always the last */
  optionsAt?(args: readonly unknown[]): number;
  /** Writes the call; undefined where the draft refuses it */
  write(args: readonly unknown[], draft: Draft): string | undefined;
}
