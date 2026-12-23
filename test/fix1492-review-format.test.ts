// format() and report(): findings F1 to F17 of the review of 2026-12-23 (experiments/review3/format.md). The expected
// texts follow from the result objects, whose numbers are right: which row, label or scale a number has.
import { describe, expect, it } from "vitest";
import { format, localeJa, report } from "../src/entries/format.js";
import { localeDe, localeEs, localeFr, localeKo, localePt, localeZh } from "../src/entries/locales.js";
import { emmeans } from "../src/entries/emmeans.js";
import { betareg, polr, rlm, rq } from "../src/entries/regression.js";
import { cancor, princomp } from "../src/entries/multivariate.js";
import * as R from "../src/index.js";

/** The lines of a text, spaces collapsed */
const rows = (s: string): string[] => s.split("\n").map((l) => l.trim().replace(/\s+/g, " "));
/** The row of the table that starts with `name` in the table whose head has `column`: the cell under that column's words */
const has = (s: string, line: RegExp): boolean => rows(s).some((l) => line.test(l));
const n = 18;
const g = Array.from({ length: n }, (_, i) => "abc"[i % 3]!);
const y = g.map((v, i) => (i % 5) + (v === "b" ? 1 : 0) + i / 7);
const col = (a: number, m: number): number[] => y.map((_, i) => (i * a) % m);

describe("the level of an interval", () => {
  const a = [5.1, 4.9, 5.6, 5.8, 6, 5.4], b = [5.3, 5, 5.5, 5.7, 5.9, 5.2];
  it("tost: the interval of the default is the 90% one", () => {
    const t = R.tost(a, b, { epsilon: 0.5 });
    const plain = R.tTest(a, b, { confLevel: 0.9 }).confInt;
    t.confInt.forEach((v, i) => expect(v).toBeCloseTo(plain[i]!, 12));
    expect(format(t)).toContain("90 percent confidence interval:");
    expect(format(R.tost(a, b, { epsilon: 0.5, alpha: 0.01 }))).toContain("98 percent confidence interval:");
    expect(format(R.tTest(a, b))).toContain("95 percent confidence interval:");
  });
  it("cohensD's ci is a level", () => expect(has(format(R.cohensD(a, b)), /^confidence level 0\.95$/)).toBe(true));
});

describe("vectors of one length are on the rows they belong to only", () => {
  it("rma.mv: the components of variance are not on the coefficients' rows", () => {
    const f = R.rmaMv([0.1, 0.3, -0.2, 0.5, 0.4, 0.25], [0.04, 0.05, 0.03, 0.06, 0.05, 0.02], { random: "~ 1 | s/i", data: { s: [1, 1, 2, 2, 3, 3], i: [1, 2, 3, 4, 5, 6], x: [1, 2, 3, 4, 5, 7] }, mods: "~ x" });
    expect(f.beta).toHaveLength(2);
    expect(f.sigma2).toHaveLength(2);
    const out = rows(format(f));
    expect(out.find((l) => l.startsWith("beta "))).toBe("beta standard error z value p-value CI lower CI upper denominator df");
    expect(out.some((l) => /^1 \S+ 3 s$/.test(l))).toBe(true);
    expect(out.some((l) => /^2 \S+ 6 s\/i$/.test(l))).toBe(true);
  });
  it("survreg: the scales have the names of the strata", () => {
    const d = { t: y.map((v) => v + 1), s: y.map((_, i) => (i % 4 === 0 ? 0 : 1)), x: col(7, 11), sex: y.map((_, i) => (i % 2 ? "m" : "f")) };
    const f = R.survreg("Surv(t,s) ~ x + strata(sex)", d);
    const out = format(f);
    f.strataLevels.forEach((l) => expect(rows(out).some((r) => r.startsWith(`${String(l)} `))).toBe(true));
    expect(has(out, /^\(Intercept\) \S+ \S+$/)).toBe(false);
  });
  it("robust: the smallest and largest cluster are not on the coefficients' rows", () => {
    const f = R.robustRma(R.rma([0.1, 0.3, -0.2, 0.5, 0.4, 0.25, 0.6, -0.1], [0.04, 0.05, 0.03, 0.06, 0.05, 0.02, 0.08, 0.04], { data: { x: [1, 2, 3, 4, 5, 6, 7, 8.5] }, mods: "~ x" }), [1, 1, 2, 2, 3, 3, 3, 4]);
    expect(has(format(f), /^cluster\.sizes 1, 3$/)).toBe(true);
  });
  it("crr, cancor, princomp, netmeta, betareg", () => {
    const x = col(7, 11).map((v, i) => [v, col(5, 13)[i]!]);
    expect(has(format(R.crr(y.map((v) => v + 1), col(1, 3), x)), /^covariate dimensions 2, 0$/)).toBe(true);
    const c = format(cancor(x, x.map(([a, b], i) => [a! + i, b! - y[i]!])));
    expect(has(c, /^xcenter \S+, \S+$/)).toBe(true);
    expect(has(format(princomp(x)), /^standard deviations \S+, \S+$/)).toBe(true);
    expect(has(format(R.netmeta([0.3, 0.5, 0.2], [0.1, 0.2, 0.15], ["A", "A", "B"], ["B", "C", "C"], ["S1", "S2", "S3"])), /^S1 A B 0\.3 0\.1/)).toBe(true);
    const d = { p: y.map((_, i) => (1 + ((i * 5) % 17)) / 20), x: col(7, 11), z: col(5, 13) };
    expect(has(format(betareg("p ~ x | z", d)), /^mean \S+, \S+$/)).toBe(true);
  });
  it("shows both of two quantities that are equal", () => {
    const m = R.netmeta([0.3, 0.5, 0.2], [0.1, 0.2, 0.15], ["A", "A", "B"], ["B", "C", "C"], ["S1", "S2", "S3"]);
    expect(m["w.common"]).toEqual(m["w.random"]);
    expect(format(m)).toContain("weights (random)");
  });
  it("names the rows and the columns of a matrix by what they are", () => {
    // two rows of data and two coefficients: the rows of the changes of the coefficients are the observations
    const out = rows(format(R.lmInfluence(R.lm("y ~ x", { y: [1, 3], x: [1, 2] }))));
    expect(out.some((l) => l.startsWith("[1,] "))).toBe(true);
    expect(out.some((l) => /^\(Intercept\) \S+ \S+$/.test(l))).toBe(false);
  });
});

