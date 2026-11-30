// 1.29.0: contingency tables against R (experiments/core129-tables.json, core129-log.md 2)
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addmargins, ftable, marginTable, propTable, xtabs, type ContingencyTable } from "../src/descriptive/xtabs.js";

const R = JSON.parse(readFileSync(new URL("../experiments/core129-tables.json", import.meta.url), "utf8"));
const num = (v: unknown): number => (v === "NaN" ? NaN : (v as number));
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);

function same(got: ContingencyTable, want: { counts: unknown; dim: unknown; names: unknown; levels: unknown }): void {
  expect(got.dim).toEqual(arr(want.dim));
  expect(got.names).toEqual(arr(want.names));
  expect(got.levels).toEqual(want.levels);
  const w = arr(want.counts).map(num);
  expect(got.counts.length).toBe(w.length);
  got.counts.forEach((v, i) => (Number.isNaN(w[i]!) ? expect(v).toBeNaN() : expect(v).toBeCloseTo(w[i]!, 13)));
}

const d = {
  a: ["x", "y", "x", "z", "y", "x", null, "z"],
  b: ["p", "q", "q", "p", "p", "q", "p", null],
  c: ["u", "u", "v", "v", "u", "v", "u", "v"],
  n: [3, 1, 2, 5, 4, 2, 7, 1],
  f: ["hi", "lo", "lo", "hi", "mid", "lo", "hi", "lo"],
};
const fLevels = { f: ["lo", "mid", "hi", "none"] };

describe("xtabs", () => {
  it("counts, sums, one and three variables", () => {
    same(xtabs("~ a + b", d), R.xt_ab);
    same(xtabs("n ~ a + b", d), R.xt_weighted);
    same(xtabs("~ a + b", d, { weights: "n" }), R.xt_weighted);
    same(xtabs("~ a", d), R.xt_one);
    same(xtabs("~ a + b + c", d), R.xt_three);
  });
  it("addNA, factor levels, numbers, fractional weights", () => {
    same(xtabs("~ a + b", d, { addNA: true }), R.xt_addNA);
    same(xtabs("~ f + c", d, { levels: fLevels }), R.xt_factor_levels);
    same(xtabs("~ f + c", d, { levels: fLevels, dropUnusedLevels: true }), R.xt_drop_unused);
    same(xtabs("~ n + c", d), R.xt_numeric_var);
    same(xtabs("~ a", d, { weights: [0.5, 1.25, 2, 0, 1, 3.5, 2, 1] }), R.xt_fractional_weights);
  });
});

describe("ftable", () => {
  const t3 = xtabs("~ a + b + c", d);
  const check = (ft: ReturnType<typeof ftable>, r: { values: number[]; nrow: number; ncol: number; row_vars: Record<string, string[]>; col_vars: Record<string, string[]> }): void => {
    expect(ft.values.length).toBe(r.nrow);
    expect(ft.values.flat()).toEqual(r.values);
    expect(ft.rowVars.map((v) => [v.name, v.levels])).toEqual(Object.entries(r.row_vars));
    expect(ft.colVars.map((v) => [v.name, v.levels])).toEqual(Object.entries(r.col_vars));
  };
  it("default, rowVars by name, rowVars and colVars by number", () => {
    check(ftable(t3), R.ftable_default);
    check(ftable(t3, { rowVars: ["c", "a"] }), R.ftable_rowvars);
    check(ftable(t3, { rowVars: [2], colVars: [1, 3] }), R.ftable_colvars);
  });
});

describe("addmargins, propTable, marginTable", () => {
  const t2 = xtabs("n ~ a + b", d);
  const t3 = xtabs("~ a + b + c", d);
  it("addmargins", () => {
    same(addmargins(t2), R.addmargins_all);
    same(addmargins(t2, { margin: 1 }), R.addmargins_1);
    same(addmargins(t2, { margin: 2 }), R.addmargins_2);
    same(addmargins(t3), R.addmargins_three);
    const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
    same(addmargins(t2, { fun: mean }), R.addmargins_mean);
  });
  it("propTable and marginTable", () => {
    same(propTable(t2), R.prop_none);
    same(propTable(t2, 1), R.prop_1);
    same(propTable(t2, "b"), R.prop_2);
    same(propTable(xtabs("n ~ f + c", d, { levels: fLevels }), 1), R.prop_zero_row);
    same(marginTable(t2, 1), R.margin_1);
    expect(marginTable(t2).counts).toEqual([R.margin_none]);
    same(marginTable(t3, [1, 3]), R.margin_13);
  });
});
