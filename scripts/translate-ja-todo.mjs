#!/usr/bin/env node
// Translates the Japanese texts that the 1.48.0 agents left as English with the marker [ja-todo] (their request,
// experiments/w148/request-agent-template.ja.md): the `ja` text of entries of the differences database
// ("- [ja-todo] ..." or "| [ja-todo] ...") and the descriptions of docs/ja/r-functions.json ("[ja-todo] ..."). An LLM
// on OpenRouter translates (the user's choice: anthropic/claude-haiku-5.5), with docs/ja/api/TRANSLATING.md,
// docs/ja/api-glossary.md and a few translated entries of the database as the cached system prompt. An answer whose
// inline code, links or table cells differ from the English is rejected and the text left as it was (with its marker).
// Afterwards: node scripts/differences.mjs render && node scripts/r-index.mjs --ja > docs/ja/r-functions.md.
// Clean room: the material is only this repository's English text.
//
//   node scripts/translate-ja-todo.mjs --model anthropic/claude-haiku-5.5 [--budget 0.5] [--batch 40] [--dry-run]
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { chatJson, MODELS } from "./rstats-cs/lib/openrouter.mjs";
import { loadDb, saveDb } from "./differences/db.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const flag = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i < 0 ? dflt : argv[i + 1]; };
const model = flag("model");
if (!MODELS.includes(model)) throw new Error(`--model must be one of ${MODELS.join(", ")}`);
const budget = Number(flag("budget", "0.5"));
const batchSize = Number(flag("batch", "40"));
const dryRun = argv.includes("--dry-run");
const WORK = join(process.env.CLAUDE_JOB_DIR ?? join(ROOT, ".."), "tmp", "translate-ja-todo");
mkdirSync(WORK, { recursive: true });
const MARK = "[ja-todo] ";

// the work: differences entries and r-functions descriptions with the marker
const db = loadDb();
const items = {};
for (const e of db.entries.values()) {
  if (e.text.ja.includes(MARK.trim())) items[`diff:${e.id}`] = e.text.en;
}
const rfPath = join(ROOT, "docs/ja/r-functions.json");
const rf = JSON.parse(readFileSync(rfPath, "utf8"));
for (const [k, v] of Object.entries(rf)) if (typeof v === "string" && v.startsWith(MARK)) items[`rf:${k}`] = v.slice(MARK.length);
// the titles of the demo examples (demo/examples.json keeps its own layout: the string literal is replaced in place)
const demoPath = join(ROOT, "demo/examples.json");
let demoText = readFileSync(demoPath, "utf8");
for (const e of JSON.parse(demoText).examples) if (e.title?.ja?.startsWith(MARK)) items[`demo:${e.id}`] = e.title.en;
const keys = Object.keys(items);
console.log(`to translate: ${keys.filter((k) => k.startsWith("diff:")).length} differences entries, ${keys.filter((k) => k.startsWith("rf:")).length} r-functions descriptions, ${keys.filter((k) => k.startsWith("demo:")).length} demo titles`);
if (keys.length === 0 || dryRun) process.exit(0);

const example = (id) => { const e = db.entries.get(id); return e ? `English:\n${e.text.en}\nJapanese:\n${e.text.ja}\n` : ""; };
const SYSTEM = `You translate English texts of rStats.js (an MIT-licensed TypeScript statistics library whose results match
R) into Japanese, following the translation brief and the glossary below exactly (style です・ます for sentences,
punctuation, spacing between Japanese and half-width text, half-width parentheses and colons, what must be kept verbatim:
inline code, function and package names, numbers, Markdown structure, line breaks). Clean room: use only the English
text given; do not use or recall the source code of R or of any R package.

Two kinds of keys:
- "diff:D1234": an entry of the document "Differences from R" (Markdown: a list item starting with "- ", or a table row
  starting with "|"; keep the same structure, the same number of table cells, the same inline code and the same bold
  lead-in translated). Links: the Japanese document is docs/ja/differences-from-r.md, one directory deeper than the
  English docs/differences-from-r.md, so a relative link "../X.md" becomes "../../X.ja.md" when X is ROADMAP, README or
  CHANGELOG, and "X.md" in docs/ becomes "X.md" relative to docs/ja/ only if it exists there; otherwise prefix "../".
  Keep anchors and URLs as they are. The Markdown files of docs/ja/ are: ${readdirSync(join(ROOT, "docs/ja")).filter((f) => f.endsWith(".md")).join(", ")}
  (a link to one of them stays "X.md").
- Words of this repository: "fit" (a fitted model, noun) is 当てはめ (not あてはめ), "fitted value" 当てはめ値.
- "demo:id": the title of an example of the demo page (a noun phrase, no final 。, as "累積リンクモデルの対数尤度の断面 (slice) とヘッセ行列の固有値 (convergence)"; R's
  function names in parentheses stay as they are).
- "rf:name": a one-line description of a function for the index of R functions (a noun phrase, no final 。, as the
  examples in the glossary's style: "累積リンクモデルの当てはめ: 比例オッズモデルと…").

You get a JSON object {"entries": {"<key>": "<English>", ...}}. Answer with strict JSON only:
{"ja": {"<key>": "<Japanese>", ...}, "newTerms": [{"en": "...", "ja": "...", "why": "..."}]}
with exactly the same keys. newTerms lists terms you had to decide that are not in the glossary (may be empty).

=== Examples of translated entries of the differences document ===
${["D0674", "D0618", "D0672"].map(example).join("\n")}
=== Translation brief (docs/ja/api/TRANSLATING.md) ===
${readFileSync(join(ROOT, "docs/ja/api/TRANSLATING.md"), "utf8")}
=== Glossary (docs/ja/api-glossary.md) ===
${readFileSync(join(ROOT, "docs/ja/api-glossary.md"), "utf8")}`;

