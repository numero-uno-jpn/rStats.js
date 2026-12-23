// 1.46.0 (b): format()'s line of the counts of the observations used and left out (the field dataUsage): one line at
// the end of the result's text, in the 8 languages, in place of R's naprint line "(n observations deleted due to
// missingness)" when a fit has both; toBlocks gives it as one block of its own. Only results with dataUsage have it.
import { describe, expect, it } from "vitest";
import { format, localeJa, resolveText, toBlocks, type Block, type FormatLocale } from "../src/entries/format.js";
import { localeDe, localeEs, localeFr, localeKo, localePt, localeZh } from "../src/entries/locales.js";
import { en } from "../src/format/locale.js";
import { binomTest, chisqTest, lm, powerTTest, propTest, tTest } from "../src/index.js";

const ja = localeJa();
const others: FormatLocale[] = [localeZh(), localeKo(), localeEs(), localeDe(), localeFr(), localePt()];
const lastLine = (s: string): string => s.trimEnd().split("\n").at(-1)!;
const isUsageLine = (b: Block): boolean => b.type === "line" && typeof b.text === "object" && "msg" in b.text && b.text.msg === "usageLine";
const usageBlocks = (x: unknown): Block[] => toBlocks(x).filter(isUsageLine);

// 50 rows: x missing at row 3, group at row 7 (the design's example, briefs/levels/design-b-datausage.ja.md section 4)
const n = 50;
const d = {
  y: Array.from({ length: n }, (_, i) => Math.sin(i) * 3 + i / 10),
  x: Array.from({ length: n }, (_, i) => (i === 3 ? NaN : Math.cos(i * 1.3) + i / 20)),
  group: Array.from({ length: n }, (_, i) => (i === 7 ? null : ["a", "b", "c"][i % 3]!)),
};

