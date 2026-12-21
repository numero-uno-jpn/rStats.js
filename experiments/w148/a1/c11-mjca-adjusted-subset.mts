// A1 item 2 (mv-2): candidate rules for ca's adjusted subset inertias on the table of 09b-mjca-adjusted-subset.R:
// the subset matrix S (indicator columns of the subset, the full masses), the inertia of its Burt matrix S'S, the
// inertia of the diagonal blocks of S'S, and Greenacre's adjustments of S's principal inertias
import { readFileSync } from "node:fs";
import { svd } from "../../../src/linalg/svd.js";
import { mjca } from "../../../src/multivariate/mjca.js";
const R = JSON.parse(readFileSync("experiments/w148/a1/09b-mjca-adjusted-subset.txt", "utf8"));
const rows = (R.data as Record<string, string>[]).map((r) => [r.A!, r.B!, r.C!, r.D!]);
const cats = [["a1", "a2"], ["b1", "b2", "b3"], ["c1", "c2"], ["d1", "d2"]].flatMap((ls, j) => ls.map((l) => ({ j, l })));
const Z = rows.map((r) => cats.map((ct) => (r[ct.j] === ct.l ? 1 : 0)));
const n = rows.length, Q = 4, J = cats.length;
const P = Z.map((r) => r.map((v) => v / (n * Q))); const rm = 1 / n;
const c = cats.map((_, k) => P.reduce((s, r) => s + r[k]!, 0));
const f = (a: number[]): string => a.map((v) => v.toFixed(8)).join(" ");
for (const [key, sub] of [["full", [1, 2, 3, 4, 5, 6, 7, 8, 9]], ["sub1", [1, 3, 4, 6, 8]], ["sub2", [1, 3, 4, 6, 7, 8, 9]]] as const) {
  const s = sub.map((k) => k - 1);
  const S = P.map((r) => s.map((k) => (r[k]! - rm * c[k]!) / Math.sqrt(rm * c[k]!)));
  const lam = svd(S).d.filter((v: number) => v > 1e-12);
  const inB = lam.reduce((a: number, l: number) => a + l ** 4, 0);
  let diag = 0;
  for (let q = 0; q < Q; q++) {
    const cs = s.filter((k) => cats[k]!.j === q).map((k) => c[k]!);
    diag += cs.reduce((a, v) => a + (1 / Q - v) ** 2, 0) + cs.reduce((a, v) => a + v, 0) ** 2 - cs.reduce((a, v) => a + v * v, 0);
  }
  const a = R.adjusted[key];
  console.log(`${key}: R adjusted sv ${a.error ?? f(a.sv.map(Number))} inertia.t ${a["inertia.t"]}`);
  console.log(`   lambda^2 ${f(lam.map((l: number) => l * l))} | inertia(B_sub) ${inB.toFixed(8)} diag blocks ${diag.toFixed(8)} -> (Q/(Q-1))(B - diag) ${((Q / (Q - 1)) * (inB - diag)).toFixed(8)}`);
  console.log(`   (Q/(Q-1))(l^2 - 1/Q) ${f(lam.filter((l: number) => l * l > 1 / Q).map((l: number) => (Q / (Q - 1)) * (l * l - 1 / Q)))}`);
  let js: any; try { js = mjca({ rows: null, cols: ["A", "B", "C", "D"], values: rows }, { lambda: "adjusted", ...(key === "full" ? {} : { subsetcat: [...sub] }) }); } catch (e) { js = { error: (e as Error).message }; }
  console.log(`   rStats.js adjusted sv ${js.error ?? f(js.sv)} inertia.t ${js.inertiaT}`);
}
// candidate for the adjusted sv: each principal inertia less its diagonal blocks' part along the dimension,
// (Q/(Q-1)) (lambda_d^2 - v_d' D v_d), D the diagonal blocks of S'S (1/Q - c_k on the diagonal, -sqrt(c_k c_k') within a variable)
for (const [key, sub] of [["full", [1, 2, 3, 4, 5, 6, 7, 8, 9]], ["sub1", [1, 3, 4, 6, 8]], ["sub2", [1, 3, 4, 6, 7, 8, 9]]] as const) {
  const s = sub.map((k) => k - 1);
  const S = P.map((r) => s.map((k) => (r[k]! - rm * c[k]!) / Math.sqrt(rm * c[k]!)));
  const dec = svd(S); const V = dec.v!;
  const D = s.map((k) => s.map((k2) => (cats[k]!.j !== cats[k2]!.j ? 0 : k === k2 ? 1 / Q - c[k]! : -Math.sqrt(c[k]! * c[k2]!))));
  const adj = dec.d.map((l: number, d: number) => {
    const v = V.map((row: number[]) => row[d]!); let q = 0;
    for (let i = 0; i < v.length; i++) for (let j = 0; j < v.length; j++) q += v[i]! * D[i]![j]! * v[j]!;
    return (Q / (Q - 1)) * (l * l - q);
  });
  console.log(`${key}: (Q/(Q-1))(l^2 - v'Dv) ${f(adj)} | R ${R.adjusted[key].sv.join(" ")}`);
}
// candidate 2: the eigenvalues of S'S less its diagonal blocks D (the off-diagonal Burt part), times Q/(Q-1)
import { eigen } from "../../../src/linalg/eigen.js";
for (const [key, sub] of [["full", [1, 2, 3, 4, 5, 6, 7, 8, 9]], ["sub1", [1, 3, 4, 6, 8]], ["sub2", [1, 3, 4, 6, 7, 8, 9]]] as const) {
  const s = sub.map((k) => k - 1);
  const S = P.map((r) => s.map((k) => (r[k]! - rm * c[k]!) / Math.sqrt(rm * c[k]!)));
  const StS = s.map((_, a) => s.map((_, b) => S.reduce((t, row) => t + row[a]! * row[b]!, 0)));
  const M = s.map((k, a) => s.map((k2, b) => StS[a]![b]! - (cats[k]!.j !== cats[k2]!.j ? 0 : k === k2 ? 1 / Q - c[k]! : -Math.sqrt(c[k]! * c[k2]!))));
  const e = eigen(M, { symmetric: true }).values as number[];
  console.log(`${key}: (Q/(Q-1)) eig(S'S - D) ${f(e.map((v) => (Q / (Q - 1)) * v))} | R ${R.adjusted[key].sv.join(" ")}`);
}
