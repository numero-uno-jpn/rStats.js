// node r-summary.mjs <out.csv> <b*.json...>: R's log-likelihoods of the series of again.ts beside those of 1.51.1 and now
import { readFileSync } from "node:fs";
const all = process.argv.slice(3).flatMap((f) => JSON.parse(readFileSync(f, "utf8"))), R = readFileSync(process.argv[2], "utf8").trim().split("\n").slice(1).map((l) => l.split(",").map((v) => v.replaceAll('"', "")));
const rows = R.map(([id, ll, code, error]) => ({ ...all[Number(id)], R: Number(ll.trim() === "NA" ? NaN : ll), code, error })), ok = rows.filter((e) => !Number.isNaN(e.R)), c = (f) => ok.filter(f).length;
console.log("series", rows.length, "R's errors", rows.length - ok.length, [...new Set(rows.filter((e) => Number.isNaN(e.R)).map((e) => e.error))].join("; "));
for (const k of ["old", "now"]) console.log(k, "R higher by >.01:", c((e) => e.R > e[k] + 0.01), ">.25:", c((e) => e.R > e[k] + 0.25), "| R lower by >.01:", c((e) => e.R < e[k] - 0.01), ">.25:", c((e) => e.R < e[k] - 0.25), "| within .01:", c((e) => Math.abs(e.R - e[k]) <= 0.01));
for (const e of ok.filter((e) => e.R > e.now + 0.01).slice(0, 5)) console.log("  ", e.p, e.q, e.n, "R", e.R.toFixed(3), "1.51.1", e.old.toFixed(3), "now", e.now.toFixed(3));
