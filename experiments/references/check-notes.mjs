// Mechanical checks of the annotations in the eight languages (run by hand; the findings are judged by eye):
//   node experiments/references/check-notes.mjs
import { readFileSync } from "node:fs";

const { references } = JSON.parse(readFileSync("docs/references/references.json", "utf8"));
const LOCALES = ["ja", "de", "es", "fr", "ko", "pt-BR", "zh-Hans"];
const numbers = (s) => new Set((s.match(/\d+/g) ?? []).map((x) => String(Number(x))));
const codes = (s) => s.match(/`[^`]+`/g) ?? [];
const scripts = {
  ja: (s) => /[\u3040-\u30ff]/.test(s),
  ko: (s) => /[\uac00-\ud7af]/.test(s) && !/[\u3040-\u30ff]/.test(s),
  "zh-Hans": (s) => /[\u4e00-\u9fff]/.test(s) && !/[\u3040-\u30ff\uac00-\ud7af]/.test(s),
};
const latin = (s) => !/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(s);
const ratios = Object.fromEntries(LOCALES.map((l) => [l, []]));
for (const [id, r] of Object.entries(references)) for (const l of LOCALES) ratios[l].push([id, (r.note[l] ?? "").length / r.note.en.length]);
const median = Object.fromEntries(LOCALES.map((l) => [l, ratios[l].map((x) => x[1]).sort((a, b) => a - b)[ratios[l].length >> 1]]));

for (const [id, r] of Object.entries(references)) {
  const en = r.note.en;
  for (const l of LOCALES) {
    const s = r.note[l];
    const found = [];
    if (!s?.trim()) found.push("empty");
    else {
      if (s === en) found.push("same as English");
      if (!(scripts[l] ?? latin)(s)) found.push("script");
      const n = numbers(s.replace(/(\d)[\u202f\u00a0 .,](\d{3})\b/g, "$1$2"));
      const lost = [...numbers(en.replace(/(\d),(\d{3})\b/g, "$1$2"))].filter((x) => !n.has(x));
      if (lost.length) found.push("numbers " + lost.join(" "));
      const c = codes(en).filter((x) => !s.includes(x));
      if (c.length) found.push("code " + c.join(" "));
      const ratio = s.length / en.length / median[l];
      if (ratio < 0.6 || ratio > 1.7) found.push("length " + ratio.toFixed(2));
    }
    if (found.length) console.log(`${id}\t${l}\t${found.join("; ")}`);
  }
}