describe("scales", () => {
  const x = [[1, 2], [0, 3], [1, 4], [1, 2], [0, 1], [1, 3], [2, 2], [1, 0]];
  it("clogit and crr: the limits of exp(coef) stand beside exp(coef)", () => {
    const f = R.clogit([1, 0, 1, 0, 1, 0, 1, 0], x, [1, 1, 2, 2, 3, 3, 4, 4]);
    const out = rows(format(f));
    expect(out).toContain("coefficients standard error z p-value");
    expect(out).toContain("exp(coef) lower upper");
    expect(out.find((l) => /^1 2 /.test(l))).toBe("1 2 0.1315 30.42");
    expect(rows(format(R.clogit([1, 0, 1, 0, 1, 0, 1, 0], x.map((r) => [r[0]!]), [1, 1, 2, 2, 3, 3, 4, 4])))).toContain("exp(coef) lower upper");
    // exp of a conditional logistic coefficient is an odds ratio, of a Cox coefficient a hazard ratio
    expect(report(f)).toContain("OR = 2.00");
    expect(report(R.coxph([5, 8, 12, 3, 9, 15, 7, 11], [1, 1, 0, 1, 1, 0, 1, 1], [[1], [0], [1], [0], [1], [1], [0], [0]]))).toContain("HR = ");
  });
  it("metainc, metacont, metaprop, metacor, metamean, metarate keep their measure", () => {
    const m = R.metainc([4, 8, 3], [100, 120, 90], [8, 10, 9], [100, 110, 95]);
    expect(m.sm).toBe("IRR");
    expect(report(m, { pooled: "random" })).toContain(`IRR = ${Math.exp(m["TE.random"]).toFixed(2)}`);
    expect(format(m)).toContain("IRR");
    expect(R.metacont([10, 20], [5, 6], [1, 1], [10, 20], [4, 5], [1, 1], { sm: "ROM" }).sm).toBe("ROM");
    expect(R.metacont([10, 20], [5, 6], [1, 1], [10, 20], [4, 5], [1, 1]).sm).toBe("MD");
    expect(R.metaprop([4, 8], [10, 20]).sm).toBe("PLOGIT");
    expect(R.metapropGlmm([4, 8, 3], [10, 20, 30]).sm).toBe("PLOGIT");
    expect(R.metacor([0.4, 0.8], [10, 20]).sm).toBe("ZCOR");
    expect(R.metamean([4, 8], [10, 20], [1, 2]).sm).toBe("MRAW");
    expect(R.metarate([4, 8], [10, 20]).sm).toBe("IRLN");
    // a proportion's logit is no ratio: shown as it is
    expect(rows(format(R.metaprop([4, 8], [10, 20]))).some((l) => l.startsWith("PLOGIT SE"))).toBe(true);
  });
  it("netmeta: the data's contrasts are named as log odds ratios", () => {
    const f = (sm: string) => rows(format(R.netmeta([0.3, 0.5, 0.2], [0.1, 0.2, 0.15], ["A", "A", "B"], ["B", "C", "C"], ["S1", "S2", "S3"], { sm })));
    expect(f("OR").some((l) => l.startsWith("treatment 1 treatment 2 lnOR SE"))).toBe(true);
    expect(f("MD").some((l) => l.startsWith("treatment 1 treatment 2 estimate SE"))).toBe(true);
  });
});

