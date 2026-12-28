// node summary.mjs a.json b.json ...: how often each search ends below the best of the three, and the time
import { readFileSync } from "node:fs";
const all = process.argv.slice(2).flatMap((f) => JSON.parse(readFileSync(f, "utf8")));
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const line = (name, r) => {
  const best = r.map((e) => Math.max(e.now ?? -Infinity, e.trial ?? -Infinity, e.dense ?? -Infinity));
  const below = (k, d) => r.filter((e, i) => best[i] - (e[k] ?? -Infinity) > d).length;
  const t = (j) => { const v = r.map((e) => e.ms[j]).sort((a, b) => a - b); return `${mean(v).toFixed(1)}/${v.at(-1).toFixed(0)}`; };
  console.log(name.padEnd(12), String(r.length).padStart(5), "| now  >.001", below("now", 1e-3), ">.25", below("now", 0.25), ">1", below("now", 1), "none", r.filter((e) => e.now === null).length, "ms", t(0), "| trial >.001", below("trial", 1e-3), ">.25", below("trial", 0.25), ">1", below("trial", 1), "none", r.filter((e) => e.trial === null).length, "ms", t(1), "| trial below now >1e-6", r.filter((e) => (e.now ?? -Infinity) - (e.trial ?? -Infinity) > 1e-6).length);
};
line("all", all);
for (const key of ["model", "kind", "m"]) for (const v of [...new Set(all.map((e) => e[key]))].sort()) line(String(v), all.filter((e) => e[key] === v));
console.log("errors", [...new Set(all.map((e) => e.err).filter(Boolean))]);
const worse = all.filter((e) => (e.now ?? -Infinity) - (e.trial ?? -Infinity) > 1e-4).sort((a, b) => (b.now - (b.trial ?? -1e9)) - (a.now - (a.trial ?? -1e9)));
for (const e of worse.slice(0, 12)) console.log(e.model, e.kind, "m", e.m, "n", e.n, "now", e.now, "trial", e.trial, "dense", e.dense, JSON.stringify(e.par.map((p) => p && [p.alpha, p.beta, p.gamma, p.phi].filter((v) => v !== undefined).map((v) => +v.toFixed(4)))));
