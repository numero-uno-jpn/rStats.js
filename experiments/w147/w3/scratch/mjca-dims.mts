// 519: the indicator's singular values (J - Q = 4 dimensions?)
import { svd } from "../../../../src/index.js";
const rows = [["a1","b2","c2"],["a1","b2","c1"],["a1","b2","c2"],["a1","b1","c1"],["a2","b1","c3"]];
const cats = ["a1","a2","b1","b2","c1","c2","c3"]; const n = 5, Q = 3;
const P = rows.map((r) => cats.map((c) => (r.includes(c) ? 1 / (n * Q) : 0)));
const rm = P.map((r) => r.reduce((a, b) => a + b)), cm = cats.map((_, j) => P.reduce((a, r) => a + r[j]!, 0));
const S = P.map((r, i) => r.map((v, j) => (v - rm[i]! * cm[j]!) / Math.sqrt(rm[i]! * cm[j]!)));
console.log((svd(S) as any).d.map((v: number) => v * v));
