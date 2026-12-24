import { describe, expect, it } from "vitest";
import { pageTest } from "../src/htest/rankTests.js";
import { readFileSync } from "node:fs";
import { pnorm } from "../src/distributions/normal.js";

const m1 = [
  [3.4, 4.1, 4.8, 5.0],
  [2.9, 3.0, 3.8, 4.4],
  [3.1, 3.9, 3.7, 4.9],
  [2.5, 3.6, 4.0, 4.1],
  [3.0, 2.8, 4.5, 4.6],
];
const ties = [
  [1, 2, 2, 3],
  [1, 1, 2, 2],
  [2, 3, 3, 4],
  [1, 2, 3, 3],
  [4, 4, 4, 4],
  [1, 3, 2, 4],
];

const pageFixture = JSON.parse(readFileSync(new URL("./fixtures/page.json", import.meta.url), "utf8")) as Record<string, any>;

function pageMatrixForEstimate(k: number, n: number, target: number): number[][] {
  const byScore = new Map<number, number[]>();
  const add = (ranks: number[]): void => {
    const score2 = Math.round(2 * ranks.reduce((s, rank, j) => s + (j + 1) * rank, 0));
    if (!byScore.has(score2)) byScore.set(score2, ranks.slice());
  };
  const perm = Array.from({ length: k }, (_, i) => i + 1);
  const visit = (pos: number): void => {
    if (pos === k) {
      add(perm);
      for (let j = 0; j < k - 1; j++) {
        if (Math.abs(perm[j]! - perm[j + 1]!) === 1) {
          const tied = perm.slice();
          tied[j] = tied[j + 1] = (perm[j]! + perm[j + 1]!) / 2;
          add(tied);
        }
      }
      return;
    }
    for (let i = pos; i < k; i++) {
      [perm[pos], perm[i]] = [perm[i]!, perm[pos]!];
      visit(pos + 1);
      [perm[pos], perm[i]] = [perm[i]!, perm[pos]!];
    }
  };
  visit(0);
  const scores = [...byScore.keys()];
  const target2 = Math.round(2 * target);
  const layers: Array<Map<number, { previous: number; score: number }>> = [new Map([[0, { previous: 0, score: 0 }]])];
  for (let row = 0; row < n; row++) {
    const next = new Map<number, { previous: number; score: number }>();
    for (const sum of layers[row]!.keys()) {
      for (const score of scores) {
        const value = sum + score;
        if (value <= target2 && !next.has(value)) next.set(value, { previous: sum, score });
      }
    }
    layers.push(next);
  }
  if (!layers[n]!.has(target2)) throw new Error(`No rank matrix for Page estimate ${target} (k=${k}, n=${n})`);
  const rows: number[][] = [];
  let sum = target2;
  for (let row = n; row > 0; row--) {
    const node = layers[row]!.get(sum)!;
    rows.unshift(byScore.get(node.score)!.slice());
    sum = node.previous;
  }
  return rows;
}

