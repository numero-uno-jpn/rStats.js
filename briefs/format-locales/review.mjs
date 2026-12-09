// Pass 3 (replaces revise.mjs, whose Haiku took jamovi's words too readily, e.g. German "Wahrscheinlichkeit" for
// likelihood): a stronger model reviews every unit of Haiku's translation (pass 1), with jamovi's words for the English
// terms in it where they differ, and returns only the translations to change, with a reason. Writes
// out/<lang>.final.json and out/<lang>.review.json.
//   node review.mjs <lang>
import { readFileSync, writeFileSync } from "node:fs";
import { askJson } from "./llm.mjs";
import { LANGS, units } from "./units.mjs";

const REVIEWER = "anthropic/claude-haiku-5.5"; // (Opus 5.5 stopped at the key's credit limit, 2026-12-09)
const lang = process.argv[2];
const L = LANGS[lang];
const out = (f) => new URL(`./out/${lang}.${f}.json`, import.meta.url);
const pass1 = JSON.parse(readFileSync(out("pass1"), "utf8"));
const flags = new Map(JSON.parse(readFileSync(out("flags"), "utf8")).map((f) => [f.id, f.jamovi]));

const system = `You are a statistician and a native-level ${L.name} technical translator. You review the ${L.name} translation of the labels, sentences and test names that a statistics library prints for its results (like R's print(): tests, regression, mixed models, survival, meta-analysis, time series, multivariate analysis).
For each item you get the English, the current translation and, for some items, the words that jamovi's community translation uses for English terms found in the item ("jamovi").
Rules:
- The goal is the standard terminology of ${L.name} statistics textbooks and statistical software, correct in this item's sense.
- jamovi's words are a reference: adopt one where it is the standard term for the same concept here. jamovi's translation is community-made and sometimes wrong or a UI phrase (e.g. likelihood is not probability; "level" of a factor vs a confidence level; abbreviated menu labels): then keep or fix the current translation by your own judgement.
- Fix any other error you see: wrong sense, unnatural wording, inconsistency between items for the same term, grammar. Labels are short table labels.
- Keep placeholders such as {value} exactly, symbols (t, F, z, df, R², AIC, BIC, p, k, n, tau², sigma²) and personal names in Latin letters.${L.extra ? `\n- ${L.extra}` : ""}
Reply with one JSON object only, listing only the items to change: {"<id>": {"t": "<new translation>", "why": "<a few words>"}}; {} if none.`;

const all = units();
const changes = {};
const BATCH = 90;
for (let i = 0; i < all.length; i += BATCH) {
  const batch = all.slice(i, i + BATCH);
  const input = Object.fromEntries(batch.map((u) => [u.id, { en: u.en, current: pass1[u.id], ...(flags.has(u.id) && { jamovi: Object.fromEntries(flags.get(u.id)) }) }]));
  const { json } = await askJson(system, JSON.stringify(input, null, 1), { model: REVIEWER });
  for (const [id, c] of Object.entries(json)) if (pass1[id] !== undefined && typeof c?.t === "string" && c.t && c.t !== pass1[id]) changes[id] = { en: all.find((u) => u.id === id).en, before: pass1[id], after: c.t, why: c.why, jamovi: flags.get(id) ?? null };
  console.log(`${lang}: reviewed ${Math.min(i + BATCH, all.length)} / ${all.length}, ${Object.keys(changes).length} changes`);
}
const final = { ...pass1 };
for (const [id, c] of Object.entries(changes)) final[id] = c.after;
writeFileSync(out("review"), JSON.stringify(changes, null, 1));
writeFileSync(out("final"), JSON.stringify(final, null, 1));
console.log(`${lang}: ${Object.keys(changes).length} changed (of ${all.length}; ${flags.size} with jamovi differences)`);
