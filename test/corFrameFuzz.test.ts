// cor, cov, covWt and cov2cor of data frames (1.48.0 B9) on every case of the covering arrays of their array forms
// (fuzz1351: descriptive-basic and na-vec for two vectors, na-matrix for matrices, multivariate-basic for cov.wt and
// cov2cor), metamorphic: the matrix as a data frame (columns V1, V2, ...) gives the same numbers bit for bit, or the same
// error, and the names of its columns. The axes of those arrays (scale to 2^+-600, ties, weights with 0, NA, degenerate
// and constant columns, small and large n) are thus checked for the data frames without R; R's names and errors of data
// frames are in test/corFrame.test.ts.
import { describe, expect, it } from "vitest";
import { cor, cov } from "../src/descriptive/cov.js";
import { covWt, cov2cor } from "../src/multivariate/princomp.js";
import { camelOptions, fuzzCases, nums, rows } from "./helpers/fuzz.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import type { NamedMatrix } from "../src/models/aovTables.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Out = { value: unknown } | { error: string };
const run = (f: () => unknown): Out => {
  try {
    return { value: f() };
  } catch (e) {
    return { error: `${(e as Error).constructor.name}: ${(e as Error).message}` };
  }
};
const frameOf = (m: number[][], p = m[0]?.length ?? 0, prefix = "V"): DataFrame =>
  Object.fromEntries(Array.from({ length: p }, (_, j) => [`${prefix}${j + 1}`, m.map((r) => r[j]!)]));
const names = (p: number, prefix = "V"): string[] => Array.from({ length: p }, (_, j) => `${prefix}${j + 1}`);
/** The same numbers, NaN for NaN and -0 for -0 */
const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((v, k) => Object.is(v, b[k]));

function compare(label: string, arr: Out, frame: Out, rowNames: string[], colNames: string[], bad: string[]): void {
  if ("error" in arr || "error" in frame) {
    if (!("error" in arr && "error" in frame && arr.error === frame.error)) bad.push(`${label}: ${JSON.stringify(arr).slice(0, 120)} vs ${JSON.stringify(frame).slice(0, 120)}`);
    return;
  }
  const m = arr.value as number[][] | number;
  const f = frame.value as NamedMatrix;
  const values = typeof m === "number" ? [[m]] : m;
  if (!same(values.flat(), f.values.flat()) || values.length !== f.values.length) bad.push(`${label}: values differ`);
  if (JSON.stringify(f.rowNames) !== JSON.stringify(rowNames) || JSON.stringify(f.colNames) !== JSON.stringify(colNames)) bad.push(`${label}: names ${f.rowNames} / ${f.colNames}`);
}

describe("data frames give the matrices' numbers on the covering arrays (1.48.0)", () => {
  it("cov and cor of two vectors and of matrices", () => {
    const bad: string[] = [];
    let n = 0;
    for (const exp of ["fuzz1351-descriptive-basic", "fuzz1351-na-vec"]) {
      for (const c of fuzzCases(exp).filter((k) => k.fn === "cor" || k.fn === "cov")) {
        const f = c.fn === "cor" ? cor : cov;
        const o = camelOptions(c.opts) as Any;
        const x = nums(c.input.x), y = nums(c.input.y);
        compare(`${exp} ${c.fn} ${n}`, run(() => f(x, y, o)), run(() => f({ x }, { y }, o)), ["x"], ["y"], bad);
        n++;
      }
    }
    for (const c of fuzzCases("fuzz1351-na-matrix").filter((k) => k.fn === "cor" || k.fn === "cov")) {
      const f = c.fn === "cor" ? cor : cov;
      const o = camelOptions(c.opts) as Any;
      const m = rows(c.input.x, c.input.nrow as number);
      const p = m[0]?.length ?? 0;
      compare(`na-matrix ${c.fn} ${n}`, run(() => f(m, undefined, o)), run(() => f(frameOf(m), o)), names(p), names(p), bad);
      // and against a second data frame of the same rows (the rows of the result x's columns, the columns y's)
      compare(`na-matrix ${c.fn} two ${n}`, run(() => f(m, m, o)), run(() => f(frameOf(m), frameOf(m, p, "W"), o)), names(p), names(p, "W"), bad);
      n++;
    }
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(150);
  });

  it("covWt and cov2cor", () => {
    const bad: string[] = [];
    let n = 0;
    for (const c of fuzzCases("fuzz1351-multivariate-basic").filter((k) => k.fn === "cov.wt")) {
      const o = camelOptions(c.opts) as Any;
      const opts = { ...o, ...(o.wt === undefined ? {} : { wt: nums(o.wt) }), ...(Array.isArray(o.center) ? { center: nums(o.center) } : {}) };
      const m = rows(c.input.x, nums(c.input.nrow)[0]!);
      const p = m[0]?.length ?? 0;
      const a = run(() => covWt(m, opts)), f = run(() => covWt(frameOf(m), opts));
      if ("error" in a || "error" in f) compare(`cov.wt ${n}`, a, f, [], [], bad);
      else {
        const r = a.value as Any, s = f.value as Any;
        compare(`cov.wt ${n} cov`, { value: r.cov }, { value: s.cov }, names(p), names(p), bad);
        if (r.cor !== undefined || s.cor !== undefined) compare(`cov.wt ${n} cor`, { value: r.cor }, { value: s.cor }, names(p), names(p), bad);
        if (JSON.stringify(r.center) !== JSON.stringify(s.center) || r.nObs !== s.nObs || JSON.stringify(r.wt) !== JSON.stringify(s.wt)) bad.push(`cov.wt ${n}: center, nObs or wt`);
      }
      n++;
    }
    for (const exp of ["fuzz1351-multivariate-basic", "fuzz1351-na-matrix"]) {
      for (const c of fuzzCases(exp).filter((k) => k.fn === "cov2cor")) {
        const m = exp === "fuzz1351-na-matrix" ? rows(c.input.x, c.input.nrow as number) : rows(c.input.V, 3);
        const p = m.length;
        const named = { rowNames: names(p), colNames: names(p, "W"), values: m };
        compare(`${exp} cov2cor ${n}`, run(() => cov2cor(m)), run(() => cov2cor(named)), names(p), names(p, "W"), bad);
        n++;
      }
    }
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(50);
  });
});
