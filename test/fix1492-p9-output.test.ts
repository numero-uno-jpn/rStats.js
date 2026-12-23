// 1.49.2, findings OUT-1 to OUT-7 of experiments/review4/output.md: trimfill's side, the one-sided tests in report() and
// format(), readSav's CP936 / CP949 / CP950 and "ASCII" files, format of clmConvergence, predictionBandData's x
// column, and the warnings of 1.49.2 in the catalogue.
import { describe, expect, it } from "vitest";
import * as T from "../src/entries/tests.js";
import { runsTest, adfTest, ppTest, dmTest } from "../src/entries/timeseries.js";
import { format, report, translateWarning } from "../src/entries/format.js";
import { readSav } from "../src/entries/io.js";
import { clm, clmConvergence } from "../src/entries/regression.js";
import { lm } from "../src/entries/tests.js";
import { predictionBandData } from "../src/entries/plot.js";
// @ts-expect-error (plain JavaScript)
import * as files from "./helpers/dataFiles.mjs";

describe("OUT-1: trimfill's side is the side where studies are filled", () => {
  // experiments/review4/output/trimfill.R: meta 8.5.0 gives left = TRUE (filled on the left) for these, metafor 5.2.1
  // side "left"; the filled values are theirs
  const te = [0.10, 0.15, 0.12, 0.20, 0.30, 0.45, 0.60, 0.80, 0.95], se = [0.05, 0.06, 0.07, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35];
  const filled = (t: { TE: number[]; filled: boolean[] }) => t.TE.filter((_, i) => t.filled[i]).map((v) => Math.round(v * 1000) / 1000);
  it("by default, and mirrored", () => {
    const t = T.trimfill(T.metagen(te, se));
    expect([t.side, t.k0, filled(t)]).toEqual(["left", 4, [-0.178, -0.328, -0.528, -0.678]]);
    expect(t.meta["TE.random"]).toBeCloseTo(0.1529322, 6);
    expect(format(t)).toContain("4 studies added on the left.");
    const r = T.trimfill(T.metagen(te.map((v) => -v), se));
    expect([r.side, r.k0, filled(r)]).toEqual(["right", 4, [0.178, 0.328, 0.528, 0.678]]);
  });
  it("side given: meta's left = TRUE / FALSE", () => {
    expect(filled(T.trimfill(T.metagen(te, se), { side: "left" }))).toEqual([-0.178, -0.328, -0.528, -0.678]);
    const right = T.trimfill(T.metagen(te, se), { side: "right" });
    expect([right.side, right.k0]).toEqual(["right", 0]);
    expect(right.meta["TE.random"]).toBeCloseTo(0.2199461, 3); // (meta stops its REML short: D0829)
  });
});

const x = [5.1, 6.2, 5.8, 7.0, 6.5, 5.9, 6.8, 7.2], y = [4.9, 5.0, 5.6, 6.0, 5.2, 5.5, 6.1, 5.3];
const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c", "c", "c", "c"], v = [1, 2, 3, 4, 6, 7, 5, 9, 11, 8, 12, 10];
const blocks = [[5, 7, 8], [4, 6, 9], [3, 8, 7], [5, 6, 10], [4, 9, 8], [6, 7, 11]];
const two = [[8, 2], [3, 9]], strata = [two, [[6, 3], [2, 7]]];

