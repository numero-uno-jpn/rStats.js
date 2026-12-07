// R's contingency tables and the grouping of data frames on covering arrays of their options and of the classes of
// their inputs (1.35.1 P3, briefs/check-1.35.1.ja.md; experiments/fuzz1351-descriptive-tables.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-descriptive-tables.json): xtabs, ftable, addmargins, prop.table (propTable),
// marginSums (marginTable), tapply, split, aggregate, subset, merge. A table is compared by its counts (the first
// dimension fastest), dim, the names of its dimensions and its levels (all dimensions' in order); a data frame by its
// columns. The comparison is the area's (each field within 1e-6 of its largest absolute value).
import { describe, expect, it } from "vitest";
import { addmargins, aggregate, ftable, marginTable, merge, propTable, split, subset, tapply, xtabs } from "../src/entries/descriptive.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { CompareOptions, Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-descriptive-tables";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

function fieldScale(c: FuzzCase): CompareOptions {
  const fieldTol: Record<string, number> = {};
  for (const [k, e] of Object.entries((c.r.value ?? {}) as Record<string, unknown>)) {
    const finite = (Array.isArray(e) && e.every((x) => typeof x === "string" && /^(NA|NaN|-?Inf|[-+0-9.eE]+)$/.test(x)) ? nums(e) : []).filter(Number.isFinite).map(Math.abs);
    fieldTol[k] = 1e-6 * Math.min(1, finite.length === 0 ? 1 : Math.max(...finite));
  }
  return { warnings: false, fieldTol };
}
const call = (f: FuzzCall["call"]): FuzzCall => ({ call: f, options: fieldScale });
/** R's strings with its missing values ("NA") as null */
const labels = (v: unknown): (string | null)[] => (Array.isArray(v) ? v : [v]).map((x) => (x === "NA" || x === null ? null : String(x)));
const strs = (v: unknown): string[] => (v === undefined || v === null ? [] : (Array.isArray(v) ? v : [v]).map(String));
/**
 * The table input of a case (names and levels only where given; with `named`, R's names A, B, ... where not given: a
 * margin or variable named "A" needs them, and R's table always has them)
 */
const tableOf = (i: Any, named = false): Any => ({
  counts: nums(i.counts),
  dim: nums(i.dim),
  ...(i.names === undefined ? (named ? { names: nums(i.dim).map((_, k) => String.fromCharCode(65 + k)) } : {}) : { names: strs(i.names) }),
  ...(i.levels === undefined ? {} : { levels: (i.levels as unknown[]).map(strs) }),
});
const tableFields = (t: { counts: number[]; dim: number[]; names: string[]; levels: string[][] }): Fields => ({ counts: t.counts, dim: t.dim, names: t.names, levels: t.levels.flat() });
/** names and levels are compared only where the case gives them (R's table always has dimnames; rStats.js's default
 * names are empty strings and its default levels "1", "2", ...) */
const tableCall = (f: (i: Any, o: Any) => Fields): FuzzCall => ({
  call: f,
  options: (c) => ({ ...fieldScale(c), skip: [...(c.input.names === undefined ? ["names"] : []), ...(c.input.levels === undefined ? ["levels"] : [])] }),
});
const ftableCall = (f: (i: Any, o: Any) => Fields): FuzzCall => ({
  call: f,
  options: (c) => ({ ...fieldScale(c), skip: [...(c.input.names === undefined ? ["rowNames", "colNames"] : []), ...(c.input.levels === undefined ? ["rowLevels", "colLevels"] : [])] }),
});
const marginOf = (m: unknown): number | number[] | string | undefined => (m === undefined ? undefined : typeof m === "string" ? m : Array.isArray(m) && typeof m[0] === "string" && !/^[0-9]/.test(m[0]) ? (m[0] as string) : nums(m).length === 1 ? nums(m)[0]! : nums(m));
const FUNS: Record<string, (v: number[]) => number> = {
  sum: (v) => v.reduce((a, b) => a + b, 0),
  mean: (v) => v.reduce((a, b) => a + b, 0) / v.length,
  length: (v) => v.length,
};
/** A recorded number (num) or NA: the strings "e" and "E" of a column are labels, not numbers */
const NUMBER = /^(NA|NaN|-?Inf|[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?)$/;
const frame = (i: Any): Any => Object.fromEntries(Object.entries(i).map(([k, v]) => [k, Array.isArray(v) && v.length > 0 && typeof v[0] === "string" && !NUMBER.test(v[0] as string) ? labels(v) : nums(v)]));
const frameFields = (d: Any): Fields => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, Array.from(v as ArrayLike<unknown>) as never]));

