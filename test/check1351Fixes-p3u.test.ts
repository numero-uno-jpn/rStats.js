// Regression tests of the rStats.js changes of 1.35.1 P3u (the tests area's group C on covering arrays:
// experiments/check1351-p3u-log.md). Each expected value is R's output, with the file and case it comes from: the cases
// are read from the experiment's own output (experiments/fuzz1351-tests-C*.json), and their options checked first.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { powerRocTest, roc, timeROC, timeROCAucCurve, varRoc } from "../src/entries/tests.js";
import { baujat, clogit, cuminc, metagen, metapropGlmm, rmst2, survSplit, timepoints, tmerge } from "../src/index.js";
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
    const tm = cases("fuzz1351-tests-Csurv").filter((c) => c.fn === "tmerge" && c.opts.tstart !== undefined && c.opts.tstop === undefined && c.opts.id !== undefined);
    // (with the id, which R requires first: the rows of each option alone without it are R's "the data1, data2, and id
    // arguments are required", 1.35.1 P3w)
    expect(tm.length).toBeGreaterThan(0);
    // R: "argument tstop is missing, with no default" in every such case; rStats.js took the event times as the stops
    for (const c of tm) expect(c.r.error).toBe("argument \"tstop\" is missing, with no default");
    const base = { id: [1, 2], futime: [10, 20], status: [1, 0], entry: [0, 2] };
    expect(() => tmerge(base, base, { id: "id", tstart: "entry", ops: { death: { type: "event", time: "futime", value: "status" } } }))
      .toThrow("argument \"tstop\" is missing, with no default");
    expect(tmerge(base, base, { id: "id", tstart: "entry", tstop: "futime", ops: { death: { type: "event", time: "futime", value: "status" } } }).tstart).toEqual([0, 2]);
  });
});

