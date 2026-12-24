// Formula forms of the hypothesis tests (R's formula methods of t.test, wilcox.test, kruskal.test, friedman.test,
// cor.test, ...): the data a formula selects from a data frame, which the tests then pass to their default forms.
//
// Written for rStats.js (no ported code) from oracle/formulatests-behaviour.md. Only the variables of the formula
// count: the rows where one of them is missing are dropped (src/models/modelFrame.ts), and a grouping variable becomes
// a factor of the remaining values, with sorted levels (numbers as numbers, strings by code point) and no unused
// level. The formula is parsed with src/models/formula.ts; `Pair(a, b)` on the left and `|` on the right, which that
// parser does not know, are split off the text first.

import { isName } from "../models/formulaExpr.js";
import { checkColumnLengths, formulaWords } from "../internal/frameLengths.js";
import { reportWarnings } from "../internal/warnings.js";
import { levelsKeyWarnings } from "../internal/levels.js";
import { formulaCalls, parseFormula, termsOf, type Terms } from "../models/formula.js";
import { modelFrame, presentLevels, type DataFrame, type FrameVariable, type ModelFrameOptions } from "../models/modelFrame.js";
import { evaluateCalls } from "../models/modelMatrix.js";
import { warn } from "../internal/warnings.js";
import type { LevelsOption } from "../internal/levels.js";
import { formatR } from "./core/simulate.js";

/** A grouping variable as a factor: its levels and the 0-based level of each row. */
interface GroupFactor {
  levels: string[];
  codes: number[];
}

/**
 * A variable of a model frame as a factor of the values present: numbers sorted as numbers and labelled as R prints
 * them, a boolean's levels FALSE and TRUE only if they occur
 */
function groupFactor(v: FrameVariable): GroupFactor {
  if (v.kind === "factor") return presentLevels(v);
  if (v.kind === "matrix") throw new TypeError("a variable of several columns (poly(), ns(), bs()) cannot be used here");
  const sorted = [...new Set(v.values)].sort((a, b) => a - b);
  const levels = [...new Set(sorted.map(formatR))];
  const position = new Map(levels.map((l, i) => [l, i]));
  return { levels, codes: v.values.map((x) => position.get(formatR(x))!) };
}

/** The values of a numeric variable of a model frame (a response or a variable of a correlation) */
function numericValues(v: FrameVariable, name: string): number[] {
  if (v.kind !== "numeric") throw new TypeError(`'${name}' must be a numeric column`);
  return v.values;
}

/** The terms of a formula without `Pair()` or `|`, and the names of the variables of its right-hand side */
function plainTerms(formula: string, data: DataFrame): { terms: Terms; rhsVariables: string[]; data: DataFrame; frame: ModelFrameOptions } {
  const parsed = parseFormula(formula);
  const terms = termsOf(parsed, Object.keys(data));
  // the calls of the formula (log(y) ~ g, y ~ factor(k)), evaluated on the data as columns
  const calls = formulaCalls(parsed);
  if (calls.size === 0) return { terms, rhsVariables: terms.variables.slice(terms.response === 0 ? 1 : 0), data, frame: {} };
  const ev = evaluateCalls(calls, data);
  if (Object.keys(ev.matrices).length > 0) throw new TypeError("a variable of several columns (poly(), ns(), bs()) cannot be used here");
  for (const w of ev.warnings) warn(w);
  return { terms, rhsVariables: terms.variables.slice(terms.response === 0 ? 1 : 0), data: ev.data, frame: { levels: ev.levels } };
}

/** The text on each side of the formula's `~` (the left side empty for a one-sided formula) */
function splitTilde(formula: string): { lhs: string; rhs: string } | undefined {
  if (typeof formula !== "string") throw new TypeError("the formula must be a string");
  const at = formula.indexOf("~");
  return at < 0 ? undefined : { lhs: formula.slice(0, at).trim(), rhs: formula.slice(at + 1) };
}

/**
 * The two arguments of `Pair(a, b)` on the left of a formula (names or expressions, split at the comma outside
 * parentheses), or null when the left side is not a call of Pair(). 1.44.3 (T5): expressions such as
 * `Pair(log(a), b)` as R takes them; the pattern took names only
 */
