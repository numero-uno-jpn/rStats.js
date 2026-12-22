// cor, cov, covWt and cov2cor of data frames (1.48.0 B9, rStats Studio's feedback on 1.47.0): named matrices with the
// columns' names, as R's dimnames, against test/fixtures/corFrame.json (oracle/corFrame.R; experiments
// experiments/w148/b9/02-cor-dataframe.txt and 02b), and format() of them.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cor, cov } from "../src/descriptive/cov.js";
import { covWt, cov2cor } from "../src/multivariate/princomp.js";
import { format } from "../src/format/index.js";
import type { NamedMatrix } from "../src/models/aovTables.js";
import type { DataFrame } from "../src/models/modelFrame.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const fx = JSON.parse(readFileSync(new URL("./fixtures/corFrame.json", import.meta.url), "utf8")) as Record<string, { value: Any; warnings: string[] }>;

const d = { a: [1, 2, 3, 4, 5], b: [2, 1, 4, 3, 6], c: [3, 5, 4, 8, 7] };
const d2 = { u: [5, 3, 4, 1, 2], v: [1, 1, 2, 3, 5] };
const dn = { a: [1, 2, null, 4, 5, 6], b: [2, 1, 4, null, 6, 5], c: [3, 5, 4, 8, 7, NaN] };
const dl = { a: [1, 2, 3, 4], l: [true, false, true, true] };
const dc = { a: [1, 2, 3], s: ["x", "y", "z"] };
const dk = { "x 1": [1, 2, 3, 4], "2y": [4, 3, 3, 1] };
const wt = [1, 2, 1, 2, 4];
const first3 = (f: Record<string, readonly (number | string | boolean | null)[]>): DataFrame => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.slice(0, 3)]));

const num = (s: string): number => (s === "NA" || s === "NaN" ? NaN : Number(s));
/** 1e-14 relative (2e-16 absolute near 0): the double-double Pearson sums of rStats.js and R's long double differ in the last bits */
function expectNamed(got: NamedMatrix, want: Any, label: string): void {
  // (jsonlite's auto_unbox writes a vector of one as a scalar)
  expect(got.rowNames, label).toEqual([want.rowNames].flat());
  expect(got.colNames, label).toEqual([want.colNames].flat());
  const rows = (want.values as unknown[]).map((r) => [r].flat().map((v) => num(v as string)));
  expect(got.values.length, label).toBe(rows.length);
  rows.forEach((r, i) => r.forEach((e, j) => {
    const a = got.values[i]![j]!;
    if (Number.isNaN(e)) expect(Number.isNaN(a), `${label} [${i},${j}]`).toBe(true);
    else expect(Math.abs(a - e), `${label} [${i},${j}] ${a} vs ${e}`).toBeLessThanOrEqual(1e-14 * Math.abs(e) + 2e-16);
  }));
}
const err = (key: string): string => fx[key]!.value.error;

