// 1.49.2 (K3): "" in an array of labels (groups, states, clusters, strata, blocks) whose other values are numbers is a
// missing value, as in the formula forms (D1627): the call gives what it gives with null there
import { describe, expect, it, beforeAll, afterAll } from "vitest";
import * as R from "../src/index.js";
import { setWarningHandler } from "../src/index.js";
import * as causal from "../src/entries/causal.js";
import * as descriptive from "../src/entries/descriptive.js";
import * as distributions from "../src/entries/distributions.js";
import * as emmeans from "../src/entries/emmeans.js";
import * as linalg from "../src/entries/linalg.js";
import * as mixed from "../src/entries/mixed.js";
import * as multivariate from "../src/entries/multivariate.js";
import * as numerics from "../src/entries/numerics.js";
import * as plot from "../src/entries/plot.js";
import * as regression from "../src/entries/regression.js";
import * as smoothing from "../src/entries/smoothing.js";
import * as special from "../src/entries/special.js";
import * as tests from "../src/entries/tests.js";
import * as timeseries from "../src/entries/timeseries.js";
import { naLabels } from "../src/internal/missing.js";

const m = Object.assign({}, causal, descriptive, distributions, emmeans, linalg, mixed, multivariate, numerics, plot, regression, smoothing, special, tests, timeseries, R) as unknown as Record<string, (...a: any[]) => any>;
const y = [5, 7, 6, 9, 8, 11, 10, 12, 9, 13, 12, 15, 7, 9, 14, 8, 11, 13];
const g = [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3];
const two = g.map((v) => (v === 3 ? 2 : v));
const bl = g.map((_, i) => 1 + (i % 6));
const x2 = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3];
const X = y.map((v, i) => [v, x2[i]!]);
const X1 = x2.map((v) => [v]);
const T = [3, 8, 5, 12, 9, 14, 2, 7, 11, 6, 4, 10, 13, 15, 16, 18, 17, 19];
const E = [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1];
const st = [1, 2, 0, 1, 2, 0, 1, 2, 1, 0, 1, 2, 1, 1, 2, 0, 2, 1];
const bin = [0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1];

/** name, the labels, the call with those labels in their place */
const CASES: [string, readonly unknown[], (l: any) => unknown][] = [
  ...["kruskalTest", "flignerTest", "onewayTest", "aov", "TukeyHSD", "pairwiseTTest", "pairwiseWilcoxTest", "leveneTest", "tukeyTest",
    "dunnTest", "dunnettTest", "gamesHowellTest", "scheffeTest", "scheffePostHoc", "tamhaneT2Test", "jonckheereTest", "dscfAllPairsTest",
    "manyOneUTest", "kwAllPairsDunnTest", "kwManyOneDunnTest", "kwAllPairsNemenyiTest", "kwAllPairsConoverTest", "kwManyOneConoverTest",
    "williamsTest", "shirleyWilliamsTest", "glhtDunnett"].map((n): [string, readonly unknown[], (l: any) => unknown] => [n, g, (l) => m[n]!(y, l, n === "shirleyWilliamsTest" ? { alternative: "greater" } : {})]),
  ["free1way groups", g, (l) => m.free1way!(y, l)],
  ["free1way blocks", bl.map((v) => 1 + (v % 2)), (l) => m.free1way!(y, g, { blocks: l })],
  ["survdiff", g, (l) => m.survdiff!(T, E, l)],
  ["survdiff status", E, (l) => m.survdiff!(T, l, g)],
  ["survfit group", g, (l) => m.survfit!(T, E, { group: l })],
  ["survfit status", E, (l) => m.survfit!(T, l)],
  ["rmst2 arm", bin, (l) => m.rmst2!(T, E, l)],
  ["cuminc status", st, (l) => m.cuminc!(T, l)],
  ["cuminc group", g, (l) => m.cuminc!(T, st, { group: l })],
  ["cuminc strata", two, (l) => m.cuminc!(T, st, { group: g, strata: l })],
  ["crr status", st, (l) => m.crr!(T, l, X1)],
  ["coxph strata", two, (l) => m.coxph!(T, E, X1, { strata: l })],
  ["coxph cluster", g, (l) => m.coxph!(T, E, X1, { cluster: l })],
  ["clogit strata", bl, (l) => m.clogit!(bin, X1, l)],
  ["clogit y", bin, (l) => m.clogit!(l, X1, two)],
  ["concordance strata", two, (l) => m.concordance!(T, E, x2, { strata: l })],
  ["survreg strata", two, (l) => m.survreg!(T, E, X1, { strata: l })],
  ["survreg cluster", g, (l) => m.survreg!(T, E, X1, { cluster: l })],
  ["lda", g, (l) => m.lda!(X, l)],
  ["naiveBayes", g, (l) => m.naiveBayes!(X, l)],
  ["qccGroups", g, (l) => m.qccGroups!(y, l)],
  ["medianChart", bl, (l) => m.medianChart!(y, l)],
  ["vcovCL cluster", bl, (l) => m.vcovCL!(m.lm!("y ~ x", { y, x: x2 }), { cluster: l })],
  ["cochranQTest", bin, (l) => m.cochranQTest!([0, 1, 2, 3, 4, 5].map((i) => [l[3 * i], l[3 * i + 1], l[3 * i + 2]]))],
  ["mcnemarTest x", two, (l) => m.mcnemarTest!(l, bin.map((v) => v + 1))],
  ["split", g, (l) => m.split!(y, l)],
  ["split two factors", g, (l) => m.split!(y, [l, two])],
  ["tapply", g, (l) => m.tapply!(y, l, (v: number[]) => v.length)],
  ["tapply two factors", g, (l) => m.tapply!(y, [l, two], (v: number[]) => v.length)],
  ["aggregate by", g, (l) => m.aggregate!({ y }, { g: l }, (v: number[]) => v.length)],
  ["table", g, (l) => m.table!(l)],
  ["xtabs", g, (l) => m.xtabs!("~ g", { g: l })],
  ["metaSubgroup", two.slice(0, 8), (l) => m.metaSubgroup!(m.metagen!(y.slice(0, 8), x2.slice(0, 8)), l, (r: number[]) => m.metagen!(r.map((i) => y[i]), r.map((i) => x2[i])))],
  ["robustRma cluster", bl.slice(0, 12), (l) => m.robustRma!(m.rma!(y.slice(0, 12), x2.slice(0, 12)), l)],
  ["pageTest", g, (l) => m.pageTest!(y, l.map((v: unknown) => v), bl)],
  ["frdAllPairsNemenyiTest", g, (l) => m.frdAllPairsNemenyiTest!(y, l, bl)],
  ["blandAltmanRepeated subject", bl, (l) => m.blandAltmanRepeated!(y, x2, l)],
  ["match tr", bin, (l) => m.match!(l, x2)],
  ["glm y", bin, (l) => m.glm!(X1, l, { family: "binomial" })],
  ["glmnet y", bin, (l) => m.glmnet!(X, l, { family: "binomial", lambda: [0.1] })],
  ["roc response", bin, (l) => m.roc!(l, x2)],
  ["kappa2 ratings", two, (l) => m.kappa2!(l.map((v: unknown, i: number) => [v, two[(i + 3) % 18]]))],
  ["runsTest", bin, (l) => m.runsTest!(l)],
];

