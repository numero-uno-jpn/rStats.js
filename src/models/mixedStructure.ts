// The structure of a linear mixed model (lme4's lmer): the formula with its random-effects terms `(lhs | group)` and
// `(lhs || group)`, the model frame, the fixed-effects model matrix X, the random-effects model matrix Z, the layout
// of the relative covariance factor Λ_θ, the initial θ and its lower bounds. Nothing is fitted here.
//
// Written for rStats.js (no ported code) from oracle/lmer-behaviour.md (stage 1a) and the notation of D. Bates,
// M. Mächler, B. Bolker, S. Walker (2015), "Fitting Linear Mixed-Effects Models Using lme4", Journal of Statistical
// Software 67(1). The fixed-effects part is the formula without the random-effects terms, coded as lm codes it
// (src/models/modelMatrix.ts; the order of its own variables names the interaction columns: `y ~ (z | g) + x * z` has
// `x:z`), on the model frame of the whole formula; each random-effects term's left-hand side is a model matrix with
// treatment contrasts (a term without columns is an error); its grouping expression is expanded as a right-hand side
// into grouping factors (`a/b` gives `b:a` and `a`); `||` splits a term into one term per column group. The terms are
// then ordered by their number of levels (decreasing, when not already non-increasing; ties reversed). Z is
// level-major within each term, and Λ_θ is block diagonal with one lower-triangular block per level of each term,
// whose parameters are its lower triangle in column-major order. Aliased columns of X (pivoted QR of lm, tolerance
// 1e-7) are dropped with a message; predictors on very different scales give a warning.
//
// The structure of a generalised linear mixed model (lme4's glmer, oracle/glmer-behaviour.md, "The structure and its
// checks") is the same with three differences in the checks: no row left is "Invalid grouping factor specification"
// with the first grouping factor's name, a grouping factor may have as many levels as there are rows, and a term may
// have as many random effects as there are rows. Its response may be of any type (or `cbind(a, b)`); the family
// reads it (src/models/glmerStructure.ts).

import { formatR } from "../htest/core/simulate.js";
import { qr } from "../linalg/qr.js";
import { deparseFormula, expandRhs, formulaCalls, parseFormula, splitBarTerms, termsOf, type FormulaNode, type ParsedFormula } from "./formula.js";
import { presentLevels, type DataFrame, type FrameVariable } from "./modelFrame.js";
import { design, type Design, type DesignContrast, type ModelMatrixOptions } from "./modelMatrix.js";
import type { LevelsOption } from "../internal/levels.js";
import { DEFAULT_CHECKS, type StructureChecks } from "./mixedControl.js";

/** A random-effects term of a mixed model, after the expansion of its grouping expression and of `||`. */
export interface RandomEffectsTerm {
  /** The term as R deparses it, such as `"1 | g"`, `"0 + x | b:a"`. */
  label: string;
  /** Index of the term's grouping factor in `groups`. */
  group: number;
  /** Names of the columns of the term's left-hand side model matrix, such as `"(Intercept)"`, `"x"`, `"flo"`. */
  columns: string[];
  /** The left-hand side model matrix (array of rows, the rows kept). */
  matrix: number[][];
  /** Number of levels of the grouping factor. */
  nLevels: number;
  /** First column of the term in Z (0-based). */
  zOffset: number;
  /** First parameter of the term in θ (0-based). */
  thetaOffset: number;
}

/** A grouping factor of a mixed model. */
export interface GroupingFactor {
  /** Its name: the variables joined by `:`, such as `"g"`, `"b:a"`. */
  name: string;
  /** The levels present in the rows kept, in level order. */
  levels: string[];
  /** The level index (0-based) of each row kept. */
  codes: number[];
}

/** A sparse column: the rows (0-based, increasing) of its nonzero entries and their values. */
export interface SparseColumn {
  rows: number[];
  values: number[];
}

/** An entry of Λ_θ (0-based row and column), which holds θ[theta]. */
export interface CovarianceFactorEntry {
  row: number;
  col: number;
  theta: number;
}

