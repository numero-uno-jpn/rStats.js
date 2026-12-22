/**
 * The texts of the forms (labels, help, choice descriptions) in spec/rstats-cs/locales/: English (generated from the
 * UI manifest, not edited) and the seven translations, which all have the same place, shape and rules.
 * See spec/rstats-cs/README.md ("Locales").
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
export const LOCALES_DIR = join(ROOT, "spec/rstats-cs/locales");
export const MANIFEST = join(ROOT, "spec/rstats-cs/generated/ui-api-metadata.json");

export const LANGUAGES = [
  { tag: "en", name: "English" },
  { tag: "ja", name: "日本語" },
  { tag: "zh-Hans", name: "简体中文" },
  { tag: "ko", name: "한국어" },
  { tag: "es", name: "Español" },
  { tag: "de", name: "Deutsch" },
  { tag: "fr", name: "Français" },
  { tag: "pt-BR", name: "Português (Brasil)" },
];
export const TRANSLATIONS = LANGUAGES.map((item) => item.tag).filter((tag) => tag !== "en");
export const SOURCES = ["machine", "reviewed", "human"];

/** The TSDoc links as a form shows them: {@link X} is the inline code `X`, {@link X | text} is text. Idempotent. */
export function presentMarkup(text) {
  return text
    .replace(/\{@link\s+[^}|]*\|\s*([^}]*?)\s*\}/g, "$1")
    .replace(/\{@link\s+([^}\s|]+)\s*\}/g, "`$1`");
}

/** The short hash of an English text that a translation records; a changed English makes the translation stale. */
export const hashOf = (english) => createHash("sha256").update(english).digest("hex").slice(0, 12);

// --- message IDs -------------------------------------------------------------------------------------------------
const escapePart = (value, characters) => value.replace(characters, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const NAME_PART = /[%:=]/g;
const VALUE_PART = /[%:]/g;

/**
 * `<function>:<path>:<field>` (a choice: `<function>:<path>=<JSON value>:help`); with an overload ID,
 * `<function>:<overload>:<path>:<field>`, the form of rstats-ui's published message IDs.
 */
export function messageId(functionName, overloadId, path, field, choice) {
  const parts = [functionName, ...(overloadId ? [overloadId] : []), path].map((part) => escapePart(part, NAME_PART));
  const value = choice === undefined ? "" : "=" + escapePart(JSON.stringify(choice), VALUE_PART);
  return parts.join(":") + value + ":" + field;
}

/** label, help or choice-help. */
export const kindOf = (id) => id.endsWith(":label") ? "label" : id.includes("=") ? "choice-help" : "help";

export const areaOf = (fn) => fn.areas.find((area) => area !== "root") ?? "root";

/** Every text of the manifest's controls: { area, id (without overload), numberedId, en (presented) }. */
export function manifestMessages(manifest) {
  const out = [];
  for (const fn of manifest.functions) {
    const area = areaOf(fn);
    for (const overload of fn.overloads) {
      for (const control of overload.controls) {
        const items = [[control, undefined]];
        for (const choice of control.choices ?? []) {
          if (typeof choice.value === "number" && !Number.isFinite(choice.value)) continue;
          items.push([choice, choice.value]);
        }
        for (const [item, value] of items) {
          for (const field of ["label", "help"]) {
            if (typeof item[field] !== "string" || !item[field].trim()) continue;
            out.push({ area, id: messageId(fn.name, undefined, control.path, field, value),
              numberedId: messageId(fn.name, overload.id, control.path, field, value), en: presentMarkup(item[field]) });
          }
        }
      }
    }
  }
  return out;
}

/**
 * The English messages of locales/en: Map area -> { id: text }. A text has the ID without an overload; where the
 * overloads of a function differ in the English of the same field, each has its own numbered ID instead.
 */
export function englishMessages(manifest) {
  const messages = manifestMessages(manifest);
  const texts = new Map();
  for (const item of messages) texts.set(item.id, (texts.get(item.id) ?? new Set()).add(item.en));
  const areas = new Map();
  for (const fn of manifest.functions) if (!areas.has(areaOf(fn))) areas.set(areaOf(fn), {});
  for (const item of messages) areas.get(item.area)[texts.get(item.id).size > 1 ? item.numberedId : item.id] = item.en;
  return areas;
}

// --- files -------------------------------------------------------------------------------------------------------
const byKey = ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0);
/** A JSON object with one message per line (readable diffs). */
export function stringifyMessages(head, messages) {
  const lines = Object.entries(messages).sort(byKey).map(([key, value]) => JSON.stringify(key) + ":" + JSON.stringify(value));
  const first = JSON.stringify({ ...head, messages: {} }).slice(0, -3);
  return lines.length === 0 ? first + "{}}\n" : first + "{\n" + lines.join(",\n") + "\n}}\n";
}

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

