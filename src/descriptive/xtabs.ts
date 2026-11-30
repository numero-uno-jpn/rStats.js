// Contingency tables: R's xtabs, ftable, addmargins, prop.table (proportions) and margin.table (marginSums) (stats,
// base).
//
// Written for rStats.js from R's help pages, checked against R's output (experiments/core129-log.md, section 2). A
// table is { counts, dim, names, levels } with the first dimension varying fastest, as loglin's and loglm's tables
// (src/models/loglin.ts). The levels of a string column are its distinct values sorted by code point (R sorts in the
// locale; Choice 3 of oracle/core129-behaviour.md), of a number column its distinct numbers in increasing order (as
// R's factor of a number), of a boolean column FALSE and TRUE, or the levels given.
import { levelText, numberLevels } from "../internal/levels.js";
import { compareCodePoints, type DataFrame } from "../models/modelFrame.js";
import type { Sample } from "../htest/types.js";

/**
 * A contingency table: the counts with the first dimension varying fastest (R's order), the number of levels of each
 * dimension, the dimensions' names and the names of their levels.
 *
 * @category Descriptive statistics
 */
export interface ContingencyTable {
  /** The counts (or sums), the first dimension varying fastest. */
  counts: number[];
  /** The number of levels of each dimension. */
  dim: number[];
  /** The names of the dimensions. */
  names: string[];
  /** The names of the levels of each dimension. */
  levels: string[][];
}

/** A table given to the functions here: names and levels may be left out (then "", and "1", "2", ...) */
export interface TableInput {
  counts: readonly number[];
  dim: readonly number[];
  names?: readonly string[];
  levels?: readonly (readonly string[])[];
}

function asTable(t: TableInput, fn: string): ContingencyTable {
  const dim = Array.from(t.dim);
  const size = dim.reduce((a, b) => a * b, 1);
  if (dim.some((d) => !Number.isInteger(d) || d < 0)) throw new RangeError(`${fn}: 'dim' must be non-negative integers`);
  if (t.counts.length !== size) throw new RangeError(`${fn}: 'counts' must have prod(dim) = ${size} values`);
  const names = dim.map((_, j) => t.names?.[j] ?? "");
  const levels = dim.map((d, j) => {
    const l = t.levels?.[j];
    if (l !== undefined && l.length !== d) throw new RangeError(`${fn}: dimension ${j + 1} has ${d} levels but ${l.length} names`);
    return l === undefined ? Array.from({ length: d }, (_, i) => String(i + 1)) : Array.from(l);
  });
  return { counts: Array.from(t.counts), dim, names, levels };
}

function strides(dim: readonly number[]): number[] {
  const s: number[] = [];
  let acc = 1;
  for (const d of dim) { s.push(acc); acc *= d; }
  return s;
}

/** The multi-index of a linear position */
function indexOf(pos: number, dim: readonly number[]): number[] {
  const idx: number[] = [];
  for (const d of dim) { idx.push(pos % d); pos = Math.floor(pos / d); }
  return idx;
}

/** 0-based dimensions from names or 1-based numbers */
function dimsOf(t: ContingencyTable, given: readonly (string | number)[], fn: string): number[] {
  return given.map((g) => {
    const j = typeof g === "number" ? g - 1 : t.names.indexOf(g);
    if (!Number.isInteger(j) || j < 0 || j >= t.dim.length) throw new RangeError(`${fn}: no dimension ${typeof g === "number" ? g : `'${g}'`}`);
    return j;
  });
}

/**
 * Options for {@link xtabs}.
 *
 * @category Descriptive statistics
 */
export interface XtabsOptions {
  /** Weights to sum instead of counting rows (as a left-hand side): an array parallel to the rows, or a column's name. */
  weights?: Sample | string;
  /** Count missing values as a level `"NA"`, the last (R's `addNA = TRUE`). Default `false`: such rows are left out. */
  addNA?: boolean;
  /** Leave out the levels with no row (R's `drop.unused.levels`). Default `false`. */
  dropUnusedLevels?: boolean;
  /** The levels of factors, by column (as `factor(x, levels = ...)`); values not among them are missing. */
  levels?: Record<string, readonly string[]>;
}

type Raw = DataFrame[string];