/** The structure of a linear mixed model (nothing fitted). */
export interface MixedModelStructure {
  /** 0-based indices of the rows of the data kept (rows with a missing value in a variable of the formula dropped). */
  rows: number[];
  /** The sum of the formula's offset() terms (rows kept), if it has any. */
  formulaOffset?: number[];
  /** The response (rows kept). */
  y: number[];
  /**
   * The number of observations of the likelihood, when it is not the number of rows: a weighted lmer's rows of weight
   * 0 are rows of zeros in its whitened structure, kept in its outputs but not counted (src/models/lmer.ts).
   */
  nObs?: number;
  /** Names of the columns of X (aliased columns dropped). */
  xColNames: string[];
  /** The fixed-effects model matrix X (array of rows). */
  x: number[][];
  /** The term of each column of X (0 for the intercept, k for the k-th of `xTermLabels`), aliased columns dropped. */
  xAssign: number[];
  /** The labels of the terms of the fixed-effects part, in the formula's order (`"x"`, `"f"`, `"x:f"`). */
  xTermLabels: string[];
  /** The random-effects terms, in their final order. */
  terms: RandomEffectsTerm[];
  /** The distinct grouping factors, in order of first use by the terms. */
  groups: GroupingFactor[];
  /** Number of columns of Z. */
  q: number;
  /** Z (n × q) by columns, nonzero entries only. */
  z: SparseColumn[];
  /** The label of the level of each column of Z. */
  zColLevels: string[];
  /** The initial θ: 1 for the diagonal elements of the blocks, 0 for the others. */
  theta: number[];
  /** Lower bounds of θ: 0 for the diagonal elements, -Infinity for the others. */
  lower: number[];
  /** The entries of Λ_θ (lower triangular, q × q), by column then row. */
  lambda: CovarianceFactorEntry[];
  /** R's messages (rank deficiency of X). */
  messages: string[];
  /** R's warnings (predictors on very different scales). */
  warnings: string[];
  /**
   * The response variables of the model frame (rows kept), for a generalised model only: one, or the two columns of
   * `cbind(a, b)`. `y` is then the first one's values if it is numeric, zeros otherwise.
   */
  response?: FrameVariable[];
}

/**
 * The place of each column of a fit's X (aliased columns dropped) in the full design of its fixed part: by term and name,
 * as a level of a factor and a variable can give two columns of one name (a level "2" of G beside a variable G2)
 */
export function keptColumns(s: MixedModelStructure, design: { colNames: readonly string[]; assign: readonly number[] }): number[] {
  return s.xColNames.map((name, j) => design.colNames.findIndex((nm, c) => nm === name && design.assign[c] === s.xAssign[j]));
}

/** Options of {@link mixedModelStructure}: those of the fixed-effects model matrix (contr.poly accepted too). */
export type MixedModelStructureOptions = Omit<ModelMatrixOptions, "contrasts"> & {
  contrasts?: Record<string, DesignContrast>;
  /**
   * The model frame's weights: NaN marks a row to drop after the formula's calls are evaluated (a missing weight), 0 a
   * row that the rank of X does not count
   */
  dropMask?: readonly number[];
  /** The other arguments that drop a row where NaN (offset, mustart, etastart; the model frame's option missingIn) */
  missingIn?: Readonly<Record<string, readonly number[]>>;
  /** The checks of lme4's control (src/models/mixedControl.ts; default lme4's defaults) */
  checks?: StructureChecks;
};