// 1.35.1 P3w (experiments/check1351-p3u-log.md, section 4): the expected values are R's, from the experiments named
describe("1.35.1 P3w fixes: survSplit, clogit, tmerge's cumtdc, cuminc's times (experiments/check1351-p3w-*.txt, fuzz1351-tests-Csurv.json)", () => {
  const d = { time: [5, 12, NaN, 3], status: [1, 0, 1, 1], x: [1, 2, 3, 4] };
  it("survSplit: end and event given make new variables beside plain ones, which keep their values (check1351-p3w-split1.txt)", () => {
    // R "end=to event=ev" (the event of the row with a missing time: R's 1 here, not reproducible: check1351-p3w-split2.txt)
    expect(survSplit("Surv(time, status) ~ .", d, { cut: [4, 10], end: "to", event: "ev" })).toEqual({
      time: [5, 5, 12, 12, 12, NaN, 3], status: [1, 1, 0, 0, 0, 1, 1], x: [1, 1, 2, 2, 2, 3, 4],
      tstart: [0, 4, 0, 4, 10, 0, 0], to: [4, 5, 4, 10, 12, NaN, 3], ev: [0, 1, 0, 0, 0, 1, 1],
    });
    // R "end=tstop explicit": the default name given makes the variable too
    const e = survSplit("Surv(time, status) ~ .", d, { cut: [4, 10], end: "tstop" });
    expect(Object.keys(e)).toEqual(["time", "status", "x", "tstart", "tstop"]);
    expect(e.time).toEqual([5, 5, 12, 12, 12, NaN, 3]);
    expect(e.tstop).toEqual([4, 5, 4, 10, 12, NaN, 3]);
    // R "end=time": the response's own name splits it, as no end
    expect(survSplit("Surv(time, status) ~ .", d, { cut: [4, 10], end: "time" }).time).toEqual([4, 5, 4, 10, 12, NaN, 3]);
    // R "counting end/event/start"
    const d2 = { t0: [0, 1], t1: [5, 12], st: [1, 0] };
    expect(survSplit("Surv(t0, t1, st) ~ .", d2, { cut: [4, 10], end: "to", event: "ev", start: "from" })).toEqual({
      t0: [0, 0, 1, 1, 1], t1: [5, 5, 12, 12, 12], st: [1, 1, 0, 0, 0], from: [0, 4, 1, 4, 10], to: [4, 5, 4, 10, 12], ev: [0, 1, 0, 0, 0],
    });
  });
  it("clogit drops rows with a missing covariate, counts the tests' degrees of freedom without aliased coefficients, refuses iterMax < 0 and does not warn with iterMax 0", () => {
    const S = cases("fuzz1351-tests-Csurv");
    const fit = (c: Case, o: Record<string, unknown> = {}) => clogit(nums(c.input.y), nums(c.input.x1).map((v, j) => [v, nums(c.input.x2)[j]!]), nums(c.input.strata), o);
    // case 8: x1 constant with a missing value (approximate): R n 6, coefficients NA and 0.2539, the tests on 1 df
    const c8 = S[8]!;
    expect(c8.opts).toEqual({ method: "approximate", control: { eps: 1e-10 } });
    const f8 = fit(c8, { method: "approximate", control: { eps: 1e-10 } });
    expect(f8.n).toBe(6);
    expect(f8.coefficients[0]).toBeNaN();
    expect(f8.coefficients[1]).toBeCloseTo(0.25389333951444604, 10);
    expect([f8.logtest.df, f8.waldtest.df, f8.sctest.df]).toEqual([1, 1, 1]);
    expect(f8.logtest.pValue).toBeCloseTo(0.70291367271593375, 10);
    expect(f8.waldtest.pValue).toBeCloseTo(0.70548330507272472, 10);
    // case 22: iter.max -1: R "Invalid value for iterations"; case 39: iter.max 0: R no warning, iter 0, coefficients 0
    expect(S[22]!.r.error).toBe("Invalid value for iterations");
    expect(() => fit(S[22]!, { control: { iterMax: -1 } })).toThrow("'iterMax' must be a non-negative integer");
    expect(S[39]!.r.warnings).toEqual([]);
    const f39 = fit(S[39]!, { control: { eps: 1e-4, iterMax: 0 } });
    expect([f39.warnings, f39.iter, f39.coefficients]).toEqual([[], 0, [0, 0]]);
    // R (check1351-p3w-clogit2.txt) "constant 1, NA" with the exact likelihood: coefficients NA and 1.4581297 on 12 rows
    const y = [1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0];
    const x2 = [0.5, -1.2, 0.3, 1.1, -0.4, 0.8, -0.9, 0.2, 1.4, -0.3, 0.6, -1.5, 0.1];
    const f = clogit(y, x2.map((v, i) => [i === 2 ? NaN : 1, v]), [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4]);
    expect(f.n).toBe(12);
    expect(f.coefficients[0]).toBeNaN();
    expect(f.coefficients[1]).toBeCloseTo(1.4581297, 6);
  });
  it("tmerge's cumtdc starts its sum at init or tdcstart, a kept missing value makes it missing, a count starts at 0 (check1351-p3w-cumtdc1.txt)", () => {
    const base = { id: [1, 2], futime: [20, 20], status: [1, 0] };
    const t1 = tmerge(base, base, { id: "id", ops: { death: { type: "event", time: "futime", value: "status" } } });
    const lab = { id: [1, 1, 1, 2, 2], day: [3, 6, 9, 4, 8], v: [1, 2, 4, 10, 20] };
    const v = (data: typeof lab, op: Record<string, unknown>, o: Record<string, unknown> = {}) => tmerge(t1, data, { id: "id", ops: { v: { type: "cumtdc", time: "day", ...op } as never }, ...o }).v;
    expect(v(lab, { value: "v" }, { tdcstart: 2 })).toEqual([2, 3, 5, 9, 2, 12, 32]);
    expect(v(lab, { value: "v", init: 5 }, { tdcstart: 2 })).toEqual([5, 6, 8, 12, 5, 15, 35]);
    expect(v(lab, { value: "v" })).toEqual([NaN, 1, 3, 7, NaN, 10, 30]);
    expect(v(lab, { init: 5 }, { tdcstart: 2 })).toEqual([0, 1, 2, 3, 0, 1, 2]);
    expect(v({ ...lab, v: [1, NaN, 4, 10, 20] }, { value: "v" }, { naRm: false })).toEqual([NaN, 1, NaN, NaN, NaN, 10, 30]);
    expect(v({ ...lab, v: [1, NaN, 4, 10, 20] }, { value: "v" }, { naRm: false, tdcstart: 2 })).toEqual([2, 3, NaN, NaN, 2, 12, 32]);
    // R: "delay option must be a number >= 0" (fuzz1351-tests-Csurv.json, tmerge with delay -1); a later call without
    // operations gives the rows of data1, as R's (the tmerge case with id alone)
    expect(cases("fuzz1351-tests-Csurv").some((c) => c.fn === "tmerge" && c.opts.delay === -1 && c.r.error === "delay option must be a number >= 0")).toBe(true);
    expect(() => tmerge(t1, lab, { id: "id", delay: -1, ops: { v: { type: "tdc", time: "day", value: "v" } } })).toThrow("delay option must be a number >= 0");
    const alone = cases("fuzz1351-tests-Csurv").find((c) => c.fn === "tmerge" && JSON.stringify(c.opts) === '{"id":"id"}')!;
    expect(alone.r.error).toBeUndefined();
    expect(tmerge(t1, lab, { id: "id" })).toEqual(t1);
  });
  it("cuminc keeps times near 1e8 apart by less than 1.5 apart, as cmprsk (timepoints on times near 1e8)", () => {
    // (1.35.0 merged them as survfit's timefix: case 133 of the first run, R's a 1 at 100000004 was 0.1429, rStats.js 0.0714)
    const tp = cases("fuzz1351-tests-Csurv").filter((c) => c.fn === "timepoints" && c.r.value !== undefined && Math.min(...nums(c.input.ftime).filter((v) => !Number.isNaN(v))) > 1e7);
    expect(tp.length).toBeGreaterThan(2);
    for (const c of tp) {
      const t = timepoints(cuminc(nums(c.input.ftime), nums(c.input.fstatus), { group: c.input.group as string[] }), nums(c.input.times));
      const r = (c.r.value!.est as string[][]).map(nums);
      t.est.forEach((row, i) => row.forEach((e, j) => (Number.isNaN(r[i]![j]!) ? expect(e).toBeNaN() : expect(e).toBeCloseTo(r[i]![j]!, 12))));
    }
  });
});

