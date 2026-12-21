// Pass 2: the translations of pass 1 against jamovi's (jmv-i18n, MIT per its Weblate project): for each unit, the
// jamovi entries whose English is the unit's English (exact) or a whole-word part of it (the longest ones), and
// whether the translation uses jamovi's word. Writes out/<lang>.flags.json: [{ id, en, current, jamovi: [[en, tr]] }].
//   node check.mjs <lang>
import { readFileSync, writeFileSync } from "node:fs";
import { LANGS, units } from "./units.mjs";

const lang = process.argv[2];
const L = LANGS[lang];
const po = readFileSync(new URL(`../jmvi18n/${L.jamovi}.po`, import.meta.url), "utf8");
const unq = (s) => s.replace(/\\"/g, '"').replace(/\\n/g, " ");
const glossary = new Map();
for (const [, id, str] of po.matchAll(/\nmsgid "(.*?)"\nmsgstr "(.*?)"\n/g)) {
  const en = unq(id).trim();
  const tr = unq(str).trim();
  if (!en || !tr || en.includes("{") || en.split(/\s+/).length > 5 || en.length > 45) continue;
  const k = en.toLowerCase().replace(/[.:]+$/, "");
  if (k.length < 4 || /^[\W\d]+$/.test(k)) continue;
  if (!glossary.has(k)) glossary.set(k, tr.replace(/[.:：]+$/, ""));
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pass1 = JSON.parse(readFileSync(new URL(`./out/${lang}.pass1.json`, import.meta.url), "utf8"));
const flags = [];
let exact = 0;
let partial = 0;
for (const u of units()) {
  const en = u.en.toLowerCase();
  const hits = [];
  for (const [k, tr] of glossary) if (k === en || new RegExp(`(^|[^a-z])${esc(k)}([^a-z]|$)`).test(en)) hits.push([k, tr]);
  // the longest matches: drop a hit contained in another hit
  const kept = hits.filter(([k]) => !hits.some(([k2]) => k2 !== k && k2.includes(k)));
  if (!kept.length) continue;
  if (kept.some(([k]) => k === en)) exact++;
  else partial++;
  const cur = (pass1[u.id] ?? "").toLowerCase();
  const differ = kept.filter(([, tr]) => !cur.includes(tr.toLowerCase()));
  if (differ.length) flags.push({ id: u.id, kind: u.kind, en: u.en, current: pass1[u.id], jamovi: differ });
}
writeFileSync(new URL(`./out/${lang}.flags.json`, import.meta.url), JSON.stringify(flags, null, 1));
console.log(`${lang}: jamovi glossary ${glossary.size}; units with a jamovi term: ${exact} exact, ${partial} partial; differing ${flags.length}`);
