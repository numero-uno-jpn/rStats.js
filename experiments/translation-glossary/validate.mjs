#!/usr/bin/env node
/**
 * Reproducible checks for the translation glossary branch.
 *
 * Run from the repository root:
 *   node experiments/translation-glossary/validate.mjs
 *
 * This is documentation/experiment tooling only. It does not modify source files.
 */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const LANGUAGES = ["en", "ja", "fr", "de", "es", "zhHans", "ko", "ptBR"];
const LOCALE_PATHS = {
  en: "src/format/locale.ts",
  ja: "src/format/ja.ts",
  fr: "src/format/fr.ts",
  de: "src/format/de.ts",
  es: "src/format/es.ts",
  zhHans: "src/format/zh.ts",
  ko: "src/format/ko.ts",
  ptBR: "src/format/pt.ts",
};
const TOKEN_RE = /⟦code\d+⟧|\{@link\s+[^}]*\}|\x60[^\x60]*\x60/g;
const KNOWN_API_TOKEN_EXCEPTIONS = new Set([
  "meta-analysis.json:MetaResult.studlab#summary",
]);

const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

function stringMap(file, name) {
  const source = read(file);
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  let initializer;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) {
      initializer = node.initializer;
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  if (!initializer || !ts.isObjectLiteralExpression(initializer)) {
    if (name === "terms" && file === LOCALE_PATHS.en) return {};
    throw new Error(`${file}: cannot find a static object literal named ${name}`);
  }
  const result = {};
  for (const property of initializer.properties) {
    if (!ts.isPropertyAssignment(property)) {
      throw new Error(`${file}: unsupported ${name} member (only static property assignments are expected)`);
    }
    const key = ts.isIdentifier(property.name) || ts.isStringLiteral(property.name) || ts.isNumericLiteral(property.name)
      ? property.name.text
      : undefined;
    if (key === undefined || !ts.isStringLiteral(property.initializer)) {
      throw new Error(`${file}: non-literal ${name} member at ${property.getStart(sf)}`);
    }
    if (Object.hasOwn(result, key)) throw new Error(`${file}: duplicate ${name} key ${key}`);
    result[key] = property.initializer.text;
  }
  return result;
}

const localeMaps = Object.fromEntries(
  LANGUAGES.map((language) => {
    const file = LOCALE_PATHS[language];
    return [language, { labels: stringMap(file, "labels"), terms: stringMap(file, "terms") }];
  }),
);

function sameKeys(a, b) {
  const ak = Object.keys(a).sort();
  const bk = Object.keys(b).sort();
  return ak.length === bk.length && ak.every((key, i) => key === bk[i]);
}
function tokens(value) {
  return (value.match(TOKEN_RE) ?? []).sort();
}
function placeholders(value) {
  return (value.match(/\{[A-Za-z_$][\w$]*\}/g) ?? []).sort();
}

const glossary = JSON.parse(read("docs/translation-glossary.json"));
if (glossary.schemaVersion !== 2) fail("Glossary schemaVersion must be 2");
const ids = new Set();
let sourceChecks = 0;
let sourceVariantsChecked = 0;
let placeholderChecks = 0;
for (const entry of glossary.entries ?? []) {
  if (!entry.id || ids.has(entry.id)) fail(`Glossary duplicate or empty id: ${entry.id}`);
  ids.add(entry.id);
  if (!entry.definition?.trim()) fail(`Glossary entry ${entry.id}: empty definition`);
  if (!entry.context?.trim()) fail(`Glossary entry ${entry.id}: empty context`);
  if (!entry.translations || !LANGUAGES.every((language) => typeof entry.translations[language] === "string" && entry.translations[language].trim())) {
    fail(`Glossary entry ${entry.id}: missing/empty language value`);
    continue;
  }

  const source = entry.source ?? {};
  let mapKind = "labels";
  let key = source.key;
  let expectedEnglish = source.displayText;
  if (source.key === "FormatLocale.terms") {
    mapKind = "terms";
    key = source.translationKey;
  } else if (source.key === "FormatLocale.labels (English identity fallback)") {
    key = source.translationKey;
    if (Object.hasOwn(localeMaps.en.labels, key)) fail(`Glossary entry ${entry.id}: fallback label unexpectedly exists in English labels map`);
  } else {
    expectedEnglish = localeMaps.en.labels[key];
  }

  if (typeof key !== "string" || typeof expectedEnglish !== "string") {
    fail(`Glossary entry ${entry.id}: unresolved source key/value`);
    continue;
  }
  if (entry.translations.en !== expectedEnglish) fail(`Glossary entry ${entry.id}: English source mismatch`);
  for (const language of LANGUAGES.slice(1)) {
    const actual = localeMaps[language][mapKind][key];
    if (actual !== entry.translations[language]) fail(`Glossary entry ${entry.id}: ${language} source mismatch for ${key}`);
    if (source.translationPaths && source.translationPaths[language] !== LOCALE_PATHS[language]) {
      fail(`Glossary entry ${entry.id}: incorrect ${language} source path`);
    }
  }
  const sourcePlaceholders = placeholders(expectedEnglish).join("|");
  for (const language of LANGUAGES) {
    placeholderChecks++;
    if (placeholders(entry.translations[language]).join("|") !== sourcePlaceholders) {
      fail(`Glossary entry ${entry.id}: placeholder mismatch in ${language}`);
    }
  }
  sourceChecks++;

  for (const variant of entry.sourceVariants ?? []) {
    const variantSource = variant.source ?? {};
    const variantKey = variantSource.translationKey;
    if (variantSource.key !== "FormatLocale.terms" || typeof variantKey !== "string" ||
        typeof variantSource.displayText !== "string") {
      fail(`Glossary entry ${entry.id}: invalid source variant metadata`);
      continue;
    }
    if (!variant.context?.trim()) fail(`Glossary entry ${entry.id}: source variant has empty context`);
    if (!variant.translations || !LANGUAGES.every((language) =>
      typeof variant.translations[language] === "string" && variant.translations[language].trim())) {
      fail(`Glossary entry ${entry.id}: source variant has missing/empty language value`);
      continue;
    }
    if (variant.translations.en !== variantSource.displayText) {
      fail(`Glossary entry ${entry.id}: source variant English mismatch for ${variantKey}`);
    }
    for (const language of LANGUAGES.slice(1)) {
      if (localeMaps[language].terms[variantKey] !== variant.translations[language]) {
        fail(`Glossary entry ${entry.id}: source variant ${language} mismatch for ${variantKey}`);
      }
      if (variantSource.translationPaths?.[language] !== LOCALE_PATHS[language]) {
        fail(`Glossary entry ${entry.id}: incorrect source variant ${language} path`);
      }
    }
    const variantPlaceholders = placeholders(variantSource.displayText).join("|");
    for (const language of LANGUAGES) {
      placeholderChecks++;
      if (placeholders(variant.translations[language]).join("|") !== variantPlaceholders) {
        fail(`Glossary entry ${entry.id}: source variant placeholder mismatch in ${language}`);
      }
    }
    sourceVariantsChecked++;
  }
}

