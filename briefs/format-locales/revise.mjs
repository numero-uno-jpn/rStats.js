// Pass 3: Haiku decides each difference from jamovi's words (adopt jamovi's term where it names the same concept in
// this context, keep the first translation where jamovi's is another sense or a UI phrase). Writes
// out/<lang>.final.json (all units) and out/<lang>.revisions.json (the decisions with their reasons).
//   node revise.mjs <lang>
import { readFileSync, writeFileSync } from "node:fs";
import { askJson } from "./llm.mjs";
import { LANGS, units } from "./units.mjs";

const lang = process.argv[2];
const L = LANGS[lang];
const out = (f) => new URL(`./out/${lang}.${f}.json`, import.meta.url);
const pass1 = JSON.parse(readFileSync(out("pass1"), "utf8"));
const flags = JSON.parse(readFileSync(out("flags"), "utf8"));

const system = `You review ${L.name} translations of the labels and sentences a statistics library prints for its results. For each item you get the English, the current translation, and the translations that jamovi (a statistics program with a reviewed ${L.name} translation) uses for English terms found in it.
Decide each item:
- Where jamovi's term names the same statistical concept as in this item, use jamovi's term in the translation (adapt case and grammar to fit).
- Where jamovi's term is another sense of the English word (e.g. "level" as a factor level vs a confidence level, "model" as a menu item) or a longer UI phrase that does not fit a short label, keep the current translation.
- Keep placeholders such as {value} exactly, keep symbols (t, F, df, R², AIC, p) and personal names in Latin letters.
Reply with one JSON object only: {"<id>": {"t": "<final translation>", "changed": true|false, "why": "<a few words>"}, ...} with every id of the input.`;

const decisions = {};
const BATCH = 60;
for (let i = 0; i < flags.length; i += BATCH) {
  const batch = flags.slice(i, i + BATCH);
  const input = Object.fromEntries(batch.map((f) => [f.id, { en: f.en, current: f.current, jamovi: Object.fromEntries(f.jamovi) }]));
  const { json } = await askJson(system, JSON.stringify(input, null, 1));
  Object.assign(decisions, json);
  console.log(`${lang}: reviewed ${Math.min(i + BATCH, flags.length)} / ${flags.length}`);
}
const final = { ...pass1 };
let changed = 0;
for (const [id, d] of Object.entries(decisions)) {
  if (typeof d?.t === "string" && d.t && d.t !== pass1[id]) {
    final[id] = d.t;
    changed++;
  }
}
writeFileSync(out("revisions"), JSON.stringify(Object.fromEntries(flags.map((f) => [f.id, { en: f.en, before: f.current, jamovi: f.jamovi, after: final[f.id], why: decisions[f.id]?.why }])), null, 1));
writeFileSync(out("final"), JSON.stringify(final, null, 1));
console.log(`${lang}: ${flags.length} differences reviewed, ${changed} changed`);