describe("cor and cov of data frames (1.48.0)", () => {
  it("named matrices as R's, by the columns' names", () => {
    expectNamed(cor(d), fx.cor!.value, "cor");
    expectNamed(cov(d), fx.cov!.value, "cov");
    expectNamed(cor(d, d2), fx.cor_d_d2!.value, "cor(d, d2)");
    expectNamed(cov(d, d2), fx.cov_d_d2!.value, "cov(d, d2)");
    expectNamed(cor(d2, d), fx.cor_d2_d!.value, "cor(d2, d)");
    expectNamed(cor({ a: d.a }), fx.cor_one!.value, "one column");
    expectNamed(cor(dk), fx.cor_names!.value, "names kept as given");
  });
  it("method and use", () => {
    expectNamed(cor(d, { method: "spearman" }), fx.cor_spearman!.value, "spearman");
    expectNamed(cor(d, { method: "kendall" }), fx.cor_kendall!.value, "kendall");
    expectNamed(cov(d, { method: "spearman" }), fx.cov_spearman!.value, "cov spearman");
    expectNamed(cov(d, { method: "kendall" }), fx.cov_kendall!.value, "cov kendall");
    expectNamed(cor(d, d2, { method: "kendall" }), fx.cor_d_d2_kendall!.value, "kendall of two");
    expectNamed(cor(dn, { use: "pairwise.complete.obs" }), fx.cor_na_pairwise!.value, "pairwise");
    expectNamed(cor(dn, { use: "complete.obs" }), fx.cor_na_complete!.value, "complete");
    expectNamed(cor(dn, { use: "na.or.complete" }), fx.cor_na_or_complete!.value, "na.or.complete");
    expectNamed(cov(dn, { use: "pairwise.complete.obs" }), fx.cov_na_pairwise!.value, "cov pairwise");
    expectNamed(cor(dn, { method: "spearman", use: "pairwise.complete.obs" }), fx.cor_na_spearman_pairwise!.value, "spearman pairwise");
    // the options also in third place, after a second data frame, and abbreviated (as R's match.arg)
    expectNamed(cor(d, d2, { method: "k" }), fx.cor_d_d2_kendall!.value, "abbreviated");
    expect(() => cor(dn, { use: "all.obs" })).toThrow(err("cor_na_all_obs"));
    expect(() => cov(d, { method: "kendall", use: "pairwise.complete.obs" })).toThrow(err("cov_pairwise_kendall"));
    // (use "everything" with a missing value: NaN entries, the diagonal too, as for a matrix: D0397, D1445)
    expect(cor(dn).values.flat().every(Number.isNaN)).toBe(true);
  });
  it("booleans are 1 and 0, null a missing value; a string column is R's error", () => {
    expectNamed(cor(dl), fx.cor_logical!.value, "logical");
    expectNamed(cov(dl), fx.cov_logical!.value, "cov logical");
    expect(() => cor(dc)).toThrow(err("cor_character"));
    expect(() => cov(dc)).toThrow(err("cov_character"));
    expect(() => cor(first3(d), dc)).toThrow(err("cor_character_y"));
    expect(() => cov(first3(d), dc)).toThrow(err("cov_character_y"));
    expect(err("cor_character")).toBe("'x' must be numeric");
    expect(() => cor(d, first3(d))).toThrow(err("cor_rows"));
    // a column of one type mixed with strings, and columns of different lengths
    expect(() => cor({ a: [1, 2, 3], m: [1, "x", 3] })).toThrow("'x' must be numeric");
    expect(() => cor({ a: [1, 2, 3], b: [1, 2] })).toThrow(RangeError);
  });
  it("degenerate shapes: no rows (NaN, R's NA) and no columns (0 x 0)", () => {
    const r = cor({ a: [], b: [] });
    expect(r.rowNames).toEqual(["a", "b"]);
    expect(r.values.flat().every(Number.isNaN)).toBe(true);
    expect(cor({})).toEqual({ rowNames: [], colNames: [], values: [] });
    expect(cov({})).toEqual({ rowNames: [], colNames: [], values: [] });
  });
  it("a data frame with a vector or a matrix is not supported (D1565)", () => {
    expect(() => cor(d as Any, d.a as Any)).toThrow(TypeError);
    expect(() => cor(d.a as Any, d as Any)).toThrow(TypeError);
    expect(() => cov(d as Any, [[1, 2], [3, 4], [5, 6], [7, 8], [9, 10]] as Any)).toThrow(TypeError);
    // an empty object in y's place is the options (no options given)
    expectNamed(cor(d, {}), fx.cor!.value, "empty options");
  });
  it("arrays keep the arrays' results", () => {
    const m = [[1, 2, 3], [2, 1, 5], [3, 4, 4], [4, 3, 8], [5, 6, 7]];
    expect(Array.isArray(cor(m))).toBe(true);
    expect(cor(m)).toEqual(cor(d).values);
    expect(cov([1, 2, 3, 4], [2, 4, 5, 9])).toBeCloseTo(3.6666666666666665, 15);
    expect(() => cor(m, { foo: 1 } as Any)).toThrow(/unknown option/);
  });
});

