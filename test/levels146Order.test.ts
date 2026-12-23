// 1.46.0 (a): the `levels` option of the categorical inputs (briefs/levels/design-a-levels.ja.md section 3, "多値の
// 順序"): the control group, the pairs' direction, the order of tables and classes, against R with
// factor(g, levels = ...). The R values are from experiments/levels146/03-order.txt and 04-kappa2-order.txt.
import { describe, expect, it } from "vitest";
import {
  aggregate, chisqTest, cuminc, dunnettTest, frdManyOneNemenyiTest, gamesHowellTest, kappa2, kwAllPairsDunnTest,
  kwManyOneConoverTest, kwManyOneDunnTest, manyOneUTest, mcnemarTest, pageTest, pairwiseTTest, split, tapply, tTest,
  TukeyHSD, tukeyTest, varTest, wilcoxTest, williamsTest, ansariTest, moodTest, ksTest, scheffeTest, dscfAllPairsTest,
  tamhaneT2Test, kwAllPairsConoverTest, kwAllPairsNemenyiTest, pairwiseWilcoxTest, glhtDunnett, dunnTest,
  shirleyWilliamsTest, free1way,
} from "../src/index.js";
import { lda, naiveBayes } from "../src/entries/multivariate.js";
import { tableOneSmd } from "../src/entries/causal.js";
import { LevelsError } from "../src/internal/levels.js";

function close(actual: ArrayLike<number>, expected: readonly number[], tolerance = 1e-12): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    const e = expected[i]!;
    if (Number.isNaN(e)) expect(Number.isNaN(actual[i]!)).toBe(true);
    else expect(Math.abs(actual[i]! - e), `[${i}] ${actual[i]} vs ${e}`).toBeLessThanOrEqual(tolerance * Math.max(1, Math.abs(e)));
  }
}
/** A lower table (rows of the PMCMR results) in R's column-major order with NaN above the diagonal */
const colMajor = (m: readonly (readonly number[])[]): number[] => m[0]!.flatMap((_, j) => m.map((r) => r[j] ?? NaN));

const x = [5.2, 4.8, 6.1, 5.9, 7.2, 6.8, 4.1, 4.5, 6.6, 7.9, 5.5, 3.9, 6.3, 7.1, 4.4, 5.1, 6.9, 7.4, 3.8, 5.0];
const g = Array.from({ length: 20 }, (_, i) => ["lo", "mid", "hi", "ctl"][i % 4]!);
const L = { g: ["ctl", "lo", "mid", "hi"] };
// the same groups with labels whose sorted order is ctl, lo, mid, hi (the result without levels)
const sortedAs = g.map((v) => `${L.g.indexOf(v)}${v}`);

