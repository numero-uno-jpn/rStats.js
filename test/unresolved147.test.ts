// The unexplained differences from R of the randomized comparisons (the UNRESOLVED-* of the fuzz tests' known lists),
// resolved in 1.47.0 (W3 of briefs/w147/completion-plan.ja.md; experiments/w147/w3/log.md): the behaviour changes.
import { describe, expect, it } from "vitest";
import { constrOptim, integrate, nlm, spline, splinefun } from "../src/entries/numerics.js";
import { chol, density, metagen, metareg, rWishart } from "../src/index.js";
import { lowess } from "../src/entries/descriptive.js";
import { dist, isoMDS, mjca } from "../src/entries/multivariate.js";
import { powerRocTest, rmaGlmm, rmaMv, seSpPPVNPV, timeROC } from "../src/entries/tests.js";
import { rlm } from "../src/entries/regression.js";

describe("splines of knots about 1e+-300 apart (UNRESOLVED-num-2, D1504)", () => {
  it("builds a hyman spline of knots 1e300 apart in x / 2^k: its value at a knot is the knot's", () => {
    // fuzz1351-numerics-interp case 143: R and rStats.js before gave 2.947e300 at the knot 9.517e300 (y 9.67e299)
    const x = [9.517e300, 8.02e300, 9.817e300];
    const y = [9.67e299, 2.947e300, -9.55e299];
    const xout = [8.02e300, 9.0e300, 9.517e300, 9.7e300];
    const big = spline(x, y, { method: "hyman", xout }).y;
    const k = 2 ** -997;
    const small = spline(x.map((v) => v * k), y, { method: "hyman", xout: xout.map((v) => v * k) }).y;
    expect(big).toEqual(small);
    expect(Math.abs(big[2]! - 9.67e299) / 9.67e299).toBeLessThan(1e-14);
  });

  it("gives a natural spline of knots 2^-700 apart the values of the same spline at scale 1", () => {
    const u = [1, 2, 3.5, 5, 6];
    const y = u.map((v) => (v - 3) ** 2);
    const tiny = spline(u.map((v) => v * 2 ** -700), y, { method: "natural", xout: [1.5 * 2 ** -700, 4 * 2 ** -700] }).y;
    expect(tiny).toEqual(spline(u, y, { method: "natural", xout: [1.5, 4] }).y);
  });

  it("brings a derivative back by 2^(-d k) beyond ldexp's range: a third derivative 0, not NaN", () => {
    const u = [1, 2, 3, 5];
    const f = splinefun(u.map((v) => v * 2 ** -1000), u.map((v) => v * v));
    // fmm reproduces a quadratic: the third derivative is 0 (0 times 2^3000 was NaN); the second overflows (2 * 2^2000)
    expect(f([1.5 * 2 ** -1000, 4 * 2 ** -1000], 3)).toEqual([0, 0]);
    expect(f([1.5 * 2 ** -1000], 2)).toEqual([Infinity]);
    expect(splinefun(u, u.map((v) => v * v))([1.5], 2)).toEqual([2]);
  });

  it("keeps ranges inside [2^-100, 2^100] as before", () => {
    expect(spline([0, 1, 2, 3], [0, 1, 4, 9], { xout: [1.5] }).y).toEqual([2.25]);
  });
});

describe("integrate's QUADPACK codes (UNRESOLVED-num-1, D1505)", () => {
  it("reports a subinterval at the resolution of the doubles as QUADPACK's code 3 (R: one code higher)", () => {
    // experiments/w147/w3/02-integrate-codes.R: R has the same value, error and 25 subintervals, with "roundoff error is
    // detected in the extrapolation table"
    const r = integrate((x) => 1 / Math.sqrt(Math.abs(x - 1e8)), 1e8 - 1.762, 1e8 + 1.786, { stopOnError: false });
    expect(r.value).toBe(5.326697648325518);
    expect(r.absError).toBe(0.00108811919783669);
    expect(r.subdivisions).toBe(25);
    expect([r.ier, r.message]).toEqual([3, "extremely bad integrand behaviour"]);
  });
});

