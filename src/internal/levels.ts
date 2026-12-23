// Numbers as the levels of a factor, the way R's factor() makes them: the sorted distinct values are written as
// as.character writes them (15 significant digits, src/htest/core/simulate.ts's formatR), and the values with the
// same text are one level. So 0.1 + 0.2 and 0.3 are one level ("0.3"), and so are 1e15 and 1e15 + 1 ("1e+15").
// Written for rStats.js (no ported code) from oracle/report-0.11.1-behaviour.md.

import { formatR } from "../htest/core/simulate.js";

/**
 * For each number, the value of its level: the smallest value with the same text (R takes the level's text from
 * the smallest, since the values are sorted first). -0 is 0; NaN is returned as is
 */
function levelValueMap(values: Iterable<number>): Map<number, number> {
  const distinct = [...new Set(Array.from(values, (v) => (v === 0 ? 0 : v)))].filter((v) => !Number.isNaN(v)).sort((a, b) => a - b);
  const out = new Map<number, number>();
  // Rounding to 15 digits keeps the order, so the values with the same text are next to each other
  let text: string | undefined;
  let level = NaN;
  for (const v of distinct) {
    const t = formatR(v);
    if (t !== text) {
      text = t;
      level = v;
    }
    out.set(v, level);
  }
  return out;
}

/**
 * The labels with every number replaced by the value of its level (see the top of this file): numbers with the same
 * 15-digit text become the same number, the smallest of them; -0 becomes 0. NaN and labels that are not numbers are
 * unchanged
 */
export function numberLevels<T>(labels: ArrayLike<T>): T[] {
  const xs = Array.from(labels);
  const map = levelValueMap(xs.filter((v): v is T & number => typeof v === "number"));
  return xs.map((v) => (typeof v === "number" && !Number.isNaN(v) ? (map.get(v) as T) : v));
}

/**
 * The text of a level as R writes it: a number as as.character does (15 significant digits, so 1e15 is "1e+15" and
 * 1/3 is "0.333333333333333"; Inf is "Inf"), anything else with String
 */
export function levelText(v: unknown): string {
  if (typeof v !== "number") return String(v);
  if (v === Infinity) return "Inf";
  if (v === -Infinity) return "-Inf";
  return formatR(v);
}

// ---------------------------------------------------------------------------------------------------------------------
// The `levels` option (1.46.0, briefs/levels/design-a-levels.ja.md): the values of an input in order, as R's
// factor(x, levels = ...). For a binary input the list is [the value for 0, the value for 1] (censored / event,
// control / case, untreated / treated, failure / success); for a categorical input the first is the reference (the
// control group, the base category) and the order is that of the groups in the result. Values are matched by their
// text as R's as.character writes them, the rule of the model frames (src/models/modelFrame.ts): a number with 15
// significant digits, a boolean "TRUE" / "FALSE", a string as it is; so true and "TRUE" are one value, as are 1 and
// "1". A missing value (null, undefined, NaN, and the empty string: the user's decision (a)-1 of 2026-12-16; R's
// factor() keeps "" as a level, differences/) stays missing. In the array forms a value that is not missing and not
// among the levels is an error (LevelsError); the formulas keep R's rule (such a row is missing).

/**
 * A value of a level in the `levels` option: matched by its text as R's `as.character` writes it, so `true` and
 * `"TRUE"` are the same value, as are `1` and `"1"`.
 *
 * @category Data frames
 */
export type LevelValue = string | number | boolean;

/**
 * The `levels` option: for each input, its values in order (R's `factor(x, levels = ...)`). In the array forms the
 * keys are the names of the arguments (`status`, `g`; a nested argument as `"pilot.status"`), in the formulas the
 * names of the columns. For a binary input the list is `[the value for 0, the value for 1]`; for a categorical input
 * the first value is the reference (the control group or base category) and the order is that of the result.
 *
 * @category Data frames
 */
export type LevelsOption = Readonly<Record<string, readonly LevelValue[]>>;

/**
 * The identifiers of the messages of the errors of the `levels` option, for a translation of their text (as the input
 * errors of rstats-ui): such an error is a RangeError whose `name` is `"LevelsError"`, with `messageId` (one of these)
 * and `params` (`fn`, `name`, `levels`, `found` and others by message).
 *
 * @category Data frames
 */
export type LevelsErrorId =
  | "levels.unlisted"
  | "levels.duplicated"
  | "levels.binaryCount"
  | "levels.missingLevel"
  | "levels.empty"
  | "levels.notArray"
  | "levels.notObject"
  | "levels.unknownKey"
  | "levels.mixedTypes"
  | "levels.allMissing";