describe("format: the line of dataUsage (1.46.0)", () => {
  it("the design's examples, in Japanese and English", () => {
    const fit = lm("y ~ x + group", d);
    expect(lastLine(format(fit, { locale: ja }))).toBe("n = 48 (欠測で 2 行を除外: x 1 行、group 1 行)");
    expect(lastLine(format(fit))).toBe("n = 48 (2 rows left out for missing values: 1 row in x, 1 row in group)");
    const full = lm("y ~ group", { y: d.y, group: d.group.map((g) => g ?? "a") });
    expect(lastLine(format(full, { locale: ja }))).toBe("n = 50 (除外なし)");
    expect(lastLine(format(full))).toBe("n = 50 (none left out)");
  });

  it("replaces R's naprint line of a fit (one line, not both)", () => {
    const fit = lm("y ~ x + group", d);
    expect(fit.naAction?.omitted).toEqual([3, 7]);
    for (const locale of [en, ja, ...others]) {
      const s = format(fit, { locale });
      expect(s).not.toContain(resolveText({ msg: "naDeleted", params: { n: "2" } }, locale));
      expect(s.split("\n").filter((l) => l.startsWith("n = 48 ("))).toHaveLength(1);
    }
  });

  it("units other than rows are named, one unit in the singular; a single set of variables alone", () => {
    expect(lastLine(format(chisqTest([[10, 5], [3, 12]])))).toBe("n = 4 cells (none left out)");
    expect(lastLine(format(chisqTest([[10, 5], [3, 12]]), { locale: ja }))).toBe("n = 4 セル (除外なし)");
    expect(lastLine(format(binomTest(7, 20)))).toBe("n = 1 group (none left out)");
    expect(lastLine(format(propTest([15, NaN, 20, 12], [40, 30, 45, 40]), { locale: ja }))).toBe("n = 3 群 (欠測で 1 群を除外: x)");
    const paired = tTest([1, 2, NaN, 4, 5], [2, 3, 4, NaN, 9], { paired: true });
    expect(lastLine(format(paired))).toBe("n = 3 pairs (2 pairs left out as incomplete: 1 pair in x, 1 pair in y)");
    expect(lastLine(format(paired, { locale: ja }))).toBe("n = 3 対 (不完全な 2 対を除外: x 1 対、y 1 対)");
  });

  it("several reasons in a fixed order (weights of 0 last), the weights without their name", () => {
    const w = { y: [1.2, 2.3, NaN, 4.1, 5.0, 6.2, 7.7, 8.1, 9.9, 10.4], x: [1, 2, 3, NaN, 5, 6, 7, 8, 9, 10], w: [1, 0, 1, 1, NaN, 2, 0, 1, 1, 1] };
    const fit = lm("y ~ x", w, { weights: "w" });
    expect(lastLine(format(fit))).toBe("n = 5 (2 rows left out for missing values: 1 row in y, 1 row in x; 1 row left out for missing weights; 2 rows of weight 0 left out)");
    expect(lastLine(format(fit, { locale: ja }))).toBe("n = 5 (欠測で 2 行を除外: y 1 行、x 1 行; 重みの欠測で 1 行を除外; 重み 0 の 2 行を除外)");
  });

  it("toBlocks: one block of its own, after the result's text and before its warnings", () => {
    // (a small table: R's warning that the approximation may be incorrect)
    const t = chisqTest(["u", "v", "u", null, "v", "u", "v"], ["p", "q", "p", "p", null, "q", "q"]);
    expect(t.warnings.length).toBeGreaterThan(0);
    const blocks = toBlocks(t);
    expect(usageBlocks(t)).toHaveLength(1);
    const at = blocks.findIndex(isUsageLine);
    const warn = blocks.findIndex((b) => b.type === "list");
    expect(warn).toBeGreaterThan(at);
    expect(resolveText((blocks[at] as Extract<Block, { type: "line" }>).text)).toBe("n = 5 (2 rows left out for missing values: 1 row in x, 1 row in y)");
  });

  it("only for the results that have dataUsage", () => {
    expect(usageBlocks(powerTTest({ n: 20, delta: 1 }))).toEqual([]);
    expect(usageBlocks({ g: ["a", "b"], n: [3, 5] })).toEqual([]);
    // (a column of the user's data named dataUsage is data)
    expect(format({ dataUsage: [1, 2], other: [3, 4] })).not.toMatch(/^n = /m);
  });

  it("every language has the words of every unit and reason (no English left, the placeholders kept)", () => {
    const units = ["row", "pair", "block", "study", "subject", "series", "cell", "group"];
    const reasons = ["missing", "missingWeight", "zeroWeight", "nonFinite", "missingLabel", "notInLevels", "incompletePair", "incompleteBlock", "emptyGroup", "noEvents", "invalidValue"];
    const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
    const keys = ["usageLine", "usageN", "usageNUnit", "usageNone", "usageDetail", "usageVar", "usageItemSep", "usageVarSep", "usageReasonSep", ...units.flatMap((u) => [`usageUnit${cap(u)}`, `usageUnit${cap(u)}1`]), ...reasons.map((r) => `usage${cap(r)}`)];
    for (const locale of [en, ja, ...others]) {
      for (const k of keys) expect(locale.messages[k], `${locale.tag} ${k}`).toBeDefined();
      // a line made of every reason, in the words of the locale
      const u = { unit: "row" as const, nInput: 30, nUsed: 10, dropped: reasons.map((reason, i) => ({ reason, variable: `v${i}`, count: 2, rows: [2 * i, 2 * i + 1] })) };
      const s = format({ method: "a test", statistic: 1, pValue: 0.5, dataUsage: u }, { locale });
      const line = lastLine(s);
      expect(line.startsWith("n = 10 ("), `${locale.tag}: ${line}`).toBe(true);
      expect(line).not.toMatch(/\{\w+\}|undefined|\[object/);
      if (locale !== en) expect(line, locale.tag).not.toMatch(/left out|missing|rows/);
    }
  });
});
