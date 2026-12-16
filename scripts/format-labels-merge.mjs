// Adds labels from a TSV (name, then one column per locale: en, ja, zh-Hans, ko, es, de, fr, pt-BR; lines starting with
// "#" are comments) to the `labels` of src/format/<file>.ts, skipping names the dictionary already has. Used in 1.44.2
// to fill the dictionaries' gaps (experiments/format1442-labels.tsv).
// Usage: node scripts/format-labels-merge.mjs <tsv> <column> <file> [labels|terms|messages] [comment]
//   (column: 1 = en, 2 = ja, ...; comment: the comment above the added entries, default the one of 1.44.2. 1.46.0 used
//   it for the messages of dataUsage's line, experiments/levels146/07-format/datausage-messages.tsv)
import { readFileSync, writeFileSync } from "node:fs";

const [tsv, column, file, dict = "labels", comment] = process.argv.slice(2);
const col = Number(column);
const rows = readFileSync(tsv, "utf8").split("\n").filter((l) => l !== "" && !l.startsWith("#")).map((l) => l.split("\t"));
const path = `src/format/${file}.ts`;
const src = readFileSync(path, "utf8");
const start = src.indexOf(`const ${dict}: Record<string, string> = {`);
const end = src.indexOf("\n};", start);
if (start < 0 || end < 0) throw new Error(`no ${dict} in ${path}`);
const block = src.slice(start, end);
const have = new Set();
for (const m of block.matchAll(/^\s+(?:"((?:[^"\\]|\\.)*)"|([A-Za-z_$][\w$]*)):\s/gm)) have.add(m[1] !== undefined ? JSON.parse(`"${m[1]}"`) : m[2]);
const key = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));
const add = [];
for (const r of rows) {
  const v = r[col];
  if (v === undefined || v === "") throw new Error(`no column ${col} for ${r[0]}`);
  if (have.has(r[0])) continue;
  have.add(r[0]);
  add.push(`  ${key(r[0])}: ${JSON.stringify(v)},`);
}
if (add.length > 0) {
  const what = dict === "labels" ? "the properties of results that had no label" : "the strings of results that had no term";
  const text = `\n  // (${comment ?? `1.44.2: ${what}`})\n${add.join("\n")}`;
  writeFileSync(path, src.slice(0, end) + text + src.slice(end));
}
console.log(`${path}: ${add.length} added`);
