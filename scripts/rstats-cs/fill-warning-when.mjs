#!/usr/bin/env node
/**
 * rStats-CS (1.47.0 W5): the `when` of the warnings, one per catalogue ID, written by an LLM (OpenRouter) from the
 * implementation's own lines around each site of the warning.
 *
 *   node scripts/rstats-cs/fill-warning-when.mjs --model <id> [--dry-run [--print]] [--batch 40] [--budget 0.1]
 *
 * The contracts list a function's warnings by catalogue ID (scaffold.mjs, errors.warnings), and the same ID is listed
 * by every function that reaches it, so `when` is written once per ID and the scaffold copies it into every item
 * (provenance llm). The table is spec/rstats-cs/warning-when.json: { model, items: { <id>: <when> } }; IDs already in
 * it are not asked again (delete one to ask again). The material of an ID: its English template (warningTemplates of
 * src/format/warningCatalog.ts, through warning-evidence.json's catalogue) and up to 3 of its sites (the 1.47.0 audit's
 * source records, experiments/w147/a/warning-source-classification.json: file and line, the line found again within
 * 200 lines by the record's text), 9 lines before and 3 after each. Clean room: only this repository's text.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const argv = process.argv.slice(2);
const flag = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i < 0 ? dflt : argv[i + 1]; };
const has = (name) => argv.includes(`--${name}`);
const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));

const TABLE = "spec/rstats-cs/warning-when.json";
const evidence = readJson("spec/rstats-cs/warning-evidence.json");
const records = readJson("experiments/w147/a/warning-source-classification.json").records;
const table = existsSync(join(ROOT, TABLE)) ? readJson(TABLE) : { model: null, items: {} };

// the IDs the contracts list (every function's runtime and static evidence)
const wanted = new Set();
for (const fn of Object.values(evidence.functions)) for (const id of [...fn.runtime, ...fn.static]) if (evidence.catalogue[id]) wanted.add(id);
const ids = [...wanted].filter((id) => !table.items[id]).sort();

const fileLines = new Map();
const linesOf = (file) => {
  if (!fileLines.has(file)) fileLines.set(file, existsSync(join(ROOT, file)) ? readFileSync(join(ROOT, file), "utf8").split("\n") : null);
  return fileLines.get(file);
};
/** The site's line now (the recorded line moves with edits): the nearest line within 200 that holds the record's text. */
function siteLine(record) {
  const lines = linesOf(record.file);
  if (!lines) return -1;
  const probe = String(record.text ?? "").replace(/\{[^}]*\}|\$\{[^}]*\}/g, "\u0000").split("\u0000")
    .map((part) => part.trim()).filter((part) => part.length >= 8).sort((a, b) => b.length - a.length)[0];
  const at = record.line - 1;
  if (!probe) return at;
  for (let d = 0; d <= 200; d++) {
    for (const i of [at - d, at + d]) if (i >= 0 && i < lines.length && lines[i].includes(probe)) return i;
  }
  return at;
}
/** Every src/**\/*.ts file (for IDs without a recorded site). */
const srcFiles = (dir = "src") => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? srcFiles(`${dir}/${entry.name}`) : entry.name.endsWith(".ts") ? [`${dir}/${entry.name}`] : []);
let allSrc;
/** Sites of an ID the audit's records do not give: the lines of src/ (outside the catalogue) holding the template's longest literal part. */
function searchedSites(id) {
  const probe = evidence.catalogue[id].split(/\{[^}]*\}/).map((part) => part.trim()).filter((part) => part.length >= 10)
    .sort((a, b) => b.length - a.length)[0];
  if (!probe) return [];
  allSrc ??= srcFiles().filter((file) => !file.startsWith("src/format/warning"));
  const found = [];
  for (const file of allSrc) {
    const lines = linesOf(file);
    for (let i = 0; i < lines.length && found.length < 2; i++) {
      if (lines[i].includes(probe)) found.push({ file, line: i + 1, text: probe });
    }
    if (found.length >= 2) break;
  }
  return found;
}
function material(id) {
  let sites = records.filter((record) => record.targetWarningIds?.includes(id)).slice(0, 3);
  if (sites.length === 0) sites = searchedSites(id);
  const parts = [`### ${id}\nTemplate: ${evidence.catalogue[id]}`];
  for (const record of sites) {
    const lines = linesOf(record.file);
    const at = siteLine(record);
    if (!lines || at < 0) continue;
    const from = Math.max(0, at - 9), to = Math.min(lines.length, at + 4);
    parts.push(`Site ${record.file}:${at + 1} (${record.function ?? "?"}):\n${lines.slice(from, to).join("\n")}`);
  }
  if (sites.length === 0) parts.push("(no site recorded: judge from the template)");
  return parts.join("\n");
}

