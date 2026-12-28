import { readFileSync } from "node:fs";
const rows = process.argv.slice(2).flatMap((f) => JSON.parse(readFileSync(f, "utf8")));
const best = (e) => Math.max(e.old, e.now, e.fine), below = (a, k, by) => a.filter((e) => best(e) > e[k] + by).length;
const line = (name, a) => console.log(`${name} ${a.length}: below the best by .01 (.25): 1.51.1 ${below(a, "old", 0.01)} (${below(a, "old", 0.25)}), now ${below(a, "now", 0.01)} (${below(a, "now", 0.25)}), fine ${below(a, "fine", 0.01)}; now below 1.51.1 ${a.filter((e) => e.now < e.old - 1e-9 * Math.abs(e.old)).length}; same bits ${a.filter((e) => e.same).length}; ms ${["msOld", "msNow"].map((k) => (a.reduce((s, e) => s + e[k], 0) / a.length).toFixed(2) + " max " + Math.max(...a.map((e) => e[k])).toFixed(1)).join(" -> ")}`);
line("all", rows); for (const t of ["level", "trend", "additive", "multiplicative"]) line(" " + t, rows.filter((e) => e.type === t));
