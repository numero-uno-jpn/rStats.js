#!/usr/bin/env node
/**
 * The texts of the forms in spec/rstats-cs/locales/. No model or other service is called: translating is done outside.
 *
 *   node scripts/rstats-cs/locales.mjs --check            missing, stale, extra and mechanical checks, all languages
 *   node scripts/rstats-cs/locales.mjs --sync             rewrite en/ and index.json from the UI manifest, and remove
 *                                                         the translations of IDs that no longer exist
 *   node scripts/rstats-cs/locales.mjs --export <file> [--locales ja,ko,...]
 *                                                         the texts to translate (missing, stale or failing a check),
 *                                                         with the meaning of their ambiguous words (terms/concepts.json)
 *   node scripts/rstats-cs/locales.mjs --import <file> [--source machine|reviewed|human]
 *                                                         {"ja": {"<id>": "<translation>", ...}, ...}
 *
 * --check and --sync read the manifest (npm run spec:ui-metadata) when it is there; --sync needs it.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import {
  MANIFEST, SOURCES, TRANSLATIONS, applyTerms, conceptsFor, englishIssues, englishMessages, hashOf, kindOf, problem, readConcepts,
  readLocale, readTerms, translationIssues, writeIndex, writeLocale,
} from "./lib/locales.mjs";

const argv = process.argv.slice(2);
const flag = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i < 0 ? dflt : argv[i + 1]; };
const has = (name) => argv.includes(`--${name}`);
const locales = flag("locales") ? flag("locales").split(",") : TRANSLATIONS;
for (const tag of locales) if (!TRANSLATIONS.includes(tag)) throw new Error(`unknown locale ${tag}; one of ${TRANSLATIONS.join(", ")}`);
const manifest = () => JSON.parse(readFileSync(MANIFEST, "utf8"));

if (has("sync")) {
  const english = englishMessages(manifest());
  writeLocale("en", english);
  writeIndex(english);
  for (const tag of TRANSLATIONS) {
    let removed = 0;
    const translation = readLocale(tag);
    const areas = new Map([...english.keys()].map((area) => [area, {}]));
    for (const [area, messages] of translation) {
      for (const [id, entry] of Object.entries(messages)) {
        if (Object.hasOwn(english.get(area) ?? {}, id)) areas.get(area)[id] = entry;
        else removed++;
      }
    }
    writeLocale(tag, areas);
    if (removed) console.log(`${tag}: ${removed} translations of IDs that no longer exist removed`);
  }
  console.log(`en: ${[...english.values()].reduce((n, m) => n + Object.keys(m).length, 0)} messages`);
} else if (has("export")) {
  const english = new Map([...readLocale("en").values()].flatMap((messages) => Object.entries(messages)));
  const concepts = readConcepts();
  const item = (id, extra) => {
    const found = conceptsFor(id, english.get(id), concepts);
    return { kind: kindOf(id), en: english.get(id), ...extra, ...(found.length ? { concepts: found } : {}) };
  };
  const out = {};
  for (const tag of locales) {
    out[tag] = Object.fromEntries(translationIssues(tag).filter((item) => item.issue !== "extra")
      .map(({ id, issue, detail }) => [id, item(id, { issue, ...(detail ? { detail } : {}) })]));
    console.log(`${tag}: ${Object.keys(out[tag]).length} texts to translate`);
  }
  writeFileSync(flag("export"), JSON.stringify(out, null, 1) + "\n");
} else if (has("import")) {
  const source = flag("source", "machine");
  if (!SOURCES.includes(source)) throw new Error(`--source is one of ${SOURCES.join(", ")}`);
  const input = JSON.parse(readFileSync(flag("import"), "utf8"));
  const english = readLocale("en");
  const areaById = new Map([...english].flatMap(([area, messages]) => Object.keys(messages).map((id) => [id, area])));
  let rejected = 0;
  for (const [tag, texts] of Object.entries(input)) {
    if (!TRANSLATIONS.includes(tag)) throw new Error(`unknown locale ${tag}`);
    const translation = readLocale(tag);
    const terms = readTerms(tag);
    let written = 0;
    for (const [id, value] of Object.entries(texts)) {
      const area = areaById.get(id);
      const en = area && english.get(area)[id];
      const text = typeof value === "string" ? applyTerms(tag, value, terms) : value;
      const why = en === undefined ? "no such message ID" : problem(tag, en, text, kindOf(id));
      if (why) { console.log(`rejected ${tag} ${id}: ${why}`); rejected++; continue; }
      if (!translation.has(area)) translation.set(area, {});
      translation.get(area)[id] = { text, en: hashOf(en), source };
      written++;
    }
    writeLocale(tag, translation);
    console.log(`${tag}: ${written} translations written`);
  }
  process.exit(rejected ? 1 : 0);
} else if (has("check")) {
  let failed = 0;
  const report = (name, issues) => {
    const count = {};
    for (const item of issues) count[item.issue] = (count[item.issue] ?? 0) + 1;
    console.log(`${name}: ${issues.length === 0 ? "ok" : JSON.stringify(count)}`);
    for (const item of issues.slice(0, 10)) console.log(`  ${item.issue} ${item.area} ${item.id}${item.detail ? ": " + item.detail : ""}`);
    failed += issues.length;
  };
  if (existsSync(MANIFEST)) report("en (against the manifest)", englishIssues(manifest()));
  else console.log("en: not compared with the manifest (npm run spec:ui-metadata)");
  for (const tag of locales) report(tag, translationIssues(tag));
  if (failed) {
    console.log("After a change of a function's texts: npm run spec:ui-metadata; node scripts/rstats-cs/locales.mjs --sync; "
      + "--export <file>; translate into all seven languages; --import <file>; --check.");
    process.exit(1);
  }
} else {
  console.error("usage: locales.mjs --check | --sync | --export <file> [--locales ...] | --import <file> [--source ...]");
  process.exit(2);
}
