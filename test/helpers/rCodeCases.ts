// The calls whose R code (rCode) is run in R: scripts/r-code-cases.mjs writes their code to oracle/_r-code-cases.R,
// oracle/r-code.R runs it, and test/rCode.test.ts compares the values with those of rStats.js. Every option that
// rCode writes has at least one case (checked there).
//
// Written for rStats.js.

import { createHash } from "node:crypto";
import { rCode, ref } from "../../src/rcode/index.js";
import { rName, rString, rVector } from "../../src/rcode/text.js";

export type Columns = Record<string, (number | string | boolean | null)[]>;

export interface RCodeCase {
  id: string;
  /** The function of rStats.js */
  fn: "glm";
  /** The arguments as rStats.js takes them */
  args: unknown[];
  /** Those of rCode where they differ (an R expression in the place of the data) */
  codeArgs?: unknown[];
  /** The difference from R (differences/) that makes the values differ: the notes of the code must name it */
  differs?: string;
  /** The data frames the code refers to, made before it runs; strings stay strings, as read.csv gives them */
  frames?: Record<string, Columns>;
}

const data: Columns = {
  y: ["No", "No", "Yes", "No", "Yes", "Yes", "No", "Yes", "Yes", "No", "Yes", "No", "Yes", "Yes", "No", "No"],
  z: [0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0],
  yes: [2, 3, 5, 1, 6, 4, 2, 7, 5, 3, 6, 2, 5, 8, 3, 1],
  no: [6, 4, 3, 7, 2, 5, 6, 1, 4, 5, 3, 7, 2, 1, 4, 8],
  count: [2, 3, 6, 1, 9, 7, 3, 11, 8, 2, 12, 4, 7, 14, 3, 2],
  size: [1.2, 2.5, 3.1, 0.8, 4.4, 3.9, 1.7, 5.2, 4.1, 1.1, 6.3, 2.2, 3.6, 7.1, 1.9, 1.4],
  age: [31, 45, 38, 52, 60, 41, 35, 58, 47, 39, 62, 55, 44, 66, 50, 33],
  group: ["b", "a", "c", "a", "b", "c", "c", "b", "a", "b", "c", "a", "b", "c", "a", "b"],
  smoker: [true, false, false, true, true, false, false, true, false, false, true, false, true, true, false, true],
  dose: [10, 1, 5, 10, 1, 5, 1, 10, 5, 1, 5, 10, 10, 1, 5, 1],
  w: [1, 2, 1, 3, 1, 2, 2, 1, 1, 1, 2, 3, 1, 2, 1, 1],
  t: [1, 2, 2, 1, 3, 2, 1, 3, 2, 1, 4, 2, 2, 4, 1, 1],
};
const withMissing: Columns = {
  ...data,
  age: data.age!.map((v, i) => (i === 4 ? null : v)),
  group: data.group!.map((v, i) => (i === 9 ? null : v)),
};
/** Names that are no names in R, and text to escape */
const odd: Columns = {
  if: data.count!,
  年齢: data.age!,
  群: data.group!.map((g) => ({ a: 'x"1"', b: "y\\2", c: "z\t3" })[g as "a" | "b" | "c"]),
};

/** A call with the data as ref("data") in the code */
const byName = (id: string, formula: string, options?: Record<string, unknown>, frame: Columns = data): RCodeCase => ({
  id,
  fn: "glm",
  args: options === undefined ? [formula, frame] : [formula, frame, options],
  codeArgs: options === undefined ? [formula, ref("data")] : [formula, ref("data"), options],
  frames: { data: frame },
});
/** A call with the data written out */
const inline = (id: string, formula: string, options?: Record<string, unknown>, frame: Columns = data): RCodeCase => ({
  id,
  fn: "glm",
  args: options === undefined ? [formula, frame] : [formula, frame, options],
});

const startOf3 = [0.5, 0.02, 0.1];

