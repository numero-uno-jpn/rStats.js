// One-time import of the literature data of origin/docs/statistical-references (fc9fc4500) into docs/references/
// (the record of what was changed; not part of any test or build). Run from the repository root:
//   git archive fc9fc4500 docs/references | tar x -C <dir>;  node experiments/references/import.mjs <dir>/docs/references
// After the import docs/references/*.json is the source of truth and is edited by hand, so do not run it again.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as fix from "./corrections.mjs";
import { LOCALES, NOTES } from "./notes.mjs";
import { RETRANSLATED } from "./retranslated.mjs";

const src = process.argv[2];
const read = (f) => JSON.parse(readFileSync(join(src, f), "utf8"));
const index = read("references-index.json");
const locales = read("references-locales.json");
const map = read("api-reference-map.json");

const refs = new Map();
for (const r of index.records) {
  const p = r.publication ?? {};
  const note = locales.references[r.id].note;
  refs.set(r.id, {
    type: r.type,
    authors: r.authors,
    year: Number.isInteger(r.year) ? r.year : null,
    title: r.title,
    journal: p.journal,
    containerTitle: p.containerTitle,
    editors: p.editors,
    publisher: p.publisher,
    series: p.series,
    volume: p.volume,
    issue: p.issue,
    pages: p.pages,
    edition: p.edition,
    version: r.version,
    doi: r.identifiers?.DOI,
    pmid: r.identifiers?.PMID,
    isbn: r.identifiers?.ISBN,
    links: (r.links ?? []).map((l) => ({ label: l.label, url: l.url })),
    note: Object.fromEntries(LOCALES.map((l) => [l, note[l.split("-")[0]]])),
  });
}

// duplicates: kept <- dropped (the kept record takes the fields it lacks)
for (const [keep, drop] of fix.DUPLICATES) {
  const a = refs.get(keep);
  const b = refs.get(drop);
  for (const [k, v] of Object.entries(b)) if (a[k] === undefined) a[k] = v;
  for (const l of b.links) if (!a.links.some((x) => x.url === l.url)) a.links.push(l);
  refs.delete(drop);
}
const renamed = new Map(fix.DUPLICATES.map(([k, d]) => [d, k]));
for (const [from, to, record] of fix.REPLACED) {
  refs.set(to, { ...record, note: refs.get(from).note });
  refs.delete(from);
  renamed.set(from, to);
}
for (const [id, record] of Object.entries(fix.ADDED)) {
  if (refs.has(id)) throw new Error(`already there: ${id}`);
  refs.set(id, { ...record });
}
for (const [id, patch] of Object.entries(fix.PATCHES)) Object.assign(refs.get(id), patch);
for (const [id, note] of Object.entries(NOTES)) refs.get(id).note = note;
for (const [id, texts] of Object.entries(RETRANSLATED)) Object.assign(refs.get(id).note, texts);
refs.get("casagrande_pike1978").note.ja =
  "二つの二項分布を比較する場合の改良された近似サンプルサイズ公式を提案した論文。独立な二つの比率の比較のサンプルサイズ設計法の一つ。rStats.jsの群逐次二項デザインはこの連続性補正付きサンプルサイズ近似を用いる。不均等割付などへの拡張はFleiss, Tytun, Ury (1980) などと併せて理解する。";
for (const [id, texts] of [["levene1960", { de: "Forsythe", es: "Forsythe", fr: "Forsythe", ko: "Forsythe", "pt-BR": "Forsythe", "zh-Hans": "Forsythe" }]]) {
  for (const l of Object.keys(texts)) refs.get(id).note[l] = refs.get(id).note[l].replace(/Forsythe(?!\s*[(（]1974)/, "Forsythe (1974) ").replace(/ {2,}/g, " ").replace(/ ([.,;。，；])/g, "$1");
}
{
  // (the Japanese added a cross-validation that the English does not have)
  const note = refs.get("simon_friedman_hastie_tibshirani2011").note;
  note.ja = note.ja.replace("係数パスと交差検証を説明する", "係数パスを説明する");
}
// code spans that a translation kept without the backticks of the English
for (const r of refs.values()) {
  for (const l of LOCALES) {
    for (const span of new Set(r.note.en.match(/`[^`]+`/g) ?? [])) {
      if (r.note[l].includes(span)) continue;
      const word = span.slice(1, -1).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      r.note[l] = r.note[l].replace(new RegExp(`(?<![A-Za-z0-9_\`])${word}(?![A-Za-z0-9_\`])`), () => span);
    }
  }
}
for (const [id, label, url] of fix.ADDED_LINKS) refs.get(id).links.push({ label, url });

// links: drop sources of GPL packages, and the links that only repeat the doi / pmid fields
const GPL_SOURCE = /cran\.r-project\.org\/src\//;
let removedGpl = 0;
for (const r of refs.values()) {
  r.links = r.links.filter((l) => {
    if (GPL_SOURCE.test(l.url)) return (removedGpl++, false);
    const u = decodeURIComponent(l.url).toLowerCase();
    if (/^https?:\/\/(dx\.)?doi\.org\//.test(u) && r.doi) return false;
    if (/^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/?$/.test(u) && r.pmid) return false;
    return !fix.DROPPED_LINKS.includes(l.url);
  });
}

// the crosswalk
const functions = {};
for (const e of map.entries) {
  if (e.referenceStatus === "not-statistical-method") {
    functions[e.name] = { notStatistical: true };
    continue;
  }
  const list = [];
  for (const x of e.references) {
    const id = renamed.get(x.id) ?? x.id;
    if (list.some((y) => y.id === id && y.role === x.role)) continue;
    list.push({ id, role: x.role, appliesTo: fix.ENGLISH[x.appliesTo] ?? x.appliesTo });
  }
  functions[e.name] = { refs: list, evidence: e.evidence };
}
fix.patchMap(functions);

const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
const out = (f, o) => writeFileSync(join("docs/references", f), JSON.stringify(o, null, 1) + "\n");
out("references.json", { references: sorted(Object.fromEntries(refs)) });
out("api-map.json", { functions: sorted(functions) });
console.log({ references: refs.size, functions: Object.keys(functions).length, removedGpl });