function pairArguments(lhs: string): [string, string] | null {
  const open = /^Pair\s*\(/.exec(lhs);
  if (open === null || !lhs.endsWith(")")) return null;
  const inner = lhs.slice(open[0].length, -1);
  let depth = 0;
  let comma = -1;
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") {
      // the ) of Pair( closed before the end: not one call of Pair()
      if (--depth < 0) return null;
    } else if (c === "," && depth === 0) {
      if (comma >= 0) return null;
      comma = i;
    }
  }
  if (depth !== 0 || comma < 0) return null;
  const a = inner.slice(0, comma).trim();
  const b = inner.slice(comma + 1).trim();
  return a === "" || b === "" ? null : [a, b];
}

/** The data of a two-sample test's formula: one sample (`y ~ 1`), a pair (`Pair(a, b) ~ 1`) or two groups (`y ~ g`) */
export type TwoSampleData =
  | { kind: "one"; x: number[] }
  | { kind: "paired"; x: number[]; y: number[] }
  | { kind: "two"; x: number[]; y: number[]; levels: [string, string] };

const MISSING_OR_INCORRECT = "'formula' missing or incorrect";

/** Whether a right-hand side is the intercept alone (`~ 1`) */
const interceptOnly = (terms: Terms, rhsVariables: readonly string[]): boolean =>
  rhsVariables.length === 0 && terms.terms.length === 0 && terms.intercept;

/**
 * The samples of a two-sample test's formula. `oneSample` allows `y ~ 1` and `Pair(a, b) ~ 1` (t.test and
 * wilcox.test).
 */
export function twoSampleData(formula: string, data: DataFrame, oneSample: boolean, levels?: LevelsOption): TwoSampleData {
  const sides = splitTilde(formula);
  const pair = sides === undefined ? null : pairArguments(sides.lhs);
  if (pair !== null) {
    const { terms, rhsVariables } = plainTerms(`~${sides!.rhs}`, data);
    if (!oneSample || !interceptOnly(terms, rhsVariables)) throw new TypeError(MISSING_OR_INCORRECT);
    // 1.44.3 (T5): an expression is evaluated on the data as a variable of the formula, inside I() so that its
    // operators are arithmetic (Pair(a - 1, b)); a name is the column itself, as before
    const [a, b] = pair.map((e) => (isName(e) ? e : `I(${e})`)) as [string, string];
    const { data: fd, frame: fo } = plainTerms(`~ ${a} + ${b}`, data);
    const label = (e: string): string => termsOf(parseFormula(`~ ${e}`), Object.keys(data)).variables[0]!;
    const [la, lb] = [label(a), label(b)];
    const frame = modelFrame(fd, la === lb ? [la] : [la, lb], fo);
    const vb = frame.variables[la === lb ? 0 : 1]!;
    return { kind: "paired", x: numericValues(frame.variables[0]!, pair[0]), y: numericValues(vb, pair[1]) };
  }
  const { terms, rhsVariables, data: fd, frame: fo } = plainTerms(formula, data);
  if (terms.response < 0) throw new TypeError(MISSING_OR_INCORRECT);
  const response = terms.variables[0]!;
  if (oneSample && interceptOnly(terms, rhsVariables)) {
    return { kind: "one", x: numericValues(modelFrame(fd, [response], fo).variables[0]!, response) };
  }
  if (rhsVariables.length !== 1 || terms.terms.length !== 1) throw new TypeError(MISSING_OR_INCORRECT);
  // (the levels given for the grouping column, 1.46.0: its first level is x; a value not among them is missing, as R's
  // factor(g, levels = ...))
  const given = levels === undefined ? fo.levels : { ...fo.levels, ...levels };
  const frame = modelFrame(fd, [response, rhsVariables[0]!], { ...fo, ...(given === undefined ? {} : { levels: given }), dropUnusedLevels: true });
  const values = numericValues(frame.variables[0]!, response);
  const group = groupFactor(frame.variables[1]!);
  if (group.levels.length !== 2) throw new Error("grouping factor must have exactly 2 levels");
  return {
    kind: "two",
    x: values.filter((_, i) => group.codes[i] === 0),
    y: values.filter((_, i) => group.codes[i] === 1),
    levels: [group.levels[0]!, group.levels[1]!],
  };
}

