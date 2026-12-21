// The hypothesis-test fixes of 1.44.3, third part (V1-V6 of experiments/review1443-tests3.md) against R 4.6.2 (stats,
// survival, PMCMRplus, outliers, irr, dunn.test): experiments/review1443-tests3-fix1.R with its output (.txt).
import { describe, expect, it } from "vitest";
import {
  cohensD, dunnTest, free1way, grubbsTest, hedgesG, kendallW, kwAllPairsConoverTest, kwAllPairsDunnTest, kwManyOneDunnTest,
  manyOneUTest, pAdjust, pairwisePropTest, pairwiseTTest, pairwiseWilcoxTest, shirleyWilliamsTest, tamhaneT2Test,
} from "../src/entries/tests.js";

const close = (got: readonly number[], want: readonly number[], tol: number): void => {
  expect(got.length).toBe(want.length);
  got.forEach((x, i) => expect(Math.abs(x - want[i]!)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(want[i]!))));
};
const y = [1.2, 3.4, 2.2, 2.1, 4.5, 3.3, 1.9, 3.1, 4.8, 2.5, 2.6, 3.9];
const g = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];
const b = [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2];
const ev = [true, true, false, true, true, true, false, true, true, true, true, false];
const wt = [1, 2, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1];
/** a copy of a with the positions idx set to v (a missing value of any kind) */
const at = <T,>(a: readonly T[], idx: readonly number[], v: unknown): T[] => a.map((x, i) => (idx.includes(i) ? (v as T) : x));
const fitOf = (r: { coefficients: number[]; logLik: number }): number[] => [...r.coefficients, r.logLik];

describe("1.44.3 free1way drops the rows with a missing value (R's na.omit)", () => {
  it("V1 a NaN or null group label drops its row", () => {
    // R: gN[1] <- NA; free1way(y ~ gN)
    const want = [0.992348612038715, 1.695397595426262, -25.617678526802706];
    for (const na of [NaN, null, undefined]) {
      const r = free1way(y, at(g, [0], na));
      expect(r.levels).toEqual(["1", "2", "3"]);
      close(fitOf(r), want, 1e-8);
      expect(r.warnings).toEqual([]);
    }
    // letters with the last one NaN: R's factor with NA
    close(fitOf(free1way(y, [..."aaaabbbbccc", NaN as unknown as string])), [1.62330283618723, 1.93466238314821, -25.26024754080292], 1e-8);
  });
  it("V2 a missing block (null, NaN, undefined) drops its row", () => {
    // R: bN[c(2, 5, 10)] <- NA; free1way(y ~ g | bN): the second coefficient is the separated case (R's is finite and huge)
    for (const na of [null, NaN]) {
      const r = free1way(y, g, { blocks: at(b, [1, 4, 9], na) });
      expect(r.nBlocks).toBe(2);
      close([r.coefficients[0]!, r.logLik], [1.86567240930951, -7.37128357079482], 1e-8);
      expect(r.coefficients[1]!).toBeGreaterThan(30);
    }
    // R: bN[c(2, 7)] <- NA (both coefficients separated): the log-likelihood
    close([free1way(y, g, { blocks: at(b, [1, 6], undefined) }).logLik], [-10.2273086729152], 1e-8);
  });
  it("V3 a missing event drops its row (not a censoring)", () => {
    // R: evN[5] <- NA; free1way(Surv(y, evN) ~ g)
    for (const na of [null, undefined]) close(fitOf(free1way(y, g, { event: at(ev, [4], na) })), [1.57838371006033, 2.01781759507482, -17.79215242621573], 1e-8);
  });
  it("V4 a missing weight drops its row (a negative one is still an error)", () => {
    // R: wN[5] <- NA; free1way(y ~ g, weights = wN)
    close(fitOf(free1way(y, g, { weights: at(wt, [4], null) })), [0.260820932057497, 2.275453120698403, -28.636947551120095], 1e-8);
    close(fitOf(free1way(y, g, { weights: at(wt, [4], NaN) })), [0.260820932057497, 2.275453120698403, -28.636947551120095], 1e-8);
    expect(() => free1way(y, g, { weights: at(wt, [4], -1) })).toThrow("weights must be non-negative");
  });
  it("V5 nbins takes the quantiles after the rows with a missing value are dropped", () => {
    // R: gq[9] <- NA; free1way(y ~ gq, nbins = 2)
    close(fitOf(free1way(y, at(g, [8], null), { nbins: 2 })), [2.12394281907301, 2.12394281907301, -10.69643191015598], 1e-8);
    // a missing block, two missing groups with nbins = 3, a missing weight
    close(fitOf(free1way(y, g, { blocks: at(b, [8], null), nbins: 2 })), [2.0995709409743, 2.0995709409743, -9.68504977646215], 1e-8);
    close(fitOf(free1way(y, at(g, [0, 8], NaN), { nbins: 3 })), [1.48862392269797, 1.43230847022169, -13.15749432306462], 1e-8);
    close(fitOf(free1way(y, g, { weights: at(wt, [8], null), nbins: 2 })), [1.457699442233, 1.08492334147689, -13.07421722816624], 1e-8);
  });
});