/** The grouping factors of a grouping expression: the variables of each, in the order of the name */
function groupingFactorsOf(group: FormulaNode): string[][] {
  const vars: string[] = [];
  const collect = (n: FormulaNode): void => {
    if (n.type === "var") {
      if (!vars.includes(n.name)) vars.push(n.name);
    } else if (n.type === "binary") {
      collect(n.left);
      if (n.op !== "^") collect(n.right);
    } else if (n.type === "unary" || n.type === "paren" || n.type === "Error") collect(n.arg);
  };
  collect(group);
  const { terms } = expandRhs(group, (name) => vars.indexOf(name), []);
  if (terms.length === 0) throw new SyntaxError(`invalid formula: no grouping factor in '${deparseFormula(group)}'`);
  // sorted by degree (stably); the variables of a term in order of first appearance in the expression
  let factors = terms
    .map((t, i) => [t, i] as const)
    .sort((a, b) => a[0].length - b[0].length || a[1] - b[1])
    .map(([t]) => t.map((v) => vars[v]!));
  let nested = false;
  const findSlash = (n: FormulaNode): void => {
    if (n.type === "binary") {
      if (n.op === "/") nested = true;
      findSlash(n.left);
      findSlash(n.right);
    } else if (n.type === "unary" || n.type === "paren" || n.type === "Error") findSlash(n.arg);
  };
  findSlash(group);
  if (nested) factors = factors.map((f) => [...f].reverse()).reverse();
  return factors;
}

/**
 * A variable of the model frame as a grouping factor of the values present: numbers become levels sorted numerically,
 * labelled as R's as.character; a boolean (whose frame variable keeps both levels) has only the values present
 */
function asFactor(v: FrameVariable): { levels: string[]; codes: number[] } {
  if (v.kind === "factor") return presentLevels(v);
  if (v.kind === "matrix") throw new TypeError("a variable of several columns (poly(), ns(), bs()) cannot be used here");
  const distinct = [...new Set(v.values)].sort((a, b) => a - b);
  const levels: string[] = [];
  const index = new Map<string, number>();
  for (const d of distinct) {
    const label = formatR(d);
    if (!index.has(label)) {
      index.set(label, levels.length);
      levels.push(label);
    }
  }
  return { levels, codes: v.values.map((x) => index.get(formatR(x))!) };
}

/** The fixed-effects part of a mixed model's formula on its data (see {@link fixedPartDesign}) */
export interface FixedPartDesign {
  /** The parsed formula */
  parsed: ParsedFormula;
  /** Its random-effects terms as written */
  bars: Extract<FormulaNode, { type: "bar" }>[];
  /** The model matrix of the fixed-effects part, on the model frame of every variable of the formula */
  fixedDesign: Design;
  /** The variables of that model frame, in its order (those of the fixed part first) */
  variables: string[];
  /** The options of the model frame of every model matrix of the structure */
  frameOptions: { levels?: LevelsOption; dropUnusedLevels: true; weights?: readonly number[]; missingIn?: Readonly<Record<string, readonly number[]>> };
  /** The option of a generalised model's response (any type) */
  responseOptions: { anyResponse?: true };
}

/**
 * The fixed-effects part of a mixed model (internal, also for prediction): the formula without the random-effects
 * terms, `response ~ fixed part`, as lm codes it (the order of its variables names the interaction columns); its model
 * frame has the variables of the whole formula too, so that every model matrix of the structure uses the same rows.
 */