describe("covWt and cov2cor of data frames (1.48.0)", () => {
  const center = (got: number[] | false, want: Any): void => {
    const w = [want.center].flat().map((v) => num(v as string));
    if (got === false) expect(w).toEqual([0]);
    else got.forEach((v, i) => expect(Math.abs(v - w[i]!)).toBeLessThanOrEqual(1e-15 * Math.abs(w[i]!)));
  };
  it("named cov and cor, centre in the columns' order", () => {
    for (const [key, opts] of [["covwt", {}], ["covwt_wt_cor", { wt, cor: true }], ["covwt_ml", { method: "ML" }],
      ["covwt_center_false", { center: false }], ["covwt_center", { center: [1, 2, 3] }]] as const) {
      const got = covWt(d, opts as Any);
      const want = fx[key]!.value;
      expectNamed(got.cov, want.cov, key);
      center(got.center, want);
      expect(got.nObs).toBe(want.nObs);
      if (want.cor !== null) expectNamed(got.cor!, want.cor, `${key} cor`);
      else expect(got.cor).toBeUndefined();
      if (want.wt !== null) expect(got.wt!.map((v, i) => Math.abs(v - num(want.wt[i])))).toEqual(got.wt!.map(() => 0));
    }
    expectNamed(covWt(dl).cov, fx.covwt_logical!.value.cov, "logical");
    const w0 = covWt(first3(d), { wt: [0, 1, 1], cor: true });
    expectNamed(w0.cov, fx.covwt_wt0!.value.cov, "a weight of 0");
    expectNamed(w0.cor!, fx.covwt_wt0!.value.cor, "a weight of 0, cor");
  });
  it("no rows: a p x p matrix of 0 and centre 0; one row: NaN (experiments/w148/b9/02c-covwt-frame-edges.txt)", () => {
    const r0 = covWt({ a: [], b: [] });
    expect(r0).toEqual({ cov: { rowNames: ["a", "b"], colNames: ["a", "b"], values: [[0, 0], [0, 0]] }, center: [0, 0], nObs: 0 });
    const r1 = covWt({ a: [1], b: [2] }, { cor: true });
    expect(r1.center).toEqual([1, 2]);
    expect([...r1.cov.values.flat(), ...r1.cor!.values.flat()].every(Number.isNaN)).toBe(true);
    expect(covWt({})).toEqual({ cov: { rowNames: [], colNames: [], values: [] }, center: [], nObs: 0 });
    expect(cor({ a: [1], b: [2] }).values.flat().every(Number.isNaN)).toBe(true);
  });
  it("R's error for a string column and a missing value", () => {
    expect(() => covWt(dc)).toThrow(err("covwt_character"));
    expect(() => covWt(dn)).toThrow(err("covwt_na"));
  });
  it("cov2cor keeps the names", () => {
    expectNamed(cov2cor(cov(d)), fx.cov2cor!.value, "cov2cor");
    expectNamed(cov2cor(covWt(d, { wt }).cov), fx.cov2cor_wt!.value, "cov2cor of covWt");
    expect(cov2cor([[4, 2], [2, 9]])).toEqual([[1, 1 / 3], [1 / 3, 1]]);
  });
});

describe("format() of the named matrices (1.48.0)", () => {
  it("the columns' names as the headings, as R's print of cor(d)", () => {
    const text = format(cor({ a: [1, 2, 3, 4, 5], b: [2, 1, 4, 3, 6], c: [3, 5, 4, 8, 7] }));
    const lines = text.split("\n");
    expect(lines[0]!.trim().split(/\s+/)).toEqual(["a", "b", "c"]);
    expect(lines[1]!.trim().split(/\s+/)).toEqual(["a", "1", "0.822", "0.8387"]);
    expect(text).not.toContain("[,1]");
    expect(text).not.toContain("values");
  });
  it("inside covWt's result, with a title each", () => {
    const text = format(covWt(d, { wt, cor: true }));
    expect(text).toMatch(/covariance\n\s+a\s+b\s+c\n/);
    expect(text).toMatch(/correlation\n\s+a\s+b\s+c\n/);
  });
});