/**
 * A formula form's result with the warnings of the keys of `levels` that are no columns of the data (1.46.0, review
 * L3): appended to its warnings and passed to the handler (the inner call has passed its own).
 */
export function withLevelsKeyWarnings<T extends { warnings: string[] }>(source: string, result: T, levels: unknown, data: object): T {
  const extra = levelsKeyWarnings(levels, data).filter((w) => !result.warnings.includes(w));
  if (extra.length === 0) return result;
  reportWarnings(source, extra);
  return { ...result, warnings: [...result.warnings, ...extra] };
}

/** The two samples of a formula `y ~ g` whose group has two levels (var.test, ansari.test, mood.test, ks.test) */
export function twoGroupData(formula: string, data: DataFrame, levels?: LevelsOption): { x: number[]; y: number[] } {
  const d = twoSampleData(formula, data, false, levels);
  if (d.kind !== "two") throw new TypeError(MISSING_OR_INCORRECT);
  return d;
}

/**
 * The `levels` option of the two-sample tests with a formula `y ~ g`.
 *
 * @category Hypothesis tests
 */
export interface FormulaGroupLevelsOptions {
  /**
   * Formula form: the order of the grouping column's levels, `{ g: [<x level>, <y level>] }` keyed by the column's
   * name, as R's `y ~ factor(g, levels = ...)` (values matched by their text, so `1` and `"1"` are one value; the
   * empty string is missing): the first level is the sample x (the difference x - y). A value not listed is missing,
   * its row dropped, as in R. Not with the array form.
   */
  levels?: LevelsOption;
}

/**
 * The options of a test of the array form without `levels`, which applies to the formula form only (an error when
 * given with the array form)
 */
export function withoutLevels<O extends { levels?: LevelsOption }>(options: O, fn: string, formula: boolean): O {
  if (options.levels === undefined) return options;
  if (!formula) throw new RangeError(`${fn}: levels apply to the formula form (the grouping column of y ~ g)`);
  const { levels: _levels, ...rest } = options;
  return rest as O;
}

/** The response and group of a formula `y ~ g` with one variable on the right (kruskal.test, fligner.test, bartlett.test) */
export function kSampleData(formula: string, data: DataFrame): { values: number[]; group: GroupFactor } {
  const { terms, rhsVariables, data: fd, frame: fo } = plainTerms(formula, data);
  if (terms.response < 0) throw new TypeError(MISSING_OR_INCORRECT);
  if (rhsVariables.length !== 1) throw new TypeError("'formula' should be of the form response ~ group");
  const response = terms.variables[0]!;
  const frame = modelFrame(fd, [response, rhsVariables[0]!], { ...fo, dropUnusedLevels: true });
  return { values: numericValues(frame.variables[0]!, response), group: groupFactor(frame.variables[1]!) };
}

/** The samples of each level, in the order of the levels */
export function samplesByLevel(values: readonly number[], group: GroupFactor): number[][] {
  const out = group.levels.map((): number[] => []);
  values.forEach((v, i) => out[group.codes[i]!]!.push(v));
  return out;
}

/**
 * The response and groups of oneway.test's formula `y ~ A` or `y ~ A + B + ...`: with several factors the groups are
 * the combinations present in the data, numbered with the first factor varying fastest (R's interaction()).
 */
export function onewayData(formula: string, data: DataFrame): { values: number[]; groups: number[] } {
  const { terms, rhsVariables, data: fd, frame: fo } = plainTerms(formula, data);
  if (terms.response < 0 || rhsVariables.length === 0) throw new TypeError(MISSING_OR_INCORRECT);
  const response = terms.variables[0]!;
  const frame = modelFrame(fd, [response, ...rhsVariables], { ...fo, dropUnusedLevels: true });
  const factors = frame.variables.slice(1).map(groupFactor);
  const groups = frame.rows.map((_, i) => {
    let code = 0;
    let stride = 1;
    for (const f of factors) {
      code += f.codes[i]! * stride;
      stride *= f.levels.length;
    }
    return code;
  });
  return { values: numericValues(frame.variables[0]!, response), groups };
}

