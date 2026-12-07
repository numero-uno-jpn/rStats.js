// emmeans on lm and glm fits and the mixed models (lme4, lmerTest, emmeans with pbkrtest's Kenward-Roger df) on random
// data with random formulas and options (1.35.0; experiments/fuzz135-emmixed.R, experiments/check135-emmixed-log.md):
// emmeans (specs, by, at, weights, regrid, the summaries' infer, level, adjust and type), contrast (the methods, adjust,
// ref, reverse), joint_tests and emtrends of lm and glm fits; lmer (REML and ML; random intercepts, slopes, uncorrelated
// terms, nested and crossed factors) with its fixed effects, standard errors, theta, VarCorr, likelihood, conditional
// modes and fitted values; lmerTest's summary (Satterthwaite) and anova (types I to III); the comparison of two nested
// fits; confint (Wald and profile); predict (newdata, re.form, allow.new.levels, se.fit); emmeans, contrasts and
// joint_tests of lmer fits with each df method; glmer (binomial, poisson; nAGQ 0, 1 and above) and its emmeans. R's
// fits use tighter stopping rules of lme4's optimiser (the experiment's header). Each case is one R call; see
// test/helpers/fuzz.ts.
// The calls, the known differences and how the comparison is made: test/helpers/fuzzEmmixed.ts. The comparison is split
// over test files, each under 40 s alone (1.35.1 P3q): this one (every function but contrast of lm fits, and the check
// of the split) and test/fuzz135-emmixed-contrast-lm.test.ts.
import { describe, expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzzParts, fuzzCases, type FuzzCase } from "./helpers/fuzz.js";
import { compareCall } from "./helpers/degenerate.js";
import { CALLS, EXP, KNOWN, PARTS, checkPart, ownerOf } from "./helpers/fuzzEmmixed.js";

describe("emmeans and the mixed models on random data, formulas and options (fuzz135-emmixed)", () => {
  it("splits the comparison into parts that take every case once and check every known difference once", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  it("agrees with R on every case but the known differences (all but contrast of lm fits)", () => {
    const counts = checkPart("main");
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).filter((fn) => fn !== "contrast.lm").sort());
    // FUZZ_DUMP: also the known difference each differing case falls under (for the triage's counts)
    if (process.env.FUZZ_DUMP) {
      setWarningHandler(() => undefined);
      const by: Record<string, number[]> = {};
      fuzzCases(EXP).forEach((c: FuzzCase, i) => {
        const f = CALLS[c.fn]!;
        const options = typeof f.options === "function" ? f.options(c) : f.options;
        if (compareCall(c.r, () => f.call(c.input, camelOptions(c.opts)), options).length === 0) return;
        const k = KNOWN.find((x) => x.fn === c.fn && x.when(c));
        (by[k === undefined ? `${c.fn}: (none)` : `${k.fn}: ${k.reason.split(":")[0]}`] ??= []).push(i);
      });
      setWarningHandler(null);
      writeFileSync(`${process.env.FUZZ_DUMP}/${EXP}-known.json`, JSON.stringify(by, null, 1));
    }
  });
});