describe("many-to-one tests: the first level is the control (R's factor(g, levels = c(\"ctl\", ...)))", () => {
  it("statistics as R, p-values as the relabelled groups (R's single-step p from randomised mvtnorm)", () => {
    const d = dunnettTest(x, g, { levels: L });
    close(d.statistic.flat(), [2.63050065453114, 3.23753926711525, -0.168621836828919]);
    expect(d.rowNames).toEqual(["lo", "mid", "hi"]);
    expect(d.pValue).toEqual(dunnettTest(x, sortedAs).pValue);
    close(d.pValue.flat(), [0.045954294698709, 0.0139247182957172, 1], 2e-2);
    expect(kwManyOneDunnTest(x, g, { levels: L }).pValue).toEqual(kwManyOneDunnTest(x, sortedAs).pValue);
    close(manyOneUTest(x, g, { levels: L }).statistic.flat(), [2.40227165218863, 1.98448527789496, -0.313339780720256]);
    close(kwManyOneConoverTest(x, g, { levels: L }).statistic.flat(), [2.67372868206072, 3.17956924353167, -0.216788812058977]);
    expect(glhtDunnett(x, g, { levels: L }).estimate).toEqual(glhtDunnett(x, sortedAs).estimate);
  });
  it("a listed control without observations is an error (R drops it and takes the next level as the control)", () => {
    expect(() => dunnettTest(x, g, { levels: { g: ["zz", ...L.g] } })).toThrow(/the control group "zz"/);
    // an empty level elsewhere is dropped, as R
    expect(dunnettTest(x, g, { levels: { g: ["ctl", "zz", "lo", "mid", "hi"] } }).rowNames).toEqual(["lo", "mid", "hi"]);
    expect(() => dunnettTest(x, g, { levels: { g: ["ctl", "lo"] } })).toThrow(LevelsError);
  });
  it("frdManyOneNemenyiTest and pageTest with the long form (key groups)", () => {
    const b = Array.from({ length: 20 }, (_, i) => Math.floor(i / 4) + 1);
    close(frdManyOneNemenyiTest(x, g, b, { levels: { groups: L.g } }).statistic.flat(), [1.22474487139159, 1.46969384566991, -0.244948974278318]);
    // PMCMRplus's z is -0.232379000772445: it subtracts the continuity correction also when L is below its
    // expectation (recorded difference, 1.49.2); here L moves half a unit towards it, sd = sqrt(v) = 1 / 0.15491933...
    const sd = Math.sqrt((5 * 4 ** 2 * 3 * 5 ** 2) / 144);
    close([pageTest(x, g, b, { levels: { groups: L.g } }).statistic], [-0.232379000772445 + 1 / sd]);
    expect(() => pageTest(x, g, b, { levels: { g: L.g } })).toThrow(LevelsError);
  });
  it("williamsTest: the doses in the order given (strings 0, 5, 10, 20, not the code-point order)", () => {
    const dose = Array.from({ length: 20 }, (_, i) => ["10", "0", "5", "20"][i % 4]!);
    close(williamsTest(x, dose, { levels: { g: ["0", "5", "10", "20"] } }).statistic, [-1.81268474591088, -1.81268474591088, -1.81268474591088], 1e-12);
    expect(shirleyWilliamsTest(x, dose, { levels: { g: ["0", "5", "10", "20"] }, alternative: "greater" }).statistic)
      .toEqual(shirleyWilliamsTest(x, dose.map((v) => [0, 5, 10, 20].indexOf(Number(v))), { alternative: "greater" }).statistic);
  });
});

describe("all-pairs tests: the order of the pairs", () => {
  it("as R", () => {
    close(colMajor(tukeyTest(x, g, { levels: L }).statistic), [3.72008970146925, 4.57857194026984, -0.23846728855572, NaN, 0.858482238800594, -3.95855699002497, NaN, NaN, -4.81703922882556]);
    expect(tukeyTest(x, g, { levels: L }).rowNames).toEqual(["lo", "mid", "hi"]);
    close(colMajor(kwAllPairsDunnTest(x, g, { levels: L }).pValue), [0.143876441793271, 0.0933892464874622, 1, NaN, 1, 0.130037778582878, NaN, NaN, 0.0719772847482237], 1e-10);
    close(colMajor(gamesHowellTest(x, g, { levels: L }).statistic), [4.61022217161123, 4.32911426275043, -0.257427761425513, NaN, 0.803379316819412, -4.21640421640633, NaN, NaN, -4.14757288988357]);
    const p = pairwiseTTest(x, g, { levels: L });
    close(colMajor(p.pValue), [0.0545324213389522, 0.0257719367247861, 1, NaN, 1, 0.0514585271625991, NaN, NaN, 0.0216773293519668], 1e-10);
    expect(p.rowNames).toEqual(["lo", "mid", "hi"]);
    const t = TukeyHSD(x, g, { levels: L });
    close(t.diff, [1.56, 1.92, -0.0999999999999996, 0.360000000000001, -1.66, -2.02], 1e-12);
    expect(t.names).toEqual(["lo-ctl", "mid-ctl", "hi-ctl", "mid-lo", "hi-lo", "hi-mid"]);
  });
  it("the others: the same as the relabelled groups", () => {
    for (const f of [scheffeTest, dscfAllPairsTest, kwAllPairsConoverTest, kwAllPairsNemenyiTest, tamhaneT2Test]) {
      expect((f as (x: number[], g: string[], o?: object) => { statistic: number[][] })(x, g, { levels: L }).statistic)
        .toEqual((f as (x: number[], g: string[]) => { statistic: number[][] })(x, sortedAs).statistic);
    }
    expect(pairwiseWilcoxTest(x, g, { levels: L }).pValue).toEqual(pairwiseWilcoxTest(x, sortedAs).pValue);
    expect(dunnTest(x, g, { levels: L }).Z).toEqual(dunnTest(x, sortedAs).Z);
    expect(free1way(x, g, { levels: { groups: L.g } }).coefficients).toEqual(free1way(x, sortedAs).coefficients);
  });
});

