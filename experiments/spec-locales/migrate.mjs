// Stage 1, run once: the texts of rstats-ui 0.4.0 (d82a9fc, all made from rStats.js 1.48.0) moved as they are into
// spec/rstats-cs/locales/. usage: node experiments/spec-locales/migrate.mjs <rstats-ui checkout of 0.4.0>
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  MANIFEST, TRANSLATIONS, englishMessages, hashOf, manifestMessages, writeIndex, writeLocale,
} from "../../scripts/rstats-cs/lib/locales.mjs";

const ui = process.argv[2];
const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
const index = JSON.parse(readFileSync(join(ui, "locales/index.json"), "utf8"));
const published = (tag) => Object.assign({}, ...Object.keys(index.areas).map((area) =>
  JSON.parse(readFileSync(join(ui, "locales", tag, area + ".json"), "utf8")).messages));
const items = manifestMessages(manifest);
const english = englishMessages(manifest);
writeLocale("en", english);
writeIndex(english);
const publishedEn = published("en");
const notInManifest = Object.keys(publishedEn).filter((id) => !id.startsWith("ui.") && !items.some((x) => x.numberedId === id));
if (notInManifest.length) throw new Error("published IDs not in the manifest: " + notInManifest.slice(0, 5));
for (const item of items) if (publishedEn[item.numberedId] !== item.en) throw new Error("English differs: " + item.numberedId);
for (const tag of TRANSLATIONS) {
  const texts = published(tag);
  const areas = new Map([...english.keys()].map((area) => [area, {}]));
  let conflicts = 0;
  for (const item of items) {
    const id = Object.hasOwn(english.get(item.area), item.numberedId) ? item.numberedId : item.id;
    const text = texts[item.numberedId];
    if (text === undefined) continue;
    const previous = areas.get(item.area)[id];
    if (previous && previous.text !== text) conflicts++;
    // every text was written by a model (docs/ja/api, the contract's localized.ja with provenance "llm", the tables of
    // build-ui-metadata.mjs, rstats-ui's translation memories); none is recorded as checked entry by entry
    areas.get(item.area)[id] = { text, en: hashOf(item.en), source: "machine" };
  }
  if (conflicts) throw new Error(`${tag}: ${conflicts} texts differ between overloads with the same English`);
  writeLocale(tag, areas);
  console.log(tag, [...areas.values()].reduce((n, m) => n + Object.keys(m).length, 0));
}
