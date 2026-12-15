// The library faults found by checking the LLM's claims about every public function (rStats-CS A4, 1.45.0):
// experiments/cs145-lib-log.md, with R 4.6.2's answers in experiments/cs145-lib/p1-p5 (.R and .txt).
// reliability/bugs.json LB1-LB18.
import { describe, expect, it } from "vitest";
import {
  confintRma, epiSsninfb, epiSsninfc, epiSssupb, epiSssupc, epiSsequb, lm, metagen, mvrnorm, powerRocTest, predictRma,
  rma, rmaGlmm, rmaMv, predictRmaMv, pretty, regtest, setSeed, tabulate,
} from "../src/index.js";
import { contrast, emmeans, emmSummary } from "../src/entries/emmeans.js";
import { loglin, loglm, mle, mleProfile, multinom, polr } from "../src/entries/regression.js";
import { funnelPlotData, lmDiagnosticsData } from "../src/entries/plot.js";
import { ppr, smoothSpline } from "../src/entries/smoothing.js";
import { bizdays, diffinv, easter, monthdays, ocsbTest } from "../src/entries/timeseries.js";
import { lgamma } from "../src/entries/special.js";

describe("LB1, LB2: pretty and tabulate refuse results that cannot be allocated (they killed the process)", () => {
  it("LB1 pretty with n about 2^31 is a RangeError (R: cannot allocate vector of size 13.9 Gb)", () => {
    expect(() => pretty([0.3, 9.6], { n: 2147483647 })).toThrow(/more than 2\^27/);
    expect(() => pretty([0.3, 9.6], { n: 2147483647, minN: 0 })).toThrow(/more than 2\^27/);
    // below the bound the values are R's (pretty(c(0.3, 9.6), n = 1e6) has 930001 values)
    expect(pretty([0.3, 9.6], { n: 1e6 }).length).toBe(930001);
  });
  it("LB2 tabulate with nbins or a bin beyond 2^27 is a RangeError (R: cannot allocate vector of size 8.0 Gb)", () => {
    expect(() => tabulate([1], 2147483647)).toThrow(/more than 2\^27/);
    expect(() => tabulate([2147483647])).toThrow(/more than 2\^27/);
    expect(() => tabulate([1], { nbins: 2 ** 27 + 1 })).toThrow(/more than 2\^27/);
    expect(tabulate([1, 2, 2, 5], 3)).toEqual([1, 2, 0]);
  });
});

describe("LB3, LB4: non-integer counts that failed with the engine's 'Invalid array length'", () => {
  const x = Array.from({ length: 20 }, (_, i) => i + 1);
  const y = x.map((v) => Math.sin(v / 3) + v / 10);
  it("LB3 smoothSpline with a non-integer nknots is rStats.js's error (R fits nonsense with 'should never happen')", () => {
    expect(() => smoothSpline(x, y, { nknots: 4.000004 })).toThrow(/'nknots' must be an integer/);
    expect(() => smoothSpline(x, y, { nknots: 4.5 })).toThrow(/'nknots' must be an integer/);
    expect(smoothSpline(x, y, { nknots: 5 }).df).toBeCloseTo(6.880850036, 8);
  });
  it("LB4 diffinv truncates lag and differences, as R", () => {
    expect(diffinv([1, 2, 3], { lag: 1.000001 })).toEqual([0, 1, 3, 6]);
    expect(diffinv([1, 2, 3, 4], { lag: 2.5 })).toEqual([0, 0, 1, 2, 4, 6]);
    expect(diffinv([1, 2, 3], { differences: 2.5 })).toEqual([0, 0, 1, 4, 10]);
    expect(diffinv([1, 2, 3], { differences: 2.5, xi: [1, 2] })).toEqual([1, 2, 4, 8, 15]);
    expect(diffinv([1, 2, 3], { lag: 1.5, xi: [1] })).toEqual([1, 2, 4, 7]);
    expect(() => diffinv([1, 2, 3], { lag: 1.5, xi: [1, 2] })).toThrow(/'xi' does not have the right length/);
    expect(() => diffinv([1, 2, 3], { lag: 0.5 })).toThrow(/bad value for 'lag' or 'differences'/);
  });
});