describe("constrOptim's outer stop, value and counts (UNRESOLVED-num-9, -11, -12; D1506, D1507, D1510)", () => {
  const q2 = (x: number[]): number => (x[0]! - 1) ** 2 + (x[1]! - 2) ** 2;
  const ui = [[-1, 0], [0, -1]];
  const ci = [-0.9, -1.5];
  it("stops where f moves against the barrier (code 11), as R (experiments/w147/w3/03-constroptim.R)", () => {
    const r = constrOptim([0, 0], q2, ui, ci, { mu: -1 });
    expect([r.convergence, r.message, r.outerIterations]).toEqual([11, "Objective function decreased at outer iteration 1", 1]);
    expect(r.counts[0]).toBe(297);
    expect(r.value).toBeCloseTo(0.64485654339175302, 12);
    expect(r.par[0]).toBeCloseTo(0.37162388381499351, 9);
    const m = constrOptim([0, 0], (x) => -q2(x), ui, ci, { mu: -1, control: { fnscale: -1 } });
    expect([m.convergence, m.message]).toEqual([11, "Objective function increased at outer iteration 1"]);
    // mu > 0 and mu 0: no such stop (R's 4 and 3 outer iterations)
    expect(constrOptim([0, 0], q2, ui, ci).convergence).toBe(0);
    expect(constrOptim([0, 0], q2, ui, ci, { mu: 0 }).convergence).toBe(0);
  });
  it("gives f at the solution as its value, also where f is far below the barrier", () => {
    const f = (x: number[]): number => 1e-300 * q2(x);
    const r = constrOptim([0.3, 0.2], f, [[-1, 0], [0, -1], [1, 0], [0, 1]], [-0.9, -1.5, -5, -5], { outerIterations: 1, outerEps: -1, grad: (x) => [2e-300 * (x[0]! - 1), 2e-300 * (x[1]! - 2)] });
    // R: value 3.7299999999999999e-300 = f(par) (rStats.js gave 0: the barrier objective less the barrier)
    expect(r.value).toBe(f(r.par));
    expect(r.value).toBeGreaterThan(0);
  });
  it("sums the counts of every inner run (R leaves out the last where its test ends the loop)", () => {
    const fr = (x: number[]): number => 100 * (x[1]! - x[0]! * x[0]!) ** 2 + (1 - x[0]!) ** 2;
    const grr = (x: number[]): number[] => [-400 * x[0]! * (x[1]! - x[0]! * x[0]!) - 2 * (1 - x[0]!), 200 * (x[1]! - x[0]! * x[0]!)];
    const all = constrOptim([0.5, 0], fr, [[-1, 0], [1, -1]], [-0.9, 0.1], { grad: grr });
    const three = constrOptim([0.5, 0], fr, [[-1, 0], [1, -1]], [-0.9, 0.1], { grad: grr, outerIterations: 3 });
    expect(all.outerIterations).toBe(4);
    // R: 254 48 for both (its fourth run not counted); rStats.js: three runs 254 48, four runs more
    expect(three.counts).toEqual([254, 48]);
    expect(all.counts[0]).toBeGreaterThan(254);
  });
});

describe("nlm's ndigit as R takes it (UNRESOLVED-num-6, D1508)", () => {
  const fr = (x: number[]): number => 100 * (x[1]! - x[0]! * x[0]!) ** 2 + (1 - x[0]!) ** 2;
  it("stops for 0 digits (a fraction truncated toward 0) and takes a negative ndigit as 15", () => {
    for (const nd of [0, 0.99, -0.5]) expect(() => nlm(fr, [-1.2, 1], { ndigit: nd }), String(nd)).toThrow("minimization function has no good digits in nlm");
    const fifteen = nlm(fr, [-1.2, 1], { ndigit: 15 });
    for (const nd of [-1, -2, -100]) expect(nlm(fr, [-1.2, 1], { ndigit: nd }).estimate).toEqual(fifteen.estimate);
    expect(nlm(fr, [-1.2, 1], { ndigit: 1.5 }).estimate).toEqual(nlm(fr, [-1.2, 1], { ndigit: 1 }).estimate);
  });
});

