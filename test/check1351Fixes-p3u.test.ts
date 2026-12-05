// Regression tests of the rStats.js changes of 1.35.1 P3u (the tests area's group C on covering arrays:
// experiments/check1351-p3u-log.md). Each expected value is R's output, with the file and case it comes from: the cases
// are read from the experiment's own output (experiments/fuzz1351-tests-C*.json), and their options checked first.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { powerRocTest, roc, timeROC, timeROCAucCurve, varRoc } from "../src/entries/tests.js";
import { tmerge } from "../src/index.js";
import { setSeed } from "../src/entries/distributions.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Case = { fn: string; input: Record<string, any>; opts: Record<string, any>; r: { value?: Record<string, any>; error?: string; warnings: string[] } };
const cases = (name: string): Case[] => (JSON.parse(readFileSync(new URL(`../experiments/${name}.json`, import.meta.url), "utf8")) as { cases: Case[] }).cases;
const nums = (v: unknown): number[] => ([v].flat() as string[]).map((x) => (x === "NA" ? NaN : Number(x)));
const ROC = cases("fuzz1351-tests-Croc");

describe("1.35.1 P3u fixes: powerRocTest and varRoc (experiments/fuzz1351-tests-Croc.json)", () => {
  it("powerRocTest refuses a corrected partial AUC only with a partial AUC (case 462: two full curves with partial.auc.correct)", () => {
    const c = ROC[462]!;
    expect(c.opts).toEqual({ kappa: 2, alternative: "two.sided", method: "delong", "boot.n": 100, "partial.auc.correct": true });
    const y = nums(c.input.response);
    // rStats.js threw "Cannot compute power with corrected partial AUCs" before; R's power 0.057259577976782737
    const p = powerRocTest(roc(y, nums(c.input.predictor1)), roc(y, nums(c.input.predictor2)), { kappa: 2, alternative: "two.sided", method: "delong", bootN: 100, correct: true });
    expect(Math.abs(p.power - nums(c.r.value!.power)[0]!)).toBeLessThan(1e-12);
  });
  it("powerRocTest refuses one curve with a corrected partial AUC, as pROC (case 454)", () => {
    const c = ROC[454]!;
    expect(c.opts["partial.auc.correct"]).toBe(true);
    expect(c.r.error).toBe("Cannot compute power with corrected partial AUCs");
    // rStats.js returned the power of the full AUC before
    expect(() => powerRocTest(roc(nums(c.input.response), nums(c.input.predictor1)), { power: 0.8, sigLevel: null, bootN: 100, focus: "specificity", correct: true, partialAuc: [0.8, 1] }))
      .toThrow("Cannot compute power with corrected partial AUCs");
  });
  it("powerRocTest refuses solving for both the level and the sizes (case 787)", () => {
    const c = ROC[787]!;
    expect(c.opts).toEqual({ auc: 0.75, power: 0.8, alternative: "two.sided", "sig.level": null });
    expect(c.r.error).toBe("'sig.level' or 'ncases' and 'ncontrols' must be provided.");
    // rStats.js computed the sizes at the level 0.05 before
    expect(() => powerRocTest({ auc: 0.75, power: 0.8, alternative: "two.sided", sigLevel: null })).toThrow("'sigLevel' or 'ncases' and 'ncontrols' must be provided");
  });
  it("varRoc counts the bootstrap replicates it leaves out in its warning, as pROC's var (case 195)", () => {
    const c = ROC[195]!;
    expect(c.r.warnings).toEqual(["8 NA value(s) produced during bootstrap were ignored."]);
    setSeed(nums(c.input.seed)[0]!);
    const v = varRoc(roc({ controls: nums(c.input.controls), cases: nums(c.input.cases) }), { method: "bootstrap", bootN: 100, bootStratified: false, focus: "sensitivity", partialAuc: [1, 0.8] });
    expect(v.warnings).toEqual(c.r.warnings);
    expect(Math.abs(v.value - nums(c.r.value!.value)[0]!)).toBeLessThan(1e-12);
  });
});

describe("1.35.1 P3u fixes: timeROCAucCurve (experiments/fuzz1351-tests-Ctdroc.json)", () => {
  it("draws the AUC of definition (ii) by default with competing risks, as R's plotAUCcurve (FP = 2; case 239)", () => {
    const c = cases("fuzz1351-tests-Ctdroc")[239]!;
    expect(c.fn).toBe("plotAUCcurve");
    expect(c.opts).toEqual({ level: 0.9 });
    expect(nums(c.input.delta)).toContain(2);
    const fit = timeROC(nums(c.input.T), nums(c.input.delta), nums(c.input.marker), { times: nums(c.input.fitTimes), iid: true });
    // rStats.js drew AUC_1 before (0.8229 against R's 0.8097 at the first time)
    const a = timeROCAucCurve(fit, { level: 0.9, nSim: 10 });
    const R = nums(c.r.value!.auc);
    a.auc.forEach((v, j) => expect(Math.abs(v - R[j]!)).toBeLessThan(1e-12));
  });
});

describe("1.35.1 P3u fixes: tmerge (experiments/fuzz1351-tests-Csurv.json)", () => {
  it("refuses tstart without tstop in the first call, as survival's tmerge", () => {
    const tm = cases("fuzz1351-tests-Csurv").filter((c) => c.fn === "tmerge" && c.opts.tstart !== undefined && c.opts.tstop === undefined);
    expect(tm.length).toBeGreaterThan(0);
    // R: "argument tstop is missing, with no default" in every such case; rStats.js took the event times as the stops
    for (const c of tm) expect(c.r.error).toBe("argument \"tstop\" is missing, with no default");
    const base = { id: [1, 2], futime: [10, 20], status: [1, 0], entry: [0, 2] };
    expect(() => tmerge(base, base, { id: "id", tstart: "entry", ops: { death: { type: "event", time: "futime", value: "status" } } }))
      .toThrow("argument \"tstop\" is missing, with no default");
    expect(tmerge(base, base, { id: "id", tstart: "entry", tstop: "futime", ops: { death: { type: "event", time: "futime", value: "status" } } }).tstart).toEqual([0, 2]);
  });
});