describe("LB5 and mvrnorm: fractional values", () => {
  it("mvrnorm truncates a fractional n: R's draws where R gives them (D1480; not a fault)", () => {
    const draw = (n: number, p: number) => { setSeed(1); return mvrnorm(n, Array(p).fill(0), Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => +(i === j)))).flat(); };
    // R: set.seed(1); mvrnorm(2.4, c(0, 0), diag(2)) is mvrnorm(2, ...): 0.8356286124 -1.5952808021 -0.6264538107 0.1836433242
    expect(draw(2.4, 2)).toEqual(draw(2, 2));
    expect(draw(2, 2).map((v) => +v.toFixed(10))).toEqual([0.8356286124, -0.6264538107, -1.5952808021, 0.1836433242]);
    expect(draw(2.7, 1)).toEqual(draw(2, 1));
  });
  it("LB5 contrast with a non-integer ref is an error (emmeans: 'ref' levels are out of range); it gave 'a - undefined'", () => {
    const d = { y: [5, 7, 6, 9, 11, 10, 8, 12, 7], g: ["a", "a", "b", "b", "c", "c", "a", "c", "b"] };
    const emm = emmeans(lm("y ~ g", d), "g");
    for (const method of ["trt.vs.ctrl", "dunnett"] as const) {
      expect(() => contrast(emm, method, { ref: 1.5 })).toThrow(/invalid 'ref' 1\.5/);
      expect(() => contrast(emm, method, { ref: 2.5, exclude: [3] })).toThrow(/invalid 'ref' 2\.5/);
    }
    expect(emmSummary(contrast(emm, "trt.vs.ctrl", { ref: 2 })).data.contrast).toEqual(["a - b", "c - b"]);
  });
});

describe("LB6, LB7: epiR's sample sizes", () => {
  it("LB6 an unknown type is an error in every design (it was ignored outside epiSsequb/epiSsequc)", () => {
    expect(() => epiSsninfb(0.85, 0.65, 0.1, { n: 120, type: "bad" })).toThrow(/should be one of/);
    expect(() => epiSsninfc(0.22, 0.2, 0.1, 0.05, { n: 120, type: "bad" })).toThrow(/should be one of/);
    expect(() => epiSssupb(0.5, 0.3, 0.05, { n: 101, r: 0.5, sidedTest: 1, type: "bad" })).toThrow(/should be one of/);
    expect(() => epiSssupc(20, 20, 10, 5, { n: 120, r: 1.5, sidedTest: 1, type: "bad" })).toThrow(/should be one of/);
    expect(epiSsninfb(0.85, 0.65, 0.1, { n: 120, type: "equality" }).power).toBeCloseTo(0.9879430262824535, 14);
  });
  it("LB7 alpha 0 or 1 is an error, as D1314 says (epiR's power 2 for epi.sssupb at alpha 1)", () => {
    expect(() => epiSssupb(0.5, 0.3, 0.05, { n: 101, r: 0.5, sidedTest: 1, alpha: 1 })).toThrow(/'alpha' must be strictly between 0 and 1/);
    expect(() => epiSsequb(0.5, 0.45, 0.1, { n: 120, alpha: 1 })).toThrow(/'alpha' must be strictly between 0 and 1/);
    expect(() => epiSsninfb(0.85, 0.65, 0.1, { n: 120, alpha: 0 })).toThrow(/'alpha' must be strictly between 0 and 1/);
  });
});