/**
 * An error of the `levels` option or of the values it codes: a RangeError (a TypeError's cases, a list that is not an
 * array or values of mixed types, are RangeErrors too, so that one class catches them) with the identifier of its
 * message and the parameters of the text, for a translation (the input errors of rstats-ui). The class is not exported:
 * catch a RangeError and tell it by its `name`, `"LevelsError"`, and its `messageId` (a {@link LevelsErrorId}).
 *
 * @category Data frames
 */
export class LevelsError extends RangeError {
  /** The identifier of the message, such as `"levels.unlisted"` */
  readonly messageId: LevelsErrorId;
  /** The parameters of the message: `fn`, `name`, `levels`, `found` and others by message */
  readonly params: Readonly<Record<string, unknown>>;
  constructor(message: string, messageId: LevelsErrorId, params: Readonly<Record<string, unknown>>) {
    super(message);
    this.name = "LevelsError";
    this.messageId = messageId;
    this.params = params;
  }
}

const isMissingValue = (v: unknown): boolean => v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));

const FITTED = new WeakSet<object>();

/**
 * Marks a list of levels that a fit made from the values of a column, to be passed back as the `levels` of its
 * prediction: `""` is then the level it was at the fit, not a missing value (which it is in levels given by a caller)
 */
export function fittedLevels(levels: readonly string[]): string[] {
  const out = [...levels];
  FITTED.add(out);
  return out;
}

/** fittedLevels for each factor of a fit */
export const fittedLevelsOf = (levels: Readonly<Record<string, readonly string[]>>): Record<string, string[]> =>
  Object.fromEntries(Object.entries(levels).map(([name, lv]) => [name, fittedLevels(lv)]));

/** Whether `""` is a missing value beside these levels: beside levels a caller gave */
export const emptyIsMissingIn = (levels: object | undefined): boolean => levels !== undefined && !FITTED.has(levels);

/**
 * The text by which a value is matched against the levels (R's as.character): a boolean "TRUE" / "FALSE", a number
 * as R writes it (levelText), a string as it is; `null` for a missing value (null, undefined, NaN, and "" when
 * `emptyIsMissing`, the rule when levels are given). Other kinds of value (objects) return `undefined`.
 */
export function levelKey(v: unknown, emptyIsMissing = true): string | null | undefined {
  if (isMissingValue(v)) return null;
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") return levelText(v);
  if (typeof v === "string") return v === "" && emptyIsMissing ? null : v;
  return undefined;
}

/** A value shown in a message: a string quoted, a number or boolean as JavaScript writes it */
const shown = (v: unknown): string => (typeof v === "string" ? JSON.stringify(v) : String(v));

/** The key of `levels` in a message: quoted when it is not a plain identifier ("pilot.status") */
const keyShown = (name: string): string => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name));

/** What applyLevels needs to know of the call, for the messages */
export interface LevelsCall {
  /** The function's name */
  fn: string;
  /** The argument's name, the key of `levels` (`"status"`, `"pilot.status"`) */
  name: string;
  /** Exactly two levels, [the value for 0, the value for 1] */
  binary?: boolean;
  /** The input is the status of survival data: the message names cuminc and crr for more than two kinds of event */
  survival?: boolean;
}

/**
 * The checked list of levels of one input: an array of numbers, strings or booleans with no missing value and no two
 * of the same text, of two values for a binary input (at least one otherwise). Returns the texts of the levels.
 */
export function levelList(list: unknown, call: LevelsCall): string[] {
  const { fn, name } = call;
  if (!Array.isArray(list)) {
    throw new LevelsError(`${fn}: levels.${name} must be an array of values (numbers, strings or booleans)`, "levels.notArray", { fn, name });
  }
  const texts = list.map((v) => {
    const t = levelKey(v);
    if (t === undefined) {
      throw new LevelsError(`${fn}: levels.${name} must contain numbers, strings or booleans`, "levels.notArray", { fn, name });
    }
    if (t === null) {
      throw new LevelsError(`${fn}: levels.${name} cannot contain a missing value (null, NaN or the empty string ""); found ${shown(v)}`,
        "levels.missingLevel", { fn, name, value: v });
    }
    return t;
  });
  const seen = new Set<string>();
  const dup = texts.findIndex((t) => seen.size === seen.add(t).size);
  if (dup >= 0) {
    throw new LevelsError(`${fn}: levels.${name} has the value ${shown(list[dup])} twice (factor level [${dup + 1}] is duplicated)`,
      "levels.duplicated", { fn, name, value: list[dup], position: dup + 1 });
  }
  if (call.binary && texts.length !== 2) {
    throw new LevelsError(`${fn}: levels.${name} must have exactly two values, [<0 value>, <1 value>]; it has ${texts.length}`,
      "levels.binaryCount", { fn, name, count: texts.length });
  }
  if (texts.length === 0) throw new LevelsError(`${fn}: levels.${name} is empty`, "levels.empty", { fn, name });
  return texts;
}

