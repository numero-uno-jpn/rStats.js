// The display faults of format() found in 1.44.2 (experiments/format1442-log.md, A3): each one failed before.
import { describe, expect, it } from "vitest";
import { format, localeEn, localeJa, resolveText, type FormatLocale } from "../src/entries/format.js";
import { localeDe } from "../src/entries/locales.js";
import { binomTest, lm, medpolish, rma, split, tapply, varTest } from "../src/index.js";
import { addmargins, naOmit, xtabs } from "../src/entries/descriptive.js";
import { jonckheereTest, propTest, pwrT2nTest } from "../src/entries/tests.js";
import { formatNumber } from "../src/format/number.js";
import { displayWidth } from "../src/format/render.js";
import { readCsv } from "../src/entries/io.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";

const ja = { locale: localeJa() };

describe("format: faults found in 1.44.2", () => {
  it("two parameters are named one by one, as R (was 'num df,denom df = 4, 4')", () => {
    const v = varTest([1, 2, 3, 4, 10], [2, 3, 3, 4, 4]);
    expect(format(v)).toContain("num df = 4, denom df = 4, p-value");
    expect(format(v, ja)).toContain("分子の自由度 = 4, 分母の自由度 = 4");
  });
  it("the worded names of statistics are translated, the symbols kept", () => {
    expect(format(binomTest(19, 20), ja)).toContain("成功数 = 19, 試行数 = 20");
    expect(format(binomTest(19, 20), { locale: localeDe() })).toContain("Anzahl der Erfolge = 19");
    expect(format(varTest([1, 2, 3, 4, 10], [2, 3, 3, 4, 4]), ja)).toMatch(/^F = /m);
  });
  it("a matrix given as { rows, columns, values } has its names, and the warnings stay", () => {
    const s = format({ rows: ["(Intercept)", "x"], columns: ["Value", "Std. Error", "t value"], values: [[1, 0.2, 5], [2, 0.1, 20]], warnings: ["a warning"] });
    expect(s).toMatch(/^\s+Value\s+Std\. Error\s+t value$/m);
    expect(s).toMatch(/^\(Intercept\)\s+1\s+0\.2\s+5$/m);
    expect(s).not.toContain("[1,]");
    expect(s).toContain("a warning");
  });
  it("emmeans' list { emmeans, contrasts } shows both (was empty)", () => {
    const fit = lm("y ~ g", { y: [1, 2, 3, 4, 5, 6, 7, 8, 9], g: ["lo", "lo", "lo", "mid", "mid", "mid", "hi", "hi", "hi"] });
    const s = format(emmeans(fit, "pairwise ~ g"));
    expect(s).toMatch(/^emmeans$/m);
    expect(s).toMatch(/^contrasts$/m);
    expect(s).toMatch(/hi - lo\s+6\s+0\.8165/);
    expect(format(emmeans(fit, "pairwise ~ g"), ja)).toMatch(/hi - lo/);
  });
  it("a matrix named P that is not p-values (kalmanLike's covariance) keeps its numbers and its name", () => {
    const s = format({ a: [1.2], P: [[0.00001, 0], [0, 2]], Pn: [[2]] });
    expect(s).toMatch(/^P$/m);
    expect(s).not.toContain("p-value");
    expect(s).not.toContain("<");
    // (a column of p-values is still shown as p-values)
    expect(format({ Z: [1.5, 3.9], P: [0.13, 0.00001] })).toContain("< 0.0001");
  });
  it("tapply's array shows its names and every value (was 'dimensions 12' alone)", () => {
    const g = Array.from({ length: 24 }, (_, i) => `g${i % 12}`);
    const s = format(tapply(Array.from({ length: 24 }, (_, i) => i), g, (v: number[]) => v.length));
    expect(s.split("\n")[0]).toMatch(/^\s*g0\s+g1\s+g10/);
    expect(s.split("\n")[1]).toMatch(/^\s*2(\s+2){11}$/);
    const t = format(tapply([1, 2, 3, 4, 5, 6], [["a", "b", "a", "b", "a", "b"], ["u", "u", "v", "v", "w", "w"]], (v: number[]) => v[0]!));
    expect(t).toMatch(/^\s+u\s+v\s+w$/m);
    expect(t).toMatch(/^a\s+1\s+3\s+5$/m);
    expect(t).toMatch(/^b\s+2\s+4\s+6$/m);
  });
  it("the review (F01-F03): the data's columns named names or standardErrors stay columns; split's groups are names", () => {
    const r = readCsv("id,names,score,df,standardErrors\n1,Ann,3.5,2,0.1\n2,Bob,4.5,3,0.2\n");
    const s = format(r.data, ja);
    expect(s.split("\n")[0]).toMatch(/^\s*id\s+names\s+score\s+df\s+standardErrors$/);
    expect(s).toMatch(/^1\s+1\s+Ann/m);
    const g = format(split([1, 2, 3, 4, 5, 6], ["total", "estimate", "total", "estimate", "df", "df"]), ja);
    expect(g).not.toMatch(/自由度|推定値|合計/);
    expect(g.split("\n")[0]).toMatch(/df/);
    const e = format(split([1, 2, 3, 4, 5, 6], ["n", "se", "n", "se", "aic", "aic"]));
    expect(e).not.toMatch(/standard error|AIC/);
  });
  it("the review (F04): emmSummary with a variable named as one of its columns is an error (it was overwritten)", () => {
    const g = ["a", "a", "b", "b", "c", "c", "a", "b", "c", "a"];
    const y = [1, 2, 3, 4, 5, 6, 2, 3, 4, 1];
    expect(() => emmSummary(emmeans(lm("y ~ df", { y, df: g }), "~ df"))).toThrow(/the variable 'df' has the name of a column/);
    expect(emmSummary(emmeans(lm("y ~ grp", { y, grp: g }), "~ grp")).columns).toEqual(["grp", "emmean", "SE", "df", "lower.CL", "upper.CL"]);
  });
  it("the review (F05): contingency tables with their level names (addmargins showed no count)", () => {
    const d = { g: ["a", "b", "a", "c", "b", "a", "c", "c"], s: ["0", "1", "1", "0", "1", "1", "0", "1"] };
    const t = format(addmargins(xtabs("~ g + s", d)));
    expect(t).toMatch(/^g \\ s$/m);
    expect(t).toMatch(/^\s+0\s+1\s+Sum$/m);
    expect(t).toMatch(/^Sum\s+3\s+5\s+8$/m);
  });
  it("the review (F06): an alternative of its own is named, not the message key", () => {
    const s = format(jonckheereTest([1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 1, 1, 2, 2, 2, 3, 3, 3], { alternative: "increasing" }));
    expect(s).toContain("alternative hypothesis: increasing");
    expect(format(jonckheereTest([1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 1, 1, 2, 2, 2, 3, 3, 3], { alternative: "increasing" }), ja)).toContain("対立仮説: 増加");
  });
  it("the review (F07, F08, F16): a partial locale works; the locales are copies; own keys only", () => {
    const mine = { tag: "xx", labels: { pValue: "P" } } as unknown as FormatLocale;
    expect(format(varTest([1, 2, 3, 4, 10], [2, 3, 3, 4, 4]), { locale: mine })).toContain("P = ");
    const l = localeEn();
    (l.labels as Record<string, string>).pValue = "changed";
    expect(format(varTest([1, 2, 3, 4, 10], [2, 3, 3, 4, 4]))).toContain("p-value");
    expect(localeJa()).not.toBe(localeJa());
    expect(resolveText({ msg: "toString" })).toBe("toString");
    expect(resolveText({ explain: "constructor", family: "htest" })).toBe("");
  });
  it("the review (F09): medpolish's effects are not one table", () => {
    // (row effects, column effects and the trace all of length 3)
    const s = format(medpolish([[1, 2, 3], [4, 5, 7], [2, 2, 9]]));
    expect(s).toMatch(/^row effects\s+-1, 2, 0$/m);
    expect(s).toMatch(/^column effects\s+-1, 0, 2$/m);
  });
  it("the review (F10-F12): numbers rounding up to a power of ten, widths, line breaks in cells", () => {
    expect([formatNumber(9999.7), formatNumber(99.7, 2), formatNumber(9.6, 1)]).toEqual(["10000", "100", "10"]);
    expect([displayWidth("𠮷"), displayWidth("😀"), displayWidth("e\u0301")]).toEqual([2, 2, 1]);
    const d = { name: ["a\nb", "c"], v: [1, 2] };
    expect(format(d)).toMatch(/^1\s+a\\nb\s+1$/m);
    expect(format(d, { as: "markdown" })).toContain("| 1 | a<br>b | 1 |");
  });
  it("the review (F13, F14): prop 3 and the word parameter are translated", () => {
    expect(format(propTest([15, 25, 30], [50, 50, 50]), ja)).toMatch(/比率 3/);
    expect(format({ method: "a test", statistic: 1.5, parameter: 3, pValue: 0.2 }, ja)).toMatch(/パラメータ = 3/);
  });
  it("the review (F15): a data frame of one column named warnings is shown once", () => {
    const s = format({ warnings: ["w1", "w2"] });
    expect(s.match(/w1/g)?.length).toBe(1);
  });
  it("the review (F17, F18): aliased rows NA; rma's vector moderator named mods (as metafor)", () => {
    expect(format(lm("y ~ x1 + x2", { y: [1, 3, 2, 5, 4, 6], x1: [1, 2, 3, 4, 5, 6], x2: [2, 4, 6, 8, 10, 12] }))).toMatch(/^x2\s+NA\s+NA\s+NA\s+NA$/m);
    const r = rma([0.1, 0.3, 0.35, 0.65, 0.45, 0.2], [0.04, 0.03, 0.05, 0.02, 0.03, 0.04], { mods: [1, 2, 3, 4, 5, 2] });
    expect((r as unknown as { beta: { rowNames: string[] } }).beta.rowNames).toEqual(["intrcpt", "mods"]);
  });
  it("the review of the diff (R1): labels added for one result do not rename another's field", () => {
    const s = format(pwrT2nTest({ n1: 20, n2: 30, d: 0.5 }));
    expect(s).toMatch(/^n1\s+20$/m);
    expect(s).not.toContain("proportion mediated");
    expect(format(pwrT2nTest({ n1: 20, n2: 30, d: 0.5 }), ja)).not.toContain("媒介");
  });
  it("the review of the diff (R2, R7): naOmit keeps the data's names; readCsv's levels are the data's", () => {
    const r = readCsv("df,p,group\n1,0.5,a\nNA,0.1,b\n3,0.00001,a\n");
    const s = format(naOmit(r.data), ja);
    expect(s.split("\n")[0]).toMatch(/^\s*df\s+p\s+group$/);
    expect(s).not.toContain("<");
    expect(format(r, ja)).not.toMatch(/^群/m);
  });
  it("the review of the diff (R6): only the columns the summary makes clash", () => {
    const g = ["a", "a", "b", "b", "c", "c", "a", "b", "c", "a"];
    const y = [1, 2, 3, 4, 5, 6, 2, 3, 4, 1];
    expect(() => emmSummary(emmeans(lm("y ~ t.ratio", { y, "t.ratio": g }), "~ t.ratio"), { infer: [true, false] })).not.toThrow();
    expect(() => emmSummary(emmeans(lm("y ~ t.ratio", { y, "t.ratio": g }), "~ t.ratio"), { infer: [false, true] })).toThrow(/the variable 't.ratio'/);
  });
});
