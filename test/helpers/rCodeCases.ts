// The calls whose R code (rCode) is run in R: scripts/r-code-cases.mjs writes their code to oracle/_r-code-cases.R,
// oracle/r-code.R runs it, and test/rCode.test.ts compares the values with those of rStats.js. Every option that
// rCode writes has at least one case (checked there).
//
// Written for rStats.js.

import { createHash } from "node:crypto";
import { rCode, ref } from "../../src/entries/r-code.js";
import { rName, rString, rVector } from "../../src/rcode/text.js";
import { emmCases } from "./rCodeEmmCases.js";
import { mixedCases } from "./rCodeMixedCases.js";

export type Columns = Record<string, (number | string | boolean | null)[]>;

/** The effect sizes of contingency tables (src/rcode/tables.ts) */
export type TableFunction =
  | "binomCI" | "binomDiffCI" | "binomRatioCI" | "oddsRatio" | "diagnosticTests" | "goodmanKruskalGamma" | "kappa2" | "kappamFleiss" | "polychor" | "esH" | "esW2";

/** The meta-analyses (src/rcode/metafor.ts, meta.ts) */
export type MetaFunction =
  | "escalc" | "rma" | "confintRma" | "predictRma" | "regtest" | "ranktest" | "rmaMh" | "rmaPeto" | "metagen" | "metabin" | "metacont" | "metainc" | "metacor"
  | "metamean" | "metarate" | "metaprop" | "metainf" | "metacum" | "metabias" | "metareg" | "baujat";

/** The estimated marginal means (src/rcode/emmeans.ts; the cases in rCodeEmmCases.ts) */
export type EmmFunction =
  | "refGrid" | "emmeans" | "contrast" | "pairs" | "emmSummary" | "emmConfint" | "emmTest" | "emtrends" | "jointTests" | "regrid";

/** The mixed models (src/rcode/mixed.ts; the cases in rCodeMixedCases.ts) */
export type MixedFunction =
  | "lmer" | "glmer" | "lmerSummary" | "glmerSummary" | "lmerAnova" | "glmerAnova" | "lmerContest" | "lsMeans" | "ranova" | "lmerStep" | "lmerPredict"
  | "glmerPredict" | "confintLmer" | "confintGlmer";

