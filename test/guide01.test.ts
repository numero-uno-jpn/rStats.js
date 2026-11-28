// The examples of the analysis guide's first chapter (docs/guide/01-comparing-groups.md and its Japanese version,
// 1.22.0) against R (test/fixtures/guide01.json from oracle/guide01.R): every number the chapter shows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  anova, aov, aovSummary, bartlettTest, confint, kruskalTest, lm, predict, TukeyHSD, tTest, wilcoxTest, type DataFrame,
  type LmFormulaResult,
} from "../src/index.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/guide01.json", import.meta.url), "utf8")) as Record<string, any>;
const tg = fx.toothgrowth as DataFrame & { len: number[]; dose: number[] };
const mt = fx.mtcars as DataFrame;
const r = fx.results;
const close = (a: readonly number[], e: readonly (number | null)[], tol = 1e-10): void => {
  expect(a.length).toBe(e.length);
  a.forEach((v, i) => {
    const t = e[i];
    if (t === null) expect(v).toBeNaN();
    else expect(Math.abs(v - t!) / Math.max(Math.abs(t!), 1e-300), `index ${i}`).toBeLessThan(tol);
  });
};

describe("analysis guide 1: comparing groups", () => {
  it("1. the t-tests and the Wilcoxon test", () => {
    const t = tTest("len ~ supp", tg);
    close([t.statistic, t.parameter!, t.pValue], [r.welch.statistic, r.welch.df, r.welch.p]);
    close(t.confInt!, r.welch.conf);
    const s = tTest("len ~ supp", tg, { varEqual: true });
    close([s.statistic, s.parameter!, s.pValue], [r.student.statistic, r.student.df, r.student.p]);
    const w = wilcoxTest("len ~ supp", tg, { exact: false });
    close([w.statistic, w.pValue], [r.wilcox.statistic, r.wilcox.p]);
  });
  it("2. one-way analysis of variance, Tukey, Bartlett and Kruskal-Wallis", () => {
    const b = bartlettTest("len ~ factor(dose)", tg);
    close([b.statistic, b.pValue], [r.bartlett.statistic, r.bartlett.p], 1e-9);
    const table = aovSummary(aov("len ~ factor(dose)", tg) as LmFormulaResult);
    expect(table.rowNames).toEqual(["factor(dose)", "Residuals"]);
    close(table.table.map((row) => row[0]!), r.oneway.df);
    close(table.table.map((row) => row[1]!), r.oneway.ss);
    close([table.table[0]![3]!, table.table[0]![4]!], [r.oneway.f, r.oneway.p], 1e-9);
    const hsd = TukeyHSD(tg.len, tg.dose);
    expect(hsd.names).toEqual(r.tukey.names);
    close(hsd.diff, r.tukey.diff);
    close(hsd.lwr, r.tukey.lwr, 1e-9);
    close(hsd.upr, r.tukey.upr, 1e-9);
    // R's ptukey is not accurate for small upper tails (the guide says so): below 1e-10 compared as below 1e-10,
    // below 1e-6 to 1e-3 (R: 2.0023e-8, rStats.js: 2.0012e-8)
    hsd.pAdj.forEach((p, i) => {
      const e = r.tukey.p[i] as number;
      if (e < 1e-10) expect(p).toBeLessThan(1e-10);
      else expect(Math.abs(p - e) / e).toBeLessThan(e < 1e-6 ? 1e-3 : 1e-6);
    });
    const k = kruskalTest("len ~ factor(dose)", tg);
    close([k.statistic, k.pValue], [r.kruskal.statistic, r.kruskal.p]);
  });
  it("3. two-way analysis of variance", () => {
    const two = aovSummary(aov("len ~ supp * factor(dose)", tg) as LmFormulaResult);
    expect(two.rowNames).toEqual(r.twoway.rows);
    close(two.table.map((row) => row[0]!), r.twoway.df);
    close(two.table.map((row) => row[3]!), r.twoway.f, 1e-9);
    close(two.table.map((row) => row[4]!), r.twoway.p, 1e-9);
  });
  it("4. adjusting for a covariate", () => {
    const fit1 = lm("mpg ~ factor(am)", mt);
    const fit2 = lm("mpg ~ factor(am) + wt", mt);
    close(fit1.coefficients, r.ancova.unadjusted);
    expect(fit2.coefNames).toEqual(r.ancova.names);
    close(fit2.coefTable.estimate, r.ancova.coef);
    close(fit2.coefTable.stdError, r.ancova.se);
    close(fit2.coefTable.pValue, r.ancova.p, 1e-9);
    const ci = confint(fit2);
    close(ci.lower, (r.ancova.confint as number[][]).map((row) => row[0]!));
    close(ci.upper, (r.ancova.confint as number[][]).map((row) => row[1]!));
    const an = anova(fit1, fit2);
    close([an.table[1]![4]!, an.table[1]![5]!], [r.compare.f, r.compare.p], 1e-9);
  });
  it("5. transformations and curves in the formula", () => {
    const fit3 = lm("log(mpg) ~ factor(am) + poly(wt, 2)", mt);
    expect(fit3.coefNames).toEqual(r.transformed.names);
    close(fit3.coefficients, r.transformed.coef);
    close(predict(fit3, { am: [0, 1], wt: [3, 3] }).fit.map(Math.exp), r.transformed.pred);
  });
  it("the English and Japanese chapters show the same code", () => {
    const code = (path: string): string[] =>
      [...readFileSync(new URL(path, import.meta.url), "utf8").matchAll(/```js\n([\s\S]*?)```/g)].map((m) => m[1]!.replace(/\/\/.*$/gm, "").trim());
    expect(code("../docs/ja/guide/01-comparing-groups.md")).toEqual(code("../docs/guide/01-comparing-groups.md"));
  });
});
