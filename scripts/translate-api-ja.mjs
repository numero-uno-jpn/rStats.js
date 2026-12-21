#!/usr/bin/env node
// Translates the untranslated and stale entries of docs/ja/api/*.json with an LLM on OpenRouter (1.45.0: the user chose
// anthropic/claude-haiku-5.5), following docs/ja/api/TRANSLATING.md and docs/ja/api-glossary.md (both sent as the
// cached system prompt). Only `ja` is written (and `stale` removed); an answer whose placeholders, {@link} tags or
// inline code differ from the English is rejected and the entry left as it was. Run node scripts/api-ja-extract.mjs
// afterwards. Clean room: the material is only this repository's English text.
//
//   node scripts/translate-api-ja.mjs --model anthropic/claude-haiku-5.5 [--budget 0.5] [--batch 60] [--dry-run]
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { chatJson, MODELS } from "./rstats-cs/lib/openrouter.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "docs/ja/api");
const argv = process.argv.slice(2);
const flag = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i < 0 ? dflt : argv[i + 1]; };
const model = flag("model");
if (!MODELS.includes(model)) throw new Error(`--model must be one of ${MODELS.join(", ")}`);
const budget = Number(flag("budget", "0.5"));
const batchSize = Number(flag("batch", "60"));
const WORK = join(homedir(), ".claude/jobs/e76da9c2/tmp/translate-api-ja");
mkdirSync(WORK, { recursive: true });

const TOKEN = /⟦code\d+⟧|\{@link [^}]*\}|`[^`]*`/g;
const tokens = (s) => (s ?? "").match(TOKEN)?.sort().join("\n") ?? "";

const brief = readFileSync(join(DIR, "TRANSLATING.md"), "utf8");
const glossary = readFileSync(join(ROOT, "docs/ja/api-glossary.md"), "utf8");
const SYSTEM = `You translate the English API documentation of rStats.js (an MIT-licensed TypeScript statistics library
whose results match R) into Japanese. Follow the translation brief and the glossary below exactly (style です・ます,
punctuation, spacing between Japanese and half-width text, what must be kept verbatim: ⟦codeN⟧ placeholders, {@link ...}
tags, inline code, names, Markdown structure, line breaks). Clean room: use only the English text given; do not use or
recall the source code of R or of any R package.

You get a JSON object {"entries": {"<key>": "<English>", ...}}. Answer with strict JSON only:
{"ja": {"<key>": "<Japanese>", ...}, "newTerms": [{"en": "...", "ja": "...", "why": "..."}]}
with exactly the same keys. newTerms lists terms you had to decide that are not in the glossary (may be empty).

=== Translation brief (docs/ja/api/TRANSLATING.md) ===
${brief}

=== Glossary (docs/ja/api-glossary.md) ===
${glossary}`;

const files = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
const todo = [];
for (const f of files) {
  const data = JSON.parse(readFileSync(join(DIR, f), "utf8"));
  for (const [key, e] of Object.entries(data)) if (e.en && (!e.ja || e.stale)) todo.push({ file: f, key, en: e.en });
}
console.log(`${todo.length} entries to translate in ${new Set(todo.map((t) => t.file)).size} files`);
if (argv.includes("--dry-run")) process.exit(0);

const ledger = join(WORK, "ledger.jsonl");
const log = join(WORK, "calls.log");
const results = new Map(); // file -> Map(key -> ja)
const rejected = [];
const newTerms = [];
const batches = [];
for (let i = 0; i < todo.length; i += batchSize) batches.push(todo.slice(i, i + batchSize));
let cost = 0;
const worker = async () => {
  for (let b = batches.shift(); b; b = batches.shift()) {
    // keys are unique within a file only; the batch uses "<file>|<key>"
    const entries = Object.fromEntries(b.map((t) => [`${t.file}|${t.key}`, t.en]));
    try {
      const r = await chatJson({ model, system: SYSTEM, user: JSON.stringify({ entries }), ledger, budget, tag: `ja ${b[0].file}`, log });
      cost += r.cost ?? 0;
      for (const t of b) {
        const ja = r.json?.ja?.[`${t.file}|${t.key}`];
        if (typeof ja !== "string" || ja.trim() === "") { rejected.push({ ...t, why: "missing" }); continue; }
        if (tokens(ja) !== tokens(t.en)) { rejected.push({ ...t, ja, why: "placeholders, links or inline code differ" }); continue; }
        if (!results.has(t.file)) results.set(t.file, new Map());
        results.get(t.file).set(t.key, ja);
      }
      if (Array.isArray(r.json?.newTerms)) newTerms.push(...r.json.newTerms);
      console.log(`batch of ${b.length} (${b[0].file}): ok, $${(r.cost ?? 0).toFixed(4)}`);
    } catch (e) {
      for (const t of b) rejected.push({ ...t, why: `call failed: ${e.message}` });
      console.log(`batch of ${b.length} (${b[0].file}): FAILED ${e.message}`);
    }
  }
};
await Promise.all(Array.from({ length: 4 }, worker));

for (const [file, m] of results) {
  const path = join(DIR, file);
  const data = JSON.parse(readFileSync(path, "utf8"));
  for (const [key, ja] of m) { data[key].ja = ja; delete data[key].stale; }
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
}
writeFileSync(join(WORK, "report.json"), `${JSON.stringify({ model, cost, written: [...results.values()].reduce((a, m) => a + m.size, 0), rejected, newTerms }, null, 1)}\n`);
console.log(`written ${[...results.values()].reduce((a, m) => a + m.size, 0)}, rejected ${rejected.length}, new terms ${newTerms.length}, cost $${cost.toFixed(4)} (report ${join(WORK, "report.json")})`);