/** The result of applyLevels */
export interface LevelCodes {
  /** For each value, its position among the levels (0 based: for a binary input 0 or 1); NaN for a missing value */
  codes: number[];
  /** The texts of the levels, as R writes them (`as.character`) */
  levels: string[];
}

/**
 * Codes the values of an input of an array form by the levels given (see the head of this section): each value its
 * position in `list`, NaN for a missing value. A value that is not missing and not among the levels, values of
 * mixed kinds (numbers and strings: a JavaScript array can mix them, an R vector cannot) and an input with no
 * value that is not missing are errors (LevelsError), as is a bad list (levelList).
 */
export function applyLevels(values: ArrayLike<unknown>, list: unknown, call: LevelsCall): LevelCodes {
  const levels = levelList(list, call);
  const { fn, name } = call;
  const pos = new Map(levels.map((l, i) => [l, i]));
  const codes = new Array<number>(values.length);
  const kinds = new Set<string>();
  // the values not among the levels, in the order of their first row, with their number of rows
  const unlisted = new Map<string, { value: unknown; rows: number }>();
  let present = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    const t = levelKey(v);
    if (t === undefined) {
      throw new LevelsError(`${fn}: '${name}' must contain numbers, strings or booleans; found a value of type ${typeof v}`,
        "levels.mixedTypes", { fn, name, kinds: [typeof v] });
    }
    if (t === null) {
      codes[i] = NaN;
      continue;
    }
    kinds.add(typeof v);
    present++;
    const k = pos.get(t);
    if (k !== undefined) codes[i] = k;
    else {
      codes[i] = NaN;
      const u = unlisted.get(t);
      if (u === undefined) unlisted.set(t, { value: v, rows: 1 });
      else u.rows++;
    }
  }
  if (kinds.size > 1) {
    const ks = [...kinds].sort();
    throw new LevelsError(`${fn}: '${name}' mixes ${ks.join(" and ")} values; give values of one kind`, "levels.mixedTypes", { fn, name, kinds: ks });
  }
  if (present === 0) {
    throw new LevelsError(`${fn}: '${name}' has no value that is not missing`, "levels.allMissing", { fn, name });
  }
  if (unlisted.size > 0) {
    const all = [...unlisted.values()];
    const first = all.slice(0, 5).map((u) => `${shown(u.value)} (${u.rows} row${u.rows === 1 ? "" : "s"})`);
    const more = all.length > 5 ? `, and ${all.length - 5} more value${all.length - 5 === 1 ? "" : "s"}` : "";
    const listShown = `[${(list as readonly unknown[]).map(shown).join(", ")}]`;
    const form = call.binary ? "[<0 value>, <1 value>]" : "[<every value, in order>]";
    const survival = call.survival ? "\nWith more than two kinds of event, see cuminc or crr." : "";
    throw new LevelsError(
      `${fn}: '${name}' has values not among levels ${listShown}: ${first.join(", ")}${more}.\n` +
        `List every value in levels: { ${keyShown(name)}: ${form} }, or make the others missing (null).${survival}`,
      "levels.unlisted",
      { fn, name, levels: [...(list as readonly unknown[])], found: all.map((u) => ({ value: u.value, rows: u.rows })) },
    );
  }
  return { codes, levels };
}

/**
 * The list of levels given for `name` in a `levels` option, or `undefined` when there is none. `levels` must be an
 * object (keyed by name); a key whose value is `undefined` is not given.
 */
export function levelsOf(levels: unknown, name: string, fn: string): unknown {
  if (levels === undefined) return undefined;
  if (typeof levels !== "object" || levels === null || Array.isArray(levels)) {
    throw new LevelsError(`${fn}: 'levels' must be an object of lists keyed by the names of the inputs, as { ${keyShown(name)}: [...] }`,
      "levels.notObject", { fn });
  }
  return Object.hasOwn(levels, name) ? (levels as Record<string, unknown>)[name] : undefined;
}

/**
 * The warnings of a formula form's `levels` whose keys are neither columns of the data nor variables of the formula (a
 * call such as `factor(dose)`): a misspelt column had been ignored silently, leaving the default order (1.46.0, review
 * L3). A warning, not an error (the user's decision): one list of levels may serve several data sets, as a column the
 * formula does not use may (step and drop1 refit the same options with fewer terms). Not an R warning (R has no
 * levels option). Not for new data in a prediction, which may lack the response.
 */