describe("1.35.1 P3w fixes: rmst2 with covariates on times near 1e8 and 1e-300 (experiments/fuzz1351-tests-Crmst.json, check1351-p3w-rmst1.txt)", () => {
  const C = cases("fuzz1351-tests-Crmst");
  const alone = (axis: string) => C.find((c) => c.fn === "rmst2" && c.opts.covariates !== undefined && Object.keys(c.opts).length === 1 &&
    Object.entries((c as unknown as { factors: Record<string, string> }).factors).every(([k, v]) => !k.startsWith("@") || (v === "yes") === (k === axis)))!;
  const fit = (c: Case) => rmst2(nums(c.input.time), nums(c.input.status), nums(c.input.arm), { covariates: (c.opts.covariates as unknown[]).map(nums) });
  it("keeps times near 1e8 apart in the censoring weights, as survRM2 (1.35.0 merged them: -1.506 against R's -0.2119)", () => {
    const c = alone("@offset");
    const r = (c.r.value!.adjusted as { values: string[][] }).values.map(nums);
    const f = fit(c);
    // R's adjusted.result: the RMST difference, the RMST ratio and the RMTL ratio (Est., lower, upper, p)
    expect(f.adjusted!.difference.estimate).toBeCloseTo(r[0]![0]!, 6);
    expect(f.adjusted!.rmtlRatio.estimate).toBeCloseTo(r[2]![0]!, 6);
    expect(f.adjusted!.ratio.estimate).toBeCloseTo(r[1]![0]!, 8);
  });
  it("fits the adjusted Poisson models on times near 1e-300 (1.35.0: \"did not converge\") as on the same times times 2^1000", () => {
    // (R's own fit there is not usable: its variances underflow to 0 and its ratios stay at 1, D0638)
    const c = alone("@scaleTiny");
    const f = fit(c);
    const g = rmst2(nums(c.input.time).map((t) => t * 2 ** 1000), nums(c.input.status), nums(c.input.arm), { covariates: (c.opts.covariates as unknown[]).map(nums) });
    // (to the Poisson fits' convergence, glm's relative change of the deviance 1e-8: the two work on times in [1, 2)
    // and near 10)
    expect(f.adjusted!.ratio.estimate).toBeCloseTo(g.adjusted!.ratio.estimate, 7);
    expect(f.adjusted!.rmtlRatio.estimate).toBeCloseTo(g.adjusted!.rmtlRatio.estimate, 7);
    expect(f.adjusted!.difference.estimate * 2 ** 1000 / g.adjusted!.difference.estimate).toBeCloseTo(1, 10);
  });
});

