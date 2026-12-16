// 1.46.0 (b): adds the result field dataUsage to the hand-written (draft) contracts of the functions that report it
// (experiments/levels146/06-datausage/targets.json). The scaffold contracts get it from scripts/rstats-cs/scaffold.mjs.
// Usage: node experiments/levels146/07-format/spec-draft-fields.mjs [--write]
import { readFileSync, writeFileSync } from "node:fs";

const write = process.argv.includes("--write");
const catalog = JSON.parse(readFileSync("spec/rstats-cs/catalog.json", "utf8")).catalog;
const targets = new Set(JSON.parse(readFileSync("experiments/levels146/06-datausage/targets.json", "utf8")).map((t) => t.name));
const field = { id: "dataUsage", type: "data-usage", description: "The observations used and left out (1.46.0): the units counted, how many were given and used, and those left out by reason.", required: false };
for (const entry of catalog) {
  if (entry.status === "scaffold" || !targets.has(entry.name)) continue;
  const path = `spec/rstats-cs/${entry.spec}`;
  const text = readFileSync(path, "utf8");
  const spec = JSON.parse(text);
  const has = spec.result.fields.some((f) => f.id === "dataUsage");
  console.log(`${entry.name} (${entry.status}): ${has ? "has it" : "added"}`);
  if (has || !write) continue;
  spec.result.fields.push(field);
  writeFileSync(path, `${JSON.stringify(spec, null, 2)}\n`);
}