const run = (f: () => unknown): unknown => {
  try {
    return f();
  } catch (e) {
    return `error: ${(e as Error).message}`;
  }
};
const at = (l: readonly unknown[], v: unknown): unknown[] => l.map((t, i) => (i === 5 ? v : t));
const plain = (v: unknown): string => JSON.stringify(v, (_, t) => (t instanceof Map ? [...t] : typeof t === "number" && !Number.isFinite(t) ? String(t) : t));

beforeAll(() => { setWarningHandler(() => {}); });
afterAll(() => { setWarningHandler(null); });

describe('"" among numeric labels is a missing value', () => {
  it.each(CASES)("%s", (_, labels, call) => {
    const empty = plain(run(() => call(at(labels, ""))));
    // (the call itself works, so that alike errors mean that a missing label is refused, as null or NaN is)
    expect(plain(run(() => call(labels)))).not.toMatch(/^"error: /);
    const missing = [null, NaN].map((v) => plain(run(() => call(at(labels, v)))));
    expect(missing).toContain(empty);
  });

  it("counts the row as left out in dataUsage", () => {
    for (const n of ["kruskalTest", "dunnettTest", "pairwiseTTest", "leveneTest"]) {
      const u = m[n]!(y, at(g, "")).dataUsage;
      expect([n, u.nInput, u.nUsed, u.dropped[0].reason]).toEqual([n, 18, 17, "missingLabel"]);
    }
  });

  it('leaves "" among strings as a label, and other arrays as they are', () => {
    const s = ["a", "", "b"];
    expect(naLabels(s)).toBe(s);
    const mixed = [1, "a", ""];
    expect(naLabels(mixed)).toBe(mixed);
    const blank = ["", ""];
    expect(naLabels(blank)).toBe(blank);
    const space = [1, " ", 2];
    expect(naLabels(space)).toBe(space);
    expect(naLabels([1, null, ""])).toEqual([1, null, NaN]);
    expect(naLabels([[1, "", 2], ["a", "", "b"]])).toEqual([[1, NaN, 2], ["a", "", "b"]]);
    const u = m.kruskalTest!(y, g.map((v, i) => (i === 5 ? "" : "abc"[v - 1]))).dataUsage;
    expect([u.nUsed, Object.keys(u.parts)]).toEqual([18, ["", "a", "b", "c"]]);
  });
});