/** Map area -> messages of a language's directory ({} of an area without a file). */
export function readLocale(tag, dir = LOCALES_DIR) {
  const out = new Map();
  if (!existsSync(join(dir, tag))) return out;
  for (const file of readdirSync(join(dir, tag)).filter((name) => name.endsWith(".json")).sort()) {
    out.set(file.slice(0, -5), readJson(join(dir, tag, file)).messages);
  }
  return out;
}

export function writeLocale(tag, areas, dir = LOCALES_DIR) {
  rmSync(join(dir, tag), { recursive: true, force: true });
  mkdirSync(join(dir, tag), { recursive: true });
  for (const [area, messages] of areas) {
    writeFileSync(join(dir, tag, area + ".json"), stringifyMessages({ locale: tag, area }, messages));
  }
}

export function writeIndex(english, dir = LOCALES_DIR) {
  const areas = Object.fromEntries([...english].sort(byKey).map(([area, messages]) =>
    [area, { messages: Object.keys(messages).length }]));
  writeFileSync(join(dir, "index.json"),
    JSON.stringify({ formatVersion: "1.0.0", languages: LANGUAGES, areas }, null, 1) + "\n");
}

/** The terminology of a language (locales/terms/<tag>.json): { replace: [{ from, to, except?, reason }] }. */
export function readTerms(tag, dir = LOCALES_DIR) {
  return readJson(join(dir, "terms", tag + ".json"));
}

/** A translation with the language's terminology applied (an `except` string containing `from` is left as it is). */
export function applyTerms(tag, text, terms = readTerms(tag)) {
  let out = text;
  for (const { from, to, except = [] } of terms.replace) {
    const kept = [];
    for (const phrase of except) {
      out = out.split(phrase).join("\u0000" + (kept.push(phrase) - 1) + "\u0000");
    }
    out = out.split(from).join(to).replace(/\u0000(\d+)\u0000/g, (_, n) => kept[Number(n)]);
  }
  return out;
}

// --- mechanical checks of a translation --------------------------------------------------------------------------
const TOKEN = /\{@link\s[^}]*\}|`[^`]*`|\{[A-Za-z_][A-Za-z0-9_.-]*\}/g;
// (white space inside a token compared as one space: the English wraps lines inside inline code, the translation joins them)
const tokenList = (text) => (text.match(TOKEN) ?? []).map((token) => token.replace(/\s+/g, " ")).sort();
function keepsTokens(english, translated) {
  const extra = tokenList(translated);
  for (const token of tokenList(english)) {
    const at = extra.indexOf(token);
    if (at < 0) return false;
    extra.splice(at, 1);
  }
  // added only backticks around words of the English (`true` for true)
  return extra.every((token) => /^`[^`]+`$/.test(token) && english.includes(token.slice(1, -1)));
}
const withoutTokens = (text) => text.replace(TOKEN, " ");
const numbers = (text) => withoutTokens(text).match(/\d+(?:\.\d+)?/g) ?? [];
// The script and the punctuation of each language: properties of the language, the only things in which the checks differ.
const SCRIPT = {
  ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
  "zh-Hans": /\p{Script=Han}/u,
  ko: /\p{Script=Hangul}/u,
};
const PUNCTUATION = {
  ja: (text) => (/[（）]/.test(text) ? "use half-width parentheses ( ), not （）" : undefined),
  // (a comma in [a, b], the notation of an array, stays half-width)
  "zh-Hans": (text) => (/\p{Script=Han}[,;] ?|[,;] ?\p{Script=Han}/u.test(text.replace(/\[[^\]]*\]/g, ""))
    ? "use the Chinese full-width comma and semicolon in sentences" : undefined),
};
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
// labels that are only the name of an argument, kept in every language (the help text says what it is)
const ARGUMENT_NAMES = new Set(["ncp", "beta", "mu", "sigma", "meanlog", "sdlog", "Cvvc"]);
// whole words only: \b of JavaScript is ASCII, so "Or" of "Orçamento" would count
const ENGLISH_WORDS = /(?<!\p{L})(?:the|of|and|is|are|with|which|when|from|for|that|this|each|by|or)(?!\p{L})/giu;
/** The words of a text that are not code: not a single letter, no digit, dot or underscore, no inner capital. */
const words = (text) => withoutTokens(text).split(/\s+/)
  .filter((word) => /\p{L}{2,}/u.test(word) && !/[0-9._]|\p{Ll}\p{Lu}/u.test(word));
const normalise = (text) => text.toLowerCase().replace(/[\s.,;:()]+/g, " ").trim();

