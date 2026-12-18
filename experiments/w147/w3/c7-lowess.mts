// rStats.js on 07-lowess-ties.R's calls (the fixture's largeN case of fuzz1351-smoothing-fns), compared with R's lines
import { readFileSync } from "node:fs";
import { lowess } from "../../../src/entries/descriptive.js";
import { cases, nums } from "./fx.mjs";
const c = cases("fuzz1351-smoothing-fns")[826]!;
const x = nums(c.input.x), y = nums(c.input.y);
const R = Object.fromEntries(readFileSync("experiments/w147/w3/07-lowess-ties.txt", "utf8").split("\n").filter((l) => l.startsWith("iter")).map((l) => { const p = l.trim().split(/\s+/); return [`${p[0]} ${p[1]}`, p.slice(2).map(Number)]; }));
const at = [1, 2, 6, 100, 1000, 2500, 5000, 7500, 9999, 10000];
for (let it = 0; it <= 3; it++) for (const dl of [undefined, 0, 1e-9]) {
  const r = lowess(x, y, { iter: it, ...(dl === undefined ? {} : { delta: dl }) }).y;
  const lab = `iter=${it} delta=${dl === undefined ? "default" : dl === 0 ? "0" : "1e-09"}`;
  const rv = R[lab]!;
  console.log(lab, "max rel", Math.max(...at.map((k, j) => Math.abs(r[k - 1]! - rv[j]!) / Math.abs(rv[j]!))).toExponential(2));
}
const full = readFileSync("experiments/w147/w3/07-lowess-ties.txt", "utf8").split("\n").find((l) => l.startsWith("full0"))!.trim().split(/\s+/).slice(1).map(Number);
const ours = lowess(x, y, { iter: 0 });
const bad = full.map((v, k) => [k, Math.abs(ours.y[k]! - v)] as const).filter(([, d]) => d > 1e-12);
console.log("differing", bad.length, "first", bad.slice(0, 5).map(([k, d]) => `${k}:${ours.x[k]} ${d.toExponential(2)}`).join(", "));
const k0 = bad[0]![0];
for (let k = k0 - 12; k < k0 + 14; k++) console.log(k, ours.x[k], ours.y[k], full[k]);
