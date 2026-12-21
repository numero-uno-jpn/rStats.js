// The hypothesis-test fixes of 1.44.3 (T1-T5 of experiments/review1443-tests1.md) against R 4.6.2 (stats, PMCMRplus,
// BSDA, lawstat): experiments/review1443-tests1-fix1.R to -fix4.R with their outputs (.txt).
import { describe, expect, it } from "vitest";
import {
  ansariTest, aov, aovSummary, brunnerMunzelTest, corTest, friedmanTest, pageTest, quadeTest, tTest, TukeyHSD, varTest,
  wilcoxTest, zTest,
} from "../src/entries/tests.js";

const close = (got: number | readonly number[], want: number | readonly number[], tol = 1e-10): void => {
  const g = typeof got === "number" ? [got] : Array.from(got), w = typeof want === "number" ? [want] : Array.from(want);
  expect(g.length).toBe(w.length);
  g.forEach((x, i) => expect(Math.abs(x - w[i]!)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(w[i]!))));
};

describe("T1 aov(x, g) keeps the input order", () => {
  it("T1 residuals, fitted values and y in the order of x", () => {
    const x = [1, 5, 2, 6, 3, 9], g = ["a", "b", "a", "b", "a", "b"];
    const fit = aov(x, g);
    close(fit.residuals, [-1, -1.66666666666667, 0, -0.666666666666667, 1, 2.33333333333333], 1e-12);
    close(fit.fittedValues, [2, 6.66666666666667, 2, 6.66666666666667, 2, 6.66666666666667], 1e-12);
    expect(Array.from(fit.y)).toEqual(x);
    expect(fit.rows).toEqual([0, 1, 2, 3, 4, 5]);
    // the same fit as the formula form
    close(fit.residuals, (aov("y ~ g", { y: x, g }) as { residuals: number[] }).residuals, 1e-15);
  });
  it("T1 a missing value or label: rows and inputRowCount follow the input (R's na.omit)", () => {
    const x = [1, NaN, 2, 6, 3, 9, 4], g = ["a", "b", "a", NaN as unknown as string, "b", "b", "a"];
    const fit = aov(x, g);
    expect(fit.rows).toEqual([0, 2, 4, 5, 6]);
    expect(fit.inputRowCount).toBe(7);
    expect(fit.naAction?.omitted).toEqual([1, 3]);
    close(fit.residuals, [-1.333333333333334, -0.333333333333333, -3, 3, 1.666666666666667], 1e-12);
    close(aovSummary(fit).table.map((r) => r[1]!), [16.1333333333333, 22.6666666666667], 1e-12);
  });
  it("T1 numeric labels (levels 1, 2, 10)", () => {
    close(aov([4, 1, 7, 3, 8, 2], [2, 10, 2, 10, 1, 1]).residuals, [-1.5, -1, 1.5, 1, 3, -3], 1e-12);
  });
});

describe("T2 aov with Error() and naAction", () => {
  const d = {
    y: [5, 6, 7, 8, 6, 7, 9, 10, NaN, 8, 9, 11],
    A: ["p", "q", "r", "p", "q", "r", "p", "q", "r", "p", "q", "r"],
    id: [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4].map(String),
  };
  it("T2 naAction fail stops with R's message", () => {
    expect(() => aov("y ~ A + Error(id)", d, { naAction: "fail" })).toThrow("missing values in object");
    const d2 = { ...d, y: d.y.map((v) => (Number.isNaN(v) ? 9 : v)), id: d.id.map((v, i) => (i === 4 ? (null as unknown as string) : v)) };
    expect(() => aov("y ~ A + Error(id)", d2, { naAction: "fail" })).toThrow("missing values in object");
  });
  it("T2 omit and exclude leave the row out (R's tables)", () => {
    for (const naAction of [undefined, "omit", "exclude"] as const) {
      const t = (aovSummary(aov("y ~ A + Error(id)", d, naAction === undefined ? {} : { naAction })) as { strata: { table: number[][] }[] }).strata;
      close(t[0]!.table.map((r) => r[1]!), [6.914141414141402, 17.555555555555578], 1e-10);
      close(t[1]!.table.map((r) => r[1]!), [3.680555555555555, 5.486111111111112], 1e-10);
    }
  });
});