describe("density with from and to inside the data (UNRESOLVED-desc-1)", () => {
  it("bins only the data in [from - 4 bw, to + 4 bw], as R (experiments/w147/w3/05-density-fromto.R)", () => {
    // R: 0.3989178370001588 (the point at 2.5, beyond up = 2, left out); rStats.js gave 0.39891932530022767
    expect(density([0, 2.5], { bw: 0.5, from: 0, to: 0, n: 1 }).y[0]).toBeCloseTo(0.3989178370001588, 15);
    expect(density([-2, 0, 0, 2, 4, 6, 100], { bw: 0.5, from: 0.25, to: 0.25, n: 2 }).y).toEqual([0.20142046314435652, 0.20142046314435652].map((v) => expect.closeTo(v, 15)));
    // the default from and to (cut 3) hold every point: unchanged
    expect(density([0, 2.5], { bw: 0.5, n: 3 }).y.length).toBe(3);
  });
});

describe("lowess's delta on the x given (UNRESOLVED-smooth-2)", () => {
  it("fits at the points R fits at: 0.1 + 0.1 holds 0.2 (the centred -4.9 + 0.1 did not hold -4.8)", () => {
    // x 0, 0.01, ..., 10 (range 10, delta 0.1): fits at 0, 0.1, 0.2, ...; the points between are interpolated
    const x = Array.from({ length: 1001 }, (_, i) => i / 100);
    const y = x.map((v) => Math.sin(v) + 0.1 * Math.cos(7 * v));
    const r = lowess(x, y, { iter: 0 }).y;
    // 0.15 halfway between the fits at 0.1 and 0.2 (before: between 0.1 and 0.19)
    expect(r[15]).toBeCloseTo((r[10]! + r[20]!) / 2, 14);
  });
});

describe("chol scales each row by the pivot's reciprocal, as LAPACK behind R (UNRESOLVED-linalg-1)", () => {
  it("decides a rounding-level last pivot as R (experiments/w147/w3/08-chol-subnormal.R)", () => {
    // c - (c (1 / sqrt c))^2 is -1.3e-321 for c = 6.878e-306 (R: not positive; c - (c / sqrt c)^2 was 2.5e-321)
    expect(() => chol([[6.8782825469970707e-306, 6.8782825469970707e-306], [6.8782825469970707e-306, 6.8782825469970707e-306]])).toThrow("leading minor of order 2");
    const c = 2 ** -1015 * 1.7;
    expect(chol([[c, c], [c, c]])[1]![1]).toBe(2.5147644555242061e-161);
    expect(() => rWishart(1, 3, [[6.8782825469970707e-306, 6.8782825469970707e-306], [6.8782825469970707e-306, 6.8782825469970707e-306]])).toThrow("'scal' matrix is not positive-definite");
  });
});