/** The problem of a translation of an English text, or undefined when it passes. */
export function problem(tag, english, translated, kind) {
  if (typeof translated !== "string" || translated.trim() === "") return "the translation is missing or empty";
  if (!keepsTokens(english, translated)) return "the inline code (`...`) or {placeholders} differ from the English";
  if (translated.includes("{@link")) return "a {@link} tag: write inline code";
  const kept = withoutTokens(translated);
  // (NFKC: σ² keeps the 2 of sigma^2)
  const digits = kept.normalize("NFKC");
  const lost = numbers(english).find((number) => !digits.includes(number));
  if (lost) return `the number ${lost} of the English is missing`;
  // (a Greek letter stands for its name: α for alpha)
  if (words(english).length > 0 && !(ARGUMENT_NAMES.has(english) && translated === english) && !/^\p{Script=Greek}$/u.test(translated)) {
    if (SCRIPT[tag] && !SCRIPT[tag].test(kept)) return "the translation has no text in the language's script";
  }
  if (!SCRIPT[tag] && CJK.test(kept) && !CJK.test(english)) return "the translation contains Chinese, Japanese or Korean characters";
  const punctuation = PUNCTUATION[tag]?.(withoutTokens(translated));
  if (punctuation) return punctuation;
  if (normalise(translated) === normalise(english) && words(english).length >= (kind === "label" ? 2 : 3)) {
    return "the translation is the English unchanged";
  }
  const leftover = (kept.match(ENGLISH_WORDS) ?? []).length;
  if (leftover >= (kind === "label" ? 1 : 2) && leftover > (withoutTokens(english).match(ENGLISH_WORDS) ?? []).length / 4) {
    return "English words are left in the translation";
  }
  if (translated.length > english.length * 4 + 40) return "the translation is much longer than the English";
  return undefined;
}

/**
 * Every issue of one translation against the English: { id, area, issue: "missing" | "stale" | "extra" | "check",
 * detail }. The same rules for the seven languages.
 */
export function translationIssues(tag, dir = LOCALES_DIR) {
  const english = readLocale("en", dir);
  const translation = readLocale(tag, dir);
  const terms = readTerms(tag, dir);
  const issues = [];
  for (const [area, messages] of english) {
    const own = translation.get(area) ?? {};
    for (const [id, en] of Object.entries(messages)) {
      const entry = own[id];
      if (!entry) { issues.push({ id, area, issue: "missing" }); continue; }
      if (entry.en !== hashOf(en)) { issues.push({ id, area, issue: "stale" }); continue; }
      const detail = !SOURCES.includes(entry.source) ? "source must be one of " + SOURCES.join(", ")
        : applyTerms(tag, entry.text, terms) !== entry.text ? `not the term of locales/terms/${tag}.json: ${applyTerms(tag, entry.text, terms)}`
        : problem(tag, en, entry.text, kindOf(id));
      if (detail) issues.push({ id, area, issue: "check", detail });
    }
  }
  for (const [area, messages] of translation) {
    for (const id of Object.keys(messages)) {
      if (!Object.hasOwn(english.get(area) ?? {}, id)) issues.push({ id, area, issue: "extra" });
    }
  }
  return issues;
}

/** The differences of locales/en from the manifest (empty when up to date). */
export function englishIssues(manifest, dir = LOCALES_DIR) {
  const wanted = englishMessages(manifest);
  const have = readLocale("en", dir);
  const issues = [];
  for (const area of new Set([...wanted.keys(), ...have.keys()])) {
    const a = wanted.get(area) ?? {};
    const b = have.get(area) ?? {};
    for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (a[id] !== b[id]) issues.push({ id, area, issue: a[id] === undefined ? "extra" : b[id] === undefined ? "missing" : "stale" });
    }
  }
  return issues;
}

/** What the ambiguous English words mean, for translators (locales/terms/concepts.json; English only). */
export const readConcepts = () => JSON.parse(readFileSync(join(LOCALES_DIR, "terms/concepts.json"), "utf8")).concepts;

/**
 * The concepts whose word is in a message (its English text, or the name in its ID). Of the senses of one word, those
 * that list the message's function; if none does, all of them when the word has several senses, else none.
 */
export function conceptsFor(id, english, concepts = readConcepts()) {
  const fn = decodeURIComponent(id.split(":")[0]);
  const name = id.split(":").at(-2).split("=")[0].split(".").at(-1);
  const byTerm = new Map();
  for (const concept of concepts) {
    const word = new RegExp(`(?<![A-Za-z])${concept.term}(s|es)?(?![A-Za-z])`, concept.term.length > 2 ? "i" : "");
    if (!word.test(english) && !(concept.functions.includes(fn) && concept.fields?.includes(name))) continue;
    byTerm.set(concept.term, [...(byTerm.get(concept.term) ?? []), concept]);
  }
  return [...byTerm.values()].flatMap((senses) => {
    const here = senses.filter((concept) => concept.functions.includes(fn));
    return (here.length ? here : senses.length > 1 ? senses : []).map(({ term, definition, notThis }) => ({ term, definition, notThis }));
  });
}