describe("1.44.3 V6 null options are R's NA, not the default", () => {
  const nul = null as never;
  const x = [106, 114, 116, 127, 145, 110, 125, 143, 148, 151, 136, 139, 149, 160, 174];
  const gw = [..."000001111122222"];
  it("V6 number options: an error, as R's", () => {
    // R: p.adjust(n = NA) "n >= lp is not TRUE"; free1way(mu = NA) "NA/NaN gradient evaluation"; free1way(B = NA) and
    // shirleyWilliamsTest(nperm = NA) stop; grubbs.test(type = NA) stops
    expect(() => pAdjust([0.01, 0.02, 0.03], { n: nul })).toThrow(RangeError);
    expect(() => free1way(y, g, { mu: nul })).toThrow("'mu' must not be missing");
    expect(() => free1way(y, g, { mu: NaN })).toThrow("'mu' must not be missing");
    expect(() => free1way(y, g, { mu: [nul, 0] })).toThrow("'mu' must not be missing");
    expect(() => free1way(y, g, { B: nul })).toThrow("'B' must be");
    expect(() => shirleyWilliamsTest(x, gw, { method: "boot", nperm: nul })).toThrow("nperm must be");
    expect(() => grubbsTest([1, 2, 3, 4, 10], { type: nul })).toThrow(RangeError);
    expect(() => cohensD([1, 2, 3, 5], undefined, { mu: nul })).toThrow("'mu' must be a number");
  });
  it("V6 logical options: R's \"missing value where TRUE/FALSE needed\"", () => {
    const tf = "missing value where TRUE/FALSE needed";
    expect(() => free1way(y, g, { exact: nul })).toThrow(tf);
    expect(() => free1way(y, g, { MPL_Jeffreys: nul })).toThrow(tf);
    expect(() => pairwiseTTest(x, gw, { poolSd: nul })).toThrow(tf);
    expect(() => pairwiseTTest(x, gw, { paired: nul })).toThrow(tf);
    expect(() => pairwiseWilcoxTest(x, gw, { paired: nul })).toThrow(tf);
    expect(() => pairwisePropTest([10, 20, 30], [40, 40, 40], { correct: nul })).toThrow(tf);
    expect(() => tamhaneT2Test(x, gw, { welch: nul })).toThrow(tf);
    expect(() => dunnTest(x, gw, { method: nul })).toThrow(tf);
    expect(() => dunnTest(x, gw, { altp: nul })).toThrow(tf);
    expect(() => kendallW([[1, 2, 3], [2, 1, 3], [3, 3, 1], [4, 4, 2]], { correct: nul })).toThrow(tf);
    expect(() => grubbsTest([1, 2, 3, 4, 10], { twoSided: nul })).toThrow(tf);
    expect(() => grubbsTest([1, 2, 3, 4, 10], { opposite: nul })).toThrow(tf);
    expect(() => cohensD([1, 2, 3, 5], [2, 4, 6, 9], { pooledSd: nul })).toThrow(tf);
    expect(() => cohensD([1, 2, 3, 5], [2, 4, 6, 9], { paired: nul })).toThrow(tf);
    expect(() => cohensD([1, 2, 3, 5], [2, 4, 6, 9], { adjust: nul })).toThrow(tf);
    expect(() => hedgesG([1, 2, 3, 5], [2, 4, 6, 9], { paired: nul })).toThrow(tf);
  });
  it("V6 string options: match.arg's \"'arg' must be NULL or a character vector\"", () => {
    const ch = "'arg' must be NULL or a character vector";
    expect(() => pAdjust([0.01, 0.02, 0.03], { method: nul })).toThrow(ch);
    expect(() => free1way(y, g, { link: nul })).toThrow(ch);
    expect(() => pairwiseTTest(x, gw, { pAdjustMethod: nul })).toThrow(ch);
    expect(() => pairwiseWilcoxTest(x, gw, { pAdjustMethod: nul })).toThrow(ch);
    expect(() => pairwisePropTest([10, 20, 30], [40, 40, 40], { pAdjustMethod: nul })).toThrow(ch);
    expect(() => kwAllPairsDunnTest(x, gw, { pAdjustMethod: nul })).toThrow(ch);
    expect(() => kwManyOneDunnTest(x, gw, { pAdjustMethod: nul })).toThrow(ch);
    expect(() => manyOneUTest(x, gw, { pAdjustMethod: nul })).toThrow(ch);
    expect(() => kwAllPairsConoverTest(x, gw, { pAdjustMethod: nul })).toThrow(ch);
  });
  it("V6 undefined is still the default", () => {
    const und = undefined as never;
    expect(pAdjust([0.01, 0.02, 0.03], { n: und, method: und })).toEqual(pAdjust([0.01, 0.02, 0.03]));
    expect(free1way(y, g, { mu: und, B: und, link: und }).coefficients).toEqual(free1way(y, g).coefficients);
    expect(pairwiseTTest(x, gw, { poolSd: und, pAdjustMethod: und }).pValue).toEqual(pairwiseTTest(x, gw).pValue);
  });
});