describe("labels", () => {
  it("t statistics and F tests of metafor's models with t tests", () => {
    const o = { measure: "OR" as const, ai: [4, 6, 8, 3, 5, 7], bi: [36, 44, 52, 27, 40, 63], ci: [8, 7, 14, 6, 9, 9], di: [32, 43, 46, 24, 36, 61] };
    const t = format(R.rmaGlmm({ ...o, test: "t" })), z = format(R.rmaGlmm(o));
    expect(has(t, /^t value /)).toBe(true);
    expect(has(t, /^QM \(F\) /)).toBe(true);
    expect(has(z, /^z value /)).toBe(true);
    expect(has(z, /^QM \S+$/)).toBe(true);
  });
  it("metabias: the second number is the standard error", () => {
    const m = R.metabias(R.metagen([0.1, 0.3, -0.2, 0.5, 0.4, 0.25], [0.2, 0.3, 0.1, 0.2, 0.25, 0.4]));
    expect(m.statistic).toBeCloseTo(m.estimate[0] / m.estimate[1], 12);
    expect(has(format(m), /^SE 1\.075$/)).toBe(true);
  });
  it("a permutation matrix P is not a matrix of p-values", () => {
    expect(format(R.lu([[1, 2], [3, 4]]))).not.toContain("<");
  });
  it("coefficients named as properties of a result keep their names", () => {
    const d = { y, g, messages: col(7, 11), notes: col(5, 13), treat: col(3, 7), sd: col(4, 9), usedRows: col(6, 13) };
    const out = format(rq("y ~ messages + treat + notes", d));
    for (const k of ["messages", "treat", "notes"]) expect(has(out, new RegExp(`^${k} -?[\\d.]+$`))).toBe(true);
    const r = format(rlm("y ~ usedRows + sd", d));
    for (const k of ["usedRows", "sd"]) expect(has(r, new RegExp(`^${k} -?[\\d.]+$`))).toBe(true);
    expect(has(format(polr("g ~ notes + messages", d)), /^notes -?[\d.]+$/)).toBe(true);
  });
  it("emmeans of factors named SE and df", () => {
    const d = { y, SE: g, df: y.map((_, i) => (i % 2 ? "m" : "f")) }, e = { y, u: g, v: d.df };
    const lines = (s: string): string[] => rows(s).slice(1);
    const a = format(emmeans(R.lm("y ~ SE + df", d), ["SE", "df"])), b = format(emmeans(R.lm("y ~ u + v", e), ["u", "v"]));
    expect(rows(a)[0]).toBe("SE df emmean SE");
    expect(lines(a)).toEqual(lines(b));
  });
});

describe("report", () => {
  it("names with $ and braces", () => {
    const f = R.lm("y ~ k", { y, k: g.map((v) => ({ a: "0", b: "US$$", c: "a$&b{term}" })[v]!) });
    expect(report(f)).toContain("For kUS$$, ");
    expect(report(f)).toContain("For ka$&b{term}, ");
  });
  it("says that a test is one-sided where no interval shows it, in every language", () => {
    const f = R.wilcoxTest([1.1, 2.2, 3.3, 4.4, 5.6], [2, 3.1, 4.3, 5.5, 6.7], { alternative: "less" });
    expect(f.confInt).toBeUndefined();
    const words = [[undefined, "one-sided."], [localeJa(), "片側検定。"], [localeZh(), "单侧检验"], [localeKo(), "단측 검정"], [localeEs(), "prueba unilateral"], [localeDe(), "einseitig"], [localeFr(), "test unilatéral"], [localePt(), "teste unilateral"]] as const;
    for (const [locale, w] of words) expect(report(f, locale === undefined ? {} : { locale })).toContain(w);
    expect(report(R.wilcoxTest([1.1, 2.2, 3.3, 4.4, 5.6], [2, 3.1, 4.3, 5.5, 6.7]))).not.toContain("sided");
    expect(report(R.tTest([1, 2, 3], { alternative: "less" }))).not.toContain("sided");
  });
  it("a simulated chi-squared test has no degrees of freedom", () => {
    expect(report(R.chisqTest([[3, 5], [8, 2]], { simulatePValue: true, B: 99 }))).toMatch(/^χ² = /);
  });
});
