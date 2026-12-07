// tidyr's pivot_longer and pivot_wider on covering arrays of their options and of the input axes (1.35.1 P3,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-descriptive-pivot.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-descriptive-pivot.json). A data frame is compared by its column names in order
// and its columns (numbers within 1e-14 relative: they are moved, or summarised by sum, mean or length; strings
// exactly, NA as null). tidyr's warnings are not compared here (test/pivot.test.ts compares them on fixed cases).
import { describe, expect, it } from "vitest";
import { pivotLonger, pivotWider, type DataValue, type PivotSummary } from "../src/index.js";
import { checkFuzz, nums, type FuzzCall, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-descriptive-pivot";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const NUMERIC = /^(NA|NaN|-?Inf|[-+0-9.eE]+)$/;
const strs = (v: unknown): string[] => (v === undefined || v === null ? [] : (Array.isArray(v) ? v : [v]).map(String));
/** A recorded column: numbers where its first value is one (R's num), strings otherwise ("NA" as null) */
const column = (v: unknown): DataValue[] => {
  const a = (Array.isArray(v) ? v : [v]) as unknown[];
  if (a.length > 0 && typeof a[0] === "string" && !NUMERIC.test(a[0])) return a.map((x) => (x === "NA" ? null : String(x)));
  return nums(a);
};
const frame = (d: Any): Record<string, DataValue[]> => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, column(v)]));
/** The result as R records it: the names in order and each column */
const frameFields = (d: Record<string, ArrayLike<DataValue>>): Fields => ({
  names: Object.keys(d),
  ...Object.fromEntries(Object.entries(d).map(([k, v]) => [`col.${k}`, Array.from(v) as never])),
});
/** R's records name the columns cols.<name>: the same fields as frameFields */
const prepare = (c: Any): Any => {
  const v = c.r.value as { names: unknown; cols: Record<string, unknown> } | undefined;
  if (v === undefined) return c.r;
  return { ...c.r, value: { names: v.names, ...Object.fromEntries(Object.entries(v.cols).map(([k, col]) => [`col.${k}`, col])) } };
};
const valuesOf = (v: DataValue[]): number[] => v.map((x) => (x === null ? NaN : Number(x)));
const FUNS: Record<string, PivotSummary> = {
  sum: (v) => valuesOf(v).reduce((a, b) => a + b, 0),
  mean: (v) => valuesOf(v).reduce((a, b) => a + b, 0) / v.length,
  length: (v) => v.length,
};
/** R's as.numeric on a name part: NA where it is not a number */
const asNumeric = (s: DataValue): DataValue => {
  const t = String(s).trim();
  const v = Number(t);
  return s === null || t === "" || Number.isNaN(v) ? null : v;
};
/** tidyr's argument names (names_to, ...) as rStats.js's (camelOptions converts the dotted names only) */
const tidyr = (o: Any): Any => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/_(.)/g, (_m, ch: string) => ch.toUpperCase()), v]));
/** An option that names one column or several (recorded joined by ",") */
const oneOrMany = (v: unknown): string | string[] => {
  const s = String(v).split(",");
  return s.length === 1 ? s[0]! : s;
};

const CALLS: Record<string, FuzzCall> = {
  pivot_longer: {
    call: (i, r) => {
      const o = tidyr(r);
      const opts: Any = { cols: strs(i.cols) };
      if (o.namesTo !== undefined) opts.namesTo = oneOrMany(o.namesTo);
      for (const k of ["namesPrefix", "namesSep", "namesPattern", "valuesTo", "valuesDropNa", "colsVary"]) if (o[k] !== undefined) opts[k] = o[k];
      if (o.namesTransform !== undefined) opts.namesTransform = { [String(o.namesTransform)]: asNumeric };
      return frameFields(pivotLonger(frame(i.data), opts));
    },
    prepareR: prepare,
    options: { tol: 1e-14, warnings: false },
  },
  pivot_wider: {
    call: (i, r) => {
      const o = tidyr(r);
      const opts: Any = {};
      for (const k of ["namesFrom", "valuesFrom", "idCols"]) if (o[k] !== undefined) opts[k] = oneOrMany(o[k]);
      for (const k of ["namesPrefix", "namesSep", "namesSort", "namesVary"]) if (o[k] !== undefined) opts[k] = o[k];
      if (o.valuesFill !== undefined) {
        const f = o.valuesFill;
        opts.valuesFill = typeof f === "object" && f !== null && !Array.isArray(f) ? Object.fromEntries(Object.entries(f).map(([k, v]) => [k, nums(v)[0]!])) : Array.isArray(f) ? f[0] : f;
      }
      if (o.valuesFn !== undefined) opts.valuesFn = FUNS[String(o.valuesFn)]!;
      return frameFields(pivotWider(frame(i.data), opts));
    },
    prepareR: prepare,
    options: { tol: 1e-14, warnings: false },
  },
};

const KNOWN: KnownFuzz[] = [
  { fn: "pivot_wider", when: (c) => ((c.r.warnings ?? []) as string[]).some((w) => w.includes("not uniquely identified")), reason: "D0508: a cell that several rows fill (here with id_cols naming fewer columns than identify the rows) is an error in pivotWider; tidyr warns and makes a list column" },
  { fn: "pivot_wider", when: (c) => c.opts.values_fn === "length" && typeof c.opts.values_fill === "number" && !Number.isInteger(c.opts.values_fill), reason: "D1149 (NEW-desc-1, deliberate): tidyr stops where values_fill cannot be cast to the integer column that values_fn = length makes (\"Can't convert from `fill` <double> to <integer> due to loss of precision\"); rStats.js's columns are numbers, so the fill -1.5 goes in" },
];

describe("pivot_longer and pivot_wider on covering arrays against tidyr (fuzz1351-descriptive-pivot)", () => {
  it("agrees with tidyr except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
