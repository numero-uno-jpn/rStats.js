// Typical calls on the data sets of R and of the reference packages (1.34.1; experiments/fuzz135-realdata.R,
// experiments/check135-realdata-log.md): linear and generalized linear models with their tables and influence
// measures, aov with error strata, the one-way and two-sample tests, multiple comparisons, correlation, descriptive
// statistics, histograms and densities, tables (chi-squared, Fisher, Mantel-Haenszel, loglin), principal components,
// clustering, scaling, factor analysis, nls with the self-start models, the smoothers, the time-series models, the
// survival fits, meta-analysis and mixed models. The calls, the known differences and how the data sets are read:
// test/helpers/fuzzRealdata.ts. The comparison is split over test files, each under 40 s alone (1.35.1 P3q): this one
// (every case but ar's of method "mle", and the check of the split) and test/fuzz135-realdata-ar-mle-{a,b}.test.ts.
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzzParts, fuzzCases, type FuzzCase } from "./helpers/fuzz.js";
import { compareCall } from "./helpers/degenerate.js";
import { CALLS, EXP, KNOWN, PARTS, checkPart, ownerOf } from "./helpers/fuzzRealdata.js";

describe("R's data sets and typical calls (fuzz135-realdata)", () => {
  it("splits the comparison into parts that take every case once and check every known difference once", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  it("agrees with R on every case but the known differences (all but ar's of method \"mle\")", () => {
    const counts = checkPart("main");
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
    if (process.env.FUZZ_DUMP) {
      setWarningHandler(() => undefined);
      const by: Record<string, number[]> = {};
      fuzzCases(EXP).forEach((c: FuzzCase, i) => {
        const f = CALLS[c.fn]!;
        const options = typeof f.options === "function" ? f.options(c) : f.options;
        if (compareCall(c.r, () => f.call(c.input, camelOptions(c.opts)), options).length === 0) return;
        const k = KNOWN.find((x) => x.fn === c.fn && x.when(c));
        (by[k === undefined ? `${c.fn}: (unknown)` : `${k.fn}: ${k.reason.split(":")[0]}`] ??= []).push(i);
      });
      setWarningHandler(null);
      writeFileSync(`${process.env.FUZZ_DUMP}/${EXP}-known.json`, JSON.stringify(by, null, 1));
    }
  });
});
