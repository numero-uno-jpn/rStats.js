// A1 item 2 (mv-2): R's mjca with subsetcat on the designed table of 09-mjca-subset.R against rStats.js, and the
// candidate rules for the subset analyses (indicator: the full analysis; Burt: the rows' coordinates; adjusted: the
// inertias) computed from the indicator matrix
import { readFileSync } from "node:fs";
import { mjca } from "../../../src/multivariate/mjca.js";
import { svd } from "../../../src/linalg/svd.js";
const R = JSON.parse(readFileSync("experiments/w148/a1/09-mjca-subset.txt", "utf8"));
const rows = (R.data as Record<string, string>[]).map((r) => [r.A!, r.B!, r.C!]);
const frame = { rows: null, cols: ["A", "B", "C"], values: rows };
const n = rows.length, Q = 3;
const cats = [["a1", "a2"], ["b1", "b2", "b3"], ["c1", "c2"]].flatMap((ls, j) => ls.map((l) => ({ j, l })));
const Z = rows.map((r) => cats.map((c) => (r[c.j] === c.l ? 1 : 0)));
const num = (v: unknown): number[] => [v].flat().map(Number);
const f = (a: number[], k = 6): string => a.map((v) => v.toFixed(k)).join(" ");
for (const lambda of ["indicator", "Burt", "adjusted"] as const) {
  for (const key of ["full", "sub1", "sub2"] as const) {
    const r = R[lambda][key]; const sub = key === "full" ? undefined : key === "sub1" ? [1, 3, 4, 6, 7] : [1, 3, 4, 7];
    let js: any; try { js = mjca(frame, { lambda, ...(sub ? { subsetcat: sub } : {}) }); } catch (e) { js = { error: (e as Error).message }; }
    console.log(`${lambda} ${key}: R sv ${r.error ?? f(num(r.sv))} | rStats sv ${js.error ?? f(js.sv)}`);
    if (!r.error && !js.error) {
      console.log(`   R inertia.t ${Number(r["inertia.t"]).toFixed(6)} e ${f(num(r["inertia.e"]))} | rStats ${js.inertiaT.toFixed(6)} e ${f(js.inertiaE)}`);
      const rd = r.rowdim as number[]; const rr = num(r.rowcoord);
      const rrow = (i: number): number[] => Array.from({ length: rd[1]! }, (_, j) => rr[i + j * rd[0]!]!);
      const jr = js.rowcoord.values as number[][];
      for (const i of [0, 2, 5, 6]) console.log(`   row ${i + 1} R ${f(rrow(i))} | rStats ${f(jr[i]!.map(Number))}`);
    }
  }
}
// the subset matrix S (indicator columns of the subset with the full masses) for sub1 and sub2, its sv and sv^2
for (const sub of [[1, 3, 4, 6, 7], [1, 3, 4, 7]]) {
  const total = n * Q; const cm = cats.map((_, k) => Z.reduce((s, r) => s + r[k]!, 0) / total); const rm = 1 / n;
  const S = Z.map((r) => sub.map((k1) => (r[k1 - 1]! / total - rm * cm[k1 - 1]!) / Math.sqrt(rm * cm[k1 - 1]!)));
  const d = svd(S);
  console.log(`S ${sub}: sv ${f(d.d)} sv^2 ${f(d.d.map((v: number) => v * v))}`);
  // the subset's row standard coordinates u / sqrt(r) and principal u d / sqrt(r)
  for (const i of [0, 2, 5, 6]) console.log(`   row ${i + 1} u/sqrt(r) ${f(d.u![i]!.slice(0, 3).map((v: number) => v / Math.sqrt(rm)))}`);
}