export function fixedPartDesign(formula: string, data: DataFrame, options: MixedModelStructureOptions = {}, generalised = false): FixedPartDesign {
  const parsed = parseFormula(formula, false, true, generalised);
  if (parsed.response === undefined) throw new TypeError("the formula has no response");
  const { fixed, bars } = splitBarTerms(parsed.rhs);
  if (typeof data !== "object" || data === null) throw new TypeError("data must be an object of columns");
  const frameOptions = {
    ...(options.levels === undefined ? {} : { levels: options.levels }),
    dropUnusedLevels: true as const,
    // (weights only mark the rows to drop, NaN, after the calls of the formula are evaluated on every row, as R's
    // model frame: the rows of lmer and glmer with a missing weight; 1.44.3)
    ...(options.dropMask === undefined ? {} : { weights: options.dropMask }),
    ...(options.missingIn === undefined ? {} : { missingIn: options.missingIn }),
  };
  // (if nothing is left of the right-hand side, the fixed part is `1`)
  const fixedRhs: FormulaNode = fixed ?? { type: "num", value: 1, text: "1" };
  const fixedFormula = { ...parsed, rhs: fixedRhs };
  // the variables of the whole formula (in the model frame, those of the fixed part come first, in its order)
  const allVariables = termsOf(parsed, Object.keys(data), fixedRhs).variables;
  // (a contrast is for a variable of the fixed-effects part: a grouping variable alone counts as absent)
  const contrastOptions = options.contrasts === undefined ? {} : { contrasts: options.contrasts };
  // (a generalised model's response may be of any type: the family reads it)
  const responseOptions = generalised ? { anyResponse: true as const } : {};
  // (the calls of the random-effects terms and grouping factors, (I(x^2) | g) or (1 | factor(g)), are evaluated too:
  // without them their columns were "not found" unless the fixed part had the same call)
  const extraCalls = bars.flatMap((bar) => [bar.lhs, bar.group]).reduce<FormulaNode | undefined>((l, r) => (l === undefined ? r : { type: "binary", op: "+", left: l, right: r }), undefined);
  const fixedDesign = design(fixedFormula, data, { ...frameOptions, ...contrastOptions, ...responseOptions, extraVariables: allVariables, ...(extraCalls === undefined ? {} : { extraCallsRhs: extraCalls }) }, fixedRhs);
  const variables = [...fixedDesign.terms.variables, ...allVariables.filter((v) => !fixedDesign.terms.variables.includes(v))];
  return { parsed, bars, fixedDesign, variables, frameOptions, responseOptions };
}

const ONE: FormulaNode = { type: "num", value: 1, text: "1" };

/** A random-effects term after the expansion of `||` and of its grouping expression (internal, also for prediction) */
export interface ExpandedRandomTerm {
  /** The left-hand side */
  lhs: FormulaNode;
  /** The index of its bar term in the formula */
  bar: number;
  /** The variables of the grouping factor, in the order of its name */
  groupVariables: string[];
}

/**
 * The random-effects terms `bars` of a formula expanded (internal): `(lhs || group)` split into one term per term of
 * lhs, then each term by the grouping factors of its expression; `noColumns` is the first bar term (in the formula's
 * order) that `||` leaves without columns.
 */
export function expandRandomTerms(
  parsed: ParsedFormula,
  columns: readonly string[],
  bars: readonly Extract<FormulaNode, { type: "bar" }>[],
): { expanded: ExpandedRandomTerm[]; noColumns: number | undefined } {
  const expanded: ExpandedRandomTerm[] = [];
  let noColumns: number | undefined;
  // (a call, log(x), stays a call: predictions evaluate it on their data)
  const calls = formulaCalls({ response: undefined, rhs: ONE }, ...bars.map((bar) => bar.lhs));
  const variable = (name: string): FormulaNode => ({ type: "var", name, ...(calls.has(name) ? { expr: calls.get(name)! } : {}) });
  bars.forEach((bar, barIndex) => {
    let lhsList: FormulaNode[] = [bar.lhs];
    if (bar.double) {
      const lhsTerms = termsOf(parsed, columns, bar.lhs);
      lhsList = lhsTerms.intercept ? [{ type: "num", value: 1, text: "1" }] : [];
      for (const t of lhsTerms.terms) {
        const term = t.map((v) => variable(lhsTerms.variables[v]!)).reduce((l, r) => ({ type: "binary", op: ":", left: l, right: r }));
        lhsList.push({ type: "binary", op: "+", left: { type: "num", value: 0, text: "0" }, right: term });
      }
      if (lhsList.length === 0) noColumns ??= barIndex;
    }
    const factors = groupingFactorsOf(bar.group);
    for (const lhs of lhsList) for (const groupVariables of factors) expanded.push({ lhs, groupVariables, bar: barIndex });
  });
  return { expanded, noColumns };
}

