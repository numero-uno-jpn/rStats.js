import { readFileSync } from "node:fs";
const rows = process.argv.slice(2).flatMap((f) => JSON.parse(readFileSync(f, "utf8"))).map((e) => ({ ...e, best: Math.max(e.now, e.trial, e.random) }));
const miss = (a, k) => `${k} ${a.filter((e) => e.best > e[k] + 0.01).length} (${a.filter((e) => e.best > e[k] + 0.25).length})`, avg = (a, f) => Math.round(a.reduce((s, e) => s + f(e), 0) / a.length);
const line = (name, a) => console.log(name, a.length, "below the best by .01 (.25):", ["now", "trial1", "trial", "random"].map((k) => miss(a, k)).join(", "), "| ms now", avg(a, (e) => e.ms), "grid", avg(a, (e) => e.msTrial[0]), "rank", avg(a, (e) => e.msTrial[1]), "searches", avg(a, (e) => e.msTrial[2]));
line("all", rows); for (const k of ["label", "m"]) for (const v of [...new Set(rows.map((e) => e[k]))].sort()) line(`  ${v}`, rows.filter((e) => e[k] === v));
