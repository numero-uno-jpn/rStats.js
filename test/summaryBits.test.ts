// 1.37.1 made the loops of mean, variance, sd, cov and cor over long vectors faster (the double-double steps on
// numbers instead of [hi, lo] arrays: src/internal/summary.ts). Their results must not change by a single bit: the
// bits recorded with the implementation before (scripts/summary-bits.mjs, test/fixtures/summary-bits.json) for the
// inputs of test/helpers/summaryBitsInputs.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bits, summaryBitsInputs } from "./helpers/summaryBitsInputs.js";
import { centered, covariance, groupMoments, meanDD, standardDeviation, standardize, variance } from "../src/internal/summary.js";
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
