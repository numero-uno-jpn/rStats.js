// node only.mjs <lib> <state.json> <part> <parts> <fn> <text of the difference>: those seeds again, before -> after
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
const src = `${homedir()}/repos/rstats-fuzz-more/src`;
const { makeCase } = await import(`${src}/cases.mjs`);
const { compareCase } = await import(`${src}/compare.mjs`);
const { JsEngine, REngine } = await import(`${src}/engines.mjs`);
const [lib, path, part, parts, fn, text] = process.argv.slice(2);
const { functions } = JSON.parse(readFileSync(path, "utf8"));
const seeds = Object.entries(functions[fn].found).filter(([, how]) => how.includes(text)).filter((_, i) => i % Number(parts) === Number(part));
const js = new JsEngine(lib), r = new REngine({ image: "rstats-oracle-amd64:4.6.2-w147b", every: 1500 });
for (const [seed, before] of seeds) {
  const c = makeCase(fn, Number(seed));
  const { signature } = compareCase(c, ...(await Promise.all([js.run(c), r.run(c)])));
  console.log(`${before} -> ${signature ?? "none"}`);
}
process.exit(0);