export function levelsKeyWarnings(levels: unknown, data: object, names: readonly string[] = []): string[] {
  if (levels === undefined || levels === null || typeof levels !== "object" || Array.isArray(levels)) return [];
  return Object.keys(levels).filter((key) => !Object.hasOwn(data, key) && !names.includes(key))
    .map((key) => `levels has the key '${key}', which is not a column of the data (nor a variable of the formula): it is not used`);
}

/**
 * Checks that every key of a `levels` option of an array form is one of `known` (the arguments that take levels):
 * a misspelt key would otherwise be ignored.
 */
export function checkLevelsKeys(levels: unknown, known: readonly string[], fn: string): void {
  if (levels === undefined) return;
  if (typeof levels !== "object" || levels === null || Array.isArray(levels)) {
    throw new LevelsError(`${fn}: 'levels' must be an object of lists keyed by the names of the inputs, as { ${keyShown(known[0] ?? "x")}: [...] }`,
      "levels.notObject", { fn });
  }
  for (const key of Object.keys(levels)) {
    if (!known.includes(key)) {
      throw new LevelsError(`${fn}: unknown key '${key}' in levels (known: ${known.join(", ")})`, "levels.unknownKey", { fn, key, known: [...known] });
    }
  }
}

/**
 * The values of an input with the levels given for `name` applied, when they are: for a binary input the numbers 0
 * and 1 (NaN missing), for a categorical input the texts of the levels (NaN missing) with the order of the levels.
 * Returns `undefined` when no levels are given for `name` (the function's own rules apply).
 */
export function binaryLevels(values: ArrayLike<unknown>, levels: unknown, call: Omit<LevelsCall, "binary">): number[] | undefined {
  const list = levelsOf(levels, call.name, call.fn);
  if (list === undefined) return undefined;
  return applyLevels(values, list, { ...call, binary: true }).codes;
}

/**
 * A categorical input with the levels given for `name`: each value replaced by the text of its level (NaN for a
 * missing value) and the order of the levels; `undefined` when no levels are given for `name`.
 */
export function orderedLevels(values: ArrayLike<unknown>, levels: unknown, call: Omit<LevelsCall, "binary">): { labels: (string | number)[]; order: string[] } | undefined {
  const list = levelsOf(levels, call.name, call.fn);
  if (list === undefined) return undefined;
  const { codes, levels: order } = applyLevels(values, list, call);
  return { labels: codes.map((c) => (Number.isNaN(c) ? NaN : order[c]!)), order };
}

/**
 * The order of the labels of a categorical input: by their position in `order` (the texts of the levels given) when
 * given, else `otherwise` (the function's own sort)
 */
export function levelComparator<T>(order: readonly string[] | undefined, otherwise: (a: T, b: T) => number): (a: T, b: T) => number {
  if (order === undefined) return otherwise;
  const rank = new Map(order.map((l, i) => [l, i]));
  return (a, b) => (rank.get(levelKey(a) ?? "") ?? Infinity) - (rank.get(levelKey(b) ?? "") ?? Infinity);
}

/**
 * The texts of a list of levels given to a function that had `levels` before 1.46.0 (the formulas, xtabs, loglm,
 * balTab, naiveBayes): numbers and booleans are written as R's as.character writes them (so the type widened from
 * strings keeps the meaning of the strings). A missing value is an error (it cannot be a level), as is a list that
 * is not an array; duplicates are left to the function's own check. `undefined` stays `undefined`.
 */
export function givenLevelTexts(list: readonly LevelValue[] | undefined, name: string): string[] | undefined {
  if (list === undefined) return undefined;
  if (!Array.isArray(list)) throw new TypeError(`levels of '${name}' must be an array`);
  return list.map((l) => {
    const t = levelKey(l);
    if (t === undefined) throw new TypeError(`levels of '${name}' must be numbers, strings or booleans`);
    if (t === null) throw new RangeError(`levels of '${name}' cannot contain a missing value (null, NaN or the empty string "")`);
    return t;
  });
}

/** givenLevelTexts for every key of a `levels` option (`undefined` stays `undefined`) */
export function givenLevelsTexts(levels: LevelsOption | undefined): Record<string, string[]> | undefined {
  if (levels === undefined) return undefined;
  if (typeof levels !== "object" || levels === null || Array.isArray(levels)) throw new TypeError("'levels' must be an object of lists keyed by name");
  return Object.fromEntries(Object.entries(levels).flatMap(([k, v]) => (v === undefined ? [] : [[k, givenLevelTexts(v, k)!]])));
}
