// Pass 1: Haiku translates the unique English strings of the dictionaries into one language.
//   node translate.mjs <lang> -> out/<lang>.pass1.json  { "<id>": "<translation>" }
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { askJson } from "./llm.mjs";
import { LANGS, units } from "./units.mjs";

const lang = process.argv[2];
const L = LANGS[lang];
if (!L) throw new Error(`unknown language ${lang}`);
const dir = new URL("./out/", import.meta.url);
mkdirSync(dir, { recursive: true });
const outFile = new URL(`${lang}.pass1.json`, dir);
const done = existsSync(outFile) ? JSON.parse(readFileSync(outFile, "utf8")) : {};

const system = `You translate the labels and sentences that a statistics library prints for its results (tests, regression models, mixed models, survival analysis, meta-analysis, time series, multivariate analysis), like R's print() output, from English into ${L.name}.
Rules:
- Use the standard terminology of statistics textbooks and statistical software in ${L.name} (as SPSS, jamovi or R's translations would print). Be concise: these are table labels and one-line headers.
- Keep placeholders such as {value}, {df}, {p}, {name}, {n} exactly as they are, each one once; reorder them if the grammar needs it.
- Keep mathematical symbols and abbreviations that statisticians write as they are: t, F, z, W, df only where the English uses it as a symbol, R², AIC, BIC, AUC, tau², sigma², I², Q, k, n, p in "p = {p}", and code such as format(x, { full: true }).
- Personal names stay in Latin letters (Welch, Wilcoxon, Kruskal-Wallis, Kaplan-Meier, Cox, Satterthwaite, ...).${L.extra ? `\n- ${L.extra}` : ""}
- The Japanese version is given as a hint of the meaning only; translate from the English.
- Labels start lowercase where ${L.name} allows it (the English labels are lowercase), sentences as in the English.
Reply with one JSON object only: {"<id>": "<translation>", ...} with every id of the input.`;

const todo = units().filter((u) => done[u.id] === undefined);
const BATCH = 120;
let tokens = 0;
for (let i = 0; i < todo.length; i += BATCH) {
  const batch = todo.slice(i, i + BATCH);
  const input = Object.fromEntries(batch.map((u) => [u.id, u.ja ? { en: u.en, ja: u.ja, kind: u.kind } : { en: u.en, kind: u.kind }]));
  const { json, usage } = await askJson(system, `Translate into ${L.name}. kind "label" is a table label or property name, "message" a sentence or header with placeholders, "term" the name of a statistical method or estimate that a result carries, "explain" a sentence of documentation.\n\n${JSON.stringify(input, null, 1)}`);
  for (const u of batch) if (typeof json[u.id] === "string") done[u.id] = json[u.id];
  tokens += (usage?.prompt_tokens ?? 0) + (usage?.completion_tokens ?? 0);
  writeFileSync(outFile, JSON.stringify(done, null, 1));
  console.log(`${lang}: ${Object.keys(done).length} / ${units().length}`);
}
const missing = units().filter((u) => done[u.id] === undefined).map((u) => u.id);
console.log(`${lang}: done, ${tokens} tokens, missing ${missing.length}${missing.length ? `: ${missing.slice(0, 10).join(", ")}` : ""}`);