describe("OUT-2: report() says that a test was one-sided where no open end of an interval shows it", () => {
  const roc = (m: number[]) => T.roc([0, 0, 0, 0, 1, 1, 1, 1, 0, 1], m);
  const tests: Record<string, (a: "less" | "greater") => unknown> = {
    tTest: (a) => T.tTest(x, y, { alternative: a }),
    binomTest: (a) => T.binomTest(7, 10, { alternative: a }),
    pearson: (a) => T.corTest(x, y, { alternative: a }),
    kendall: (a) => T.corTest(x, y, { alternative: a, method: "kendall" }),
    spearman: (a) => T.corTest(x, y, { alternative: a, method: "spearman" }),
    fisher: (a) => T.fisherTest(two, { alternative: a }),
    fisherNoInterval: (a) => T.fisherTest(two, { alternative: a, confInt: false }),
    ksOne: (a) => T.ksTest(x, (q) => q / 10, { alternative: a }),
    ksTwo: (a) => T.ksTest(x, y, { alternative: a }),
    wilcox: (a) => T.wilcoxTest(x, y, { alternative: a }),
    wilcoxInterval: (a) => T.wilcoxTest(x, y, { alternative: a, confInt: true }),
    ansari: (a) => T.ansariTest(x, y, { alternative: a }),
    boschloo: (a) => T.boschlooTest(two, { alternative: a }),
    brunnerMunzel: (a) => T.brunnerMunzelTest(x, y, { alternative: a }),
    lbl: (a) => T.lblTest([[3, 5, 2], [1, 4, 6]], { alternative: a }),
    mantelhaen: (a) => T.mantelhaenTest(strata, { alternative: a }),
    mantelhaenExact: (a) => T.mantelhaenTest(strata, { alternative: a, exact: true }),
    mood: (a) => T.moodTest(x, y, { alternative: a }),
    page: (a) => T.pageTest(blocks, { alternative: a }),
    poissonOne: (a) => T.poissonTest(10, { T: 2, alternative: a }),
    poissonTwo: (a) => T.poissonTest([10, 4], { T: [2, 2], alternative: a }),
    propOne: (a) => T.propTest(7, 10, { alternative: a }),
    propTwo: (a) => T.propTest([7, 3], [10, 10], { alternative: a }),
    rocTest: (a) => T.rocTest(roc([1, 2, 3, 4, 3.5, 5, 6, 7, 4.5, 2.5]), roc([2, 1, 3, 5, 4, 4.5, 6, 8, 3, 3.5]), { alternative: a }),
    varTest: (a) => T.varTest(x, y, { alternative: a }),
    zTest: (a) => T.zTest(x, { sigmaX: 1, mu: 5, alternative: a }),
    jonckheere: (a) => T.jonckheereTest(v, g, { alternative: a === "less" ? "decreasing" : "increasing" }),
  };
  for (const [name, run] of Object.entries(tests)) {
    it(name, () => {
      for (const a of ["less", "greater"] as const) {
        const r = run(a) as never;
        expect(report(r)).toMatch(/one-sided|∞/);
        expect(format(r)).toMatch(/alternative hypothesis: /);
      }
    });
  }
  it("says nothing of a two-sided test, and nothing beside an open end", () => {
    expect(report(T.binomTest(7, 10))).not.toContain("sided");
    expect(report(T.corTest(x, y))).not.toContain("sided");
    expect(report(T.ksTest(x, y))).not.toContain("sided");
    expect(report(T.tTest(x, y, { alternative: "greater" }))).not.toContain("sided");
  });
});

describe("OUT-2: results without an alternative field carry it when a side was asked", () => {
  const e1 = x, e2 = y;
  const tests: Record<string, (o: object) => object> = {
    dunnettTest: (o) => T.dunnettTest(v, g, o),
    kwManyOneDunnTest: (o) => T.kwManyOneDunnTest(v, g, o),
    manyOneUTest: (o) => T.manyOneUTest(v, g, o),
    glhtDunnett: (o) => T.glhtDunnett(v, g, o),
    pairwiseTTest: (o) => T.pairwiseTTest(v, g, o),
    pairwiseWilcoxTest: (o) => T.pairwiseWilcoxTest(v, g, o),
    runsTest: (o) => runsTest([1, 0, 1, 1, 0, 0, 1, 0, 1, 1], o),
    dmTest: (o) => dmTest(e1, e2, o),
  };
  for (const [name, run] of Object.entries(tests)) {
    it(name, () => {
      for (const a of ["less", "greater"]) {
        const r = run({ alternative: a });
        expect((r as { alternative?: string }).alternative).toBe(a);
        expect(format(r as never)).toContain(a);
      }
      expect("alternative" in run({})).toBe(false);
      expect("alternative" in run({ alternative: "two.sided" })).toBe(false);
    });
  }
  it("adfTest and ppTest with the explosive alternative", () => {
    for (const f of [adfTest, ppTest]) {
      const r = f(v, { alternative: "explosive" });
      expect(r.alternative).toBe("explosive");
      expect(format(r)).toContain("explosive");
      expect("alternative" in f(v)).toBe(false);
    }
  });
});

describe("OUT-3 and OUT-7: readSav", () => {
  const sav = (files as { sav: (o: object) => Uint8Array }).sav;
  const bytes = (map: Record<string, number[]>) => (s: string) => Uint8Array.from(map[s] ?? [...s].map((c) => c.charCodeAt(0)));
  it("CP936, CP949 and CP950 declared by the file, or given", () => {
    // the code points of GBK, EUC-KR and Big5
    for (const [name, word, b] of [["CP936", "中文", [0xd6, 0xd0, 0xce, 0xc4]], ["CP949", "한글", [0xc7, 0xd1, 0xb1, 0xdb]], ["CP950", "中文", [0xa4, 0xa4, 0xa4, 0xe5]]] as const) {
      const file = sav({ vars: [{ name: "S", width: 8 }], rows: [["W"]], encode: bytes({ W: [...b] }), enc: name });
      expect(readSav(file).data.S).toEqual([word]);
      expect(readSav(file, { encoding: name }).data.S).toEqual([word]);
    }
  });
  it("a file that only says ASCII, read as UTF-8, has a warning; ASCII strings have none", () => {
    const utf8 = (s: string) => new TextEncoder().encode(s);
    for (const charset of [2, 3]) {
      const r = readSav(sav({ vars: [{ name: "S", width: 12 }], rows: [["男性"], ["é"]], encode: utf8, enc: null, charset }));
      expect([r.data.S, r.encoding, r.warnings]).toEqual([["男性", "é"], "utf-8", ['the file only declares "ASCII"; its strings were read as UTF-8']]);
      expect(readSav(sav({ vars: [{ name: "S", width: 12 }], rows: [["abc"]], enc: null, charset })).warnings).toEqual([]);
    }
  });
});