const SYSTEM = `You document the warnings of rStats.js, an MIT-licensed TypeScript statistics library whose results match R.
For each warning ID you get its English message template and the lines of the rStats.js implementation around the
places that emit it. Write "when": the condition under which rStats.js emits this warning, as one short English phrase
(4 to 20 words, starting with a lowercase letter, no final period), e.g. "the one-sample data contain ties",
"IRLS reaches the iteration limit without converging". Describe the condition, not the consequence; keep it general to
every function that may emit it (do not name one function unless the warning is specific to it); where the code does
not settle it, describe it from the message. Clean room (mandatory): use only the rStats.js text given; do not use,
quote or recall the source code of R or of any R package. Answer strict JSON only:
{"items": [{"id": "<the ID exactly as given>", "when": "<phrase>"}]} with one item for every ID given.`;

const batchSize = Number(flag("batch", "40"));
const batches = [];
for (let i = 0; i < ids.length; i += batchSize) batches.push(ids.slice(i, i + batchSize));
console.log(`${wanted.size} catalogue IDs listed by the contracts; ${ids.length} without a when; ${batches.length} batch(es)`);
if (has("dry-run")) {
  let total = 0;
  for (const batch of batches) {
    const user = batch.map(material).join("\n\n");
    total += user.length;
    if (has("print")) console.log(user);
  }
  console.log(`system ${SYSTEM.length} chars; user prompts ${total} chars (~${Math.round(total / 3.5)} tokens)`);
  process.exit(0);
}

const model = flag("model");
const { chatJson, MODELS } = await import("./lib/openrouter.mjs");
if (!MODELS.includes(model)) throw new Error(`--model must be one of ${MODELS.join(", ")}`);
const base = join(ROOT, "spec/rstats-cs/generated/warning-when");
mkdirSync(base, { recursive: true });
const ledger = join(base, "ledger.jsonl"), log = join(base, "calls.log");
const budget = Number(flag("budget", "0.1"));
let cost = 0, written = 0;
const bad = [];
for (const [k, batch] of batches.entries()) {
  const r = await chatJson({ model, system: SYSTEM, user: batch.map(material).join("\n\n"), ledger, budget, tag: `${model} warning-when ${k + 1}`, log });
  cost += r.cost ?? 0;
  writeFileSync(join(base, `answer-${String(k + 1).padStart(2, "0")}.json`), `${JSON.stringify(r.json, null, 1)}\n`);
  const asked = new Set(batch);
  for (const item of r.json?.items ?? []) {
    const when = typeof item?.when === "string" ? item.when.trim().replace(/\.$/, "") : "";
    if (!asked.has(item?.id) || when === "" || when.length > 200) { bad.push(item?.id ?? "?"); continue; }
    table.items[item.id] = when;
    asked.delete(item.id);
    written++;
  }
  bad.push(...asked);
  console.log(`batch ${k + 1}/${batches.length}: $${(r.cost ?? 0).toFixed(5)}, ${batch.length - asked.size} written`);
}
table.$comment = "The when of each catalogue warning (scripts/rstats-cs/fill-warning-when.mjs, an LLM from the implementation's lines around the warning's sites); the scaffold copies it into every contract's errors.warnings item of the ID (provenance llm).";
table.model = model;
table.items = Object.fromEntries(Object.entries(table.items).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(join(ROOT, TABLE), `${JSON.stringify({ $comment: table.$comment, model: table.model, items: table.items }, null, 1)}\n`);
console.log(`written ${written}, not written ${bad.length}${bad.length ? `: ${bad.join(", ")}` : ""}; cost $${cost.toFixed(4)}`);
