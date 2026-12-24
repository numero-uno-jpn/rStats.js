// A missing group label (null, undefined, or a number NaN) drops its observation, as R's NA in a factor does
// (1.43.0; experiments/na1422-log.md, 1.42.2 survey: null was a group of its own in the x, g forms). Metamorphic: the
// result with the label of row i missing equals the result without row i. R's values with NA in the group are
// compared in test/naaction143.test.ts.
import { describe, expect, it } from "vitest";
import * as R from "../src/api-reference.js";
import "./helpers/ignoreDataUsage.js";

const A = R as unknown as Record<string, (...a: unknown[]) => unknown>;
const x = [3.1, 4.7, 2.2, 5.9, 4.1, 6.3, 7.5, 5.8, 6.9, 8.2, 9.1, 7.7, 10.4, 8.8, 9.6, 4.4, 6.1, 8.5];
const g = ["a", "a", "a", "a", "a", "a", "b", "b", "b", "b", "b", "b", "c", "c", "c", "c", "c", "c"];
const gNum = g.map((l) => (l === "a" ? 1 : l === "b" ? 2 : 3));
const DROP = [2, 9];
const without = <T>(a: readonly T[]): T[] => a.filter((_, i) => !DROP.includes(i));
const withMissing = <T>(a: readonly T[], m: unknown): T[] => a.map((v, i) => (DROP.includes(i) ? (m as T) : v));

/** The functions of the (x, g) form, with options where the defaults do not apply */
const XG: [string, Record<string, unknown>?][] = [
  ["kruskalTest"], ["flignerTest"], ["onewayTest"], ["pairwiseTTest"], ["pairwiseWilcoxTest", { exact: false }], ["aov"], ["TukeyHSD"],
  ["dscfAllPairsTest"], ["kwAllPairsDunnTest"], ["kwManyOneDunnTest"], ["dunnettTest"], ["gamesHowellTest"], ["tukeyTest"],
  ["manyOneUTest"], ["dunnTest"], ["glhtDunnett"], ["kwAllPairsConoverTest"], ["kwManyOneConoverTest"], ["kwAllPairsNemenyiTest"],
  ["williamsTest"], ["shirleyWilliamsTest", { alternative: "greater" }], ["scheffeTest"], ["scheffePostHoc"], ["leveneTest"], ["jonckheereTest"], ["tamhaneT2Test"],
];
const call = (fn: string, opts: Record<string, unknown> | undefined, xs: number[], gs: unknown[]) =>
  opts === undefined ? A[fn]!(xs, gs) : A[fn]!(xs, gs, opts);
// (aov's row record (rows, inputRowCount, naAction) refers to the input rows since 1.44.3 (T1), so it differs from the
// fit without the rows by design: left out here and checked against the input below)
const ROW_RECORD = new Set(["rows", "inputRowCount", "naAction", "formulaInfo"]);
const plainOf = (skipRows: boolean) => (v: unknown): unknown =>
  JSON.parse(JSON.stringify(v, (k, n) => (skipRows && ROW_RECORD.has(k) ? undefined : typeof n === "number" && !Number.isFinite(n) ? String(n) : n)));
const plain = plainOf(false);

describe("missing group labels drop their observations (x, g forms)", () => {
  R.setWarningHandler(() => undefined);
  for (const [fn, opts] of XG) {
    it(fn, () => {
      const plain = plainOf(fn === "aov");
      expect(typeof A[fn]).toBe("function");
      const ref = plain(call(fn, opts, without(x), without(g)));
      expect(plain(call(fn, opts, x, withMissing(g, null)))).toEqual(ref);
      expect(plain(call(fn, opts, x, withMissing(g, undefined)))).toEqual(ref);
      expect(plain(call(fn, opts, x, withMissing(gNum, NaN)))).toEqual(plain(call(fn, opts, without(x), without(gNum))));
    });
  it("aov's row record refers to the input rows (1.44.3, T1)", () => {
    const fit = A.aov!(x, withMissing(g, null)) as { rows: number[]; inputRowCount: number; naAction: { omitted: number[] } };
    expect(fit.inputRowCount).toBe(x.length);
    expect(fit.naAction.omitted).toEqual(DROP);
    expect(fit.rows).toEqual(x.map((_, i) => i).filter((i) => !DROP.includes(i)));
  });
  }
  it("lda (grouping)", () => {
    const m = x.map((v, i) => [v, (i * 7) % 5]);
    const ref = plain(A.lda!(without(m), without(g)));
    expect(plain(A.lda!(m, withMissing(g, null)))).toEqual(ref);
  });
  it("survdiff (group)", () => {
    const time = x.map((v) => Math.round(v * 3));
    const status = x.map((_, i) => (i % 4 === 3 ? 0 : 1));
    const ref = plain(A.survdiff!(without(time), without(status), without(g)));
    expect(plain(A.survdiff!(time, status, withMissing(g, null)))).toEqual(ref);
  });
  it("clogit (strata)", () => {
    const y = x.map((_, i) => (i % 3 === 0 ? 1 : 0));
    const cov = x.map((v) => [v]);
    const ref = plain(A.clogit!(without(y), without(cov), without(g)));
    expect(plain(A.clogit!(y, cov, withMissing(g, null)))).toEqual(ref);
  });
});