export const R_CODE_CASES: RCodeCase[] = [
  // the data and the levels
  byName("levels-binomial", "y ~ age + group", { family: "binomial", levels: { y: ["No", "Yes"], group: ["b", "a", "c"] } }),
  byName("levels-reversed", "y ~ age", { family: "binomial", levels: { y: ["Yes", "No"] } }),
  byName("levels-numbers", "count ~ dose", { family: "poisson", levels: { dose: [10, 1, 5] } }),
  byName("levels-booleans", "size ~ smoker", { levels: { smoker: [true, false] } }),
  byName("levels-subset", "size ~ group", { levels: { group: ["c", "a"] } }),
  byName("levels-factor-call", "size ~ factor(dose) + age", { levels: { dose: [5, 1, 10] } }),
  inline("inline", "z ~ age + group", { family: "binomial" }),
  inline("inline-string-response", "y ~ age", { family: "binomial" }),
  inline("inline-levels", "y ~ group", { family: "quasibinomial", levels: { y: ["No", "Yes"], group: ["c", "b", "a"] } }),
  inline("inline-missing", "count ~ age + group", { family: "poisson" }, withMissing),
  inline("inline-names", "年齢 ~ 群", undefined, odd),
  inline("inline-dot", "size ~ .", undefined, { size: data.size!, age: data.age!, group: data.group!, smoker: data.smoker! }),
  // the formula
  byName("default-family", "size ~ age + smoker"),
  byName("cbind", "cbind(yes, no) ~ age + group", { family: "binomial" }),
  byName("no-intercept", "size ~ age + group - 1"),
  byName("interaction", "count ~ group * age", { family: "poisson" }),
  byName("calls", "log(size) ~ poly(age, 2) + I(t^2)"),
  byName("offset-call", "count ~ age + offset(log(t))", { family: "poisson" }),
  byName("natural-spline", "count ~ ns(age, df = 2)", { family: "poisson" }),
  byName("b-spline", "size ~ bs(age, df = 4)"),
  // families and links
  byName("poisson-sqrt", "count ~ age", { family: "poisson", link: "sqrt" }),
  byName("binomial-probit", "z ~ age", { family: "binomial", link: "probit" }),
  byName("binomial-cloglog", "z ~ age", { family: { family: "binomial", link: "cloglog" } }),
  byName("binomial-cauchit", "cbind(yes, no) ~ age", { family: "binomial", link: "cauchit" }),
  { ...byName("cauchit-step", "z ~ age", { family: "binomial", link: "cauchit" }), differs: "D0087" },
  byName("link-over-family", "count ~ age", { family: { family: "poisson", link: "identity" }, link: "log" }),
  byName("link-alone", "size ~ age", { link: "log" }),
  byName("link-object", "size ~ age", { family: "Gamma", link: "sqrt" }),
  byName("gamma", "size ~ age", { family: "Gamma" }),
  byName("gamma-log", "size ~ age + group", { family: "Gamma", link: "log" }),
  byName("inverse-gaussian", "size ~ smoker", { family: "inverse.gaussian" }),
  byName("inverse-gaussian-log", "size ~ age", { family: { family: "inverse.gaussian", link: "log" } }),
  byName("quasipoisson", "count ~ age", { family: "quasipoisson" }),
  byName("quasi", "count ~ age", { family: { family: "quasi", link: "log", variance: "mu^2" } }),
  byName("quasi-binomial-variance", "I(yes/10) ~ age", { family: { family: "quasi", link: "logit", variance: "mu(1-mu)" } }),
  { ...byName("quasi-step", "z ~ age", { family: { family: "quasi", link: "logit", variance: "mu(1-mu)" } }), differs: "D0087" },
  byName("quasi-power", "size ~ age", { family: { family: "quasi", link: { power: 0.5 }, variance: "mu" } }),
  byName("quasi-power-option", "size ~ age", { family: { family: "quasi", variance: "constant" }, link: { power: 0.5 } }),
  byName("negative-binomial", "count ~ age", { family: { family: "negative.binomial", theta: 3.5 } }),
  byName("negative-binomial-sqrt", "count ~ age", { family: { family: "negative.binomial", theta: 2, link: "sqrt" } }),
  byName("negative-binomial-power", "count ~ age", { family: { family: "negative.binomial", theta: 2, link: { power: 0.5 } } }),
  // the other options
  byName("weights-column", "size ~ age", { weights: "w" }),
  byName("weights-array", "cbind(yes, no) ~ age", { family: "binomial", weights: data.w }),
  byName("offset-column", "count ~ age", { family: "poisson", offset: "t" }),
  byName("offset-array", "size ~ age", { offset: data.t }),
  { ...byName("weights-ref", "size ~ age", { weights: data.w }), codeArgs: ["size ~ age", ref("data"), { weights: ref("data$w") }] },
  inline("inline-weights-column", "size ~ age", { weights: "w", offset: "t" }),
  byName("contrasts", "size ~ group + smoker", { contrasts: { group: "contr.sum", smoker: "contr.helmert" } }),
  byName("start", "count ~ age + t", { family: "poisson", start: startOf3 }),
  byName("maxit", "count ~ age", { family: "poisson", maxit: 2 }),
  byName("epsilon", "z ~ age", { family: "binomial", epsilon: 0.01 }),
  byName("epsilon-maxit", "count ~ age", { family: "poisson", epsilon: 1e-12, maxit: 50 }),
  byName("na-omit", "size ~ age", { naAction: "omit" }, withMissing),
  byName("na-exclude", "size ~ age + group", { naAction: "exclude" }, withMissing),
  byName("na-fail", "size ~ age", { naAction: "fail" }),
];