describe("two-sample formula tests: the first level is x", () => {
  const d = { x, g2: Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? "b" : "a")) };
  it("as R's y ~ factor(g2, levels = c(\"b\", \"a\"))", () => {
    close([tTest("x ~ g2", d, { levels: { g2: ["b", "a"] } }).statistic], [-0.397227991487705]);
    expect(wilcoxTest("x ~ g2", d, { levels: { g2: ["b", "a"] }, exact: false }).statistic).toBe(45);
    close([varTest("x ~ g2", d, { levels: { g2: ["b", "a"] } }).statistic], [0.766155467103723]);
    const swapped = { x, g2: d.g2.map((v) => (v === "b" ? "a" : "b")) };
    expect(ansariTest("x ~ g2", d, { levels: { g2: ["b", "a"] } }).statistic).toBe(ansariTest("x ~ g2", swapped).statistic);
    expect(moodTest("x ~ g2", d, { levels: { g2: ["b", "a"] } }).statistic).toBe(moodTest("x ~ g2", swapped).statistic);
    expect(ksTest("x ~ g2", d, { levels: { g2: ["b", "a"] } }).statistic).toBe(ksTest("x ~ g2", swapped).statistic);
    // the array form takes no levels
    expect(() => tTest(x.slice(0, 10), x.slice(10), { levels: { g2: ["b", "a"] } })).toThrow(/formula form/);
  });
});

const r1 = ["a", "b", "c", "a", "b", "c", "a", "a", "b", "c", "c", "b", "a", "b", "c", "a", "b", "c", "a", "b"];
const r2 = ["a", "b", "b", "a", "c", "c", "a", "b", "b", "c", "a", "b", "a", "b", "c", "c", "b", "c", "b", "b"];

describe("tables and ratings", () => {
  it("chisqTest and mcnemarTest: the rows and columns in the order given (R's table of factors)", () => {
    const c = chisqTest(r1, r2, { levels: { x: ["c", "a", "b"], y: ["b", "c", "a"] } });
    close([c.statistic], [12.7195767195767]);
    expect([c.rowLevels, c.colLevels]).toEqual([["c", "a", "b"], ["b", "c", "a"]]);
    close(colMajor(c.observed), [1, 2, 6, 4, 1, 1, 1, 4, 0]);
    // a listed level without data is a row of zeros: NaN, as R
    expect(chisqTest(r1, r2, { levels: { x: ["c", "a", "b", "z"] } }).statistic).toBeNaN();
    close([mcnemarTest(r1, r2, { levels: { x: ["c", "a", "b"], y: ["c", "a", "b"] } }).statistic], [2]);
  });
  it("kappa2: the categories' order sets the weights (irr ignores a factor's levels: R on the ratings recoded c = 1, a = 2, b = 3)", () => {
    const ratings = r1.map((v, i) => [v, r2[i]!]);
    close([kappa2(ratings, { weight: "equal", levels: { ratings: ["c", "a", "b"] } }).value], [0.558011049723757]);
    close([kappa2(ratings, { weight: "squared", levels: { ratings: ["c", "a", "b"] } }).value], [0.566787003610108]);
    close([kappa2(ratings, { weight: "equal", levels: { ratings: ["a", "b", "c"] } }).value], [0.526627218934911]);
    expect(() => kappa2(ratings)).toThrow(/levels\.ratings/);
  });
});

