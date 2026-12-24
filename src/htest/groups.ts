// Grouped data for the k-sample tests: either an array of samples (R's list form) or a sample with a parallel array
// of group labels (R's x, g form). Pairs with a missing value or label are dropped, and groups are kept in order
// of the sorted labels (as R orders factor levels). Numeric labels with the same 15-digit text are one group, as in
// R's factor() (src/internal/levels.ts); the group's label is the smallest of them, written as R writes it
// ("1e+15", "0.333333333333333"). When the labels mix numbers and strings, all are text, as R coerces such a vector
// to character (2 and "2" are one group); levels are then ordered by code point.

import { checkLevelsKeys, levelComparator, levelText, numberLevels, orderedLevels, type LevelsOption } from "../internal/levels.js";
import { compareCodePoints } from "../models/modelFrame.js";
import type { Sample } from "./types.js";
import { midpoint } from "../internal/extremes.js";
import { Usage } from "../internal/dataUsage.js";

/**
 * Group label: a number or a string. A missing label (NaN, or from JavaScript `null` or `undefined`) drops its
 * observation, as R's `NA` in a factor.
 *
 * @category Hypothesis tests
 */
export type GroupLabel = number | string;

/**
 * Labels as R's factor() takes them: numbers with the same 15-digit text as one (numberLevels), and all as text when
 * any label is a string (R coerces a mixed vector to character). NaN stays missing, and a null or undefined label
 * (outside the type, but what a JavaScript caller has for a missing value, as in a data frame) becomes NaN: R's NA in
 * a factor, whose observation is dropped (1.43.0; before, null was a group of its own)
 */
export function factorLabels(g: readonly GroupLabel[]): GroupLabel[] {
  const gs = numberLevels(missingLabels(g));
  if (!gs.some((l) => typeof l === "string")) return gs;
  return gs.map((l) => (typeof l === "number" && !Number.isNaN(l) ? levelText(l) : l));
}

/** The labels with null and undefined (missing values given by a JavaScript caller) as NaN */
export function missingLabels(g: readonly GroupLabel[]): GroupLabel[] {
  return Array.from(g, (l) => (l === null || l === undefined ? NaN : l));
}

/** Order of levels (of one type after factorLabels): numbers numerically, strings by code point (C locale) */
export function compareLabels(a: GroupLabel, b: GroupLabel): number {
  return typeof a === "number" && typeof b === "number" ? a - b : compareCodePoints(String(a), String(b));
}

/**
 * The `levels` option of the tests on groups given as a sample and labels (x, g).
 *
 * @category Hypothesis tests
 */
export interface GroupLevelsOptions {
  /**
   * The order of the groups, `{ g: [...] }`, as R's `factor(g, levels = ...)` (values matched by their text, so `1` and
   * `"1"` are one value; the empty string is missing): the first is the control group of the many-to-one tests
   * (otherwise the first sorted label), and the order sets the pairs' direction and the order of the result. Every
   * label must be listed (any other is an error); a listed label without observations has no group.
   */
  levels?: LevelsOption;
}

/** Throws for one string in the place of the labels: its characters would be taken for them (the key of a Map's forEach) */
function refuseString(g: unknown, name: string): void {
  if (typeof g === "string") throw new TypeError(`'${name}' must be an array of group labels, not a string`);
}

/**
 * The labels of the groups with `levels.g` applied (1.46.0): the texts of the levels (NaN missing) and their order;
 * the labels as they are and no order without it. `keys` are the keys `levels` may have.
 */
export function groupLevels(g: readonly GroupLabel[], levels: LevelsOption | undefined, fn: string, name = "g", keys: readonly string[] = [name]): { g: readonly GroupLabel[]; order?: string[] } {
  refuseString(g, name);
  checkLevelsKeys(levels, keys, fn);
  const o = orderedLevels(g, levels, { fn, name });
  return o === undefined ? { g } : { g: o.labels, order: o.order };
}

/** Groups with their labels: the sorted labels (x, g form) or the 1-based positions in the list (list form) */
export interface LabelledGroups {
  labels: string[];
  groups: number[][];
}

/**
 * Normalise the two input forms to groups with NaN removed, each with its label. In the x, g form a label whose
 * values are all missing has no group (as R drops an unused factor level). In the list form a group left empty is
 * dropped, or rejected with R's message when `emptyGroups` is `"error"` (kruskal.test, fligner.test).
 */