describe("OUT-4: format of clmConvergence", () => {
  it("names the columns in the words of the locale", () => {
    const o = [0, 1, 2, 0, 1, 2, 2, 1, 0, 0, 1, 2].map((i) => ["a", "b", "c"][i]!);
    const f = clm("o ~ x", { o, x: [1, 3, 5, 2, 2, 6, 7, 3, 2, 4, 4, 5] }, { levels: { o: ["a", "b", "c"] } });
    const text = format(clmConvergence(f));
    expect(text).toContain("standard error");
    expect(text).not.toContain("stdErr");
  });
});

describe("OUT-5: predictionBandData's x", () => {
  it("is the variable of the formula, not a column named like a function or an argument", () => {
    const age = [21, 25, 33, 40, 52, 61], yy = [1, 3, 2, 5, 4, 6];
    for (const [formula, extra] of [["y ~ log(age)", "log"], ["y ~ poly(age, degree = 2)", "poly"], ["y ~ poly(age, degree = 2)", "degree"], ["y ~ I(age^2)", "I"]] as const) {
      const f = lm(formula, { y: yy, age });
      const band = predictionBandData(f, { [extra]: [1, 2], age: [30, 40] } as never).layers.band;
      expect(band.map((b) => b.x), formula + " " + extra).toEqual([30, 40]);
    }
  });
});

describe("OUT-6: the warnings of 1.49.2 are in the catalogue", () => {
  const messages = [
    "only 2 different values: a power transformation cannot change the shape of the sample",
    "the statistic of point 3 is missing: the cumulative sums from that point on are NaN and cannot signal",
    "the statistic of point 3 is missing: the smoothed values from that point on are NaN and cannot signal",
    "every group is constant: the residual variance is 0; equal means have the p-value NaN, other means 0",
    "every group is constant: the variances are all 0 and their test is not defined",
    "the residuals are not exchangeable for 'mu' other than 0: the asymptotic p-value is given",
    "cannot compute exact permutation distribution in free1way: the residuals are not exchangeable for 'mu' other than 0: the asymptotic p-value is given",
    "cannot compute Monte Carlo permutation distribution in free1way: the residuals are not exchangeable for 'mu' other than 0: the asymptotic p-value is given",
    "the comparison of two groups with all proportions 0, or all 1, is not defined: its p-value is NaN",
    "'partialAuc' is ignored with one curve: the power is that of its full AUC",
    "the profile of x could not be followed to the upper limit",
    "the profile of x could not be followed to the lower limit",
    "design is column rank deficient so dropping 1 coef",
    "design is column rank deficient so dropping 2 coefs",
    "false convergence (8): the standard errors cannot be relied on (convergence code 1; a variance near 0, a model that the data do not identify, or separated data)",
    "2 columns of the model matrix have the name 'hb' (a level of a factor and a variable?): the later one is called 'hb.1'",
    "3 columns of the model matrix have the name 'hb' (a level of a factor and a variable?): the later ones are called 'hb.1', 'hb.2'",
    "Note: adjust = \"tukey\" was changed to \"sidak\"\nbecause \"tukey\" is only appropriate for one set of pairwise comparisons",
    "the solution could not be verified as a minimum of the check loss",
    "class 'a' has fewer than two values of 'x', so no standard deviation: its density is not known and it is not predicted",
    "no standard error for ar1, ma1: the likelihood is not curved downwards at the estimates",
    "1 negative value has no Box-Cox transform with this 'lambda' and is treated as missing",
    "2 negative values have no Box-Cox transform with this 'lambda' and are treated as missing",
    "Damped methods require optimal initialization.",
    "the series has values at or below 0: the seasonal adjustment is additive, not multiplicative",
    "the observed values are all equal: the missing values are filled with that value",
    "the file only declares \"ASCII\"; its strings were read as UTF-8",
  ];
  it("each is translated into every language", () => {
    for (const tag of ["ja", "zh-Hans", "ko", "es", "de", "fr", "pt-BR"]) {
      for (const m of messages) expect(translateWarning(m, { tag, labels: {}, messages: {}, terms: {} }), tag + ": " + m).not.toBe(m);
    }
  });
});