const CALLS: Record<string, FuzzCall> = {
  // (ftable's names and levels are compared where the case gives them, as tableCall's)
  ftable: ftableCall((i, o) => {
    const f = ftable(tableOf(i, [o.rowVars, o.colVars].flat().some((v) => typeof v === "string")), { ...(o.rowVars === undefined ? {} : { rowVars: [o.rowVars].flat() }), ...(o.colVars === undefined ? {} : { colVars: [o.colVars].flat() }) });
    return { values: f.values.flat(), nrow: [f.values.length], rowNames: f.rowVars.map((v) => v.name), rowLevels: f.rowVars.flatMap((v) => v.levels), colNames: f.colVars.map((v) => v.name), colLevels: f.colVars.flatMap((v) => v.levels) };
  }),
  addmargins: tableCall((i, o) => tableFields(addmargins(tableOf(i), { ...(o.margin === undefined ? {} : { margin: marginOf(o.margin) as never }), ...(o.fun === undefined ? {} : { fun: FUNS[o.fun as string] }), ...(o.name === undefined ? {} : { name: o.name as string }) }))),
  proportions: tableCall((i) => tableFields(propTable(tableOf(i, typeof marginOf(i.margin) === "string"), marginOf(i.margin) as never))),
  marginSums: tableCall((i) => tableFields(marginTable(tableOf(i, typeof marginOf(i.margin) === "string"), marginOf(i.margin) as never))),
  xtabs: tableCall((i, o) => {
    const d = { g: labels(i.data.g), h: labels(i.data.h), w: nums(i.data.w) };
    const opts: Any = { ...o };
    if (o.weights !== undefined) opts.weights = typeof o.weights === "string" ? o.weights : nums(o.weights);
    if (o.levels !== undefined) opts.levels = Object.fromEntries(Object.entries(o.levels).map(([k, v]) => [k, strs(v)]));
    return tableFields(xtabs(i.formula as string, d, opts));
  }),
  tapply: call((i) => {
    const idx = (i.index as unknown[]).map(labels);
    const r = tapply(nums(i.x), idx.length === 1 ? idx[0]! : idx, FUNS[i.fun as string]!);
    return { values: r.values as number[], dim: r.dim, dimnames: r.dimnames.flat().map(String) };
  }),
  split: call((i, o) => {
    const f = (i.f as unknown[]).map(labels);
    const s = split(Float64Array.from(nums(i.x)), f.length === 1 ? f[0]! : f, o);
    return { names: [...s.keys()], lengths: [...s.values()].map((v) => v.length), values: [...s.values()].flat() };
  }),
  aggregate: call((i) => frameFields(aggregate({ x: nums(i.x) }, Object.fromEntries(Object.entries(i.by as Any).map(([k, v]) => [k, labels(v)])), FUNS[i.fun as string]! as never))),
  // (select and by name columns: their strings kept, keepStrings)
  subset: { ...call((i, o) => frameFields(subset(frame(i.data), (Array.isArray(i.keep) ? i.keep : [i.keep]).map((k: unknown) => (k === true ? true : k === false ? false : null)), o.select === undefined ? {} : { select: strs(o.select) }))), keepStrings: true },
  merge: { keepStrings: true, ...call((i, o) => {
    const opts: Any = { ...o };
    for (const k of ["by", "byX", "byY", "suffixes"]) if (o[k] !== undefined) opts[k] = strs(o[k]);
    const r = merge(frame(i.x), frame(i.y), opts);
    return { names: Object.keys(r), ...Object.fromEntries(Object.entries(r).map(([k, v]) => [`col.${k}`, Array.from(v as ArrayLike<unknown>) as never])) };
  }) },
};

// experiments/check1351-p3a-log.md section 7
const KNOWN: KnownFuzz[] = [
  { fn: "ftable", when: (c) => nums(c.input.dim).length === 1 && c.r.error !== undefined, reason: "D0401's kind: R's ftable of a one-dimensional table stops (\"attempt to set an attribute on NULL\"; with row.vars \"incorrect specification for 'row.vars'\"); rStats.js gives the table as one row" },
  { fn: "marginSums", when: (c) => c.input.margin === undefined && c.r.error?.includes("attempt to set an attribute on NULL") === true, reason: "D0401's kind: R's marginSums without a margin stops for a one-dimensional table and one whose dimensions are all 1 (\"attempt to set an attribute on NULL\"); rStats.js gives the sum" },
  { fn: "addmargins", when: (c) => typeof c.opts.margin === "string" && c.r.error !== undefined, reason: "D0401's kind: R's addmargins takes the margins by number only (its help page): a name stops (\"NA/NaN argument\"); rStats.js also takes a dimension's name" },
  { fn: "tapply", when: (c) => c.r.error?.includes("attempt to set an attribute on NULL") === true && (c.input.index as unknown[][]).every((ix) => labels(ix).every((v) => v === null)), reason: "D0401's kind: R's tapply with an index that is all NA (no level) stops (\"attempt to set an attribute on NULL\"); rStats.js returns the empty array" },
];

describe("tables and data frames on covering arrays against R (fuzz1351-descriptive-tables)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
