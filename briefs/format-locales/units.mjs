// The units of translation: the unique English strings of source.json (labels and terms by their English, messages
// and explanations by their key), without the symbols that stay English (no Japanese either).
import { readFileSync } from "node:fs";

export const LANGS = {
  zh: { name: "Simplified Chinese (mainland China)", tag: "zh-Hans", jamovi: "zh_Hans", extra: "Use Simplified Chinese characters. Keep ASCII parentheses, commas between numbers and the spaces around = as in the English; use 、or ，in running text as Chinese does." },
  ko: { name: "Korean", tag: "ko", jamovi: "ko", extra: "Use the Korean terms of statistics textbooks (e.g. 표준오차, 신뢰구간, 자유도); keep ASCII parentheses." },
  es: { name: "Spanish", tag: "es", jamovi: "es" },
  de: { name: "German", tag: "de", jamovi: "de", extra: "German nouns are capitalised as German grammar requires (this overrides the lowercase rule)." },
  fr: { name: "French", tag: "fr", jamovi: "fr", extra: "Use French typography for running text but no non-breaking space is needed before colons in labels." },
  pt: { name: "Brazilian Portuguese", tag: "pt-BR", jamovi: "pt_BR" },
};

const source = JSON.parse(readFileSync(new URL("./source.json", import.meta.url), "utf8"));

let cache;
/** [{ id, kind, en, ja, keys: [{ s, k }] }] */
export function units() {
  if (cache) return cache;
  const byId = new Map();
  for (const o of source) {
    if (!o.ja) continue;
    const kind = { labels: "label", messages: "message", terms: "term", explain: "explain" }[o.s];
    const uniqueByEnglish = o.s === "labels" || o.s === "terms";
    const id = uniqueByEnglish ? `${kind[0]}:${o.en}` : `${kind[0]}:${o.k}`;
    if (!byId.has(id)) byId.set(id, { id, kind, en: o.en, ja: o.ja, keys: [] });
    byId.get(id).keys.push({ s: o.s, k: o.k });
  }
  cache = [...byId.values()];
  return cache;
}
