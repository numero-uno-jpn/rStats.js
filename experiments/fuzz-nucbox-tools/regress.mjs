// node regress.mjs <new lib> <fns> <from> <seconds a function> <out.jsonl>: the cases whose answer differs between
// 1.49.2 (the package) and the new library, judged by R only where they differ. One JSON line per such case, and the
// counts at the end. Same answers: every number within 1e-7 of its size, the same errors.
import { appendFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
const src = `${homedir()}/repos/rstats-fuzz-more/src`;
const { makeCase } = await import(`${src}/cases.mjs`);
const { compareCase } = await import(`${src}/compare.mjs`);
const { JsEngine, REngine } = await import(`${src}/engines.mjs`);
const [lib, fns, from, seconds, out] = process.argv.slice(2);
const older = new JsEngine("@numero-uno-jpn/rstats"), newer = new JsEngine(lib);
const r = new REngine({ image: "rstats-oracle-amd64:4.6.2-w147b", every: 1500 });
const num = (_, v) => (typeof v === "number" && !Number.isFinite(v) ? String(v) : v);
const nan = (v) => v === undefined || v === null || Number.isNaN(v);
function change(a, b) {
  for (const s of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[s], y = b[s];
    if (!x || !y) return `${s}: step only in ${x ? "old" : "new"}`;
    if (!!x.error !== !!y.error) return `${s}: ${x.error ? "error gone" : "new error"} ${(x.error ?? y.error).replace(/[-0-9.e]+/g, "#").slice(0, 80)}`;
    if (x.error) continue;
    for (const f of new Set([...Object.keys(x.fields), ...Object.keys(y.fields)])) {
      const p = x.fields[f], q = y.fields[f];
      if (nan(p) && nan(q)) continue;
      if (nan(p) !== nan(q)) return `${s}: ${f.split(":")[0]} ${nan(p) ? "NaN gone" : "new NaN"}`;
      if (p !== q && !(Math.abs(p - q) <= 1e-7 * Math.max(Math.abs(p), Math.abs(q)) + 1e-12)) return `${s}: ${f.split(":")[0]} value`;
    }
  }
  return undefined;
}
writeFileSync(out, "");
for (const fn of fns.split(",")) {
  const t0 = performance.now(), n = { fn, from: Number(from), run: 0, changed: 0, warned: 0 };
  for (let seed = Number(from); performance.now() - t0 < Number(seconds) * 1000; seed++) {
    const c = makeCase(fn, seed), [a, b] = await Promise.all([older.run(c), newer.run(c)]);
    n.run++;
    const how = change(a, b);
    const words = (z) => JSON.stringify(Object.values(z).map((s) => (s.warnings ?? []).map((w) => w.replace(/[-0-9.e]+/g, "#"))));
    if (!how) { if (words(a) !== words(b)) n.warned++; continue; }
    n.changed++;
    const R = await r.run(c), was = compareCase(c, a, R), is = compareCase(c, b, R);
    const word = (z) => (z.status !== "compared" ? z.status : z.signature ?? (z.known.length ? `known ${z.known.join()}` : "agrees"));
    appendFileSync(out, `${JSON.stringify({ fn, seed, how, was: word(was), is: word(is), args: c.args, quirks: c.quirks, old: a, new: b, r: R }, num)}\n`);
  }
  appendFileSync(out, `${JSON.stringify({ count: n })}\n`);
}
process.exit(0);