describe("LB8, LB9: metafor's level and Rscale", () => {
  const yi = [0.1, 0.3, 0.2, -0.1, 0.0, 0.1, 0.5, 0.4], vi = [0.02, 0.03, 0.02, 0.04, 0.02, 0.03, 0.05, 0.02];
  it("LB8 a level outside [0, 100] is an error (metafor: Argument 'level' must be between 0 and 100.)", () => {
    const f = rma(yi, vi);
    expect(() => confintRma(f, { level: -1e-6 })).toThrow(/level must be between 0 and 100/);
    expect(() => confintRma(f, { level: 150 })).toThrow(/level must be between 0 and 100/);
    expect(() => predictRma(f, { level: 150 })).toThrow(/level must be between 0 and 100/);
    expect(() => regtest(f, { level: -1 })).toThrow(/level must be between 0 and 100/);
    const mv = rmaMv(yi, vi, { random: "~ 1 | id", data: { id: [1, 2, 3, 4, 5, 6, 7, 8] } });
    expect(() => predictRmaMv(mv, { level: -1e-6 })).toThrow(/level must be between 0 and 100/);
    expect(() => rmaGlmm({ measure: "OR", ai: [4, 6, 3, 62], bi: [119, 300, 228, 13536], ci: [11, 29, 11, 248], di: [128, 274, 209, 12619], level: -1e-6 }))
      .toThrow(/level must be between 0 and 100/);
    // R: confint(rma(yi, vi), level = 0) is tau^2 0.005920665768 0.012333129608 0.012333129608 (accepted)
    expect(() => confintRma(f, { level: 0 })).not.toThrow();
  });
  it("LB9 an unknown Rscale is an error without R as well (metafor: 'arg' should be one of ...)", () => {
    expect(() => rmaMv(yi, vi, { random: "~ 1 | id", data: { id: [1, 2, 3, 4, 5, 6, 7, 8] }, Rscale: "bad" as never }))
      .toThrow(/should be one of “none”, “cor”, “cor0”, “cov0”/);
  });
});

describe("LB10-LB12: models", () => {
  it("LB10 loglm and loglin with a negative start are errors (R: incorrect specification of 'table' or 'start'); the deviance was negative", () => {
    const t = { counts: [10, 20, 30, 40, 12, 18, 25, 35], dim: [2, 2, 2], names: ["A", "B", "C"] };
    expect(() => loglm("~ A*B + C", t, { start: [-1e-6, 1, 1, 1, 1, 1, 1, 1] })).toThrow(/'start' must be non-negative/);
    expect(() => loglin(t, [[1, 2], [3]], { start: [-1, 1, 1, 1, 1, 1, 1, 1] })).toThrow(/'start' must be non-negative/);
    // R: loglm(~ A * B + C, tab, start = c(0, 1, ...))$deviance is -12.06944704 (a zero start is accepted)
    expect(loglm("~ A*B + C", t, { start: [0, 1, 1, 1, 1, 1, 1, 1] }).deviance).toBeCloseTo(-12.06944704, 5);
  });
  it("LB11 mleProfile with alpha above 1 is an error (R: missing value where TRUE/FALSE needed)", () => {
    const y = [26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8];
    const nll = (p: Record<string, number>) => -y.reduce((s, v) => s + v * Math.log(p.lambda!) - p.lambda! - lgamma(v + 1), 0);
    const fit = mle(nll, { start: { lambda: 5 } });
    expect(() => mleProfile(fit, { alpha: 1.000001 })).toThrow(/alpha must be in \[0, 1\]/);
    expect(mleProfile(fit, { alpha: 1 })[0]!.z.length).toBe(1);
  });
  it("LB12 contrasts that are not an object are an error (R ignores them with a warning, or fails)", () => {
    const md = { y: ["a", "b", "c", "b", "a", "c", "c", "a", "b", "a"], g: ["u", "v", "w", "u", "v", "w", "u", "v", "w", "u"] };
    expect(() => multinom("y ~ g", md, { contrasts: "bad" as never })).toThrow(/'contrasts' must be an object/);
    const pd = { rating: ["low", "medium", "high", "low", "medium", "high", "low", "high"], g: ["u", "v", "u", "v", "u", "v", "u", "v"] };
    expect(() => polr("rating ~ g", pd, { contrasts: "bad" as never })).toThrow(/'contrasts' must be an object/);
    expect(() => lm("y ~ g", { y: [1, 2, 3, 4, 5, 7], g: ["a", "b", "c", "a", "b", "c"] }, { contrasts: ["contr.sum"] as never })).toThrow(/'contrasts' must be an object/);
  });
});