/** A column as level labels (null for a missing value) and its levels */
function factorOf(name: string, col: Raw, given: readonly string[] | undefined): { labels: (string | null)[]; levels: string[] } {
  const vals = Array.from(col as ArrayLike<number | string | boolean | null>);
  const kinds = new Set(vals.filter((x) => x !== null && !(typeof x === "number" && Number.isNaN(x))).map((x) => typeof x));
  if (kinds.size > 1) throw new TypeError(`column '${name}' mixes ${[...kinds].join(" and ")} values`);
  const kind = [...kinds][0] ?? "number";
  const missing = (x: unknown): boolean => x === null || (typeof x === "number" && Number.isNaN(x));
  if (kind === "number") {
    const nums = numberLevels(vals.map((x) => (missing(x) ? NaN : (x as number))));
    const labels = nums.map((v) => (Number.isNaN(v) ? null : levelText(v)));
    if (given !== undefined) return { labels, levels: Array.from(given, String) };
    const distinct = [...new Set(nums.filter((v) => !Number.isNaN(v)))].sort((a, b) => a - b);
    return { labels, levels: distinct.map(levelText) };
  }
  const labels = vals.map((x) => (missing(x) ? null : typeof x === "boolean" ? (x ? "TRUE" : "FALSE") : String(x)));
  if (given !== undefined) return { labels, levels: Array.from(given, String) };
  if (kind === "boolean") return { labels, levels: ["FALSE", "TRUE"] };
  return { labels, levels: [...new Set(labels.filter((x): x is string => x !== null))].sort(compareCodePoints) };
}

/** The names of a formula `lhs ~ a + b + ...` (lhs optional) */
function parseXtabsFormula(formula: string): { lhs: string | undefined; rhs: string[] } {
  const parts = formula.split("~");
  if (parts.length !== 2) throw new RangeError("xtabs: the formula must have the form 'y ~ a + b' or '~ a + b'");
  const name = (s: string): string => s.trim().replace(/^`(.*)`$/, "$1");
  const lhs = parts[0]!.trim() === "" ? undefined : name(parts[0]!);
  const rhs = parts[1]!.split("+").map(name);
  if (rhs.some((v) => v === "")) throw new RangeError("xtabs: the right-hand side must be variables joined by '+'");
  return { lhs, rhs };
}

/**
 * Contingency table of the rows of a data frame by the variables of a formula: `"~ a + b"` counts the rows, `"n ~ a +
 * b"` sums the column `n` (or give `weights`). Equivalent to R's `xtabs()`. Rows with a missing value in a variable are
 * left out unless `addNA`; string columns' levels are sorted by code point (R: in the locale), numbers' in increasing
 * order, and `levels` gives a factor's levels in its order (unused levels kept unless `dropUnusedLevels`).
 *
 * @example
 * ```ts
 * const d = { a: ["x", "y", "x", "z"], b: ["p", "q", "q", "p"], n: [3, 1, 2, 5] };
 * xtabs("~ a + b", d); // { counts: [1, 0, 1, 1, 1, 0], dim: [3, 2], names: ["a", "b"], levels: [["x", "y", "z"], ["p", "q"]] }
 * xtabs("n ~ a", d).counts; // [5, 1, 5]
 * ```
 *
 * @throws RangeError for a malformed formula, an unknown column, or both a left-hand side and `weights`.
 * @category Descriptive statistics
 */
export function xtabs(formula: string, data: DataFrame, options: XtabsOptions = {}): ContingencyTable {
  const { lhs, rhs } = parseXtabsFormula(formula);
  const col = (name: string): Raw => {
    const c = data[name];
    if (c === undefined) throw new RangeError(`xtabs: object '${name}' not found`);
    return c;
  };
  const n = rhs.length === 0 ? 0 : col(rhs[0]!).length;
  if (lhs !== undefined && options.weights !== undefined) throw new RangeError("xtabs: give the weights as the left-hand side or as 'weights', not both");
  let w: number[] | undefined;
  const wSource = lhs ?? options.weights;
  if (wSource !== undefined) {
    const raw = typeof wSource === "string" ? col(wSource) : wSource;
    w = Array.from(raw as ArrayLike<number | null>, (v) => (v === null ? NaN : Number(v)));
    if (w.length !== n) throw new RangeError("xtabs: the weights must have one value per row");
  }
  const factors = rhs.map((name) => {
    const c = col(name);
    if (c.length !== n) throw new RangeError("xtabs: the variables must have the same length");
    const f = factorOf(name, c, options.levels?.[name]);
    // values outside given levels are missing
    const pos = new Map(f.levels.map((l, i) => [l, i]));
    const codes = f.labels.map((l) => (l === null ? -1 : (pos.get(l) ?? -1)));
    const levels = f.levels.slice();
    if (options.addNA === true) {
      // R's addNA: NA as the last level (only where it occurs, as R's addNA(ifany = TRUE) in xtabs)
      if (codes.some((c) => c < 0)) {
        levels.push("NA");
        for (let i = 0; i < codes.length; i++) if (codes[i]! < 0) codes[i] = levels.length - 1;
      }
    }
    return { levels, codes };
  });
  const keep = Array.from({ length: n }, (_, i) => factors.every((f) => f.codes[i]! >= 0));
  if (options.dropUnusedLevels === true) {
    factors.forEach((f) => {
      const used = f.levels.map(() => false);
      f.codes.forEach((c, i) => { if (keep[i]) used[c] = true; });
      const map = new Map<number, number>();
      f.levels = f.levels.filter((_, k) => { if (used[k]) map.set(k, map.size); return used[k]; });
      f.codes = f.codes.map((c) => map.get(c) ?? -1);
    });
  }
  const dim = factors.map((f) => f.levels.length);
  const st = strides(dim);
  const counts = new Array<number>(dim.reduce((a, b) => a * b, 1)).fill(0);
  for (let i = 0; i < n; i++) {
    if (!keep[i]) continue;
    let pos = 0;
    factors.forEach((f, j) => { pos += f.codes[i]! * st[j]!; });
    counts[pos]! += w === undefined ? 1 : w[i]!;
  }
  return { counts, dim, names: rhs, levels: factors.map((f) => f.levels) };
}

