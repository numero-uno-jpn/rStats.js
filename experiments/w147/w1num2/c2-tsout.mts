// Item 2: tsoutliers against 02c-tsoutliers.txt (complete and with missing values)
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const num = (s: string): number => (s === "NA" ? NaN : Number(s));
for (const b of readFileSync("experiments/w147/w1num2/02c-tsoutliers.txt", "utf8").split(/^== /m).slice(1)) {
  const lines = b.split("\n"); const get = (k: string): number[] => (lines.find((s) => s.startsWith(k + " ")) ?? `${k} `).slice(k.length + 1).trim().split(/\s+/).filter((s) => s !== "").map(num);
  const x = get("x");
  const o = A.tsoutliers(x, { frequency: 12 }), o1 = A.tsoutliers(x, { frequency: 12, iterate: 1 });
  console.log(lines[0], "| R", get("index").join(","), get("replacements").map((v) => v.toFixed(6)).join(","), "| ours", o.index.map((i: number) => i + 1).join(","), o.replacements.map((v: number) => v.toFixed(6)).join(","),
    "| it1 R", get("iterate1 index").join(","), get("iterate1 replacements").map((v) => v.toFixed(6)).join(","), "ours", o1.index.map((i: number) => i + 1).join(","), o1.replacements.map((v: number) => v.toFixed(6)).join(","));
}
