// Writes the strings to translate: every key of the English and Japanese dictionaries, with the English the user
// sees (en, else the property's name split into words) and the Japanese as context.
import { writeFileSync } from "node:fs";
const root = process.argv[2];
const { en } = await import(`${root}/dist/format/locale.js`);
const { localeJa } = await import(`${root}/dist/format/ja.js`);
const ja = localeJa();
function humanize(name) {
  if (!/^[A-Za-z][A-Za-z0-9._]*$/.test(name)) return name;
  return name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[._]+/g, " ").replace(/\b([A-Z])([a-z])/g, (_, a, b) => a.toLowerCase() + b).trim();
}
const out = [];
for (const k of new Set([...Object.keys(en.labels), ...Object.keys(ja.labels)])) out.push({ s: "labels", k, en: en.labels[k] ?? humanize(k), ja: ja.labels[k] ?? null });
for (const k of new Set([...Object.keys(en.messages), ...Object.keys(ja.messages)])) out.push({ s: "messages", k, en: en.messages[k] ?? k, ja: ja.messages[k] ?? null });
for (const k of Object.keys(ja.terms)) out.push({ s: "terms", k, en: k.trim(), ja: ja.terms[k] });
for (const [f, o] of Object.entries(en.explain ?? {})) for (const [k, v] of Object.entries(o)) out.push({ s: "explain", k: `${f}.${k}`, en: v, ja: ja.explain?.[f]?.[k] ?? null });
writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
const by = {};
for (const o of out) by[o.s] = (by[o.s] ?? 0) + 1;
console.log(out.length, by, "no ja:", out.filter((o) => !o.ja).length);