export interface RCodeCase {
  id: string;
  /** The function of rStats.js */
  fn: "glm" | "glmSummary" | "glmAnova" | "glmPredict" | "glmResiduals" | "coefci" | TableFunction | MetaFunction | EmmFunction | MixedFunction;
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
  /** Other results the call takes, in order: the function and its arguments (their code by rCode, too) */
  made?: Record<string, [fn: MetaFunction | EmmFunction | MixedFunction, ...args: unknown[]]>;
  /** Fits whose own code is not of rCode, made before `made`: their code in R, and the call here */
  models?: Record<string, { r: string; js: readonly [fn: string, ...args: unknown[]] }>;
  /** How far the values agree, relative to each (default 1e-9) */
  tolerance?: number;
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

/** The meta-analyses: BCG-like trials, means, rates, correlations and generic effects */
function metaCases(): RCodeCase[] {
  const yi = [0.12, -0.35, 0.08, -0.51, -0.22, 0.31, -0.18, -0.44];
  const sei = [0.21, 0.18, 0.25, 0.3, 0.15, 0.27, 0.19, 0.22];
  const vi = sei.map((s) => s * s);
  const ni = [30, 41, 28, 55, 80, 33, 47, 62];
  const dose = [1, 3, 2, 5, 4, 6, 8, 7];
  const site = ["b", "a", "b", "c", "a", "c", "b", "a"];
  const slab = ["A 2001", "B", "C", "D", "E", "F", "G", "H"];
  const studies: Columns = { yi, sei, vi, ni, dose, site };
  // the second table has a cell of zero, the last no events at all
  const a = [4, 0, 3, 62, 33, 17, 0], n1 = [123, 60, 231, 1300, 509, 171, 40], c = [11, 5, 11, 95, 47, 29, 0], n2 = [139, 58, 220, 1280, 520, 166, 42];
  const b = n1.map((n, i) => n - a[i]!), d = n2.map((n, i) => n - c[i]!);
  const tables = { ai: a, bi: b, ci: c, di: d };
  const events = [a.slice(0, 6), n1.slice(0, 6), c.slice(0, 6), n2.slice(0, 6)];
  const rates = { x1i: [9, 12, 30, 5, 41], t1i: [1200, 900, 2500, 700, 3100], x2i: [15, 10, 44, 9, 52], t2i: [1150, 950, 2450, 720, 3000] };
  const rate = Object.values(rates);
  // mean differences in the tens to hundreds: tau^2 is large
  const means = [[30, 41, 28, 55, 80], [142, 188, 151, 97, 205], [22, 31, 19, 25, 40], [32, 40, 30, 50, 82], [131, 160, 155, 91, 170], [21, 29, 24, 22, 37]];
  const cor = [0.31, 0.12, 0.45, 0.05, 0.28, 0.52];
  const it = (id: string, fn: MetaFunction, ...args: unknown[]): RCodeCase => ({ id, fn, args });
  const given = (id: string, fn: MetaFunction, args: unknown[], codeArgs: unknown[]): RCodeCase => ({ id, fn, args, codeArgs, frames: { data: studies } });
  const after = (id: string, fit: [MetaFunction, ...unknown[]], fn: MetaFunction, ...rest: unknown[]): RCodeCase => ({ id, fn, args: [ref("fit"), ...rest], made: { fit } });
  const plain: [MetaFunction, ...unknown[]] = ["rma", yi, vi];
  const generic: [MetaFunction, ...unknown[]] = ["metagen", yi, sei];
  const binary: [MetaFunction, ...unknown[]] = ["metabin", ...events, { sm: "OR" }];
  const counts = { e1: events[0], n1: events[1], e2: events[2], n2: events[3] };
  return [
    ...["RR", "OR", "RD", "PETO"].map((m) => it(`escalc-${m}`, "escalc", m, tables)),
    it("escalc-sizes", "escalc", "OR", { ai: a, n1i: n1, ci: c, n2i: n2, add: 1, to: "all" }),
    it("escalc-drop00", "escalc", "RR", { ...tables, drop00: true }),
    ...["MD", "SMD"].map((m) => it(`escalc-${m}`, "escalc", m, { n1i: means[0], m1i: means[1], sd1i: means[2], n2i: means[3], m2i: means[4], sd2i: means[5] })),
    it("escalc-ZCOR", "escalc", "ZCOR", { ri: cor, ni: ni.slice(0, 6) }),
    ...["IRR", "IRD"].map((m) => it(`escalc-${m}`, "escalc", m, rates)),
    ...["PLO", "PLN", "PR"].map((m) => it(`escalc-${m}`, "escalc", m, { xi: a, ni: n1 })),
    it("escalc-mi", "escalc", "PLO", { xi: a, mi: b }),
    it("escalc-IRLN", "escalc", "IRLN", { xi: rates.x1i, ti: rates.t1i }),
    it("rma", "rma", yi, vi),
    given("rma-ref", "rma", [yi, vi], [ref("data$yi"), ref("data$vi")]),
    ...["EE", "FE", "DL", "HE", "HS", "HSk", "SJ", "ML", "EB", "PM", "PMM"].flatMap((method) => {
      // (an ML estimate above 0: at 0 R is a little off, D0806)
      const y = method === "ML" ? yi.map((v) => 2 * v) : yi;
      return [it(`rma-${method}`, "rma", y, vi, { method }), it(`rma-mods-${method}`, "rma", y, vi, { method, mods: dose })];
    }),
    it("rma-GENQ", "rma", yi, vi, { method: "GENQ", weights: ni }),
    given("rma-EB-ref", "rma", [yi, vi, { method: "EB" }], [ref("data$yi"), ref("data$vi"), { method: "EB" }]),
    it("rma-weights", "rma", yi, vi, { weights: ni }),
    it("rma-t", "rma", yi, vi, { test: "t", level: 90, intercept: true }),
    it("rma-knha", "rma", yi, vi, { test: "knha", mods: dose }),
    it("rma-matrix", "rma", yi, vi, { mods: dose.map((x, i) => [x, ni[i]]) }),
    it("rma-formula", "rma", yi, vi, { mods: "~ site + log(ni)", data: { site, ni } }),
    given("rma-formula-ref", "rma", [yi, vi, { mods: "~ dose * site", data: studies, method: "DL" }], [ref("data$yi"), ref("data$vi"), { mods: "~ dose * site", data: ref("data"), method: "DL" }]),
    it("rma-formula-one", "rma", yi, vi, { mods: "~ 1", data: studies }),
    it("rma-control", "rma", yi, vi, { control: { tau2Init: 0.2, threshold: 1e-12, maxiter: 500, stepadj: 0.5 } }),
    it("rma-control-PM", "rma", yi, vi, { method: "PM", control: { tol: 1e-12, tau2Max: 50 } }),
    { id: "rma-escalc", fn: "rma", args: [ref("es"), { method: "DL" }], made: { es: ["escalc", "OR", { ai: a.slice(0, 6), n1i: n1.slice(0, 6), ci: c.slice(0, 6), n2i: n2.slice(0, 6) }] } },
    { ...it("rma-escalc-values", "rma"), args: [{ yi, vi, measure: "MD", warnings: [] }] },
    after("confintRma", plain, "confintRma"),
    after("confintRma-QP", ["rma", yi, vi, { method: "DL", mods: dose }], "confintRma", { type: "QP", level: 90 }),
    after("confintRma-PL", plain, "confintRma", { type: "PL" }),
    after("confintRma-HT", plain, "confintRma", { type: "HT" }),
    after("confintRma-large", ["rma", yi.map((v) => v * 20), vi.map((v) => v * 400)], "confintRma"),
    after("predictRma", plain, "predictRma"),
    after("predictRma-riley", plain, "predictRma", { predtype: "riley", level: 90 }),
    after("predictRma-default", ["rma", yi, vi, { test: "knha" }], "predictRma", { predtype: "default" }),
    after("predictRma-values", ["rma", yi, vi, { mods: dose }], "predictRma", { newmods: [1, 5] }),
    after("predictRma-rows", ["rma", yi, vi, { mods: dose.map((x, i) => [x, ni[i]]) }], "predictRma", { newmods: [[1, 30], [2, 40]] }),
    ...["sei", "vi", "ni", "ninv", "sqrtni", "sqrtninv"].flatMap((predictor) => ["rma", "lm"].map((model) => it(`regtest-${model}-${predictor}`, "regtest", yi, vi, { model, predictor, ni }))),
    after("regtest-fit", ["rma", yi, vi, { method: "PM" }], "regtest", { level: 90, retFit: true }),
    after("regtest-fit-mods", ["rma", yi, vi, { mods: dose }], "regtest"),
    it("ranktest-vi", "ranktest", yi, { vi }),
    it("ranktest-sei", "ranktest", yi, { sei }),
    after("ranktest-fit", plain, "ranktest"),
    ...["OR", "RR", "RD"].map((measure) => it(`rmaMh-${measure}`, "rmaMh", { measure, ...tables })),
    ...["IRR", "IRD"].map((measure) => it(`rmaMh-${measure}`, "rmaMh", { measure, ...rates })),
    it("rmaMh-sizes", "rmaMh", { ai: a, n1i: n1, ci: c, n2i: n2, correct: false, level: 90, slab: slab.slice(0, 7) }),
    it("rmaMh-add", "rmaMh", { ...tables, add: [1, 0.5], to: ["all", "only0"], drop00: [true, false] }),
    it("rmaPeto", "rmaPeto", tables),
    it("rmaPeto-options", "rmaPeto", { ai: a, n1i: n1, ci: c, n2i: n2, add: 1, to: "all", drop00: true, level: 90, slab: slab.slice(0, 7) }),
    ...["REML", "DL", "PM", "ML", "SJ", "HE", "EB", "HS"].map((methodTau) => it(`metagen-${methodTau}`, "metagen", yi, sei, { methodTau })),
    it("metagen-HK", "metagen", yi, sei, { methodRandomCi: "HK", sm: "MD", studlab: slab }),
    it("metagen-levels", "metagen", yi, sei, { methodTauCi: "J", level: 0.9, levelMa: 0.9, levelPredict: 0.8, levelHetstat: 0.9 }),
    given("metagen-ref", "metagen", [yi, sei], [ref("data$yi"), ref("data$sei")]),
    it("metagen-large", "metagen", yi.map((v) => v * 1000), sei.map((s) => s * 1000)),
    it("metagen-small", "metagen", yi.map((v) => v / 1000), sei.map((s) => s / 1000)),
    ...["RR", "OR", "RD"].flatMap((sm) => ["MH", "Inverse"].map((method) => it(`metabin-${sm}-${method}`, "metabin", ...events, { sm, method }))),
    it("metabin-Peto", "metabin", ...events, { sm: "OR", method: "Peto" }),
    it("metabin-incr", "metabin", ...events, { sm: "OR", incr: 1, methodIncr: "if0all" }),
    it("metabin-exact", "metabin", a, n1, c, n2, { allstudies: true, MHexact: true }),
    it("metabin-DL", "metabin", ...events, { methodTau: "DL", QCochrane: false }),
    ...["MD", "SMD", "ROM"].map((sm) => it(`metacont-${sm}`, "metacont", ...means, { sm })),
    ...["IRR", "IRD"].flatMap((sm) => ["MH", "Inverse"].map((method) => it(`metainc-${sm}-${method}`, "metainc", ...rate, { sm, method }))),
    it("metainc-incr", "metainc", [0, ...rates.x1i.slice(1)], ...rate.slice(1), { incr: 0.25 }),
    ...["ZCOR", "COR"].map((sm) => it(`metacor-${sm}`, "metacor", cor, ni.slice(0, 6), { sm })),
    it("metamean-MRAW", "metamean", ...means.slice(0, 3), { sm: "MRAW", nullEffect: 150 }),
    it("metamean-MLN", "metamean", ...means.slice(0, 3), { sm: "MLN" }),
    ...["IRLN", "IR", "IRS", "IRFT"].map((sm) => it(`metarate-${sm}`, "metarate", rates.x1i, rates.t1i, { sm, nullEffect: 0.01 })),
    it("metarate-incr", "metarate", [0, ...rates.x1i.slice(1)], rates.t1i, { incr: 0.25 }),
    ...["PLOGIT", "PFT", "PAS", "PRAW", "PLN"].map((sm) => it(`metaprop-${sm}`, "metaprop", events[0], events[1], { sm })),
    it("metaprop-incr", "metaprop", events[0], events[1], { incr: 0.25, nullEffect: 0.05 }),
    ...([
      ["metabin", ...events], ["metacont", ...means], ["metainc", ...rate], ["metacor", cor, ni.slice(0, 6)], ["metamean", ...means.slice(0, 3)],
      ["metarate", rates.x1i, rates.t1i], ["metaprop", events[0], events[1]],
    ] as [MetaFunction, ...number[][]][]).map(([fn, ...columns]) =>
      it(`${fn}-options`, fn, ...columns, {
        studlab: slab.slice(0, columns[0]!.length), methodTau: "PM", methodRandomCi: "HK", methodTauCi: "QP", level: 0.9, levelMa: 0.9, levelPredict: 0.8, levelHetstat: 0.9,
      })),
    ...(["metainf", "metacum"] as const).flatMap((fn) => [
      after(fn, generic, fn),
      after(`${fn}-common`, binary, fn, { pooled: "common" }),
      after(`${fn}-random`, generic, fn, { pooled: "random" }),
    ]),
    after("metabias", generic, "metabias"),
    ...["Egger", "Begg", "Thompson"].map((method) => after(`metabias-${method}`, generic, "metabias", { method })),
    ...["Harbord", "Peters"].map((method) => after(`metabias-${method}`, binary, "metabias", { method, counts })),
    after("metareg", generic, "metareg", dose),
    after("metareg-rows", ["metagen", yi, sei, { methodTau: "DL" }], "metareg", dose.map((x, i) => [x, ni[i]])),
    after("baujat", generic, "baujat"),
  ];
}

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
  ...metaCases(),
  ...emmCases(),
  ...mixedCases(),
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
  for (const { id, fn, args, codeArgs, frames = {}, matrices = {}, fits = {}, models = {}, made: results = {} } of R_CODE_CASES) {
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
    fitted.push(...Object.entries(models).map(([name, { r }]) => `${name} <- ${r}`));
    for (const [name, [of, ...given]] of Object.entries(results)) {
      const result = code(of, given);
      fitted.push(...result.setup, `${name} <- ${result.call}`);
    }
    lines.push(`cases[[${rString(id)}]] <- function() {`, ...[...made, ...fitted, ...setup, call].map((line) => `  ${line}`), "}");
  }
  const text = `${lines.join("\n")}\n`;
  return `${text}cases_md5 <- ${rString(createHash("md5").update(text).digest("hex"))}\n`;
}
