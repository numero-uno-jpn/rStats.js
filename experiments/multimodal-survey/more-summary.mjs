// node more-summary.mjs <out files>: the cases of more.ts by label
import { readFileSync } from "node:fs";
const rows = process.argv.slice(2).flatMap((f) => JSON.parse(readFileSync(f, "utf8")).map((r) => ({ ...r, gap: r.gap ?? -Infinity })));
const line = (name, a) => console.log(name.padEnd(22), String(a.length).padStart(5), ">.01", a.filter((r) => r.gap > 0.01).length, ">.25", a.filter((r) => r.gap > 0.25).length, "max", Math.max(...a.map((r) => r.gap)).toFixed(3), "ms", (a.reduce((s, r) => s + r.ms, 0) / a.length).toFixed(0), "max ms", Math.max(...a.map((r) => r.ms)).toFixed(0));
line("all", rows);
for (const k of ["label", "shape"]) for (const v of [...new Set(rows.map((r) => r[k]))].sort()) line(`  ${v}`, rows.filter((r) => r[k] === v));
