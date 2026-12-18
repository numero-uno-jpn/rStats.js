// Item 2: where tsclean differs on the designed odd-length series (02b)
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const num = (s: string): number => (s === "NA" ? NaN : Number(s));
const want = process.argv[2] ?? "odd 47 one inside";
for (const b of readFileSync("experiments/w147/w1num2/02b-nainterp-cases.txt", "utf8").split(/^== /m).slice(1)) {
  const lines = b.split("\n"); if (!lines[0]!.startsWith(want)) continue;
  const get = (k: string): number[] => lines.find((s) => s.startsWith(k + " "))!.slice(k.length + 1).trim().split(/\s+/).map(num);
  const x = get("x"), tc = get("tsclean"), ni = get("na.interp");
  const ours = A.tsclean(x, { frequency: 12 }); const o = A.tsoutliers(x, { frequency: 12 });
  console.log(lines[0], "ours outliers", JSON.stringify(o.index), o.replacements.map((v: number) => v.toFixed(4)).join(","));
  x.forEach((v, i) => { if (Math.abs(tc[i]! - ours[i]!) > 1e-9 || Number.isNaN(v) || Math.abs(tc[i]! - v) > 1e-12) console.log(i, "x", v.toFixed(5), "R", tc[i]!.toFixed(5), "ours", ours[i]!.toFixed(5), "interp", ni[i]!.toFixed(5)); });
  // tsoutliers of the interpolated series (no missing)
  const o2 = A.tsoutliers(ni, { frequency: 12 }); console.log("tsoutliers of na.interp(x):", JSON.stringify(o2.index), o2.replacements.map((v: number) => v.toFixed(4)).join(","));
}
