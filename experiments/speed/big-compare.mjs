// node big-compare.mjs <dir>: the times here and in R, the largest ratio first
import { readFileSync } from "node:fs";
const dir = process.argv[2], R = new Map(readFileSync(`${dir}/r.csv`, "utf8").trim().split("\n").slice(1).map((l) => { const [k, v] = l.replaceAll('"', "").split(","); return [k, Number(v)]; }));
for (const { id, ms, R: r, x } of JSON.parse(readFileSync(`${dir}/js.json`, "utf8")).filter((e) => e.ms !== undefined).map((e) => ({ ...e, R: R.get(e.id), x: e.ms / R.get(e.id) })).sort((a, b) => b.x - a.x)) console.log(id.padEnd(18), `${ms.toFixed(1)} ms`.padStart(12), `R ${r?.toFixed(1)}`.padStart(12), `${x.toFixed(2)}x`.padStart(9));