describe("pageTest", () => {
  it("matches the three alternatives and every returned field of the primary fixture", () => {
    const cases = [
      ["two.sided", 3.48568501158668, 0.000490878644840285],
      ["greater", 3.48568501158668, 0.000245439322420142],
      // R gives z 3.48568501158668, p 0.99975456067758 for "less": it subtracts the continuity correction of
      // "greater" (recorded difference, 1.49.2): here (L - E + 0.5) / sd with L = 148, E = 125
      ["less", 23.5 / Math.sqrt((5 * 4 ** 2 * 3 * 5 ** 2) / 144), pnorm(23.5 / Math.sqrt((5 * 4 ** 2 * 3 * 5 ** 2) / 144))],
    ] as const;
    for (const [alternative, statistic, pValue] of cases) {
      const r = pageTest(m1, { alternative });
      expect(r.method).toBe("Page's ordered aligned rank sum test");
      expect(r.statisticName).toBe("z");
      expect(r.alternative).toBe(alternative);
      expect(r.estimate).toBe(148);
      expect(r.statistic).toBeCloseTo(statistic, 12);
      expect(r.pValue).toBeCloseTo(pValue, 12);
      expect(r.warnings).toEqual([]);
    }
  });

  it("matches all 84 Page size and alternative fixture cases", () => {
    const mismatches: string[] = [];
    for (let k = 3; k <= 8; k++) {
      for (const n of [2, 3, 4, 5, 8, 12, 20]) {
        const key = `page_size_k${k}_n${n}`;
        const expected = pageFixture[key].value;
        const matrix = pageMatrixForEstimate(k, n, expected.estimate);
        for (const [suffix, alternative] of [["", "two.sided"], ["_greater", "greater"]] as const) {
          const fixture = pageFixture[key + suffix].value;
          const actual = pageTest(matrix, { alternative });
          const close = (a: number, b: number) => Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b));
          if (actual.method !== fixture.method) mismatches.push(`${key + suffix}.method`);
          if (actual.statisticName !== fixture.statisticNames) mismatches.push(`${key + suffix}.statisticName`);
          if (actual.alternative !== fixture.alternative) mismatches.push(`${key + suffix}.alternative`);
          const statistic = typeof actual.statistic === "number" ? actual.statistic : actual.statistic[0]!;
          // recorded difference (1.49.2): PMCMRplus's two-sided z is (L - E - 0.5) / sd also for L <= E
          let z = Number(fixture.statistic), p = Number(fixture["p.value"]);
          if (suffix === "" && z < 0) {
            const sd = Math.sqrt((n * k ** 2 * (k - 1) * (k + 1) ** 2) / 144);
            z = Math.min(0, z + 1 / sd);
            p = 2 * pnorm(z);
          }
          if (!close(statistic, z)) mismatches.push(`${key + suffix}.statistic`);
          if (!close(actual.pValue, p)) mismatches.push(`${key + suffix}.p.value`);
          const estimate = typeof actual.estimate === "number" ? actual.estimate : actual.estimate?.[0] ?? NaN;
          if (!close(estimate, fixture.estimate)) mismatches.push(`${key + suffix}.estimate`);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });

  it("matches ties, a single block and two treatments", () => {
    const r = pageTest(ties);
    expect(r.estimate).toBe(171.5);
    expect(r.statistic).toBeCloseTo(2.9698484809835, 12);
    expect(r.pValue).toBeCloseTo(0.00297946665633299, 12);
    const greater = pageTest(ties, { alternative: "greater" });
    expect(greater.pValue).toBeCloseTo(0.00148973332816649, 12);
    const one = pageTest([[1, 2, 3, 4]]);
    expect(one.estimate).toBe(30);
    expect(one.statistic).toBeCloseTo(1.55884572681199, 12);
    const two = pageTest([[1, 2], [3, 5], [2, 1], [4, 6]]);
    expect(two.estimate).toBe(19);
    expect(two.statistic).toBeCloseTo(0.5, 12);
  });

  it("orders vector treatments and blocks by R factor levels", () => {
    const x = Array.from({ length: 4 }, (_, i) => m1.map((row) => row[i]!)).flat();
    const groups = Array.from({ length: 4 }, (_, j) => Array(5).fill(j + 1)).flat();
    const blocks = Array.from({ length: 4 }, () => [1, 2, 3, 4, 5]).flat();
    const vector = pageTest(x, groups, blocks);
    expect(vector.estimate).toBe(148);
    expect(vector.statistic).toBeCloseTo(3.48568501158668, 12);
    const reversed = pageTest(m1.map((row) => row.slice().reverse()));
    expect(reversed.estimate).toBe(102);
    // R: -3.64060434543497 (L below E with the correction of "greater"); two-sided the mirror of the above (1.49.2)
    expect(reversed.statistic).toBeCloseTo(-3.48568501158668, 12);
    const reverseGroups = ["d", "c", "b", "a"].flatMap((g) => Array(5).fill(g));
    const factor = pageTest(x, reverseGroups, blocks);
    expect(factor.estimate).toBe(102);
    expect(factor.statistic).toBeCloseTo(-3.48568501158668, 12);
  });

  it("ranks a missing value after the observed values of its block, as PMCMRplus (1.47.0, D0678); infinite data are an error", () => {
    // experiments/w147/w1num2/06-pagetest.R: R's L 143 (z 2.7110883423451919) with NA at block 2, treatment 1; two NA in
    // one block ranked in their order (L 141 and 148); a whole block NA (L 150)
    const y = [[3.1, 4.2, 5.0, 6.3], [2.8, 4.9, 4.4, 6.0], [3.5, 3.9, 5.6, 5.8], [2.9, 4.1, 5.2, 6.6], [3.3, 4.6, 4.8, 5.9]];
    const put = (cells: [number, number][]): number[][] => y.map((r, i) => r.map((v, j) => (cells.some(([a, c]) => a === i && c === j) ? NaN : v)));
    const r = pageTest(put([[1, 0]]));
    expect(r.estimate).toBe(143);
    expect(Math.abs(r.statistic - 2.7110883423451919)).toBeLessThan(1e-14);
    expect(Math.abs(r.pValue - 0.0067062756078055778)).toBeLessThan(1e-15);
    expect(pageTest(put([[2, 0], [2, 1]])).estimate).toBe(141);
    expect(pageTest(put([[2, 3], [2, 1]])).estimate).toBe(148);
    expect(pageTest(put([[1, 0], [1, 1], [1, 2], [1, 3]])).estimate).toBe(150);
    expect(r.dataUsage).toMatchObject({ unit: "block", nInput: 5, nUsed: 5 });
    // the long form: the same (R's long form gives the same values)
    const x = y.flat(), g = x.map((_, i) => (i % 4) + 1), b = x.map((_, i) => Math.floor(i / 4) + 1);
    expect(pageTest(x.map((v, i) => (i === 4 ? NaN : v)), g, b).statistic).toBe(r.statistic);
    // one block: R's value (z 1.5588457268119895, L 30)
    const one = pageTest([y[0]!]);
    expect(one.estimate).toBe(30);
    expect(Math.abs(one.statistic - 1.5588457268119895)).toBeLessThan(1e-14);
    expect(() => pageTest([[1, 2], [3, Infinity]])).toThrow(/missing or non-finite/);
  });

  it("is invariant to scale and approximately invariant to translation", () => {
    const base = pageTest(m1);
    for (const scale of [1e100, 1e-100]) {
      const r = pageTest(m1.map((row) => row.map((v) => v * scale)));
      expect(r.statistic).toBeCloseTo(base.statistic, 12);
      expect(r.pValue).toBeCloseTo(base.pValue, 12);
    }
    const shifted = pageTest(m1.map((row) => row.map((v) => v + 1e8)));
    expect(Array.isArray(shifted.statistic) ? shifted.statistic[0]! : shifted.statistic).toBeCloseTo(Array.isArray(base.statistic) ? base.statistic[0]! : base.statistic, 7);
  });

  it("handles 100,000 two-treatment blocks", () => {
    const y = Array.from({ length: 100_000 }, (_, i) => [i % 7, (i * 3) % 11]);
    const start = performance.now();
    const r = pageTest(y);
    expect(Number.isFinite(r.statistic)).toBe(true);
    expect(Number.isFinite(r.pValue)).toBe(true);
    console.info(`pageTest 100,000 blocks: ${(performance.now() - start).toFixed(1)} ms`);
  });
});

describe("pageTest formula form: naAction (1.46.0; a missing y ranked as the long form from 1.47.0)", () => {
  // experiments/levels146/09-fixes/01-pagetest.txt: PMCMRplus's pageTest has no formula form; the formula form takes
  // the rows of the long form: a missing y is ranked after the observed values of its block (as PMCMRplus's long form,
  // 1.47.0, D0678), a row without a treatment or block is dropped ("omit"); "fail" stops on any missing value
  const g = Array.from({ length: 15 }, (_, i) => ["a", "b", "c"][i % 3]!);
  const b = Array.from({ length: 15 }, (_, i) => `B${Math.floor(i / 3) + 1}`);
  const withoutBlock = [1.2, 2.3, 3.1, NaN, NaN, NaN, 1.5, 1.9, 2.7, 1.1, 2.2, 3.9, 0.7, 2.5, 3.3];
  const oneMissing = [1.2, 2.3, 3.1, 0.9, NaN, 3.5, 1.5, 1.9, 2.7, 1.1, 2.2, 3.9, 0.7, 2.5, 3.3];

  it("omit (default): a missing y ranked last in its block, as the long form; a row without a block dropped", () => {
    const blocks = (v: number[]): number[][] => Array.from({ length: 5 }, (_, i) => v.slice(3 * i, 3 * i + 3));
    const r = pageTest("y ~ g | b", { y: withoutBlock, g, b });
    expect(r.statistic).toBe(pageTest(blocks(withoutBlock)).statistic);
    expect(r.statistic).toBe(pageTest(withoutBlock, g, b).statistic);
    expect(r.dataUsage).toEqual({
      unit: "row", nInput: 15, nUsed: 15, dropped: [],
      parts: { block: { unit: "block", nInput: 5, nUsed: 5, dropped: [] } },
    });
    expect(pageTest("y ~ g | b", { y: withoutBlock, g, b }, { naAction: "omit" }).statistic).toBe(r.statistic);
    expect(pageTest("y ~ g | b", { y: oneMissing, g, b }).statistic).toBe(pageTest(blocks(oneMissing)).statistic);
    // a row without its block label: dropped, and its block is then incomplete
    expect(() => pageTest("y ~ g | b", { y: oneMissing.map((v) => (Number.isNaN(v) ? 2.8 : v)), g, b: b.map((v, i) => (i === 4 ? null : v)) as string[] })).toThrow("not an unreplicated complete block design");
  });

  it("fail: a missing value is an error, as R's na.fail; an unknown value is refused", () => {
    expect(() => pageTest("y ~ g | b", { y: withoutBlock, g, b }, { naAction: "fail" })).toThrow("missing values in object");
    expect(() => pageTest("y ~ g | b", { y: oneMissing, g, b }, { naAction: "fail" })).toThrow("missing values in object");
    const full = oneMissing.map((v) => (Number.isNaN(v) ? 2.8 : v));
    expect(pageTest("y ~ g | b", { y: full, g, b }, { naAction: "fail" }).statistic).toBeCloseTo(3.00416377715996, 13);
    expect(() => pageTest("y ~ g | b", { y: full, g, b }, { naAction: "exclude" as "fail" })).toThrow(/naAction/);
  });
});