const nonEnglish = LANGUAGES.slice(1);
const termKeys = Object.keys(localeMaps.ja.terms);
for (const language of nonEnglish) {
  if (!sameKeys(localeMaps.ja.terms, localeMaps[language].terms)) {
    fail(`FormatLocale.terms key set differs: ja vs ${language}`);
  }
}
const labelKeys = Object.keys(localeMaps.ja.labels);
for (const language of nonEnglish) {
  if (!sameKeys(localeMaps.ja.labels, localeMaps[language].labels)) {
    fail(`FormatLocale.labels key set differs: ja vs ${language}`);
  }
}

const apiDir = path.join(ROOT, "docs/ja/api");
const apiFiles = fs.readdirSync(apiDir).filter((file) => file.endsWith(".json")).sort();
let apiRecords = 0;
let apiTokenMismatches = 0;
const observedExceptions = new Set();
for (const file of apiFiles) {
  const records = JSON.parse(fs.readFileSync(path.join(apiDir, file), "utf8"));
  for (const [key, value] of Object.entries(records)) {
    apiRecords++;
    if (typeof value.en !== "string" || !value.en.trim()) fail(`API ${file}:${key}: missing/empty en`);
    if (typeof value.ja !== "string" || !value.ja.trim()) fail(`API ${file}:${key}: missing/empty ja`);
    if (typeof value.en === "string" && typeof value.ja === "string" &&
        tokens(value.en).join("|") !== tokens(value.ja).join("|")) {
      apiTokenMismatches++;
      const exception = `${file}:${key}`;
      if (KNOWN_API_TOKEN_EXCEPTIONS.has(exception)) observedExceptions.add(exception);
      else fail(`API protected-token mismatch: ${exception}`);
    }
  }
}
for (const exception of KNOWN_API_TOKEN_EXCEPTIONS) {
  if (!observedExceptions.has(exception)) warnings.push(`Previously known API token exception no longer present: ${exception}`);
}

const summary = {
  glossarySchemaVersion: glossary.schemaVersion,
  glossaryEntries: glossary.entries?.length ?? 0,
  sourceVariants: (glossary.entries ?? []).reduce((sum, entry) => sum + (entry.sourceVariants?.length ?? 0), 0),
  uniqueGlossaryIds: ids.size,
  sourceEntriesChecked: sourceChecks,
  sourceVariantsChecked,
  placeholderValuesChecked: placeholderChecks,
  formatTermsKeysPerLocale: termKeys.length,
  formatLabelsKeysPerNonEnglishLocale: labelKeys.length,
  englishLabelKeys: Object.keys(localeMaps.en.labels).length,
  apiJsonFiles: apiFiles.length,
  apiRecords: apiRecords,
  apiProtectedTokenMismatches: apiTokenMismatches,
  knownApiTokenExceptionsObserved: [...observedExceptions],
  errors,
  warnings,
};
console.log(JSON.stringify(summary, null, 2));
if (errors.length > 0) process.exitCode = 1;
