// The examples of the analysis guide's twelfth chapter (docs/guide/12-printing-results.md and its Japanese version):
// every output shown is what rStats.js gives (format, a fit's properties, the chapter's small HTML renderer), and the two chapters show the same code. The data are R's sleep, women and
// PlantGrowth.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cohensD, corTest, lm, tTest, TukeyHSD } from "../src/index.js";
import { format, localeJa, report, resolveText, toBlocks, translateWarning, type FormatLocale, type Text } from "../src/entries/format.js";
import { localeDe } from "../src/entries/locales.js";

const extra1 = [0.7, -1.6, -0.2, -1.2, -0.1, 3.4, 3.7, 0.8, 0.0, 2.0];
const extra2 = [1.9, 0.8, 1.1, 0.1, -0.1, 4.4, 5.5, 1.6, 4.6, 3.4];
const women = { height: [58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72], weight: [115, 117, 120, 123, 126, 129, 132, 135, 139, 142, 146, 150, 154, 159, 164] };
const weight = [4.17, 5.58, 5.18, 6.11, 4.5, 4.61, 5.17, 4.53, 5.33, 5.14, 4.81, 4.17, 4.41, 3.59, 5.87, 3.83, 6.03, 4.89, 4.32, 4.69, 6.31, 5.12, 5.54, 5.5, 5.37, 5.29, 4.92, 6.15, 5.8, 5.26];
const group = [...Array<string>(10).fill("ctrl"), ...Array<string>(10).fill("trt1"), ...Array<string>(10).fill("trt2")];

const t = tTest(extra1, extra2);
const fit = lm("weight ~ height", women);
const spearman = corTest([1, 2, 2, 3, 4, 5], [2, 1, 3, 3, 5, 4], { method: "spearman" });
const paired = tTest(extra1, extra2, { paired: true });
/** The chapter's small renderer to HTML (section 10), as written there */
function html(): string {
  const ja = localeJa();
  const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const word = (text: Text): string => esc(resolveText(text, ja));
  const out = toBlocks(t).flatMap((b) =>
    b.type === "title" ? [`<h3>${word(b.text)}</h3>`]
    : b.type === "line" ? [`<p>${word(b.text)}</p>`]
    : b.type === "fields" ? [`${b.title ? `<h4>${word(b.title)}</h4>` : ""}<dl>${b.rows.map((r) => `<dt>${word(r.label)}</dt><dd>${word(r.value)}</dd>`).join("")}</dl>`]
    : []);
  return out.join("\n");
}
const de: FormatLocale = { tag: "de", labels: { pValue: "p-Wert" }, messages: { estimates: "Schätzwerte:" }, terms: { "Welch Two Sample t-test": "Welch-t-Test" } };
const outputs = [
  JSON.stringify({ pValue: fit.coefTable.pValue, rSquared: fit.rSquared }),
  format(t),
  format(t, { locale: localeJa() }),
  format(t, { locale: localeDe() }),
  format(lm("weight ~ height", women)),
  format(TukeyHSD(weight, group)),
  format(t, { locale: localeJa(), as: "markdown" }),
  format(t, { locale: de }),
  JSON.stringify(toBlocks(t).slice(0, 2)),
  html(),
  format(t, { locale: localeJa(), explain: true }),
  // section 12: warnings in other languages (1.47.0)
  JSON.stringify(spearman.warnings),
  translateWarning(spearman.warnings[0]!, localeJa()),
  format(spearman, { locale: localeJa() }),
  // section 13: report (1.47.0)
  report(t),
  report(t, { locale: localeJa() }),
  report(paired, { effectSize: cohensD(extra1, extra2, { paired: true }) }),
];

const blocks = (path: string, lang: string): string[] =>
  [...readFileSync(new URL(path, import.meta.url), "utf8").matchAll(new RegExp("```" + lang + "\\n([\\s\\S]*?)\\n```", "g"))].map((m) => m[1]!);

describe("analysis guide 12: printing results", () => {
  for (const path of ["../docs/guide/12-printing-results.md", "../docs/ja/guide/12-printing-results.md"]) {
    it(`the outputs of ${path.includes("/ja/") ? "the Japanese" : "the English"} chapter are format's`, () => {
      expect(blocks(path, "text")).toEqual(outputs.map((s) => s.replace(/\n+$/, "")));
    });
  }
  it("the English and Japanese chapters show the same code", () => {
    expect(blocks("../docs/ja/guide/12-printing-results.md", "js")).toEqual(blocks("../docs/guide/12-printing-results.md", "js"));
  });
});
