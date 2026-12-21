// 1.45.1: /format prints the missing cells of analysis-of-variance and model-comparison tables empty, as R's
// print.anova (na.print = ""): the first model's test of lmerAnova and glmerAnova (NaN before), nlsAnova's and
// polrAnova's first row ("NA" before), drop1's "<none>" row, clmAnova (a named matrix), coxmeAnova (rows of objects).
import { describe, expect, it } from "vitest";
import { format, localeJa, toBlocks, type Block } from "../src/entries/format.js";
import { localeDe } from "../src/entries/locales.js";
import { clm, clmAnova, nls, nlsAnova, polr, polrAnova } from "../src/entries/regression.js";
import { coxph, drop1, lm } from "../src/index.js";
import { coxmeAnova, glmer, glmerAnova, lmer, lmerAnova } from "../src/entries/mixed.js";

const n = 48;
const g = Array.from({ length: n }, (_, i) => `g${i % 8}`);
const x = Array.from({ length: n }, (_, i) => ((i * 7) % 11) / 3);
const z = Array.from({ length: n }, (_, i) => ((i * 5) % 7) / 2);
const y = x.map((v, i) => 1 + 0.5 * v + (i % 8) * 0.3 + Math.sin(i) * 0.4);
const bin = y.map((v, i) => (v + Math.cos(i) > 2.6 ? 1 : 0));
const ord = y.map((v) => (v < 2 ? "lo" : v < 2.8 ? "mid" : "hi"));
const d = { y, x, z, g, bin, ord };

const tables = (v: unknown): Extract<Block, { type: "table" }>[] => toBlocks(v).filter((b): b is Extract<Block, { type: "table" }> => b.type === "table");
const noMissing = (v: unknown): void => {
  for (const locale of [undefined, localeJa(), localeDe()]) expect(format(v, locale === undefined ? {} : { locale })).not.toMatch(/\bNaN\b|\bNA\b/);
};

describe("1.45.1: the missing cells of analysis-of-variance tables are empty, as R's print.anova", () => {
  it("lmerAnova and glmerAnova comparing fits: the first row's Chisq, Df and p", () => {
    const m1 = lmer("y ~ 1 + (1 | g)", d, { REML: false }), m2 = lmer("y ~ x + (1 | g)", d, { REML: false });
    const a = lmerAnova([m1, m2]);
    expect(a.Chisq[0]).toBeNaN();
    const [t] = tables(a);
    expect(t!.cells[0]!.slice(-3)).toEqual(["", "", ""]);
    expect(t!.cells[1]!.slice(-3).every((c) => c !== "")).toBe(true);
    noMissing(a);
    const b1 = glmer("bin ~ 1 + (1 | g)", d, { family: "binomial" }), b2 = glmer("bin ~ x + (1 | g)", d, { family: "binomial" });
    noMissing(glmerAnova([b1, b2]));
  });

  it("nlsAnova and polrAnova: the first row's \"NA\"", () => {
    const xs = Array.from({ length: 12 }, (_, i) => i + 1), ys = xs.map((v) => 3 * Math.exp(-0.2 * v) + 0.05 * Math.sin(v));
    const f1 = nls("y ~ a * exp(-b * x)", { x: xs, y: ys }, { start: { a: 3, b: 0.2 } });
    const f2 = nls("y ~ a * exp(-b * x) + c", { x: xs, y: ys }, { start: { a: 3, b: 0.2, c: 0 } });
    const a = nlsAnova(f1, f2);
    expect(a.table.Df[0]).toBe("NA");
    const [t] = tables(a);
    expect(t!.cells[0]!.slice(-4)).toEqual(["", "", "", ""]);
    noMissing(a);
    const lev = 'factor(ord, levels = c("lo", "mid", "hi"))';
    noMissing(polrAnova(polr(`${lev} ~ x`, d), polr(`${lev} ~ x + z`, d)));
  });

  it("drop1's <none> row, clmAnova (a named matrix) and coxmeAnova (rows of objects)", () => {
    const r = drop1(lm("y ~ x + z", d), d, { test: "F" });
    expect(r.df[0]).toBeNaN();
    noMissing(r);
    const lv = { levels: { ord: ["lo", "mid", "hi"] } };
    noMissing(clmAnova(clm("ord ~ x", d, lv), clm("ord ~ x + z", d, lv)));
    const time = x.map((_, i) => 1 + ((i * 13) % 17)), status = x.map((_, i) => (i % 3 === 0 ? 0 : 1));
    const c = coxmeAnova(coxph("Surv(time, status) ~ x", { ...d, time, status }), coxph("Surv(time, status) ~ x + z", { ...d, time, status }));
    noMissing(c);
  });

  it("other tables keep their NaN: a coefficient table with df, a one-row summary, the user's data", () => {
    expect(format({ estimate: [1, NaN], df: [3, NaN], pValue: [0.5, NaN] })).toMatch(/NaN/);
    expect(format({ AIC: [NaN], df: [2] })).toMatch(/NaN/);
    expect(format({ Df: [1, NaN], pValue: [0.5, NaN] })).not.toMatch(/NaN/);
  });
});
