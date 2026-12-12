// The display faults of format() found in 1.44.2 (experiments/format1442-log.md, A3): each one failed before.
import { describe, expect, it } from "vitest";
import { format, localeJa } from "../src/entries/format.js";
import { localeDe } from "../src/entries/locales.js";
import { binomTest, lm, tapply, varTest } from "../src/index.js";
import { emmeans } from "../src/entries/emmeans.js";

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
});
