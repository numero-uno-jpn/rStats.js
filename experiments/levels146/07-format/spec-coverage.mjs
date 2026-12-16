// 1.46.0 (b): which contracts list the result field dataUsage, against the functions that report it
// (experiments/levels146/06-datausage/targets.json). Usage: node experiments/levels146/07-format/spec-coverage.mjs
import { readFileSync } from "node:fs";

const catalog = JSON.parse(readFileSync("spec/rstats-cs/catalog.json", "utf8")).catalog;
const targets = JSON.parse(readFileSync("experiments/levels146/06-datausage/targets.json", "utf8"));
const byName = new Map(targets.map((t) => [t.name, t]));
const withField = new Set();
for (const entry of catalog) {
  const spec = JSON.parse(readFileSync(`spec/rstats-cs/${entry.spec}`, "utf8"));
  if (spec.result.fields.some((f) => f.id === "dataUsage")) withField.add(entry.name);
}
const missing = targets.filter((t) => !withField.has(t.name));
const extra = [...withField].filter((n) => !byName.has(n));
console.log(`targets ${targets.length}; contracts with dataUsage ${withField.size}; targets without it ${missing.length}; non-targets with it ${extra.length}`);
for (const t of missing) console.log(`  missing: ${t.name} (${t.class}, ${t.returns}, ${t.file})`);
for (const n of extra) console.log(`  extra: ${n}`);
