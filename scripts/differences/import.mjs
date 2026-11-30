// The one-time import of docs/differences-from-r.md and its Japanese version into the differences database
// (`node scripts/differences.mjs import`). Written for rStats.js.
//
// The two documents are split into blocks (scripts/differences/markdown.mjs). Their headings, list items and tables
// correspond one to one (same order, levels and table sizes); the blank lines and paragraphs between them may differ
// and are kept per language. Every list item becomes an entry of kind "item" and every table row (after the header
// and the separator) one of kind "row", numbered D0001, D0002, ... in document order; the metadata (functions, R
// functions, version, links, class) is extracted from the text and marked for review.

import { readFileSync } from "node:fs";
import { DOC_EN, DOC_JA, classify, defaultVerdict, linksIn, namesIn, versionIn } from "./db.mjs";
import { headingText, parseBlocks } from "./markdown.mjs";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./db.mjs";

const STRUCTURAL = new Set(["heading", "item", "table"]);

/** Groups the blocks of a document into anchors with the glue lines before each */
function anchorsOf(blocks) {
  const anchors = [];
  let glue = [];
  for (const b of blocks) {
    if (STRUCTURAL.has(b.type)) {
      anchors.push({ block: b, before: glue });
      glue = [];
    } else glue.push(...b.lines);
  }
  return { anchors, after: glue };
}

const slug = (s) => s.toLowerCase().replace(/`/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

/** Builds the database from the two documents: { document, files, warnings } */
export function importDocuments() {
  const en = anchorsOf(parseBlocks(readFileSync(DOC_EN, "utf8")));
  const ja = anchorsOf(parseBlocks(readFileSync(DOC_JA, "utf8")));
  if (en.anchors.length !== ja.anchors.length) throw new Error(`the documents have ${en.anchors.length} and ${ja.anchors.length} headings, items and tables`);
  const warnings = [];
  const doc = { version: 1, anchors: [], after: { en: en.after, ja: ja.after } };
  const files = [];
  let file = null;
  let n = 0;
  const path = { en: [], ja: [] };
  const newId = () => `D${String(++n).padStart(4, "0")}`;
  const entryOf = (kind, textEn, textJa) => {
    const sectionEn = path.en.map(headingText);
    const { classification, classSource } = classify(textEn, sectionEn);
    const names = namesIn(textEn);
    const links = linksIn(textEn, "en");
    const linksJa = linksIn(textJa, "ja");
    const evidence = [...new Set([...links.paths, ...linksJa.paths])].filter((p) => /^(experiments|oracle|test)\//.test(p) && existsSync(join(ROOT, p))).sort();
    const version = versionIn(textEn.slice(0, 20)) ?? [...path.en].reverse().map(versionIn).find((v) => v) ?? null;
    return {
      id: newId(),
      kind,
      section: { en: sectionEn, ja: path.ja.map(headingText) },
      version,
      text: { en: textEn, ja: textJa },
      functions: names.functions,
      rFunctions: names.rFunctions,
      links: { paths: links.paths, urls: [...new Set([...links.urls, ...linksJa.urls])].sort() },
      classification,
      classSource,
      bug: { verdict: defaultVerdict(classification), basis: "" },
      reports: [],
      evidence,
      followUp: [],
      review: { status: "unreviewed" },
      notes: "",
    };
  };
  for (let i = 0; i < en.anchors.length; i++) {
    const a = en.anchors[i];
    const b = ja.anchors[i];
    const be = a.block;
    const bj = b.block;
    if (be.type !== bj.type || (be.type === "heading" && be.level !== bj.level) || (be.type === "table" && be.lines.length !== bj.lines.length)) {
      throw new Error(`the documents differ at anchor ${i}: ${be.lines[0].slice(0, 60)} | ${bj.lines[0].slice(0, 60)}`);
    }
    const before = { en: a.before, ja: b.before };
    if (be.type === "heading") {
      const lvl = be.level;
      // the path of headings of level 2 and below
      if (lvl >= 2) {
        path.en = [...path.en.slice(0, lvl - 2), be.lines[0]];
        path.ja = [...path.ja.slice(0, lvl - 2), bj.lines[0]];
      }
      if (lvl === 2) {
        file = { name: `${String(files.length + 1).padStart(2, "0")}-${slug(headingText(be.lines[0]))}.json`, section: { en: headingText(be.lines[0]), ja: headingText(bj.lines[0]) }, entries: [] };
        files.push(file);
      }
      doc.anchors.push({ kind: "heading", level: lvl, text: { en: be.lines[0], ja: bj.lines[0] }, before });
    } else if (be.type === "item") {
      if (!file) throw new Error("an item before the first section");
      const e = entryOf("item", be.lines.join("\n"), bj.lines.join("\n"));
      file.entries.push(e);
      doc.anchors.push({ kind: "entry", id: e.id, before });
    } else {
      if (!file) throw new Error("a table before the first section");
      const rows = [];
      for (let r = 2; r < be.lines.length; r++) {
        const e = entryOf("row", be.lines[r], bj.lines[r]);
        file.entries.push(e);
        rows.push(e.id);
      }
      doc.anchors.push({ kind: "table", header: { en: be.lines.slice(0, 2), ja: bj.lines.slice(0, 2) }, rows, before });
    }
  }
  // pairs whose code spans have nothing in common (a sign of misalignment)
  for (const f of files) {
    for (const e of f.entries) {
      const se = new Set([...e.text.en.matchAll(/`([^`]+)`/g)].map((m) => m[1]));
      const sj = new Set([...e.text.ja.matchAll(/`([^`]+)`/g)].map((m) => m[1]));
      if (se.size >= 2 && sj.size >= 2 && ![...se].some((s) => sj.has(s))) warnings.push(`${e.id}: the English and Japanese texts share no code span`);
    }
  }
  return { document: doc, files, warnings };
}