/**
 * Options for {@link ftable}.
 *
 * @category Descriptive statistics
 */
export interface FtableOptions {
  /** The dimensions of the rows (names or 1-based numbers). Default: all but the column ones. */
  rowVars?: readonly (string | number)[];
  /** The dimensions of the columns (names or 1-based numbers). Default: the last dimension, or the rest of `rowVars`. */
  colVars?: readonly (string | number)[];
}

/**
 * Result of {@link ftable}: a flat table.
 *
 * @category Descriptive statistics
 */
export interface FlatTable {
  /** The row variables, outermost first (the last varies fastest down the rows). */
  rowVars: { name: string; levels: string[] }[];
  /** The column variables, outermost first (the last varies fastest across the columns). */
  colVars: { name: string; levels: string[] }[];
  /** The values, one array per row. */
  values: number[][];
}

/**
 * A flat table: a contingency table of any dimension written as a matrix, some dimensions in the rows and the others
 * in the columns. Equivalent to R's `ftable()` for a table. Dimensions in neither `rowVars` nor `colVars` are summed
 * over.
 *
 * @example
 * ```ts
 * const t = { counts: [1, 2, 3, 4, 5, 6, 7, 8], dim: [2, 2, 2], names: ["a", "b", "c"] };
 * ftable(t).values; // rows a x b (b fastest), columns c: [[1, 5], [3, 7], [2, 6], [4, 8]]
 * ```
 *
 * @category Descriptive statistics
 */
export function ftable(table: TableInput, options: FtableOptions = {}): FlatTable {
  const t = asTable(table, "ftable");
  const k = t.dim.length;
  const all = Array.from({ length: k }, (_, j) => j);
  let rows = options.rowVars === undefined ? undefined : dimsOf(t, options.rowVars, "ftable");
  let cols = options.colVars === undefined ? undefined : dimsOf(t, options.colVars, "ftable");
  if (rows === undefined && cols === undefined) cols = k === 0 ? [] : [k - 1];
  if (rows === undefined) rows = all.filter((j) => !cols!.includes(j));
  if (cols === undefined) cols = all.filter((j) => !rows!.includes(j));
  if ([...rows, ...cols].some((j, i, a) => a.indexOf(j) !== i)) throw new RangeError("ftable: a dimension is both a row and a column variable");
  const extent = (ds: number[]): number => ds.reduce((a, j) => a * t.dim[j]!, 1);
  const nr = extent(rows), nc = extent(cols);
  const values = Array.from({ length: nr }, () => new Array<number>(nc).fill(0));
  // the position of a level combination: the last variable fastest
  const place = (ds: number[], idx: number[]): number => ds.reduce((a, j) => a * t.dim[j]! + idx[j]!, 0);
  t.counts.forEach((v, pos) => {
    const idx = indexOf(pos, t.dim);
    values[place(rows!, idx)]![place(cols!, idx)]! += v;
  });
  const vars = (ds: number[]): { name: string; levels: string[] }[] => ds.map((j) => ({ name: t.names[j]!, levels: t.levels[j]!.slice() }));
  return { rowVars: vars(rows), colVars: vars(cols), values };
}

/**
 * Options for {@link addmargins}.
 *
 * @category Descriptive statistics
 */
export interface AddmarginsOptions {
  /** The dimensions to add a margin to, in order (names or 1-based numbers). Default: all of them. */
  margin?: readonly (string | number)[] | string | number;
  /** The function of each margin, of the values along the dimension. Default: the sum. */
  fun?: (values: number[]) => number;
  /** The margin's level name. Default `"Sum"`, or the name of `fun` (as R). */
  name?: string;
}