describe("rma.glmm's AICc and its notes on missing estimates (UNRESOLVED-meta-2, -3)", () => {
  it("AICc = AIC + 2q(q + 1) / max(n - q - 1, 1), as metafor, also with as many parameters as studies (experiments/w147/w3/18-glmm-irln.R, D)", () => {
    // R: k 3, p 2 (n - q - 1 = 0): AIC 19.33255798, AICc 31.33255798 (rStats.js gave 27.33)
    const s = rmaGlmm({ measure: "IRLN", xi: [10, 20, 30], ti: [100, 100, 100], mods: [1, 2, 4], method: "EE" })["fit.stats"];
    expect(s.AIC).toBeCloseTo(19.33255798, 7);
    expect(s.AICc).toBeCloseTo(31.33255798, 7);
    // rma.mv: 3 studies, a moderator, ~ 1 | study (q 3): R's AICc 26.98832894 (ML), 30.19881974 (REML, n = k - p = 1)
    const m = rmaMv([0.1, 0.5, 0.3], [0.01, 0.02, 0.015], { mods: [1, 2, 4], random: "~ 1 | study", data: { study: [1, 2, 3] }, method: "ML" } as never)["fit.stats"] as unknown as Record<string, { AICc: number }>;
    expect(m.ML!.AICc).toBeCloseTo(26.98832894, 6);
    const r = rmaMv([0.1, 0.5, 0.3], [0.01, 0.02, 0.015], { mods: [1, 2, 4], random: "~ 1 | study", data: { study: [1, 2, 3] } } as never)["fit.stats"] as unknown as Record<string, { AICc: number }>;
    expect(r.REML!.AICc).toBeCloseTo(30.19881974, 6);
  });
  it("notes \"Some yi/vi values are NA.\" after a recoded infinite estimate or a table drop00 leaves out, with metafor's count", () => {
    const irln = rmaGlmm({ measure: "IRLN", xi: [10, 20, 0, 5], ti: [100, 100, 100, 100], method: "EE", add: 0, to: "all" });
    expect(irln.warnings).toEqual(["Some 'yi' and/or 'vi' values equal to +-Inf. Recoded to NAs.", "Some yi/vi values are NA."]);
    const or = rmaGlmm({ measure: "OR", ai: [10, 0, 5, 8, 0], bi: [90, 100, 95, 92, 50], ci: [12, 0, 7, 9, 0], di: [88, 100, 93, 91, 50], method: "EE" });
    expect(or.warnings).toEqual(["2 studies with NAs omitted from model fitting.", "Some yi/vi values are NA."]);
    // no missing estimate: no note
    expect(rmaGlmm({ measure: "IRLN", xi: [10, 20, 0], ti: [100, 100, 100], method: "EE" }).warnings).toEqual([]);
  });
});

describe("rma.mv: a correlation that ends on a bound is fitted again from the other side (UNRESOLVED-metamv-7)", () => {
  it("GEN on equal estimates: rho +1 with R's log-likelihood, not the lower maximum at -1 (fuzz1351-tests-metamv case 91)", () => {
    const vi = [0.049, 0.0587, 0.0764, 0.0218, 0.04, 0.0615, 0.0859, 0.0165, 0.0133, 0.0619, 0.0146, 0.0394];
    const data = {
      study: ["1", "2", "2", "2", "2", "3", "3", "4", "4", "4", "5", "5"],
      xg: [-0.58, -0.81, -0.01, -0.82, 0.95, 0.64, 0.71, -0.19, 0.38, 1.3, -0.76, 1.02],
      xm: [-0.64, -0.09, -0.8, -0.03, 2.59, -0.88, 0.22, 1.56, -1.08, -1.09, -0.25, -0.12],
    };
    const f = rmaMv(vi.map(() => 0.574), vi, { struct: "GEN", tau2: 2, random: "~ xg | study", mods: "~ xm", data } as never);
    expect(f.rho![0]).toBeCloseTo(1, 12);
    // R: -4.333945421371995 (rStats.js before: rho -1, -4.3424)
    expect(f["fit.stats"].REML.ll).toBeCloseTo(-4.333945421371995, 9);
  });
});

describe("powerRocTest of binormal parameters with some of the four FPR limits (UNRESOLVED-Croc-2, D1522)", () => {
  it("is an error, as pROC's help requires all four for partial areas", () => {
    const p = { A1: 1.5, B1: 0.5, A2: 0, B2: 0.5, rn: 0.3, ra: 0, delta: 1.5 };
    expect(() => powerRocTest({ ...p, FPR21: 0, FPR22: 0.2 }, { ncases: 30 })).toThrow("FPR11, FPR12, FPR21 and FPR22 must all be given for partial areas (or none of them)");
    expect(() => powerRocTest({ ...p, FPR11: 0, FPR12: 0.2, FPR21: 0 }, { ncases: 30 })).toThrow("must all be given");
    // all four, or none: as before
    expect(powerRocTest({ ...p, FPR11: 0, FPR12: 0.2, FPR21: 0, FPR22: 0.2 }, { ncases: 30 }).power).toBeGreaterThan(0);
    expect(powerRocTest(p, { ncases: 30 }).power).toBeGreaterThan(0);
  });
});