export function labelledGroups(
  x: Sample | readonly Sample[],
  g?: readonly GroupLabel[],
  emptyGroups: "drop" | "error" = "drop",
  order?: readonly string[],
): LabelledGroups & { usage: Usage } {
  // (1.49.2: a fitted model, such as aov's, which R's TukeyHSD takes, was "map is not a function")
  if (!Array.isArray(x) && !ArrayBuffer.isView(x)) {
    throw new TypeError("give the values and their group labels, (x, g), or an array of groups, ([a, b, ...]); a fitted model (aov, lm) is not taken: give the response and the factor of its data");
  }
  refuseString(g, "g");
  if (g === undefined) {
    const list = x as readonly Sample[];
    if (list.length > 0 && typeof list[0] === "number") throw new TypeError("'g' is required when 'x' is a single sample");
    // (dataUsage, 1.46.0: one part per sample of the list, named by its position, with its own row numbers)
    const usage = Usage.ofSamples("row", Object.fromEntries(list.map((s, i) => [String(i + 1), s.length])));
    const all = list.map((s, i) => {
      const part = usage.sample(String(i + 1))!;
      return Array.from(s).filter((v, j) => {
        if (Number.isNaN(v)) part.drop(j, "missing", String(i + 1));
        return !Number.isNaN(v);
      });
    });
    if (emptyGroups === "error" && all.some((s) => s.length === 0)) throw new RangeError("all groups must contain data");
    const labels: string[] = [];
    const groups: number[][] = [];
    all.forEach((s, i) => {
      if (s.length === 0) return;
      labels.push(String(i + 1));
      groups.push(s);
    });
    return { labels, groups, usage };
  }
  const xs = Array.from(x as Sample);
  if (xs.length !== g.length) throw new RangeError("'x' and 'g' must have the same length");
  const gs = factorLabels(g);
  const byLabel = new Map<GroupLabel, number[]>();
  // (dataUsage, 1.46.0: the input rows, and one part per group with the rows of its label)
  const usage = new Usage("row", xs.length);
  const rowsOf = new Map<GroupLabel, number[]>();
  for (let i = 0; i < xs.length; i++) {
    const v = xs[i]!;
    const l = gs[i]!;
    const noLabel = typeof l === "number" && Number.isNaN(l);
    if (Number.isNaN(v)) usage.drop(i, "missing", "x");
    if (noLabel) usage.drop(i, "missingLabel", "g");
    else {
      let r = rowsOf.get(l);
      if (r === undefined) rowsOf.set(l, (r = []));
      r.push(i);
    }
    if (Number.isNaN(v) || noLabel) continue;
    let arr = byLabel.get(l);
    if (arr === undefined) byLabel.set(l, (arr = []));
    arr.push(v);
  }
  // (in the order of the levels given, 1.46.0, else sorted)
  const labels = Array.from(byLabel.keys()).sort(levelComparator(order, compareLabels));
  // a label whose values are all missing has no group (nor part): its rows are counted at the top
  for (const l of labels) {
    const rows = rowsOf.get(l)!;
    const part = usage.part(levelText(l), "row", rows.length);
    for (const i of rows) if (Number.isNaN(xs[i]!)) part.drop(i, "missing", "x");
  }
  return { labels: labels.map(levelText), groups: labels.map((l) => byLabel.get(l)!), usage };
}

/** Normalise the two input forms to an array of non-empty groups with NaN removed (see {@link labelledGroups}) */
export function toGroups(
  x: Sample | readonly Sample[],
  g?: readonly GroupLabel[],
  emptyGroups: "drop" | "error" = "drop",
): number[][] {
  return labelledGroups(x, g, emptyGroups).groups;
}

/** Median (the mean of the two middle values for an even count) */
export function median(x: readonly number[]): number {
  const s = [...x].sort((a, b) => a - b);
  const n = s.length;
  return n % 2 === 1 ? s[(n - 1) / 2]! : midpoint(s[n / 2 - 1]!, s[n / 2]!);
}

/**
 * Rows of a blocks x treatments table with any NaN dropped (R's complete.cases). The blocks dropped are recorded in
 * `sink` (dataUsage, 1.46.0, unit "block") as incomplete blocks
 */
export function completeRows(y: readonly (readonly number[])[], sink?: Usage): number[][] {
  if (y.length === 0) throw new RangeError("'y' must have at least one row");
  const k = y[0]!.length;
  if (y.some((r) => r.length !== k)) throw new RangeError("all rows of 'y' must have the same length");
  if (sink !== undefined) y.forEach((r, i) => { if (r.some((v) => Number.isNaN(v))) sink.drop(i, "incompleteBlock"); });
  return y.filter((r) => r.every((v) => !Number.isNaN(v))).map((r) => Array.from(r));
}
