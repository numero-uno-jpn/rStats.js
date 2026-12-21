// W3 batch 4, mv-2: the subset analyses of fuzz1351-multivariate-ca cases 513, 566, 577: the singular values of
// Greenacre and Pardo's subset matrix (the indicator's columns of the subset, centred and weighted with the full
// masses) beside R's sv, and the full analysis's J - Q
import { svd } from "../../../src/linalg/svd.js";
import { cases, nums } from "./fx.mts";
const cs = cases("fuzz1351-multivariate-ca");
for (const i of [513, 566, 577]) {
  const c = cs[i]!; const d = (c.input as any).data as Record<string, unknown>;
  const cols = Object.keys(d); const n = [d[cols[0]!]].flat().length;
  const rows = Array.from({ length: n }, (_, r) => cols.map((k) => String([d[k]].flat()[r])));
  const levels = cols.map((_, j) => Array.from(new Set(rows.map((r) => r[j]!))).sort());
  const cats = levels.flatMap((ls, j) => ls.map((l) => ({ j, l })));
  const sub = nums((c.opts as any).subsetcat).map((v) => v - 1);
  const Q = cols.length, J = cats.length;
  const Z = rows.map((r) => cats.map((ct) => (r[ct.j] === ct.l ? 1 : 0)));
  const total = n * Q;
  const cm = cats.map((_, k) => Z.reduce((s, r) => s + r[k]!, 0) / total);
  const rm = 1 / n;
  const S = Z.map((r) => sub.map((k) => (r[k]! / total - rm * cm[k]!) / Math.sqrt(rm * cm[k]!)));
  const dec = svd(S);
  // Burt of the subset with the full margins: B_sub = Z_sub' Z_sub / (n Q)^2 ... (its singular values are those of S squared)
  const r = c.r.value as any;
  console.log(`#${i}`, c.opts.lambda, "Q", Q, "J", J, "J-Q", J - Q, "subset", sub.map((k) => `${cols[cats[k]!.j]}:${cats[k]!.l}`).join(","), "n", n);
  console.log("   S sv  ", dec.d.map((v: number) => v.toPrecision(8)).join(" "));
  console.log("   S sv^2", dec.d.map((v: number) => (v * v).toPrecision(8)).join(" "));
  console.log("   R sv  ", r ? nums(r.sv).map((v) => v.toPrecision(8)).join(" ") : c.r.error, "inertia.e", r ? nums(r["inertia.e"]).map((v) => v.toPrecision(6)).join(" ") : "", "inertia.t", r ? nums(r["inertia.t"]) : "");
  const full = svd(Z.map((row) => cats.map((_, k) => (row[k]! / total - rm * cm[k]!) / Math.sqrt(rm * cm[k]!)))).d;
  console.log("   full sv", full.map((v: number) => v.toPrecision(8)).join(" "), "sv^2", full.map((v: number) => (v * v).toPrecision(8)).join(" "));
  const adj = full.map((v: number) => v * v).filter((l: number) => l > 1 / Q).map((l: number) => ((Q / (Q - 1)) * (l - 1 / Q)));
  const adjS = dec.d.map((v: number) => v * v).filter((l: number) => l > 1 / Q).map((l: number) => ((Q / (Q - 1)) * (l - 1 / Q)));
  console.log("   adjusted sqrt-inertia: full", adj.map((v: number) => v.toPrecision(8)).join(" "), "subset", adjS.map((v: number) => v.toPrecision(8)).join(" "));
  console.log("   empty subset cats among rows:", sub.filter((k) => Z.every((row) => row[k] === 0)).length, "rows with no subset cat:", Z.filter((row) => sub.every((k) => row[k] === 0)).length);
}