describe("density with a bandwidth near 1e-306 or 1e300 (UNRESOLVED-roc-2, D1524)", () => {
  it("is the density of the data times 2^k brought back: finite and independent of the units", () => {
    const x = [0, 0, -1.9073486328125e-306, 1.9073486328125e-306, 0, 3.8146972656250001e-306];
    const d = density(x, { kernel: "epanechnikov", adjust: 2 });
    const k = 2 ** 1017;
    const e = density(x.map((v) => v * k), { kernel: "epanechnikov", adjust: 2 });
    expect(d.y.every(Number.isFinite)).toBe(true); // (NaN before: the kernel's 1 / bw overflowed the sums)
    expect(d.bw * k).toBe(e.bw);
    d.y.forEach((v, i) => expect(v / k).toBeCloseTo(e.y[i]!, 12));
    d.x.forEach((v, i) => expect(v * k).toBe(e.x[i]));
  });
});

// (Venkatraman's exact ties, UNRESOLVED-roc-5 / D1523: fuzz1351-tests-roc case 185 agrees with R only with the ties
// counted, and test/rocTest.test.ts's case 16 is the known difference the other way)

describe("timeROC: the bottom cut of an empty group is NaN (UNRESOLVED-Ctd-2, narrowed)", () => {
  it("no case of cause 2 by the time: TP NaN at every cut, as R's NA (fuzz1351-tests-Ctdroc case 34)", () => {
    const f = timeROC([18.435, 1.189, 6.633, 6.491, 9.97], [2, 1, 1, 1, 0], [NaN, 1e8, 1e8, 1e8, 1e8], { times: [6.63], cause: 2 } as never) as unknown as { tp: number[][] };
    // R: TP NA, NA (rStats.js gave NaN, 1)
    expect(f.tp.flat().filter((v) => !Number.isNaN(v))).toEqual([]);
  });
});

describe("metareg of effects far larger than their standard errors (UNRESOLVED-Cmeta-1, D1528)", () => {
  // fuzz1351-tests-Cmeta case 95: ten equal effects 3.09e293 with standard errors near 1e-7
  const se = [3.2043457031250002e-7, 2.5653839111328127e-7, 1.2493133544921876e-7, 3.62396240234375e-7, 3.2711029052734378e-7, 2.3269653320312499e-7, 3.7288665771484376e-7, 1.5640258789062501e-7, 4.0912628173828124e-7, 3.5381317138671875e-7];
  const x = [-0.81, -0.88, -0.07, 1.75, -0.75, -0.58, -1.09, -0.85, 0.64, 1.09];
  it("fits equal effects near 1e293 (one scale for both made the variances underflow): R's intercept and standard errors", () => {
    const r = metareg(metagen(se.map(() => 3.0899047851562502e293), se), x.map((v) => [v]));
    expect(r.beta.rows.map((b) => b[0])).toEqual([3.0899047851562502e293, 0]);
    expect(r.QM).toBe(0);
    // R: se 8.1276659666317953e-08, 1.092102644884317e-07; se.tau2 2.3523048629826667e-14
    expect(Math.abs((r.se as number[])[0]! / 8.1276659666317953e-8 - 1)).toBeLessThan(1e-14);
    expect(Math.abs((r.se as number[])[1]! / 1.092102644884317e-7 - 1)).toBeLessThan(1e-14);
    expect(Math.abs(r["se.tau2"] / 2.3523048629826667e-14 - 1)).toBeLessThan(1e-13);
    // the same fit as on the effects 1 (the intercept apart)
    const one = metareg(metagen(se.map(() => 1), se), x.map((v) => [v]));
    expect(r.se).toEqual(one.se);
    expect(r.tau2).toBe(one.tau2);
  });
  it("stops with a plain message where the effects differ by more than 2^1000 times their standard errors", () => {
    // case 106: R "singular matrix 'a' in solve"
    expect(() => metareg(metagen([1.2397766113281252e293, 6.4659118652343764e293], [3.4904479980468749e-7, 3.6144256591796875e-7]), [[1.07], [-0.5]])).toThrow(/too far apart in scale/);
  });
});