const codes = (s) => (s.match(/`[^`]*`/g) ?? []).sort().join("\n");
const urls = (s) => (s.match(/\]\(([^)]*)\)/g) ?? []).map((l) => l.replace(/\.ja\.md|\.md|\.\.\//g, "")).sort().join("\n");
const cells = (s) => (s.startsWith("|") ? s.split("\n").map((l) => l.split("|").length).join(",") : "");
function valid(key, en, ja) {
  if (typeof ja !== "string" || ja.trim() === "" || ja.includes(MARK.trim())) return "empty or marked";
  if (codes(en) !== codes(ja)) return "inline code differs";
  if (urls(en) !== urls(ja)) return "links differ";
  if (key.startsWith("diff:")) {
    if (en.startsWith("- ") !== ja.startsWith("- ") || en.startsWith("|") !== ja.startsWith("|")) return "structure differs";
    if (cells(en) !== cells(ja)) return "table cells differ";
  }
  return undefined;
}

const ledger = join(WORK, "ledger.jsonl");
const log = join(WORK, "log.jsonl");
let done = 0;
const rejected = [];
const candidates = {};
const terms = [];
for (let i = 0; i < keys.length; i += batchSize) {
  const batch = keys.slice(i, i + batchSize);
  const user = JSON.stringify({ entries: Object.fromEntries(batch.map((k) => [k, items[k]])) });
  const r = await chatJson({ model, system: SYSTEM, user, ledger, budget, tag: `ja-todo-${i / batchSize}`, log });
  const ja = r.json?.ja ?? {};
  terms.push(...(r.json?.newTerms ?? []));
  for (const k of batch) {
    const why = valid(k, items[k], ja[k]);
    if (why) { rejected.push(`${k}: ${why}`); candidates[k] = { en: items[k], ja: ja[k], why }; continue; }
    if (k.startsWith("diff:")) db.entries.get(k.slice(5)).text.ja = ja[k].replace(/\n+$/, "");
    else if (k.startsWith("demo:")) {
      const lit = JSON.stringify(`${MARK}${items[k]}`);
      if (demoText.split(lit).length !== 2) { rejected.push(`${k}: its marked title is not found once in demo/examples.json`); continue; }
      demoText = demoText.replace(lit, JSON.stringify(ja[k]));
    } else rf[k.slice(3)] = ja[k];
    done++;
  }
  console.log(`batch ${i / batchSize + 1}: $${r.cost?.toFixed(4)} (${batch.length} texts)`);
}
saveDb(db);
writeFileSync(rfPath, `${JSON.stringify(rf, null, 2)}\n`);
writeFileSync(demoPath, demoText);
writeFileSync(join(WORK, "new-terms.json"), `${JSON.stringify(terms, null, 2)}\n`);
writeFileSync(join(WORK, "rejected.json"), `${JSON.stringify(candidates, null, 2)}\n`);
console.log(`translated ${done} of ${keys.length}; rejected ${rejected.length}${rejected.length ? `:\n  ${rejected.join("\n  ")}` : ""}`);
console.log(`new terms: ${terms.length} (${join(WORK, "new-terms.json")}). Next: node scripts/differences.mjs render && node scripts/r-index.mjs --ja > docs/ja/r-functions.md`);