/** Z (level-major within each term), and Λ_θ, θ and its bounds, of the terms */
function randomParts(terms: readonly RandomEffectsTerm[], groups: readonly GroupingFactor[]): Pick<MixedModelStructure, "z" | "zColLevels" | "theta" | "lower" | "lambda"> {
  const z: SparseColumn[] = [];
  const zColLevels: string[] = [];
  const theta: number[] = [];
  const lower: number[] = [];
  const lambda: CovarianceFactorEntry[] = [];
  for (const t of terms) {
    const { levels, codes } = groups[t.group]!;
    const nc = t.columns.length;
    // the rows are visited once, in order, each appended to the columns of its level
    const columns: SparseColumn[] = Array.from({ length: levels.length * nc }, () => ({ rows: [], values: [] }));
    for (let i = 0; i < t.matrix.length; i++) {
      const row = t.matrix[i]!;
      const base = codes[i]! * nc;
      for (let j = 0; j < nc; j++) {
        const v = row[j]!;
        if (v === 0) continue;
        const col = columns[base + j]!;
        col.rows.push(i);
        col.values.push(v);
      }
    }
    for (let l = 0; l < levels.length; l++) {
      for (let j = 0; j < nc; j++) {
        z.push(columns[l * nc + j]!);
        zColLevels.push(levels[l]!);
      }
    }
    // the lower triangle of the term's block in column-major order: its index in θ
    const triangle: number[][] = Array.from({ length: nc }, () => new Array<number>(nc).fill(-1));
    let k = t.thetaOffset;
    for (let j = 0; j < nc; j++) {
      for (let i = j; i < nc; i++) {
        triangle[i]![j] = k++;
        theta.push(i === j ? 1 : 0);
        lower.push(i === j ? 0 : -Infinity);
      }
    }
    for (let l = 0; l < t.nLevels; l++) {
      const base = t.zOffset + l * nc;
      for (let j = 0; j < nc; j++) for (let i = j; i < nc; i++) lambda.push({ row: base + i, col: base + j, theta: triangle[i]![j]! });
    }
  }
  return { z, zColLevels, theta, lower, lambda };
}

/** The structure without the column `column` of the random-effects term `term`, or without the term where it has no other */
export function withoutEffect<S extends MixedModelStructure>(s: S, term: number, column: number): S {
  let [zOffset, thetaOffset] = [0, 0];
  const terms = s.terms.flatMap((given, k): RandomEffectsTerm[] => {
    const keep = given.columns.map((_, j) => j).filter((j) => k !== term || j !== column);
    const nc = keep.length;
    if (nc === 0) return [];
    const t = { ...given, columns: keep.map((j) => given.columns[j]!), matrix: given.matrix.map((row) => keep.map((j) => row[j]!)), zOffset, thetaOffset };
    zOffset += given.nLevels * nc;
    thetaOffset += (nc * (nc + 1)) / 2;
    return [t];
  });
  return { ...s, terms, ...randomParts(terms, s.groups), q: zOffset };
}

/**
 * The structure of a linear mixed model `response ~ fixed part + (lhs | group) + ...`: the model frame, X, Z, the
 * layout of Λ_θ, the initial θ and its lower bounds, with lme4's checks, errors, messages and warnings
 * (oracle/lmer-behaviour.md, stage 1a). Internal: not exported from the package.
 *
 * @param formula A formula such as `"y ~ x + (x | g)"`, `"y ~ (1 | a/b)"` or `"y ~ (x || g)"`.
 * @param data The data frame: an object of columns.
 * @param options The contrasts (fixed-effects part only) and the level order of factors.
 * @param generalised The structure of a generalised model (glmer): its checks, a response of any type or `cbind(a, b)`.
 */
