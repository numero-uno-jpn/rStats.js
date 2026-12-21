// Item 2: R's tsclean of "odd 47 one inside" (02b): which set of removed values gives R's replacements?
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const num = (s: string): number => (s === "NA" ? NaN : Number(s));
const b = readFileSync("experiments/w147/w1num2/02b-nainterp-cases.txt", "utf8").split(/^== /m).find((s) => s.startsWith("odd 47 one inside"))!;
const lines = b.split("\n"); const get = (k: string): number[] => lines.find((s) => s.startsWith(k + " "))!.slice(k.length + 1).trim().split(/\s+/).map(num);
const x = get("x"), tc = get("tsclean");
console.log("R at 19, 28, 31:", tc[19], tc[28], tc[31]);
for (const set of [[19, 28, 31], [28, 31], [19, 28], [19, 31]]) {
  const y = x.map((v, i) => (set.includes(i) ? NaN : v)); const f = A.naInterp(y, { frequency: 12 });
  console.log(JSON.stringify(set), f[19], f[28], f[31]);
}
// the outliers of R's (tsoutliers of x): ours
console.log(JSON.stringify(A.tsoutliers(x, { frequency: 12 })));
{
  const xi = A.naInterp(x, { frequency: 12 });
  const f = A.naInterp(xi.map((v: number, i: number) => ([28, 31].includes(i) ? NaN : v)), { frequency: 12 });
  console.log("from the interpolated series:", f[28], f[31]);
  const z = x.map((v, i) => (i === 28 ? f[28] : i === 31 ? f[31] : v));
  console.log("then 19:", A.naInterp(z, { frequency: 12 })[19]);
}
for (let e = 0; e < x.length; e++) {
  if ([19, 28, 31].includes(e)) continue;
  const f = A.naInterp(x.map((v, i) => ([19, 28, 31, e].includes(i) ? NaN : v)), { frequency: 12 });
  if (Math.abs(f[28] - tc[28]!) < 1e-6) console.log("extra", e, f[28], f[31], f[e], "R", tc[e]);
}
{
  const lin = (v: number[]): number[] => {
    const idx = v.map((z, i) => (Number.isNaN(z) ? -1 : i)).filter((i) => i >= 0);
    return v.map((z, i) => {
      if (!Number.isNaN(z)) return z;
      if (i < idx[0]!) return v[idx[0]!]!; if (i > idx[idx.length - 1]!) return v[idx[idx.length - 1]!]!;
      let k = 0; while (idx[k + 1]! < i) k++; const a = idx[k]!, bb = idx[k + 1]!;
      return v[a]! + ((v[bb]! - v[a]!) * (i - a)) / (bb - a);
    });
  };
  const xi = A.naInterp(x, { frequency: 12 });
  const dec = A.mstl(xi, { frequency: 12, robust: true });
  const sa = xi.map((v: number, i: number) => v - dec.seasonal[i]);
  const l = lin(sa.map((v: number, i: number) => ([28, 31].includes(i) ? NaN : v)));
  console.log("seasadj linear + seasonal:", l[28] + dec.seasonal[28], l[31] + dec.seasonal[31], "R", tc[28], tc[31]);
  const l2 = lin(x.map((v, i) => ([19, 28, 31].includes(i) ? NaN : v)));
  console.log("x linear:", l2[28], l2[31], l2[19]);
  const l3 = lin(xi.map((v: number, i: number) => ([28, 31].includes(i) ? NaN : v)));
  console.log("xi linear:", l3[28], l3[31]);
}
{
  const ni = (v: number[], set: number[]): number[] => A.naInterp(v.map((z, i) => (set.includes(i) ? NaN : z)), { frequency: 12 });
  const x1 = ni(x, [19, 31]);
  const x2 = ni(x1, [28, 31]);
  console.log("hypothesis (pass 2 on the filled series):", x2[28], x2[31], "R", tc[28], tc[31]);
  const z = x.map((v, i) => (i === 28 ? x2[28]! : i === 31 ? x2[31]! : v));
  console.log("tsclean at 19:", A.naInterp(z, { frequency: 12 })[19], "R", tc[19]);
}