describe("T3 block designs with a transformed response", () => {
  const d = { y: [1, 4, 2, 8, 5, 6, 3, 9, 7, 2.5, 11, 6.5], w: ["a", "b", "c", "a", "b", "c", "a", "b", "c", "a", "b", "c"], b: [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4] };
  it("T3 friedmanTest", () => {
    const r = friedmanTest("log(y) ~ w | b", d);
    close([r.statistic, r.pValue], [2, 0.367879441171442]);
  });
  it("T3 quadeTest", () => {
    const r = quadeTest("log(y) ~ w | b", d);
    close([r.statistic, r.pValue], [3.42857142857143, 0.10162962962963], 1e-12);
    const s = quadeTest("sqrt(y) ~ w | b", d);
    close([s.statistic, s.pValue], [3.42857142857143, 0.10162962962963], 1e-12);
  });
  it("T3 the group and the block stay names (R's error)", () => {
    expect(() => friedmanTest("y ~ factor(w) | b", d)).toThrow("incorrect specification for 'formula'");
    expect(() => quadeTest("y ~ w | factor(b)", d)).toThrow("incorrect specification for 'formula'");
    const r = quadeTest("I(2 * y - 1) ~ w | b", d);
    close(r.statistic, 2.1304347826087, 1e-12);
  });
  it("T3 pageTest (R's matrix form: PMCMRplus's formula method stops)", () => {
    const r = pageTest("log(y) ~ w | b", d);
    close([r.statistic as number, r.pValue], [0.530330085889911, 0.595883090565178], 1e-12);
  });
});

describe("T4 a number option given as null is R's NA, not the default", () => {
  const x = [2.1, 3.4, 1.9, 5.6, 4.4, 3.8], y = [1.2, 2.9, 3.3, 0.8, 2.2, 1.7, 2.6];
  const nul = null as unknown as number;
  it("T4 tTest", () => {
    expect(() => tTest(x, { mu: nul })).toThrow(/mu/);
    expect(() => tTest(x, { confLevel: nul })).toThrow(/confLevel/);
  });
  it("T4 wilcoxTest (confLevel and tolRoot only with the interval, as R)", () => {
    expect(() => wilcoxTest(x, { mu: nul })).toThrow(/mu/);
    close(wilcoxTest(x, { confLevel: nul }).pValue, 0.03125);
    expect(() => wilcoxTest(x, { confLevel: nul, confInt: true })).toThrow(/confLevel/);
    close(wilcoxTest(x, { tolRoot: nul }).pValue, 0.03125);
    expect(() => wilcoxTest(x, y, { tolRoot: nul, confInt: true, exact: false })).toThrow(/tolRoot/);
  });
  it("T4 varTest", () => {
    expect(() => varTest(x, y, { ratio: nul })).toThrow(/ratio/);
    expect(() => varTest(x, y, { confLevel: nul })).toThrow(/conf/);
  });
  it("T4 corTest (Pearson's interval only, as R)", () => {
    const x2 = x.map((v) => v * v);
    expect(() => corTest(x, x2, { confLevel: nul })).toThrow(/confLevel/);
    close(corTest(x, x2, { confLevel: nul, method: "kendall" }).pValue, 0.00277777777777777, 1e-12);
  });
  it("T4 ansariTest (with the interval only, as R)", () => {
    close(ansariTest(x, y, { confLevel: nul }).pValue, 0.39044289044289, 1e-12);
    expect(() => ansariTest(x, y, { confLevel: nul, confInt: true })).toThrow(/conf/);
  });
  it("T4 brunnerMunzelTest, zTest and TukeyHSD", () => {
    expect(() => brunnerMunzelTest(x, y, { confLevel: nul })).toThrow(/confLevel/);
    expect(() => zTest(x, { sigmaX: 1, mu: nul })).toThrow(/mu/);
    expect(() => zTest(x, { sigmaX: 1, confLevel: nul })).toThrow(/confLevel/);
    const g = Array.from({ length: 13 }, (_, i) => "abc"[i % 3]!);
    expect(() => TukeyHSD([...x, ...y], g, { confLevel: nul })).toThrow(/confLevel/);
  });
  it("T4 undefined is still the default", () => {
    const und = undefined as unknown as number;
    expect(tTest(x, { mu: und, confLevel: und }).nullValue).toBe(0);
    expect(varTest(x, y, { ratio: und }).nullValue).toBe(1);
  });
});

describe("T5 Pair() with expressions", () => {
  const d = { a: [1.2, 3.4, 2.2, 5.1, 4.4], b: [2, 3.9, 2.5, 6, 4.1] };
  it("T5 tTest Pair(log(a), b) ~ 1", () => {
    const r = tTest("Pair(log(a), b) ~ 1", d);
    close([r.statistic, r.pValue, r.estimate as number], [-5.5414879420289607, 0.0051854750436828, -2.6389201141130325], 1e-12);
  });
  it("T5 wilcoxTest Pair(log(a), b) ~ 1", () => {
    const r = wilcoxTest("Pair(log(a), b) ~ 1", d);
    close([r.statistic, r.pValue], [0, 0.0625]);
  });
  it("T5 arithmetic inside Pair() and a missing value", () => {
    const r = tTest("Pair(a - 1, sqrt(b)) ~ 1", d);
    close([r.statistic, r.pValue], [0.693481160579583, 0.52617186304357], 1e-12);
    const dn = { ...d, a: d.a.map((v, i) => (i === 1 ? NaN : v)) };
    const s = tTest("Pair(log(a), b) ~ 1", dn);
    close([s.statistic, s.parameter as number], [-4.27806888764421, 3], 1e-12);
  });
});
