// The dictionaries of rStats.js/locales (1.40.0): each has every key of the Japanese one (labels, messages, terms,
// explanations), keeps the placeholders of the English messages, and formats results without English left in the
// layout's own words; a few outputs are kept as snapshots for review.
import { describe, expect, it } from "vitest";
import { format, localeJa, type FormatLocale } from "../src/entries/format.js";
import { localeDe, localeEs, localeFr, localeKo, localePt, localeZh } from "../src/entries/locales.js";
import { en } from "../src/format/locale.js";
import { lm, tTest } from "../src/index.js";

const ja = localeJa();
const LOCALES: [string, FormatLocale][] = [
  ["zh-Hans", localeZh()],
  ["ko", localeKo()],
  ["es", localeEs()],
  ["de", localeDe()],
  ["fr", localeFr()],
  ["pt-BR", localePt()],
];
const placeholders = (s: string): string[] => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();

describe.each(LOCALES)("locale %s", (tag, locale) => {
  it("its tag", () => expect(locale.tag).toBe(tag));
  it("every key of the Japanese dictionary, none empty", () => {
    for (const part of ["labels", "messages", "terms"] as const) {
      expect(Object.keys(locale[part]).sort(), part).toEqual(Object.keys(ja[part]).sort());
      expect(Object.entries(locale[part]).filter(([, v]) => !v.trim()), part).toEqual([]);
    }
    for (const [family, props] of Object.entries(ja.explain ?? {})) expect(Object.keys(locale.explain?.[family] ?? {}).sort()).toEqual(Object.keys(props).sort());
  });
  it("the placeholders of the English messages", () => {
    for (const [k, v] of Object.entries(locale.messages)) expect(placeholders(v), k).toEqual(placeholders(en.messages[k] ?? ""));
    expect(locale.messages.notShown).toContain("format(x, { full: true })");
  });
  it("a test and a model in its words", () => {
    const t = tTest([5.1, 4.9, 6.2, 5.8, 6.0, 5.5, 5.3, 6.1], [4.1, 4.5, 5.0, 4.8, 5.2, 4.4, 4.9, 5.6]);
    const fit = lm("weight ~ height", { height: [58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72], weight: [115, 117, 120, 123, 126, 129, 132, 135, 139, 142, 146, 150, 154, 159, 164] });
    const s = `${format(t, { locale })}\n\n${format(fit, { locale })}`;
    // the English of the layout is replaced (the method, the alternative, the coefficient table's header)
    for (const english of ["Welch Two Sample t-test", "alternative hypothesis", "Coefficients:", "standard error", "Not shown"]) expect(s, english).not.toContain(english);
    expect(s).not.toMatch(/\{\w+\}|\[object Object\]|undefined/);
    expect(s).toMatchSnapshot();
  });
});