describe("classes, groups and causes", () => {
  const b = Array.from({ length: 20 }, (_, i) => Math.floor(i / 4) + 1);
  const cl = Array.from({ length: 20 }, (_, i) => ["s", "v", "e", "s", "v"][i % 5]!);
  const X = x.map((v, i) => [v, b[i]!]);
  it("naiveBayes and lda (matrix forms) as R's factor(cl, levels = c(\"v\", \"e\", \"s\"))", () => {
    const nb = naiveBayes(X, cl, { levels: { y: ["v", "e", "s"] } });
    expect(nb.levels).toEqual(["v", "e", "s"]);
    expect(nb.apriori).toEqual([8, 4, 8]);
    expect(() => naiveBayes(X, cl, { levels: { y: ["v", "e"] } })).toThrow(LevelsError);
    const l = lda(X, cl, { levels: { grouping: ["v", "e", "s"] } });
    expect(l.lev).toEqual(["v", "e", "s"]);
    close(l.means.values.flat(), [5.525, 3.125, 6.075, 3, 5.75, 2.875], 1e-14);
    close(l.scaling.values.flat().map(Math.abs), [0.730157098238951, 0.21071492208171, 0.231382367947759, 0.61388052838057], 1e-10);
    // groupLevels, its other name, keeps its meaning (a class not listed is missing); both together are an error
    expect(lda(X, cl, { groupLevels: ["v", "e", "s"] }).lev).toEqual(["v", "e", "s"]);
    expect(() => lda(X, cl, { groupLevels: ["v", "e", "s"], levels: { grouping: ["v", "e", "s"] } })).toThrow(/not both/);
    expect(() => lda(X, cl, { levels: { grouping: ["v", "e"] } })).toThrow(LevelsError);
  });
  it("cuminc: the groups and the causes in the order given", () => {
    const ftime = [5, 8, 12, 12, 15, 20, 22, 25, 30, 31, 35, 40, 42, 45, 50, 60, 7, 18, 27, 33];
    const fstat = [1, 2, 0, 1, 2, 1, 0, 2, 1, 1, 0, 2, 1, 2, 0, 1, 2, 1, 0, 1];
    const grp = Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? "B" : "A"));
    const c = cuminc(ftime, fstat, { group: grp, levels: { group: ["B", "A"] } });
    expect(c.curves.map((k) => k.name)).toEqual(["B 1", "A 1", "B 2", "A 2"]);
    close(c.tests!.flatMap((t) => [t.statistic]), [0.138561923164917, 0.113878325914598]);
    expect(cuminc(ftime, fstat, { group: grp, levels: { status: [0, 2, 1] } }).curves.map((k) => k.name)).toEqual(["A 2", "B 2", "A 1", "B 1"]);
    expect(() => cuminc(ftime, fstat, { levels: { status: [2, 1] } })).toThrow(LevelsError);
    expect(cuminc(ftime, fstat.map((v) => (v === 0 ? 1 : v)), { levels: { status: [2, 1] } }).curves.map((k) => k.name)).toEqual(["1 2", "1 1"]);
  });
  it("tableOneSmd, tapply, split, aggregate", () => {
    const g2 = Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? "b" : "a"));
    close([tableOneSmd(x, g2, { levels: { group: ["b", "a"] } })], [0.177645758306443]);
    const t = tapply(x, g, (v) => v.length, { levels: { index: ["hi", "lo", "mid", "ctl", "zz"] } });
    expect(t.dimnames).toEqual([["hi", "lo", "mid", "ctl", "zz"]]);
    expect(t.values).toEqual([5, 5, 5, 5, NaN]);
    expect([...split(x, g, { levels: { f: ["mid", "lo", "hi", "ctl", "zz"] } }).keys()]).toEqual(["mid", "lo", "hi", "ctl", "zz"]);
    expect(() => split(x, g, { levels: { f: ["mid", "lo"] } })).toThrow(LevelsError);
    const a = aggregate({ x }, { g }, (v) => v.length, { levels: { g: ["mid", "lo", "hi", "ctl"] } });
    expect(a.g).toEqual(["mid", "lo", "hi", "ctl"]);
    // the formula form: a label not listed is missing, its rows left out (as R)
    const f = aggregate("x ~ g", { x, g }, (v) => v.length, { levels: { g: ["mid", "lo"] } });
    expect([f.g, f.x]).toEqual([["mid", "lo"], [5, 5]]);
  });
});
