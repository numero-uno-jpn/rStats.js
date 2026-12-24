// node experiments/fix1492/K/run.mjs [--rev <commit>] [--bundle file] [--files a,b] [--cases id,id*] [--kinds AB] [--variant text]
//   [--limit seconds] [--out dir] : see README.md. At most 2 workers at a time, one per case; --part i/k runs every k-th case.
import { Worker } from "node:worker_threads";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { makeBundle } from "./bundle.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(HERE, "../../.."), argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const rev = opt("rev"), limit = 1000 * Number(opt("limit", 20)), out = resolve(opt("out", join(tmpdir(), `rstats-K-${rev ?? "now"}`)));
mkdirSync(out, { recursive: true });
const bundle = opt("bundle") ?? makeBundle(ROOT, out, rev);
const files = (opt("files") ? opt("files").split(",").map((f) => `${f}.mjs`) : readdirSync(join(HERE, "cases")).filter((f) => f.endsWith(".mjs") && !f.startsWith("_"))).map((f) => join(HERE, "cases", f));
const findings = [], coverage = {}, baseErrors = [], timeouts = [], times = {}, internal = [], reached = {};
async function part({ file, id }) {
  const t0 = performance.now(); let from = 0;
  for (;;) {
    const next = await new Promise((ok) => {
      let at = from, timer, label = "";
      const w = new Worker(join(HERE, "worker.mjs"), { workerData: { bundle: resolve(bundle), file, from, only: [id], kinds: opt("kinds"), variant: opt("variant") }, resourceLimits: { maxOldGenerationSizeMb: 1500 } });
      const arm = () => { clearTimeout(timer); timer = setTimeout(() => { timeouts.push(label); w.terminate(); ok(at + 1); }, limit); };
      arm();
      w.on("message", (x) => {
        if (x.start) { at = x.index; label = x.start; arm(); }
        if (x.base) { for (const e of x.errors) baseErrors.push(`${x.base} ${e}`); for (const f of x.called) (reached[f] ??= new Set()); }
        if (x.internal) internal.push(x.internal);
        if (x.done) { for (const f of x.called) (reached[f] ??= new Set()).add(x.done.kind); for (const f of x.findings) findings.push({ ...x.done, ...f }); for (const [f, n] of Object.entries(x.checked)) { const k = `${x.done.case}/${f}`; ((coverage[k] ??= {})[x.done.kind] ??= [0, 0]); coverage[k][x.done.kind][0]++; if (n) coverage[k][x.done.kind][1]++; } }
        if (x.end) { clearTimeout(timer); w.terminate(); ok(-1); }
      });
      w.on("error", (e) => { clearTimeout(timer); internal.push(`${label}: ${e.stack ?? e}`); ok(at + 1); });
    });
    if (next < 0) break; from = next;
  }
  if (opt("verbose")) console.error(`${id} ${Math.round((performance.now() - t0) / 1000)} s`);
  writeFileSync(join(out, "findings.jsonl"), findings.map((f) => JSON.stringify(f)).join("\n")); // so far
  times[id] = Math.round((performance.now() - t0) / 1000);
}
const queue = []; for (const file of files) for (const c of (await import(file)).default()) if (!opt("cases") || opt("cases").split(",").some((o) => c.id === o || (o.endsWith("*") && c.id.startsWith(o.slice(0, -1))))) queue.push({ file, id: c.id });
const all = queue.length, [pi, pk] = (opt("part") ?? "1/1").split("/").map(Number); // --part 3/20: every 20th case from the third
{ const keep = queue.filter((_, i) => i % pk === pi - 1); queue.length = 0; queue.push(...keep); }
await Promise.all([0, 1].map(async () => { while (queue.length) await part(queue.shift()); }));
const kinds = ["A", "B", "C", "D"], count = Object.fromEntries(kinds.map((k) => [k, Object.values(reached).filter((s) => s.has(k)).length]));
writeFileSync(join(out, "findings.jsonl"), findings.map((f) => JSON.stringify(f)).join("\n"));
writeFileSync(join(out, "coverage.json"), JSON.stringify({ count, reached: Object.fromEntries(Object.entries(reached).map(([k, s]) => [k, [...s].sort().join("")])), checked: coverage }, null, 0));
const num = (v) => typeof v === "number" ? Number(v.toPrecision(7)) : typeof v === "string" ? v.slice(0, 110) : JSON.stringify(v);
const lines = [`${Object.keys(times).length} of ${all} cases, slowest (s) ${Object.entries(times).sort((a, b) => b[1] - a[1]).slice(0, 12).map((e) => e.join(" ")).join(", ")}`, `functions called, by kind ${JSON.stringify(count)}`, `base errors ${baseErrors.length}`, ...baseErrors.map((e) => `  ${e}`), `timeouts ${timeouts.length}`, ...timeouts.map((e) => `  ${e}`), `internal ${internal.length}`, ...internal.map((e) => `  ${e}`), `findings ${findings.length}`];
const groups = new Map(); for (const f of findings) { const k = `${f.case} | ${f.kind} | ${f.fn}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(f); }
for (const [k, l] of groups) { lines.push(`${k}`); for (const f of l) lines.push(`    ${f.variant}: ${f.path} expected ${num(f.expected)} got ${num(f.got)}${f.rel !== "Infinity" ? ` rel ${Number(f.rel).toPrecision(2)}` : ""}${f.also ? ` | ${f.also.path} ${num(f.also.expected)} -> ${num(f.also.got)}` : ""} (${f.n} of ${f.of ?? 1})`); }
writeFileSync(join(out, "summary.txt"), lines.join("\n")); console.log(lines.slice(0, Number(opt("lines", 40))).join("\n")); console.log(`-> ${out}/summary.txt`);