export function mixedModelStructure(
  formula: string,
  data: DataFrame,
  options: MixedModelStructureOptions = {},
  generalised = false,
): MixedModelStructure {
  const { parsed, bars, fixedDesign, variables, frameOptions, responseOptions } = fixedPartDesign(formula, data, options, generalised);
  const { frame } = fixedDesign;
  const n = frame.rows.length;
  // (glmer: no row left is an error about the first grouping factor, below)
  if (n === 0 && !generalised) throw new RangeError("0 (non-NA) cases");
  // (the model frame's errors, above, come before this check)
  if (bars.length === 0) throw new Error("No random effects terms specified in formula");

  const { expanded, noColumns: noColumnsOfBars } = expandRandomTerms(parsed, Object.keys(data), bars);
  /** The first bar term (in the formula's order) without columns */
  let noColumns = noColumnsOfBars;

  // glmer without a row left: lme4 fails on the first grouping factor in the order of the terms after expansion and
  // before their reordering
  if (n === 0) throw new RangeError(`Invalid grouping factor specification, ${expanded[0]?.groupVariables.join(":") ?? ""}`);

  // the grouping factors (levels present, ordered by the levels of the first variable, then the second, ...)
  const factorCache = new Map<string, { levels: string[]; codes: number[] }>();
  const factorOf = (vs: readonly string[]): { levels: string[]; codes: number[] } => {
    const name = vs.join(":");
    const cached = factorCache.get(name);
    if (cached !== undefined) return cached;
    const parts = vs.map((v) => asFactor(frame.variables[variables.indexOf(v)]!));
    let result: { levels: string[]; codes: number[] };
    if (parts.length === 1) result = parts[0]!;
    else {
      const keys = new Map<string, number[]>();
      for (let i = 0; i < n; i++) {
        const tuple = parts.map((p) => p.codes[i]!);
        keys.set(tuple.join(","), tuple);
      }
      const combos = [...keys.values()].sort((a, b) => {
        for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k]! - b[k]!;
        return 0;
      });
      const index = new Map(combos.map((t, i) => [t.join(","), i]));
      result = {
        levels: combos.map((t) => t.map((c, k) => parts[k]!.levels[c]!).join(":")),
        codes: Array.from({ length: n }, (_, i) => index.get(parts.map((p) => p.codes[i]!).join(","))!),
      };
    }
    factorCache.set(name, result);
    return result;
  };
  const withFactors = expanded.map((t) => ({ ...t, name: t.groupVariables.join(":"), factor: factorOf(t.groupVariables) }));

  // order of the terms: kept if the numbers of levels never increase; otherwise sorted ascending (ties in order) and
  // reversed
  let ordered = withFactors;
  if (withFactors.some((t, k) => k > 0 && t.factor.levels.length > withFactors[k - 1]!.factor.levels.length)) {
    ordered = withFactors
      .map((t, i) => [t, i] as const)
      .sort((a, b) => a[0].factor.levels.length - b[0].factor.levels.length || a[1] - b[1])
      .map(([t]) => t)
      .reverse();
  }

  // the distinct grouping factors in order of first use
  const groups: GroupingFactor[] = [];
  const terms: RandomEffectsTerm[] = [];
  let zOffset = 0;
  let thetaOffset = 0;
  for (const t of ordered) {
    let g = groups.findIndex((x) => x.name === t.name);
    if (g < 0) {
      g = groups.length;
      groups.push({ name: t.name, levels: t.factor.levels, codes: t.factor.codes });
    }
    // the left-hand side: treatment contrasts whatever the options say
    const lhsDesign = design(parsed, data, { ...frameOptions, ...responseOptions }, t.lhs);
    const nc = lhsDesign.colNames.length;
    if (nc === 0 && (noColumns === undefined || t.bar < noColumns)) noColumns = t.bar;
    const nLevels = t.factor.levels.length;
    terms.push({
      label: `${deparseFormula(t.lhs)} | ${t.name}`,
      group: g,
      columns: lhsDesign.colNames,
      matrix: lhsDesign.x,
      nLevels,
      zOffset,
      thetaOffset,
    });
    zOffset += nLevels * nc;
    thetaOffset += (nc * (nc + 1)) / 2;
  }

  // checks: a term without columns (its bar term as written), then the grouping factors and the numbers of effects
  if (noColumns !== undefined) {
    const bar = bars[noColumns]!;
    throw new Error(`lmer: the random-effects term '${deparseFormula(bar.lhs)} ${bar.double ? "||" : "|"} ${deparseFormula(bar.group)}' has no columns`);
  }
  // (lme4's checking options, src/models/mixedControl.ts: "stop" an error, "warning" a warning, "ignore" nothing)
  const checks = options.checks ?? DEFAULT_CHECKS;
  const checkWarnings: string[] = [];
  const check = (action: string, message: string): void => {
    if (action === "stop" || action === "stopSmall") throw new RangeError(message);
    if (action === "warning" || action === "warningSmall") checkWarnings.push(message);
    // ("message" of check.nobs.vs.nlev: lme4 2.0.6 gives no message, experiments/w148/b3/09-control-checks.txt)
  };
  if (groups.some((g) => g.levels.length < 2)) check(checks.nlevGtr1, "grouping factors must have > 1 sampled level");
  // (glmer: a grouping factor may have as many levels as there are rows, and a term as many random effects: there is
  // no residual variance to identify)
  const tooMany = generalised ? [] : groups.filter((g) => g.levels.length >= n).map((g) => g.name);
  if (tooMany.length > 0) {
    check(checks.nobsVsNlev, `number of levels of each grouping factor must be < number of observations (problems: ${tooMany.join(", ")})`);
  }
  for (const t of terms) {
    const effects = t.nLevels * t.columns.length;
    if (generalised && n < effects) {
      check(checks.nobsVsNRE,
        `number of observations (=${n}) < number of random effects (=${effects}) for term (${t.label}); ` +
          "the random-effects parameters are probably unidentifiable",
      );
    }
    if (!generalised && n <= effects) {
      check(checks.nobsVsNRE,
        `number of observations (=${n}) <= number of random effects (=${effects}) for term (${t.label}); ` +
          "the random-effects parameters and the residual variance (or scale parameter) are probably unidentifiable",
      );
    }
  }
  if (groups.some((g) => g.levels.length < 5)) check(checks.nlevGtreq5, "grouping factors with < 5 sampled levels may give unreliable estimates");

  // a column of a random-effects term not finite (#298: an infinite x in (x | g) reached the factorisation; R stops
  // with "objective in x0 returns NA")
  for (const t of terms) {
    if (t.matrix.some((row) => row.some((v) => !Number.isFinite(v)))) throw new RangeError(`NA/NaN/Inf in the random-effects term (${t.label})`);
  }

  const { z, zColLevels, theta, lower, lambda } = randomParts(terms, groups);

  // check.nobs.vs.rankZ (lme4's control; default "ignore"): rank(Z) by a pivoted QR of Z dense, the Small forms only
  // when Z has fewer than 1e6 elements (as lme4's help says); n must exceed it (lmer; glmer: at least it)
  const rankZAction = checks.nobsVsRankZ;
  if (rankZAction !== "ignore" && !(rankZAction.endsWith("Small") && n * z.length >= 1e6)) {
    const dense = Array.from({ length: n }, () => new Array<number>(z.length).fill(0));
    z.forEach((col, j) => col.rows.forEach((i, k) => (dense[i]![j] = col.values[k]!)));
    const rankZ = z.length === 0 ? 0 : qr(dense).rank;
    if (generalised ? n < rankZ : n <= rankZ) {
      check(rankZAction, `number of observations (=${n}) ${generalised ? "<" : "<="} rank(Z) (=${rankZ}); the random-effects parameters${generalised ? " are probably unidentifiable" : " and the residual variance (or scale parameter) are probably unidentifiable"}`);
    }
  }

  // aliased columns of X dropped (check.rankX: with a message, a warning, silently; "stop.deficient" an error and
  // "ignore" no columns dropped, lme4's)
  const messages: string[] = [];
  let x = fixedDesign.x;
  let xColNames = fixedDesign.colNames;
  let xAssign = fixedDesign.assign;
  if (xColNames.length > 0 && checks.rankX !== "ignore") {
    // (by the rows of positive weight, those of the fit: a level that occurs only in rows of weight 0 has a column of
    // zeros there, and the fit failed)
    const weights = options.dropMask === undefined ? undefined : frame.rows.map((i) => options.dropMask![i]!);
    const decomposition = qr(weights?.some((w) => w === 0) ? x.filter((_, i) => weights[i]! !== 0) : x);
    const aliased = new Set(decomposition.pivot.slice(decomposition.rank));
    if (aliased.size > 0) {
      if (checks.rankX === "stop.deficient") {
        throw new RangeError(`the fixed-effects model matrix is column rank deficient (rank(X) = ${decomposition.rank} < ${xColNames.length} = p);\nthe fixed effects will be jointly unidentifiable`);
      }
      const keep = xColNames.map((_, j) => j).filter((j) => !aliased.has(j));
      x = x.map((row) => keep.map((j) => row[j]!));
      xColNames = keep.map((j) => xColNames[j]!);
      xAssign = keep.map((j) => xAssign[j]!);
      const text = `fixed-effect model matrix is rank deficient so dropping ${aliased.size} ${aliased.size === 1 ? "column / coefficient" : "columns / coefficients"}`;
      if (checks.rankX === "message+drop.cols") messages.push(text);
      else if (checks.rankX === "warn+drop.cols") checkWarnings.push(text);
    }
  }

  // predictors on very different scales: the standard deviations of the columns that are not all 0 or 1
  const warnings = [...fixedDesign.warnings, ...checkWarnings];
  const sds: number[] = [];
  for (let j = 0; j < xColNames.length; j++) {
    const col = x.map((row) => row[j]!);
    if (col.every((v) => v === 0 || v === 1)) continue;
    const mean = col.reduce((s, v) => s + v, 0) / n;
    const sd = Math.sqrt(col.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1));
    sds.push(sd);
  }
  const limit = Math.log(1000);
  // (a constant column other than 0/1 has sd 0, so log(0) = -Infinity and the warning is given: lme4's check includes
  // such columns too, so this is intended)
  const badScale = sds.some((a, i) => Math.abs(Math.log(a)) > limit || sds.some((b, k) => k !== i && Math.abs(Math.log(a / b)) > limit));
  // (check.scaleX: lme4 rescales X with the "rescale" forms, which does not change the fit; "message+rescale" gives no
  // message in lme4 2.0.6, experiments/w148/b3/10-control-checks2.txt)
  if (badScale && checks.scaleX !== "ignore" && checks.scaleX !== "silent.rescale" && checks.scaleX !== "message+rescale") {
    const text = checks.scaleX === "warn+rescale"
      ? "Some predictor variables are on very different scales: auto-rescaled (results NOT adjusted)"
      : "Some predictor variables are on very different scales: consider rescaling. \nYou may also use (g)lmerControl(autoscale = TRUE) to improve numerical stability.";
    if (checks.scaleX === "stop") throw new RangeError(text);
    warnings.push(text);
  }

  const out: MixedModelStructure = {
    ...(fixedDesign.offset === undefined ? {} : { formulaOffset: fixedDesign.offset }),
    rows: frame.rows,
    y: fixedDesign.y ?? new Array<number>(n).fill(0),
    xColNames,
    x,
    xAssign: [...xAssign],
    xTermLabels: [...fixedDesign.terms.termLabels],
    terms,
    groups,
    q: z.length,
    z,
    zColLevels,
    theta,
    lower,
    lambda,
    messages,
    warnings,
  };
  if (generalised) {
    // the response variables: the response, and the second column of cbind(a, b) (the frame's second variable)
    const second = parsed.responseColumns !== undefined && parsed.responseColumns[1] !== parsed.responseColumns[0];
    out.response = second ? [frame.variables[0]!, frame.variables[1]!] : parsed.responseColumns !== undefined ? [frame.variables[0]!, frame.variables[0]!] : [frame.variables[0]!];
  }
  return out;
}