/** Values written by rCode and read by R: numbers (hard ones to read back), and strings */
export const ROUND_TRIP = {
  numbers: [
    0.1, 1 / 3, 2 / 3, 0.30000000000000004, 1e21, 1.7976931348623157e308, 5e-324, 2.2250738585072014e-308, 123456789012345680,
    9007199254740991, 1e-7, 1.0000000000000002, 6.02214076e23, 8.41e-10, 3.141592653589793, -2.718281828459045, -0, 1e100, 1.2345678901234567e-200,
  ],
  strings: ["plain", 'say "hi"', "back\\slash", "tab\there", "line\nbreak", "return\r", "日本語 😀", "`tick`", "it's", "\u0001\u001f\u007f", "\\n", "", "%s", "\u0001f"],
};

/** oracle/_r-code-cases.R: the code of every case as a function, so that R runs it as rCode wrote it */
export function rCodeCasesFile(): string {
  const lines = [
    "# Generated by scripts/r-code-cases.mjs from test/helpers/rCodeCases.ts; do not edit.",
    `round_trip <- list(numbers = ${rVector(ROUND_TRIP.numbers)},`,
    `  strings = ${rVector(ROUND_TRIP.strings)})`,
    "cases <- list()",
  ];
  for (const { id, fn, args, codeArgs, frames = {} } of R_CODE_CASES) {
    const { setup, call, unsupported } = rCode(fn, codeArgs ?? args);
    if (call === null) throw new Error(`${id}: ${JSON.stringify(unsupported)}`);
    const made = Object.entries(frames).map(([name, columns]) => {
      const written = Object.entries(columns).map(([column, values]) => `${rName(column)} = ${rVector(values)}`);
      return `${rName(name)} <- data.frame(${written.join(", ")}, check.names = FALSE)`;
    });
    lines.push(`cases[[${rString(id)}]] <- function() {`, ...[...made, ...setup, call].map((line) => `  ${line}`), "}");
  }
  const text = `${lines.join("\n")}\n`;
  return `${text}cases_md5 <- ${rString(createHash("md5").update(text).digest("hex"))}\n`;
}