describe("mjca's colcor under the adjusted lambda on small data (UNRESOLVED-mv-3)", () => {
  const fit = (cols: Record<string, string[]>, o: Parameters<typeof mjca>[1]) => {
    const names = Object.keys(cols);
    return mjca({ rows: null, cols: names, values: cols[names[0]!]!.map((_, i) => names.map((k) => cols[k]![i]!)) }, o);
  };
  it("takes an active category's adjusted inertia from its cross-tables: R's colcor (case 519), never above 1", () => {
    // the indicator has 3 dimensions of the J - Q = 4 here (one of singular value 0)
    const f = fit({ v1: ["a1", "a1", "a1", "a1", "a2"], v2: ["b2", "b2", "b2", "b1", "b1"], v3: ["c2", "c1", "c2", "c1", "c3"] }, {});
    const cor = f.colcor.values as number[][];
    const r = [[0.90818654748024241, 0.0027059837017748885], [0.90818654748023586, 0.0027059837017749662], [0.99717665654614374, 0.0068336998148627696],
      [0.99717665654615062, 0.0068336998148629006], [0.1875689753481003, 0.21544064598345847], [0.85168978908751103, 0.039247221752299298], [0.90818654748023586, 0.0027059837017749649]];
    cor.forEach((row, i) => row.forEach((v, k) => expect(Math.abs(v - r[i]![k]!)).toBeLessThan(1e-12)));
  });
  it("gives the supplementary categories the same coordinates whatever the variables' order (D1529)", () => {
    const d = { v1: ["a2", "a2", "a1", "a1", "a1", "a1", "a2", "a3"], v2: ["b2", "b3", "b1", "b1", "b2", "b3", "b1", "b2"], v3: ["c2", "c2", "c1", "c2", "c3", "c3", "c1", "c1"] };
    const mid = fit(d, { lambda: "adjusted", supcol: 2 }).colcoord.values as number[][];
    const last = fit({ v1: d.v1, v3: d.v3, v2: d.v2 }, { lambda: "adjusted", supcol: 3 }).colcoord.values as number[][];
    // R with v2 last: v2:b1 (-0.2113249, 0.1195732), b2 (-0.1220085, 0.5773503), b3 (0.5, -1.0453851) up to the signs
    [3, 4, 5].forEach((i, m) => mid[i]!.forEach((v, k) => expect(Math.abs(v - last[6 + m]![k]!)).toBeLessThan(1e-12)));
    expect(Math.abs(Math.abs(mid[3]![1]!) - 0.1195732)).toBeLessThan(1e-7);
  });
});

describe("SeSpPPVNPV's warnings with iid at a time before every observed time (UNRESOLVED-Ctd-2)", () => {
  // experiments/w147/w3/31-timeroc-small.R: a censoring at 1.5, a cause-2 event at 1.8, cause-1 events from 2.5
  const T = [1.5, 1.8, 2.5, 3, 4, 5, 6, 7], d = [0, 2, 1, 0, 1, 1, 0, 1], mk = [0.3, 0.9, 0.1, 0.7, 0.5, 0.8, 0.2, 0.6];
  const warns = (times: number[], delta = d): number => seSpPPVNPV(0.4, T, delta, mk, { times, iid: true }).warnings.length;
  it("warns as R where a time precedes every observed time, not at every time without a case", () => {
    expect(warns([1, 4])).toBe(2);
    expect(warns([1.6, 4])).toBe(0); // after a censoring, no case yet (R: none)
    expect(warns([2, 4])).toBe(0); // after the cause-2 event, no case yet (R: none)
    expect(warns([1.5, 4], [1, 0, 1, 0, 1, 1, 0, 1])).toBe(0); // at the first observed time (R: none)
    expect(warns([4])).toBe(2); // a single time (R adds 0)
  });
});