describe("LB13-LB15: plot data and powerRocTest", () => {
  it("LB13 lmDiagnosticsData with idN outside 0..n is an error (plot.lm: 'id.n' must be in {1,..,5})", () => {
    const f = lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]);
    expect(() => lmDiagnosticsData(f, { idN: -1 })).toThrow(/'idN' must be from 0 to 5/);
    expect(() => lmDiagnosticsData(f, { idN: 6 })).toThrow(/'idN' must be from 0 to 5/);
    expect(lmDiagnosticsData(f, { idN: 5.5 }).layers.residualsFitted.filter((p) => p.extreme).length).toBe(5);
    expect(lmDiagnosticsData(f, { idN: -0.5 }).layers.residualsFitted.filter((p) => p.extreme).length).toBe(0);
  });
  it("review R2: the default idN is cut to the number of points (a fit of 2 points worked before LB13)", () => {
    const f = lm([1, 2], [1.5, 2.5]);
    expect(lmDiagnosticsData(f).layers.residualsFitted.length).toBe(2);
    expect(() => lmDiagnosticsData(f, { idN: 3 })).toThrow(/'idN' must be from 0 to 2/);
  });
  it("LB14 funnelPlotData with an unknown reference is an error (it was the common effect)", () => {
    const m = metagen([0.2, 0.5, -0.1, 0.3], [0.1, 0.2, 0.15, 0.3]);
    expect(() => funnelPlotData(m, { reference: "bad" as never })).toThrow(/should be one of/);
    expect(() => funnelPlotData(rma([0.1, 0.3, 0.2], [0.02, 0.03, 0.02]), { reference: "bad" as never })).toThrow(/should be one of/);
  });
  it("review R1: an abbreviated reference is the choice it matches", () => {
    const m = metagen([0.2, 0.5, -0.1, 0.3], [0.1, 0.2, 0.15, 0.3]);
    expect(funnelPlotData(m, { reference: "ran" as never })).toEqual(funnelPlotData(m, { reference: "random" }));
    expect(funnelPlotData(m, { reference: "ran" as never })).not.toEqual(funnelPlotData(m, { reference: "common" }));
  });
  it("LB15 powerRocTest with an unknown focus is an error for one curve too", () => {
    expect(() => powerRocTest({ auc: 0.8, ncontrols: 30, ncases: 25, focus: "bad" })).toThrow(/should be one of/);
    expect(powerRocTest({ auc: 0.8, ncontrols: 30, ncases: 25 }).power).toBeCloseTo(0.9878518423092855, 12);
  });
});

describe("LB16-LB18: time series and ppr", () => {
  it("LB16 ocsbTest with a negative or non-integer maxlag is an error (forecast: argument must be coercible to non-negative integer)", () => {
    const sx = Array.from({ length: 48 }, (_, i) => Math.sin((i * Math.PI) / 6) + i / 10 + ((i * 7) % 5) / 10);
    expect(() => ocsbTest(sx, { frequency: 12, maxlag: -1 })).toThrow(/'maxlag' must be a non-negative integer/);
    expect(() => ocsbTest(sx, { frequency: 12, maxlag: 0.5 })).toThrow(/'maxlag' must be a non-negative integer/);
    // R: ocsb.test(ts(sx, frequency = 12), maxlag = 1)$statistic is -1.241881773
    expect(ocsbTest(sx, { frequency: 12, maxlag: 1 }).statistic).toBeCloseTo(-1.241881773, 8);
  });
  it("LB17 the calendar functions refuse a non-integer start or length (a fractional year read as a leap year)", () => {
    expect(() => monthdays({ startYear: 2000.5, n: 2 })).toThrow(/must be integers/);
    expect(() => bizdays({ startYear: 2000, startPeriod: 1.5, n: 3 })).toThrow(/must be integers/);
    expect(() => easter({ startYear: 2000, n: 2.5 })).toThrow(/must be integers/);
    expect(monthdays({ startYear: 2000, startPeriod: 2, n: 3 })).toEqual([29, 31, 30]);
  });
  it("LB18 ppr truncates optlevel as R (0.5 is 0 and 1.5 is 1; it was rounded)", () => {
    const x = [[0.1, 0.4], [0.5, 0.2], [0.9, 0.8], [0.3, 0.9], [0.7, 0.1], [0.2, 0.6], [0.8, 0.5], [0.6, 0.3], [0.4, 0.7], [1, 0.9]];
    const y = x.map(([a, b]) => Math.sin(2 * (a! + b!)));
    const gof = (o: number) => ppr(x, y, { nterms: 2, maxTerms: 3, optlevel: o }).gof;
    expect(gof(0.5)).toBe(gof(0));
    expect(gof(1.5)).toBe(gof(1));
    expect(gof(2.5)).toBe(gof(2));
  });
});
