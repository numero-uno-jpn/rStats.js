// mjca with subsetcat on two designed tables (1.48.0 A1, W3 mv-2 of 1.47.0): the ca package's values
// (test/fixtures/mjcaSubset.json from oracle/mjcaSubset.R) against rStats.js. The Burt subset analysis's singular
// values, inertias and column coordinates are R's; the adjusted subset's total inertia is R's (Q/(Q-1) times the subset
// Burt matrix's inertia less that of its diagonal blocks); R's indicator subset analysis mixes the full analysis's
// singular values with the subset's rows (D1558), and R's Burt subset rows leave out the subset's centring (D1559).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mjca } from "../src/entries/multivariate.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const fx = JSON.parse(readFileSync(new URL("./fixtures/mjcaSubset.json", import.meta.url), "utf8"));
const SUBSETS: Record<string, Record<string, number[]>> = { t3: { sub1: [1, 3, 4, 6, 7], sub2: [1, 3, 4, 7] }, t4: { sub1: [1, 3, 4, 6, 8], sub2: [1, 3, 4, 6, 7, 8, 9] } };
const nums = (v: unknown): number[] => [v].flat().map(Number);
const close = (a: readonly number[], b: readonly number[], tol: number): boolean => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]!) <= tol * Math.max(1, Math.abs(b[i]!)));
const table = (t: string): Any => {
  const rows = (fx[t].data as Record<string, string>[]);
  const cols = Object.keys(rows[0]!);
  return { rows: null, cols, values: rows.map((r) => cols.map((k) => r[k]!)) };
};
/** column j of R's column-major matrix */
const column = (r: Any, field: "rowcoord" | "colcoord", j: number): number[] => {
  const d = r[field === "rowcoord" ? "rowdim" : "coldim"] as number[]; const v = nums(r[field]);
  return Array.from({ length: d[0]! }, (_, i) => v[i + j * d[0]!]!);
};
const sameUpToSign = (a: readonly number[], b: readonly number[], tol: number): boolean => close(a, b, tol) || close(a.map((v) => -v), b, tol);

describe("mjca with subsetcat (ca package)", () => {
  for (const t of ["t3", "t4"]) {
    for (const sub of ["sub1", "sub2"]) {
      it(`${t} ${sub}: the Burt subset's sv, inertias and columns are R's; its rows are R's less the subset's centring (D1559)`, () => {
        const r = fx[t].Burt[sub];
        const f = mjca(table(t), { lambda: "Burt", subsetcat: SUBSETS[t]![sub]! });
        expect(close(f.sv, nums(r.sv), 1e-10)).toBe(true);
        expect(Math.abs(f.inertiaT - Number(r["inertia.t"]))).toBeLessThan(1e-12);
        expect(close(f.inertiaE, nums(r["inertia.e"]), 1e-10)).toBe(true);
        const jsCols = (f.colcoord!.values as number[][]);
        const rows = f.rowcoord!.values as number[][];
        for (let j = 0; j < f.sv.length; j++) {
          const rc = column(r, "colcoord", j); const mine = jsCols.map((row) => Number(row[j]));
          const flip = close(mine, rc, 1e-8) ? 1 : -1;
          expect(close(mine.map((v) => flip * v), rc, 1e-8), `column dimension ${j + 1}`).toBe(true);
          // D1559: R's rows are rStats.js's (the subset matrix's standard row coordinates) moved by one constant
          const shift = column(r, "rowcoord", j).map((v, i) => v - flip * Number(rows[i]![j]));
          expect(Math.max(...shift) - Math.min(...shift), `row dimension ${j + 1}`).toBeLessThan(1e-8 * Math.max(1, ...shift.map(Math.abs)));
        }
      });
      it(`${t} ${sub}: indicator: R's sv are the full analysis's, its rows the subset's (D1558)`, () => {
        const r = fx[t].indicator[sub]; const full = fx[t].indicator.full;
        expect(nums(r.sv)).toEqual(nums(full.sv));
        const f = mjca(table(t), { lambda: "indicator", subsetcat: SUBSETS[t]![sub]! });
        const rows = f.rowcoord!.values as number[][];
        for (let j = 0; j < Math.min(f.sv.length, (r.rowdim as number[])[1]!); j++) {
          expect(sameUpToSign(rows.map((row) => Number(row[j])), column(r, "rowcoord", j), 1e-8), `row dimension ${j + 1}`).toBe(true);
        }
      });
    }
  }
  for (const sub of ["full", "sub1", "sub2"]) {
    it(`t4 ${sub}: the adjusted total inertia is R's`, () => {
      const r = fx.t4.adjusted[sub];
      const f = mjca(table("t4"), { lambda: "adjusted", ...(sub === "full" ? {} : { subsetcat: SUBSETS.t4![sub]! }) });
      expect(Math.abs(f.inertiaT - Number(r["inertia.t"]))).toBeLessThan(1e-12);
      // (the full analysis's adjusted singular values are R's; a subset's are not: UNRESOLVED-mv-2)
      if (sub === "full") expect(close(f.sv, nums(r.sv), 1e-10)).toBe(true);
    });
  }
});