describe("isoMDS is optim's BFGS with reltol = tol and abstol 0.01 (UNRESOLVED-mv-1, D0709)", () => {
  // fuzz1351-multivariate-mds case 146 (rows on an offset near 95.367, one missing coordinate), tol 1e-4
  const x = [[95.367441016197205, 95.367443176269532, 95.36743863964081], [95.367441016197205, 95.36744456005097, 95.367440576553349],
    [95.367441016197205, 95.367445730209354, 95.367444793701168], [95.367441016197205, 95.367444926261896, 95.367435238838198],
    [95.367441016197205, 95.36743709278106, 95.367436392784114], [95.367441016197205, 95.36744232082367, 95.36744396209717],
    [NaN, 95.367443151473992, 95.36744126605987], [95.367441016197205, 95.367440702438358, 95.36744204330445],
    [95.367441016197205, 95.367441199302675, 95.367447246551507], [95.367441016197205, 95.367442156791682, 95.367441644668574],
    [95.367441016197205, 95.367441757202144, 95.367440022468571], [95.367441016197205, 95.367443045616156, 95.367442962646479]];
  it("goes on where R goes on: R's stress and printed trace (it stopped at 3.2603 after 11 iterations)", () => {
    const f = isoMDS(dist(x), { k: 2, tol: 1e-4 });
    expect(Math.abs(f.stress / 3.2154594454090275 - 1)).toBeLessThan(1e-12);
    // R: iter 5 3.319109, 10 3.283128, 15 3.250902, 20 3.237529, 20 3.237207, final 3.215459 converged
    expect(f.trace.map((t) => [t.iteration, Number(t.stress.toFixed(6))])).toEqual([[0, 4.521179], [5, 3.319109], [10, 3.283128], [15, 3.250902], [20, 3.237529], [20, 3.237207], [24, 3.215459]]);
    expect(f.trace.at(-1)!.converged).toBe(true);
  });
  it("stops where the stress falls below 0.01 per cent, as R (abstol; it went on to 0 before)", () => {
    // fuzz1351-multivariate-mds case 109 (a constant column, an outlier): R 0.0019401678635110552 after one step
    const v = [7.578, 6.617, 8.127, 7.578, 10.971, 13.303, 7.578, 9.479, 14.414, 7.578, 9.79, 8.466, 7.578, 6.247, 12.571, 7.578, 7.492, 7.821,
      107.578, 387.12492, 409.02067, 7.578, 7.05, 4.404, 7.578, 9.274, 7.842, 7.578, 6.308, 11.773, 7.578, 4.964, 7.991, 7.578, 12.533, 7.714];
    const f = isoMDS(dist(Array.from({ length: 12 }, (_, i) => v.slice(3 * i, 3 * i + 3))), { k: 2, tol: 1e-4 });
    expect(Math.abs(f.stress / 0.0019401678635110552 - 1)).toBeLessThan(1e-9);
    expect(f.trace.at(-1)).toMatchObject({ iteration: 1, converged: true });
  });
});

describe("rlm with a column near 1e300 and a case weight of 1e8 (UNRESOLVED-reg-1, D1261)", () => {
  // fuzz1351-regression-robust case 203: the stopping criterion overflowed to NaN, so the fit went on and stopped
  // with "'x' is singular"; the same rows times 2^-1005 converge after 3 iterations
  const d = {
    y: [4.27e300, 9.089e300, 3.8604822e302, 6.167e300, 8.217e300],
    x1: [5.32e300, 1.3695e301, 5.99e300, 8.484e300, 1.394e301],
    x2: [-0.985, -0.758, -1.091, -1.07, -0.443],
    w: [4, 2, 5, 1e8, 3],
  };
  const o = { method: "M", scaleEst: "proposal 2", wtMethod: "case", k: 0.5, k2: 2, acc: 1e-8, weights: "w" } as const;
  it("converges, at the fit of the rows times 2^-1005 scaled back", () => {
    const big = rlm("y ~ x1 + x2", d, o);
    const k = 2 ** -1005;
    const small = rlm("y ~ x1 + x2", { ...d, y: d.y.map((v) => v * k), x1: d.x1.map((v) => v * k) }, o);
    expect(big.converged).toBe(true);
    expect(big.iterations).toBe(small.iterations);
    const [b0, b1, b2] = Object.values(big.coefficients), [s0, s1, s2] = Object.values(small.coefficients);
    expect(b0).toBe(s0! / k);
    expect(b1).toBe(s1);
    expect(b2).toBe(s2! / k);
  });
});
