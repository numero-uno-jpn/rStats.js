// node compare.mjs <js.json> <r-*.csv ...>: the functions slowest beside R, by the largest ratio of a case that takes 5 ms or more
import { readFileSync } from "node:fs";
const [js, ...rs] = process.argv.slice(2), r = new Map(rs.flatMap((f) => readFileSync(f, "utf8").trim().split("\n").slice(1).map((l) => { const m = /^"(.*?)","(.*)",([^,]*)$/.exec(l); return [`${m[1]} ${m[2]}`, Number(m[3])]; })));
const rows = JSON.parse(readFileSync(js, "utf8")).map((e) => ({ ...e, r: r.get(`${e.area} ${e.id}`) })), ok = rows.filter((e) => e.ms > 0 && e.r > 0);
console.log(rows.length, "cases,", ok.length, "with both times,", rows.filter((e) => e.error).length, "errors here");
const ratios = ok.map((e) => e.ms / e.r).sort((a, b) => a - b), q = (p) => ratios[Math.floor(p * (ratios.length - 1))].toFixed(3); console.log("time / R's: quartiles", q(0.25), q(0.5), q(0.75), " 95%", q(0.95), " largest", q(1), "; slower than R", ratios.filter((v) => v > 1).length);
const by = new Map(); for (const e of ok) (by.get(e.fn) ?? by.set(e.fn, []).get(e.fn)).push(e);
const worst = [...by].map(([fn, a]) => { const slow = a.filter((e) => e.ms >= 5); return { fn, n: a.length, e: slow.length ? slow.reduce((x, y) => (y.ms / y.r > x.ms / x.r ? y : x)) : undefined }; }).filter((w) => w.e && w.e.ms > 1.5 * w.e.r).sort((a, b) => b.e.ms / b.e.r - a.e.ms / a.e.r);
for (const { fn, n, e } of worst.slice(0, 60)) console.log(`${fn} (${n}): ${(e.ms / e.r).toFixed(1)}x, ${e.ms.toFixed(1)} ms, R ${e.r.toFixed(1)} ms [${e.area} ${e.id}]`);
console.log("longest here:", ok.sort((a, b) => b.ms - a.ms).slice(0, 15).map((e) => `${e.fn} ${e.ms.toFixed(0)} (R ${e.r.toFixed(0)})`).join(", "));