/**
 * The table with margins added: a level `"Sum"` on each given dimension holding the sums over it, one dimension after
 * another (so with two the corner holds the total). Equivalent to R's `addmargins()` (one function for all margins).
 *
 * @example
 * ```ts
 * const t = { counts: [3, 4, 5, 4, 1, 0], dim: [3, 2], names: ["a", "b"], levels: [["x", "y", "z"], ["p", "q"]] };
 * addmargins(t).counts; // [3, 4, 5, 12, 4, 1, 0, 5, 7, 5, 5, 17]
 * ```
 *
 * @category Descriptive statistics
 */
export function addmargins(table: TableInput, options: AddmarginsOptions = {}): ContingencyTable {
  let t = asTable(table, "addmargins");
  const given = options.margin === undefined ? undefined : Array.isArray(options.margin) ? options.margin : [options.margin as string | number];
  const ds = given === undefined ? t.dim.map((_, j) => j) : dimsOf(t, given, "addmargins");
  const fun = options.fun ?? ((v: number[]) => v.reduce((a, b) => a + b, 0));
  const name = options.name ?? (options.fun === undefined ? "Sum" : options.fun.name || "FUN");
  for (const j of ds) {
    const dim = t.dim.slice();
    dim[j]! += 1;
    const st = strides(t.dim), stNew = strides(dim);
    const counts = new Array<number>(dim.reduce((a, b) => a * b, 1)).fill(0);
    // copy, then the margin of each line along dimension j
    t.counts.forEach((v, pos) => {
      const idx = indexOf(pos, t.dim);
      counts[idx.reduce((a, i, m) => a + i * stNew[m]!, 0)] = v;
    });
    const lines = t.dim.reduce((a, d, m) => (m === j ? a : a * d), 1);
    for (let l = 0; l < lines; l++) {
      // the multi-index of the line (dimension j at 0)
      let rest = l;
      const idx = t.dim.map((d, m) => {
        if (m === j) return 0;
        const v = rest % d;
        rest = Math.floor(rest / d);
        return v;
      });
      const vals = Array.from({ length: t.dim[j]! }, (_, i) => t.counts[idx.reduce((a, v, m) => a + (m === j ? i : v) * st[m]!, 0)]!);
      counts[idx.reduce((a, v, m) => a + (m === j ? t.dim[j]! : v) * stNew[m]!, 0)] = fun(vals);
    }
    const levels = t.levels.map((l, m) => (m === j ? [...l, name] : l));
    t = { counts, dim, names: t.names, levels };
  }
  return t;
}

/**
 * The sums of a table over the dimensions not given (R's `margin.table()` / `marginSums()`): with no margin, the total
 * as a table of no dimension (`counts` of one value).
 *
 * @example
 * ```ts
 * const t = { counts: [3, 4, 5, 4, 1, 0], dim: [3, 2], names: ["a", "b"] };
 * marginTable(t, 1).counts; // [7, 5, 5]
 * marginTable(t).counts; // [17]
 * ```
 *
 * @category Descriptive statistics
 */
export function marginTable(table: TableInput, margin?: readonly (string | number)[] | string | number): ContingencyTable {
  const t = asTable(table, "marginTable");
  const keep = margin === undefined ? [] : dimsOf(t, Array.isArray(margin) ? margin : [margin as string | number], "marginTable");
  const dim = keep.map((j) => t.dim[j]!);
  const st = strides(dim);
  const counts = new Array<number>(dim.reduce((a, b) => a * b, 1)).fill(0);
  t.counts.forEach((v, pos) => {
    const idx = indexOf(pos, t.dim);
    counts[keep.reduce((a, j, m) => a + idx[j]! * st[m]!, 0)]! += v;
  });
  return { counts, dim, names: keep.map((j) => t.names[j]!), levels: keep.map((j) => t.levels[j]!.slice()) };
}

/**
 * The table divided by its total, or by the sums over the dimensions not given (proportions within each level of the
 * given dimensions). Equivalent to R's `prop.table()` / `proportions()`. NaN where a sum is 0.
 *
 * @example
 * ```ts
 * const t = { counts: [3, 4, 5, 4, 1, 0], dim: [3, 2], names: ["a", "b"] };
 * propTable(t, 1).counts; // rows sum to 1: [0.42857, 0.8, 1, 0.57143, 0.2, 0]
 * ```
 *
 * @category Descriptive statistics
 */
export function propTable(table: TableInput, margin?: readonly (string | number)[] | string | number): ContingencyTable {
  const t = asTable(table, "propTable");
  const keep = margin === undefined ? [] : dimsOf(t, Array.isArray(margin) ? margin : [margin as string | number], "propTable");
  const m = marginTable(t, keep.map((j) => j + 1));
  const st = strides(m.dim);
  const counts = t.counts.map((v, pos) => {
    const idx = indexOf(pos, t.dim);
    return v / m.counts[keep.reduce((a, j, k) => a + idx[j]! * st[k]!, 0)]!;
  });
  return { ...t, counts };
}
