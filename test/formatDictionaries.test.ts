// The dictionaries of format() have every label and term that the doc examples' values show (1.44.2): for each of the 8
// languages, a property's label is in the language's labels (or, for an abbreviation of the fixture's englishOnly such as
// AIC, in the English ones), and a term carried by a result is in its terms (a key with placeholders counts), except the
// names of test/fixtures/format-untranslated.json (symbols, R's identifiers, the data's names). Before 1.44.2 about
// 470 names were shown in English (split into words) in every language.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { localeJa, toBlocks, type Block, type Text } from "../src/entries/format.js";
import { localeDe, localeEs, localeFr, localeKo, localePt, localeZh } from "../src/entries/locales.js";
import { en, type FormatLocale } from "../src/format/locale.js";
import { exampleValues } from "./helpers/exampleValues.js";

const allowed = JSON.parse(readFileSync("test/fixtures/format-untranslated.json", "utf8")) as { englishOnly: string[]; labels: string[]; terms: string[] };
const okLabels = new Set(allowed.labels);
const englishOnly = new Set(allowed.englishOnly);
const okTerms = new Set(allowed.terms);
const has = (o: Readonly<Record<string, string>>, k: string): boolean => Object.hasOwn(o, k);
function termFound(terms: Readonly<Record<string, string>>, s: string): boolean {
  if (has(terms, s) || has(terms, s.trim())) return true;
  return Object.keys(terms).some((key) => {
    if (!/\{\w+\}/.test(key)) return false;
    const src = key.split(/(\{\w+\})/).map((p) => (/^\{\w+\}$/.test(p) ? "([\\s\\S]+?)" : p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("");
    return new RegExp(`^${src}$`).test(s.trim());
  });
}

const values = exampleValues().flatMap(({ name, values: vs }) => vs.filter((v) => v !== null && typeof v === "object" && !Array.isArray(v)).map((v) => ({ name, v })));
const locales: FormatLocale[] = [en, localeJa(), localeZh(), localeKo(), localeEs(), localeDe(), localeFr(), localePt()];

describe("the dictionaries of format() cover the labels and terms of the doc examples", () => {
  for (const loc of locales) {
    it(loc.tag, () => {
      const missing = new Map<string, string>();
      const text = (t: Text | undefined, fn: string): void => {
        if (t === undefined || typeof t === "string") return;
        if ("label" in t) {
          const k = t.label.trim();
          if (!has(loc.labels, t.label) && !has(loc.labels, k) && !(englishOnly.has(k) && has(en.labels, k)) && !okLabels.has(k)) missing.set(`label ${k}`, fn);
        } else if ("term" in t) {
          if (loc.tag !== "en" && !termFound(loc.terms, t.term) && !okTerms.has(t.term)) missing.set(`term ${t.term}`, fn);
        } else if ("msg" in t) {
          for (const p of Object.values(t.params ?? {})) text(p, fn);
        } else if ("join" in t) t.join.forEach((x) => text(x, fn));
      };
      for (const { name, v } of values) {
        for (const full of [false, true]) {
          let blocks: Block[];
          try {
            blocks = toBlocks(v, { locale: loc, full });
          } catch {
            continue; // (formatAll.test.ts checks that nothing throws)
          }
          for (const b of blocks) {
            if (b.type === "fields") {
              text(b.title, name);
              for (const r of b.rows) (text(r.label, name), text(r.value, name));
            } else if (b.type === "table") {
              text(b.title, name);
              b.columns.forEach((c) => text(c, name));
              b.rowNames?.forEach((c) => text(c, name));
              for (const r of b.cells) r.forEach((c) => text(c, name));
            } else if (b.type === "list") text(b.title, name);
            else if (b.type === "title" || b.type === "line" || b.type === "note") text(b.text, name);
          }
        }
      }
      expect([...missing].map(([k, fn]) => `${k} (${fn})`)).toEqual([]);
    }, 120_000);
  }
});
