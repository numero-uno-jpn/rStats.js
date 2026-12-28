import { readFileSync } from "node:fs";
for (const f of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(f, "utf8")), ok = r.filter((e) => !e.error), done = ok.filter((e) => e.done), m = (k, a = ok) => (a.reduce((s, e) => s + e[k], 0) / a.length).toFixed(1);
  console.log(f.split("/").pop(), "fits", ok.length, "errors", r.length - ok.length, "certified", done.length, "| below the maximum by >.002", ok.filter((e) => e.best > e.ll + 2e-3).length, ">.25", ok.filter((e) => e.best > e.ll + 0.25).length, "| ms rmaMv", m("ms"), "max", Math.max(...ok.map((e) => e.ms)).toFixed(0), "certified", m("msCertified"), "evals", m("evals"), "| least blind - rmaMv", Math.min(...ok.filter((e) => e.blind != null).map((e) => e.blind)).toExponential(1));
  for (const e of r.filter((e) => e.error || e.best > e.ll + 2e-3).slice(0, 5)) console.log("  ", e.c, e.shape, e.n, e.error ?? `${e.ll.toFixed(4)} -> ${e.best.toFixed(4)} ${JSON.stringify(e.theta)} -> ${JSON.stringify(e.at)}`);
}
