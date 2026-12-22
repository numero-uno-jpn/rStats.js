// The times (ms) of the functions of bits2.mjs by two bundles, the least of the runs: node times.mjs <prefix a>,.. <prefix b>,..
import { readFileSync } from "node:fs";
const G = ["cov", "tables", "clm", "meta", "surv", "reg", "other"];
const load = (ps) => { const o = {}; for (const p of ps.split(",")) for (const g of G) for (const [k, v] of Object.entries(JSON.parse(readFileSync(`${p}-${g}.txt.times`, "utf8")))) o[k] = Math.min(o[k] ?? Infinity, v); return o; };
const a = load(process.argv[2]), b = load(process.argv[3]);
for (const [k, v] of Object.entries(a).sort((x, y) => y[1] - x[1])) if (v > 8) console.log(k.padEnd(34), v.toFixed(0).padStart(6), b[k].toFixed(0).padStart(6), `${((b[k] / v - 1) * 100).toFixed(0)}%`.padStart(6));
