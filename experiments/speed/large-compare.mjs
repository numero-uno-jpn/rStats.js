// node large-compare.mjs <dir>: the times of large.ts (js.csv) beside R's (r.csv), the largest ratio first
import { readFileSync } from "node:fs";
const read = (name) => readFileSync(`${process.argv[2]}/${name}.csv`, "utf8").trim().split("\n").map((l) => l.split(","));
const R = new Map(read("r"));
for (const [id, ms, ratio] of read("js").map(([k, v]) => [k, v, Number(v) / Number(R.get(k))]).sort((a, b) => (b[2] || 1e9) - (a[2] || 1e9))) console.log(id.padEnd(14), ms.padStart(10), "R", String(R.get(id)).padStart(8), Number.isNaN(ratio) ? "" : `${ratio.toFixed(1)}x`);
