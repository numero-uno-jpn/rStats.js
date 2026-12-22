// 1.37.1 made the loops of mean, variance, sd, cov and cor over long vectors faster (the double-double steps on
// numbers instead of [hi, lo] arrays: src/internal/summary.ts). Their results must not change by a single bit: the
// bits recorded with the implementation before (scripts/summary-bits.mjs, test/fixtures/summary-bits.json) for the
// inputs of test/helpers/summaryBitsInputs.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bits, summaryBitsInputs } from "./helpers/summaryBitsInputs.js";
import { centered, covariance, groupMoments, ldexp, ldexpAll, mean as meanInternal, meanDD, meanVariance, standardDeviation, standardize, variance } from "../src/internal/summary.js";
import { tTest } from "../src/htest/tTest.js";
import { pearsonDD } from "../src/htest/cor.js";
import { mean, sd, variance as varianceExport } from "../src/descriptive/basic.js";
import { cor, cov } from "../src/descriptive/cov.js";

function digest(values: readonly number[]): string {
  let h = 0xcbf29ce484222325n;
  for (const v of values) {
    for (const c of bits(v)) h = BigInt.asUintN(64, (h ^ BigInt(c.charCodeAt(0))) * 0x100000001b3n);
  }
  return h.toString(16);
}

const recorded = JSON.parse(readFileSync(new URL("./fixtures/summary-bits.json", import.meta.url), "utf8")) as { cases: Record<string, unknown>[] };

describe("mean, variance, sd, cov and cor keep their bits (1.37.1)", () => {
  const inputs = summaryBitsInputs();
  it("has the recorded cases", () => expect(inputs.length).toBe(recorded.cases.length));
  inputs.forEach((c, i) => {
    it(c.name, () => {
      const { x, y } = c;
      const m = meanDD(x);
      const cx = centered(x);
      const r = pearsonDD(x, y);
      expect({
        name: c.name,
        meanDD: [bits(m[0]), bits(m[1])],
        mean: bits(mean(x)),
        variance: bits(variance(x)),
        varianceExport: bits(varianceExport(x)),
        sd: bits(sd(x)),
        sdInternal: bits(standardDeviation(x)),
        cov: bits(covariance(x, y)),
        covExport: bits(cov(x, y)),
        cor: bits(cor(x, y)),
        pearsonDD: [bits(r[0]), bits(r[1])],
        centered: cx === undefined ? null : { k: cx.k, mean: [bits(cx.mean[0]), bits(cx.mean[1])], d: digest(cx.d.flat()) },
        standardize: digest(standardize(x)),
    groups: (() => {
      const g = groupMoments([x, y, x.slice(0, Math.ceil(x.length / 2))]);
      return digest([g.k, ...g.mean, ...g.ss, ...g.variance, g.grandMean, g.ssBetween, g.ssWithin]);
    })(),
    tTest: (() => {
      try {
        const a = tTest(x, y), b = tTest(x, y, { varEqual: true }), c = tTest(x);
        // (the statistics, from the group moments; the p-values and intervals go through Math.pow and the like, whose last
        // bits differ between macOS and Linux)
        return digest([a.statistic, b.statistic, c.statistic]);
      } catch (e) {
        return String(e);
      }
    })(),
      }).toEqual(recorded.cases[i]);
    });
  });
});

// tTest, tTOST, cohensD and icc took the mean of a sample twice, by mean() and inside variance() (1.49.1)
describe("meanVariance has the bits of mean and variance", () => {
  const more = [
    { name: "empty", x: [] },
    { name: "one", x: [3.7] },
    { name: "infinite", x: [1, Infinity, 2] },
    { name: "both infinities", x: [-Infinity, Infinity, 2] },
    { name: "negative zeros", x: [-0, -0] },
    ...[-1074, -1060, -1000, -905, -899, 895, 905, 1000, 1020].map((k) => ({ name: `2^${k}`, x: [1.1, 2.3, 0.7, 1.9].map((v) => v * 2 ** k) })),
  ];
  for (const { name, x } of [...summaryBitsInputs(), ...more]) {
    it(name, () => {
      const r = meanVariance(x);
      expect([bits(r.mean), bits(r.variance)]).toEqual([bits(meanInternal(x)), bits(variance(x))]);
    });
  }
});

describe("ldexpAll has the bits of ldexp", () => {
  const x = [0, -0, 1, -1.1, 3.7e-5, 2 ** -1074, 2 ** -1022 * 1.3, 1.7e308, NaN, Infinity, -Infinity, 1 / 3];
  it("for every power of 2", () => {
    for (const k of [0, 1, -1, 2, -3, 52, -53, 511, -512, 1023, -1023, 1024, -1074, 1075, 2046, -2046]) {
      expect(ldexpAll(x, k).map(bits)).toEqual(x.map((v) => bits(ldexp(v, k))));
    }
  });
});

// the matrix of cov and cor centres (and ranks) each column once and computes one side of the diagonal (1.49.1)
describe("the entries of cov and cor of a matrix are those of the pairs", () => {
  const X: readonly (readonly number[])[] = Array.from({ length: 23 }, (_, i) => [Math.sin(i) * 1e200, Math.cos(3 * i) + 1e6, Math.round(4 * Math.sin(7 * i)), (i % 5) * 1e-200]);
  for (const method of ["pearson", "spearman"] as const) {
    it(method, () => {
      const [V, R] = [cov(X, undefined, { method }) as number[][], cor(X, undefined, { method }) as number[][]];
      X[0]!.forEach((_, i) => X[0]!.forEach((__, j) => {
        const [a, b] = [X.map((r) => [r[i]!]), X.map((r) => [r[j]!])];
        expect(bits(V[i]![j]!)).toBe(bits((cov(a, b, { method }) as number[][])[0]![0]!));
        expect(bits(R[i]![j]!)).toBe(bits((cor(a, b, { method }) as number[][])[0]![0]!));
      }));
    });
  }
});
