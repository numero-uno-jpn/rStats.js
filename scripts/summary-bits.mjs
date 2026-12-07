// Records the bits of mean, variance, sd, cov, cor and the internal double-double results (meanDD, centered's
// deviations, pearsonDD, standardize) for the inputs of test/helpers/summaryBitsInputs.ts, into
// test/fixtures/summary-bits.json. Run once with the implementation before 1.37.1 (the faster loops of 1.37.1 must
// give the same bits: test/summaryBits.test.ts).
//
//   npx esbuild scripts/summary-bits.mjs --bundle --platform=node --format=esm --outfile=/tmp/summary-bits.mjs &&
//     node /tmp/summary-bits.mjs test/fixtures/summary-bits.json
//
// Written for rStats.js.
import { writeFileSync } from "node:fs";
import { bits, summaryBitsInputs } from "../test/helpers/summaryBitsInputs.ts";
import { centered, covariance, groupMoments, meanDD, standardDeviation, standardize, variance } from "../src/internal/summary.ts";
import { tTest } from "../src/htest/tTest.ts";
import { pearsonDD } from "../src/htest/cor.ts";
import { mean, sd, variance as varianceExport } from "../src/descriptive/basic.ts";
import { cor, cov } from "../src/descriptive/cov.ts";

/** A short digest of many bits (the deviations and standardized values of long vectors) */
function digest(values) {
  let h = 0xcbf29ce484222325n;
  for (const v of values) {
    for (const c of bits(v)) h = BigInt.asUintN(64, (h ^ BigInt(c.charCodeAt(0))) * 0x100000001b3n);
  }
  return h.toString(16);
}

const out = [];
for (const c of summaryBitsInputs()) {
  const { x, y } = c;
  const m = meanDD(x);
  const cx = centered(x);
  const r = pearsonDD(x, y);
  out.push({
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
  });
}
writeFileSync(process.argv[2] ?? "test/fixtures/summary-bits.json", JSON.stringify({ cases: out }) + "\n");
console.log(`${out.length} cases`);
