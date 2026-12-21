#!/usr/bin/env node
/**
 * Validate the multilingual reference annotations and review ledger.
 *
 * Run from the repository root:
 *   node scripts/validate-reference-data.mjs
 *
 * JSON Schema validation is combined with cross-file checks against the
 * protected normalized bibliography and source YAML. This script does not
 * modify any reference data.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../docs/references");
const readText = (name) => readFileSync(resolve(root, name), "utf8");
const readJson = (name) => JSON.parse(readText(name));
const fail = (message) => {
  console.error(`reference-data: ${message}`);
  process.exitCode = 1;
};

const index = readJson("references-index.json");
const locales = readJson("references-locales.json");
const review = readJson("references-review.json");
const yaml = readText("references.yaml");
const localeSchema = readJson("references-locales.schema.json");
const reviewSchema = readJson("references-review.schema.json");

const ajv = new Ajv2020({ allErrors: true, strict: false });
for (const [name, schema, data] of [
  ["references-locales.json", localeSchema, locales],
  ["references-review.json", reviewSchema, review],
]) {
  const validate = ajv.compile(schema);
  if (!validate(data)) {
    for (const error of validate.errors ?? []) {
      fail(`${name} ${error.instancePath || "/"} ${error.message}`);
    }
  }
}

const indexIds = index.records.map((record) => record.id);
const yamlIds = [...yaml.matchAll(/^  ([A-Za-z0-9][A-Za-z0-9_-]*):\\s*$/gm)].map((match) => match[1]);
const unique = (values) => new Set(values).size === values.length;
const sameIds = (left, right) => left.length === right.length && left.every((id) => right.includes(id));

if (!unique(indexIds)) fail("references-index.json contains duplicate IDs");
if (!unique(yamlIds)) fail("references.yaml contains duplicate top-level reference IDs");
if (!sameIds(yamlIds, indexIds)) fail("references.yaml and references-index.json have different ID sets");

const reviewIds = Object.keys(review.references);
const localeIds = Object.keys(locales.references);
if (!unique(reviewIds) || !sameIds(reviewIds, indexIds)) {
  fail("references-review.json must contain exactly one entry for every index ID");
}
if (!unique(localeIds) || localeIds.some((id) => !indexIds.includes(id))) {
  fail("references-locales.json contains duplicate or unknown reference IDs");
}

const localeCodes = new Set(["ja", "en", "de", "es", "fr", "ko", "pt", "zh"]);
const metadataPatterns = [
  /10\\.\\d{4,9}\\/[^\\s]+/i,
  /\\b(?:DOI|PMID|ISBN)\\s*[:#]?\\s*\\d/i,
  /https?:\\/\\//i,
];
let localeCount = 0;
for (const [id, entry] of Object.entries(locales.references)) {
  for (const [locale, note] of Object.entries(entry.note)) {
    if (!localeCodes.has(locale)) fail(`${id}: unsupported locale ${locale}`);
    if (typeof note !== "string" || note.trim().length === 0) {
      fail(`${id}.${locale}: annotation must be non-empty text`);
      continue;
    }
    localeCount++;
    if (metadataPatterns.some((pattern) => pattern.test(note))) {
      fail(`${id}.${locale}: annotation appears to duplicate an identifier or URL`);
    }
  }
}

for (const [id, entry] of Object.entries(review.references)) {
  for (const locale of localeCodes) {
    if (entry.translations[locale] === "completed" &&
        !locales.references[id]?.note?.[locale]?.trim()) {
      fail(`${id}.${locale}: translation is completed but annotation text is missing`);
    }
  }
}

if (process.exitCode) {
  process.exit(1);
}
console.log(
  `reference-data: valid; ${indexIds.length} bibliography IDs, ${reviewIds.length} review entries, ` +
  `${localeIds.length} annotated references, ${localeCount} non-empty locale annotations`,
);