const INCORRECT_BLOCKS = "incorrect specification for 'formula'";

/**
 * The matrix (one row per block, one column per group, levels in order) of a blocked design's formula `y ~ w | b`
 * (friedman.test, quade.test). Rows with a missing value are dropped first; every combination of group and block must
 * then occur exactly once.
 */
export function blockData(formula: string, data: DataFrame, keepMissingResponse = false): number[][] {
  const sides = splitTilde(formula);
  const parts = sides?.rhs.split("|");
  if (sides === undefined || sides.lhs === "" || parts!.length !== 2) throw new TypeError(INCORRECT_BLOCKS);
  const one = (text: string): string => {
    const { terms, rhsVariables } = plainTerms(text, data);
    if (rhsVariables.length !== 1 || terms.terms.length !== 1) throw new TypeError(INCORRECT_BLOCKS);
    // 1.44.3 (T3): the group and the block are names, as R requires (y ~ factor(w) | b is R's error; it failed here
    // only as a column not found, and the calls of the whole formula are evaluated now)
    if (!isName(rhsVariables[0]!)) throw new TypeError(INCORRECT_BLOCKS);
    return rhsVariables[0]!;
  };
  checkColumnLengths(data, formulaWords(formula));
  const { terms } = plainTerms(`${sides.lhs} ~ 1`, data);
  const response = terms.variables[0]!;
  const groupName = one(`~${parts![0]!}`);
  const blockName = one(`~${parts![1]!}`);
  // 1.44.3 (T3): the calls of the whole formula (log(y) ~ w | b) evaluated on the data, as in the other formula forms;
  // the frame was taken from the raw data, which has no column log(y)
  const { data: fd, frame: fo } = plainTerms(`${sides.lhs} ~ (${parts![0]!}) + (${parts![1]!})`, data);
  // keepMissingResponse (pageTest, 1.47.0): the rows with a missing response stay in their cells as NaN (PMCMRplus ranks
  // them largest in their block); the rows without a treatment or block are left out
  let values: number[], group: ReturnType<typeof groupFactor>, block: ReturnType<typeof groupFactor>;
  if (keepMissingResponse) {
    const frame = modelFrame(fd, [groupName, blockName], { ...fo, dropUnusedLevels: true });
    const raw = Object.hasOwn(fd, response) ? (fd[response] as ArrayLike<unknown>) : undefined;
    if (raw === undefined) throw new RangeError(`object '${response}' not found`);
    values = frame.rows.map((r) => {
      const v = raw[r];
      if (v === null || v === undefined) return NaN;
      if (typeof v !== "number") throw new TypeError(`'${response}' must be a numeric column`);
      return v;
    });
    group = groupFactor(frame.variables[0]!);
    block = groupFactor(frame.variables[1]!);
  } else {
    const frame = modelFrame(fd, [response, groupName, blockName], { ...fo, dropUnusedLevels: true });
    values = numericValues(frame.variables[0]!, response);
    group = groupFactor(frame.variables[1]!);
    block = groupFactor(frame.variables[2]!);
  }
  const matrix = block.levels.map(() => group.levels.map(() => NaN));
  const counts = block.levels.map(() => group.levels.map(() => 0));
  values.forEach((v, i) => {
    const b = block.codes[i]!;
    const w = group.codes[i]!;
    counts[b]![w]!++;
    matrix[b]![w] = v;
  });
  if (counts.some((row) => row.some((c) => c !== 1))) throw new Error("not an unreplicated complete block design");
  return matrix;
}

/** The two variables of cor.test's one-sided formula `~ x + z` */
export function correlationData(formula: string, data: DataFrame): { x: number[]; y: number[] } {
  const { terms, rhsVariables, data: fd, frame: fo } = plainTerms(formula, data);
  if (terms.response >= 0) throw new TypeError("'formula' missing or invalid");
  if (rhsVariables.length !== 2) throw new TypeError("invalid formula");
  const frame = modelFrame(fd, rhsVariables, fo);
  return { x: numericValues(frame.variables[0]!, rhsVariables[0]!), y: numericValues(frame.variables[1]!, rhsVariables[1]!) };
}
