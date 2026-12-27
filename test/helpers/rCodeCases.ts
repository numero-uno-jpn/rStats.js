// The calls whose R code (rCode) is run in R: scripts/r-code-cases.mjs writes their code to oracle/_r-code-cases.R,
// oracle/r-code.R runs it, and test/rCode.test.ts compares the values with those of rStats.js. Every option that
// rCode writes has at least one case (checked there).
//
// Written for rStats.js.

import { createHash } from "node:crypto";
import { rCode, ref } from "../../src/entries/r-code.js";
import { rName, rString, rVector } from "../../src/rcode/text.js";

export type Columns = Record<string, (number | string | boolean | null)[]>;

/** The effect sizes of contingency tables (src/rcode/tables.ts) */
export type TableFunction =
  | "binomCI" | "binomDiffCI" | "binomRatioCI" | "oddsRatio" | "diagnosticTests" | "goodmanKruskalGamma" | "kappa2" | "kappamFleiss" | "polychor" | "esH" | "esW2";

export interface RCodeCase {
  id: string;
  /** The function of rStats.js */
  fn: "glm" | "glmSummary" | "glmAnova" | "glmPredict" | "glmResiduals" | "coefci" | TableFunction;
  /** The arguments as rStats.js takes them; ref("fit") stands for the fit of that name in `fits`, as in the code */
  args: unknown[];
  /** Those of rCode where they differ (an R expression in the place of the data) */
  codeArgs?: unknown[];
  /** The difference from R (differences/) that makes the values differ: the notes of the code must name it */
  differs?: string;
  /** The data frames the code refers to, made before it runs; strings stay strings, as read.csv gives them */
  frames?: Record<string, Columns>;
  /** The matrices the code refers to, as arrays of rows */
  matrices?: Record<string, number[][]>;
  /** The glm fits the call takes: the formula and the options, on the frame `data` */
  fits?: Record<string, [formula: string, options?: Record<string, unknown>]>;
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

/** The effect sizes of contingency tables */
function tableCases(): RCodeCase[] {
  const call = (id: string, fn: TableFunction, ...args: unknown[]): RCodeCase => ({ id, fn, args });
  const trials: [string, number, number][] = [["", 15, 100], ["-few", 1, 40], ["-none", 0, 20], ["-all", 20, 20]];
  const pairs: [string, number[]][] = [["", [56, 70, 48, 80]], ["-few", [3, 40, 9, 35]], ["-none", [0, 20, 5, 20]]];
  const two = [[56, 14], [48, 32]];
  const zero = [[20, 0], [5, 30]];
  const ordered = [[20, 10, 5], [3, 30, 15], [0, 5, 40]];
  const wide = [[12, 7, 3, 1], [4, 9, 8, 6]];
  const ratings = [[1, 1, 2], [2, 2, 2], [3, 2, 3], [1, 1, 1], [2, 3, 2], [3, 3, 3], [2, 2, 1], [1, 2, 1], [3, 3, 2], [2, 2, 2]];
  const raters = ratings.map((r) => r.slice(0, 2));
  // (10 sorts before 2, which the weights follow)
  const tens = [[1, 1], [2, 10], [10, 10], [2, 2], [10, 2], [1, 2], [1, 1]];
  return [
    ...trials.flatMap(([id, x, n]) => [
      call(`binom-ci${id}`, "binomCI", x, n),
      ...["wald", "wilsoncc", "agresti-coull", "jeffreys", "clopper-pearson"].map((method) => call(`binom-ci-${method}${id}`, "binomCI", x, n, { method })),
      ...["left", "right"].map((sides) => call(`binom-ci-${sides}${id}`, "binomCI", x, n, { method: "wilson", sides, confLevel: 0.9 })),
    ]),
    call("binom-ci-short", "binomCI", 15, 100, { method: "clop", sides: "two", confLevel: 0.5 }),
    ...pairs.flatMap(([id, q]) => [
      call(`diff-ci${id}`, "binomDiffCI", ...q),
      ...["wald", "score"].map((method) => call(`diff-ci-${method}${id}`, "binomDiffCI", ...q, { method, confLevel: 0.99 })),
      ...["left", "right"].map((sides) => call(`diff-ci-${sides}${id}`, "binomDiffCI", ...q, { sides })),
      call(`ratio-ci${id}`, "binomRatioCI", ...q),
      call(`ratio-ci-level${id}`, "binomRatioCI", ...q, { method: "katz.log", confLevel: 0.9, sides: "two.sided" }),
    ]),
    call("diff-ci-low-level", "binomDiffCI", 56, 70, 48, 80, { confLevel: 0.3 }),
    call("odds-ratio", "oddsRatio", two, { method: "wald" }),
    call("odds-ratio-level", "oddsRatio", [[3, 9], [10, 4]], { method: "wald", confLevel: 0.9 }),
    call("odds-ratio-zero", "oddsRatio", [[0, 10], [5, 5]], { method: "wald" }),
    { ...call("odds-ratio-ref", "oddsRatio", ref("tab"), { method: "wald" }), matrices: { tab: two } },
    ...["exact", "wilson", "jeffreys"].map((method) => call(`diagnostic-${method}`, "diagnosticTests", [[86, 9], [14, 391]], { method, confLevel: 0.9 })),
    call("diagnostic-zero", "diagnosticTests", zero),
    { ...call("diagnostic-ref", "diagnosticTests", ref("tab")), matrices: { tab: two } },
    call("gk-gamma", "goodmanKruskalGamma", ordered),
    call("gk-gamma-level", "goodmanKruskalGamma", wide, { confLevel: 0.8 }),
    { ...call("gk-gamma-ref", "goodmanKruskalGamma", ref("tab")), matrices: { tab: ordered } },
    call("kappa", "kappa2", raters),
    ...["unweighted", "equal", "squared"].map((weight) => call(`kappa-${weight}`, "kappa2", raters, { weight })),
    call("kappa-tens", "kappa2", tens, { weight: "squared" }),
    call("kappa-missing", "kappa2", [...raters, [null, 2], [3, null]], { weight: "eq" }),
    { ...call("kappa-ref", "kappa2", ref("ratings"), { weight: "equal" }), matrices: { ratings: raters } },
    call("fleiss", "kappamFleiss", ratings),
    call("fleiss-exact", "kappamFleiss", ratings, { exact: true }),
    { ...call("fleiss-ref", "kappamFleiss", ref("ratings"), { exact: false }), matrices: { ratings } },
    call("polychor", "polychor", ordered),
    call("polychor-wide", "polychor", wide, { ML: false, stdErr: false }),
    call("polychor-empty-column", "polychor", [[20, 0, 5], [8, 0, 6], [1, 0, 25]]),
    call("polychor-vectors", "polychor", ratings.map((r) => r[0]), ratings.map((r) => r[1]), { ML: false }),
    { ...call("polychor-ref", "polychor", ref("tab")), matrices: { tab: ordered } },
    call("es-h", "esH", 0.65, 0.45),
    call("es-h-ends", "esH", 0, 1),
    call("es-w2", "esW2", [[0.1, 0.2], [0.3, 0.4]]),
    { ...call("es-w2-ref", "esW2", ref("p")), matrices: { p: [[0.15, 0.05, 0.2], [0.1, 0.25, 0.25]] } },
  ];
}

type Fit = [formula: string, options?: Record<string, unknown>];
const binomialFit: Fit = ["y ~ age + group", { family: "binomial", levels: { y: ["No", "Yes"] } }];
const poissonFit: Fit = ["count ~ age + group", { family: "poisson" }];
const gammaFit: Fit = ["size ~ age + group", { family: "Gamma", link: "log" }];
const excludeFit: Fit = ["count ~ age + group", { family: "poisson", naAction: "exclude" }];
/** A call with the fit as ref("fit") */
const of = (id: string, fn: RCodeCase["fn"], fit: Fit, options?: Record<string, unknown>, frame: Columns = data): RCodeCase => ({
  id,
  fn,
  args: options === undefined ? [ref("fit")] : [ref("fit"), options],
  frames: { data: frame },
  fits: { fit },
});
/** A comparison of fits */
const several = (id: string, options?: Record<string, unknown>): RCodeCase => ({
  ...of(id, "glmAnova", poissonFit),
  args: options === undefined ? [[ref("small"), ref("large")]] : [[ref("small"), ref("large")], options],
  fits: { small: ["count ~ age", { family: "poisson" }], fit: poissonFit, large: ["count ~ age * group", { family: "poisson" }] },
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
  // the functions of a fit
  of("summary", "glmSummary", binomialFit),
  of("summary-estimated", "glmSummary", gammaFit),
  of("summary-dispersion", "glmSummary", poissonFit, { dispersion: 1.7 }),
  of("anova-known", "glmAnova", binomialFit),
  of("anova-estimated", "glmAnova", gammaFit),
  of("anova-linear", "glmAnova", ["size ~ age + group * smoker"]),
  of("anova-chisq", "glmAnova", gammaFit, { test: "Chisq" }),
  of("anova-lrt", "glmAnova", poissonFit, { test: "LRT" }),
  of("anova-rao", "glmAnova", binomialFit, { test: "Rao" }),
  of("anova-f", "glmAnova", ["count ~ age + group", { family: "quasipoisson" }], { test: "F" }),
  of("anova-cp", "glmAnova", gammaFit, { test: "Cp" }),
  of("anova-none", "glmAnova", binomialFit, { test: false }),
  of("anova-dispersion", "glmAnova", gammaFit, { dispersion: 0.2 }),
  several("anova-two"),
  several("anova-two-rao", { test: "Rao" }),
  { ...several("anova-three", { test: "Chisq" }), args: [[ref("small"), ref("fit"), ref("large")], { test: "Chisq" }] },
  of("predict", "glmPredict", binomialFit),
  of("predict-response", "glmPredict", binomialFit, { type: "response" }),
  of("predict-new", "glmPredict", poissonFit, { newdata: { age: [30, 50.5], group: ["c", "b"] } }),
  of("predict-new-response", "glmPredict", gammaFit, { newdata: { age: [30, 50.5, 70], group: ["c", "b", "a"] }, type: "response" }),
  of("predict-new-ref", "glmPredict", poissonFit, { newdata: ref("data") }),
  of("predict-calls", "glmPredict", ["count ~ poly(age, 2) + ns(size, df = 2) + offset(log(t))", { family: "poisson" }], { newdata: { age: [35, 60], size: [2, 5], t: [2, 3] } }),
  of("predict-offset-column", "glmPredict", ["count ~ age", { family: "poisson", offset: "t" }], { newdata: { age: [35, 60], t: [2, 3] } }),
  of("predict-boolean", "glmPredict", ["size ~ smoker + age"], { newdata: { smoker: [true, false], age: [40, null] } }),
  of("predict-levels", "glmPredict", ["size ~ group", { levels: { group: ["c", "b", "a"] } }], { newdata: { group: ["a", "c"] } }),
  of("predict-dispersion", "glmPredict", gammaFit, { dispersion: 0.3 }),
  of("predict-exclude", "glmPredict", excludeFit, undefined, withMissing),
  of("residuals", "glmResiduals", binomialFit),
  { ...of("residuals-argument", "glmResiduals", poissonFit), args: [ref("fit"), "pearson"] },
  of("residuals-deviance", "glmResiduals", gammaFit, { type: "deviance" }),
  of("residuals-pearson", "glmResiduals", gammaFit, { type: "pearson" }),
  of("residuals-working", "glmResiduals", gammaFit, { type: "working" }),
  of("residuals-response", "glmResiduals", gammaFit, { type: "response" }),
  of("residuals-exclude", "glmResiduals", excludeFit, { type: "response" }, withMissing),
  of("coefci", "coefci", binomialFit),
  of("coefci-estimated", "coefci", gammaFit, { level: 0.9 }),
  of("coefci-index", "coefci", poissonFit, { parm: 1 }),
  of("coefci-indices", "coefci", poissonFit, { parm: [2, 0] }),
  of("coefci-names", "coefci", poissonFit, { parm: ["groupc", "age"] }),
  of("coefci-df", "coefci", gammaFit, { df: 7 }),
  ...tableCases(),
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
  for (const { id, fn, args, codeArgs, frames = {}, matrices = {}, fits = {} } of R_CODE_CASES) {
    const code = (name: string, given: unknown[]): { setup: string[]; call: string } => {
      const { setup, call, unsupported } = rCode(name, given);
      if (call === null) throw new Error(`${id}: ${JSON.stringify(unsupported)}`);
      return { setup, call };
    };
    const { setup, call } = code(fn, codeArgs ?? args);
    const made = Object.entries(frames).map(([name, columns]) => {
      const written = Object.entries(columns).map(([column, values]) => `${rName(column)} = ${rVector(values)}`);
      return `${rName(name)} <- data.frame(${written.join(", ")}, check.names = FALSE)`;
    });
    for (const [name, rows] of Object.entries(matrices)) made.push(`${rName(name)} <- rbind(${rows.map(rVector).join(", ")})`);
    const fitted = Object.entries(fits).flatMap(([name, [formula, options]]) => {
      const fit = code("glm", [formula, ref("data"), options]);
      return [...fit.setup, `${name} <- ${fit.call}`];
    });
    lines.push(`cases[[${rString(id)}]] <- function() {`, ...[...made, ...fitted, ...setup, call].map((line) => `  ${line}`), "}");
  }
  const text = `${lines.join("\n")}\n`;
  return `${text}cases_md5 <- ${rString(createHash("md5").update(text).digest("hex"))}\n`;
}
