// node dump.mjs <lib> <state.json> <part> <parts> <fn> <regexp of the difference>: one JSON line per case, both answers
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
const src = `${homedir()}/repos/rstats-fuzz-more/src`;
const { makeCase } = await import(`${src}/cases.mjs`);
const { compareCase } = await import(`${src}/compare.mjs`);
const { JsEngine, REngine } = await import(`${src}/engines.mjs`);
const [lib, path, part, parts, fn, text] = process.argv.slice(2);
const { functions } = JSON.parse(readFileSync(path, "utf8"));
const re = new RegExp(text);
const seeds = Object.entries(functions[fn].found).filter(([, how]) => re.test(how)).filter((_, i) => i % Number(parts) === Number(part));
const js = new JsEngine(lib), r = new REngine({ image: "rstats-oracle-amd64:4.6.2-w147b", every: 1500 });
const num = (_, v) => (typeof v === "number" && !Number.isFinite(v) ? String(v) : v);
for (const [seed, before] of seeds) {
  const c = makeCase(fn, Number(seed)), [a, b] = await Promise.all([js.run(c), r.run(c)]);
  console.log(JSON.stringify({ seed, before, after: compareCase(c, a, b).signature ?? "none", args: c.args, quirks: c.quirks, frames: c.frames, js: a, r: b }, num));
}
process.exit(0);