describe("1.35.1 P3w fixes: metaprop's GLMM and baujat (experiments/fuzz1351-tests-Cmeta.json)", () => {
  const C = cases("fuzz1351-tests-Cmeta").filter((c) => c.fn === "metapropGlmm");
  const close = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b)));
  it("gives no test of the pooled proportions (R's NA: no null effect), Hartung-Knapp's t interval, meta's level checks", () => {
    const hk = C.find((c) => c.opts["method.random.ci"] === "HK" && c.r.value !== undefined && !nums(c.input.event).some(Number.isNaN) && c.r.warnings.length === 0)!;
    const f = metapropGlmm(nums(hk.input.event), nums(hk.input.n), { methodRandomCi: "HK", ...(hk.opts["level.ma"] === undefined ? {} : { levelMa: hk.opts["level.ma"] }) });
    expect(nums(hk.r.value!["statistic.random"])[0]).toBeNaN();
    expect([f["statistic.common"], f["pval.common"], f["statistic.random"], f["pval.random"]].every(Number.isNaN)).toBe(true);
    // (to D0874's 1e-3: metafor's standard error from a finite-difference Hessian)
    close(f["lower.random"], nums(hk.r.value!["lower.random"])[0]!, 1e-3);
    close(f["upper.random"], nums(hk.r.value!["upper.random"])[0]!, 1e-3);
    const bad = C.find((c) => c.r.error === "Argument 'level' must be a numeric between 0 and 1.")!;
    expect(() => metapropGlmm(nums(bad.input.event), nums(bad.input.n), { level: bad.opts.level })).toThrow("Argument 'level' must be a numeric between 0 and 1.");
  });
  it("leaves a study with a missing count out of the fits, with metafor's notes (1.35.0: an error)", () => {
    const na = C.find((c) => c.r.value !== undefined && nums(c.input.event).some(Number.isNaN) && nums(c.input.event).length > 3 && c.r.warnings.length === 2 && Object.keys(c.opts).length === 0)
      ?? C.find((c) => c.r.value !== undefined && nums(c.input.event).some(Number.isNaN) && nums(c.input.event).length > 3 && c.r.warnings.length === 2)!;
    const f = metapropGlmm(nums(na.input.event), nums(na.input.n), {
      ...(na.opts["level.ma"] === undefined ? {} : { levelMa: na.opts["level.ma"] }), ...(na.opts["method.random.ci"] === undefined ? {} : { methodRandomCi: na.opts["method.random.ci"] }),
      ...(na.opts["level.predict"] === undefined ? {} : { levelPredict: na.opts["level.predict"] }), ...(na.opts["level.hetstat"] === undefined ? {} : { levelHetstat: na.opts["level.hetstat"] }),
      ...(na.opts.level === undefined ? {} : { level: na.opts.level }),
    });
    expect(f.warnings).toEqual(na.r.warnings);
    expect(f.k).toBe(nums(na.r.value!.k)[0]);
    close(f["TE.common"], nums(na.r.value!["TE.common"])[0]!, 1e-6);
    close(f["TE.random"], nums(na.r.value!["TE.random"])[0]!, 1e-3);
  });
  it("baujat depends on the effects' differences only (effects near 1e8 apart by 1e-4: R loses up to 2%)", () => {
    // (multiples of 2^-17, exact also near 1e8)
    const te = [0, 2, 7, 1, 3].map((k) => k * 2 ** -17), se = [2e-6, 3e-6, 4e-6, 2.5e-6, 5e-6];
    const a = baujat(metagen(te, se)), b = baujat(metagen(te.map((t) => t + 1e8), se));
    a.x.forEach((v, i) => close(b.x[i]!, v, 1e-6));
    a.y.forEach((v, i) => close(b.y[i]!, v, 1e-6));
  });
});
