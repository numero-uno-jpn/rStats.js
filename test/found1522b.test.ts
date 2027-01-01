import { describe, expect, it } from "vitest";
import { geeglm, glmNb } from "../src/entries/regression.js";
import { clmm, clmmSummary, glmer, lmer } from "../src/entries/mixed.js";
import { coords, coxph, coxZph, roc } from "../src/entries/tests.js";

// Found by the differential fuzzing for 1.52.2 (nucbox, watch1522j)

describe("glmNb on separated data", () => {
  // glmNb#7000010612: "inner loop 1; cannot correct step size" in this order of the rows, a fit in another
  const d = {
    x1: [327, 207, 270, 229, 180, 278, 388, 323, 172, 298, 10248, 263, 122, 208, 312],
    g: ["mid", "low", "low", "low", "low", "low", "control", "control", "high", "high", "high", "high", "high", "high", "high"],
    y: [0, 3, 1, 0, 2, 2, 0, 0, 2, 0, 0, 3, 9, 2, 1],
  };
  it("returns the Poisson limit in either order of the rows", () => {
    const back = { x1: [...d.x1].reverse(), g: [...d.g].reverse(), y: [...d.y].reverse() };
    for (const data of [d, back]) {
      const fit = glmNb("y ~ log(x1) + g", data);
      expect(fit.theta).toBe(Infinity);
      expect(Math.abs(fit.deviance - 9.1132876)).toBeLessThan(0.01);
      expect(fit.warnings.some((w) => w.includes("separated"))).toBe(true);
    }
  });
});

describe("coords: the weights of the best threshold are decimals", () => {
  // examples#7000463374: with the weights (1, 0.4), r = 1.5, two thresholds have the distance 0.3625 (pROC: both)
  const y = [1, 1, 0, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 0];
  const a = [0.29, -0.39, 0.41, 0.76, 0.09, -0.27, 1.51, -1.59, -1.43, -0.11, 2.13, 0.76, 1.08, 1.79, 2.67, -1.43, 2.55, -1.06, 0.09, -1.43, -0.36, 0.46, -0.75, 1.27, 1.38, 2.13, 0.22, -0.2, -1.28, -0.36, -0.48, 2.34, 0.63, 0.41, -0.39, 1, 0.22, 1.08, 2.8, -1.43];
  it("keeps every tied threshold", () => {
    const best = coords(roc(y, a), "best", { bestMethod: "closest.topleft", bestWeights: [1, 0.4] });
    expect(best.threshold.map((t) => +t.toFixed(3))).toEqual([0.35, -0.315]);
  });
});

describe("glmer on separated data: the lowest point reached", () => {
  // glmer#7000005337: theta was -2.3e-8 (0 in 1.52.1)
  const d = {
    x1: [36.4, 36.5, 36.6, 36.5, 36.4, 37, 37.4, 38.1, 37.5, 37.2, 36.3, 36.5, 36.6, 37.3, 36.4, 36.7, 37.1, 36.7, 37.3, 37.5, 37.7, 37.2, 37.3, 37.2, 37.1, 37.5, 37, 36.5, 36.9, 37.6, 37, 36.8, 36.4, 38, 36.8, 36.6, 36.6, 36.2, 37.9, 37.1],
    g: ["A", "A", "A", "B", "D", "C", "B", "C", "C", "C", "D", "C", "D", "C", "B", "A", "C", "C", "D", "D", "B", "A", "D", "B", "B", "C", "B", "C", "A", "D", "B", "B", "B", "B", "A", "A", "A", "D", "C", "B"],
    id: ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"],
    y: [0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0],
  };
  it("has an element of theta beside the boundary on it", () => {
    const fit = glmer("y ~ x1 + g + x1:g + (1 | id)", d, { family: "binomial", nAGQ: 7 });
    expect(fit.theta).toEqual([0]);
    expect(Math.abs(fit.logLik + 19.4293185)).toBeLessThan(1e-6);
  });
});

describe("coxZph on separated data", () => {
  // R: survival 3.8, experiments/coxzph-separated-1522/r.R. The column whose coefficient runs off is left out, as R's
  // coxph leaves it out with NA; before 1.52.2 an error of singular information
  const close = (got: readonly number[], want: readonly number[]): void => {
    expect(got.length).toBe(want.length);
    got.forEach((v, i) => expect(Math.abs(v - want[i]!)).toBeLessThan(1e-5 * Math.max(1, want[i]!)));
  };
  it("tests the other columns (coxZph#700002210, #600003563)", () => {
    const one = { time: [2.5, 3.81, 1.62, 0.0502, 5.6, 4.25, 2.5, 5.2, 1.05, 20, 0.31, 1.56, 3.19, 6.29, 6.74, 0.55, 17, 11, 3.1, 3.64, 6.47, 7.08, 3.1, 1.15, 3.7, 1.5, 4.6, 7.1, 5.5], status: [1, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1], x2: [1998, 2002, 2007, 2009, 1992, 2008, 2010, 2013, 2008, 1983, 2012, 2005, 2011, 2009, 2003, 2008, 2000, 1998, 2003, 2007, 2002, 2012, 1998, 2010, 2014, 2009, 2002, 2006, 1997], g: ["no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "yes", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no"] };
    const a = coxZph(coxph("Surv(time, status) ~ x2 + g", one), { transform: "rank" });
    expect(a.rowNames).toEqual(["x2", "GLOBAL"]);
    close(a.chisq, [0.1573010876, 0.1573010876]);
    const two = { time: [7.81, 18, 5.67, 5.4, 31.7, 11.7, 3, 6.88, 6.45, 4.98, 2.5, 12, 2.3, 1.55, 6.95, 1.59, 3.4, 5.1, 35, 5.2], status: [0, 1, 0, 0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0], x1: [36.5, 35.7, 36.4, 36.4, 36.4, 37, 36.3, 37.2, 37.7, 37.4, 37.1, 36.2, 36.5, 37.7, 36.8, 37.4, 36.7, 36.8, 35.9, 37.4], g: ["yes", "yes", "yes", "yes", "yes", "no", "no", "no", "no", "no", "unknown", "unknown", "unknown", "unknown", "unknown", "other", "other", "other", "other", "other"] };
    const b = coxZph(coxph("Surv(time, status) ~ x1 + g + x1:g", two, { ties: "breslow" }), { transform: "log" });
    close(b.chisq, [3.6604930188, 9.2468556159, 9.1729359162, 11.4844641662]);
    expect(b.df).toEqual([1, 3, 2, 6]);
  });
  it("coxph: a column that is a multiple of one left out is NaN too (coxZph#400084971)", () => {
    const d = { time: [0.2, 4.79, 20, 4.1, 4.82, 7.8, 7.1, 3.8, 9.41, 51.9, 1.5, 30.5, 8.3, 1.8, 3, 12, 22.1, 2.1, 1.48, 27.7, 18, 22, 14, 8.8, 8.2, 11, 8.73, 0.502, 13, 0.12, 9, 29, 6.04, 2.7, 5.4, 3, 4.56, 5.1, 10, 11.1, 7.5, 13, 4, 2.9, 4.44, 10.2, 3, 1.68, 12, 2.1, 11, 19, 28, 2.97, 4.3], status: [1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1], x1: [2004, 2000, 2017, 2001, 2006, 2003, 2005, 1996, 2003, 2016, 2000, 2009, 2009, 2005, 2005, 2001, 2006, 1998, 2002, 2002, 2001, 2004, 2007, 2010, 1998, 2009, 1999, 2001, 2009, 2003, 2005, 2003, 2000, 1996, 2000, 2003, 2002, 2005, 2015, 2015, 2016, 2014, 2001, 2016, 2002, 2004, 2003, 1995, 2009, 2004, 2007, 2017, 2021, 2005, 2000], g: ["C", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "D", "D", "D", "D", "D", "D", "D", "D", "D", "D", "D", "D", "D", "D", "D", "D", "D", "D", "D", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A"] };
    const fit = coxph("Surv(time, status) ~ x1 + g + x1:g", d);
    expect(fit.coefficients.map(Number.isNaN)).toEqual([false, false, true, false, false, true, false]);
    close(coxZph(fit).chisq, [0.231234555, 2.2551809358, 2.2661106907, 9.6375283388]);
  });
});

describe("lmer with one far value of a covariate that has a random slope", () => {
  it("has the same fit from every origin (lmer#7000185808)", () => {
    const d = { x1: [0.1, 9999.3, -0.4, -0.5, -0.1, -0.7, 0.5, -0.2, -0.6, -0.3, -0.1, -0.8, -1, 0.7, 0.4, 0.5, -0.5, 0.2, -0.9, -1, -0.9, -0.2, 1, 0.4, 0, 0.3, -0.9, 0.5, 0.5, 0.3, 0.8, -0.2, -0.1, -1.2, 0.5], x2: [46.4, 40.6, 50.1, 59.2, 68, 40.6, 58.2, 48.9, 37, 60.2, 48, 37.8, 44, 33.1, 49.4, 72, 57.8, 45.4, 54.3, 41.3, 42.3, 46.7, 47.3, 52, 55.3, 54.5, 53.1, 43.9, 57.7, 68.1, 62.7, 41.2, 61.5, 37.6, 62.7], y: [89, 121, 125, 141, 108, 160, 112, 135, 138, 148, 99, 112, 153, 102, 92, 87, 139, 119, 143, 140, 159, 88, 72, 320, 109, 84, 134, 81, 89, 104, 46, 111, 98, 117, 61], id: ["s1", "s1", "s1", "s1", "s1", "s2", "s2", "s2", "s2", "s2", "s3", "s3", "s3", "s3", "s3", "s4", "s4", "s4", "s4", "s4", "s5", "s5", "s5", "s5", "s5", "s6", "s6", "s6", "s6", "s6", "s7", "s7", "s7", "s7", "s7"], w: [0.0652, 243, 0.863, 3.1, 0.127, 0.494, 2, 0.0316, 0.173, 1.4, 0.219, 3.43, 1.19, 2.42, 1.26, 33.3, 4.83, 1.77, 2.56, 74, 0.431, 16.9, 2.84, 0.559, 0.797, 0.0938, 0.0826, 11.8, 2.65, 4.96, 11.6, 0.331, 0.75, 0.108, 0.64] };
    const at = (origin: number) => lmer("y ~ x1 + x2 + (x1 | id)", { ...d, x1: d.x1.map((v) => v + origin) }, { weights: "w" });
    // (before 1.52.2: "the minimisation of the criterion over theta did not converge" at the first)
    const [here, there] = [at(0), at(-263)];
    expect(here.logLik).toBeCloseTo(-183.193527, 4);
    expect(here.logLik).toBeCloseTo(there.logLik, 4);
    expect(here.sigma / there.sigma).toBeCloseTo(1, 3);
  });
});

describe("geeglm with one far value of a covariate", () => {
  const tight = { id: "id", corstr: "ar1", epsilon: 1e-10, maxit: 200 } as const;
  it("finds the solution where the steps of Fisher scoring go back and forth (geeglm#2600001728)", () => {
    // experiments/geeglm-newton-1522/check.py: the solution of the equations in 40 digits
    const d = { x: [36.1, 36.9, 37.1, 37.4, 36.5, 37.1, 37.5, 35.7, 36.5, 37.3, 36.6, 37.6, 36.9, 36.6, 37.3, 36.9, 36.5, 36.5, 37, 36.8, 35.4, 36.4, 36.9, 36.7, 36.8, 37.5, 36.7, 37, 36.5, 37.2, 36.8, 37.2, 37, 37.7, 36.5, 36.2, 36.7, 36.8, 37.3, 37, 37.1, 1035.6, 36.5, 37.1, 37.1, 36.7, 35.6, 37.4, 36.5, 36.4, 36.8, 37.6], id: [1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 9, 9, 9, 9, 10, 10, 10, 10, 11, 11, 11, 12, 12, 12, 12, 13], y: [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1] };
    const fit = geeglm("y ~ x", d, { ...tight, family: "binomial" });
    expect(fit.coefficients[0]).toBeCloseTo(-0.34672685, 6);
    expect(fit.coefficients[1]).toBeCloseTo(-0.008992713, 8);
    expect(fit.alpha[0]).toBeCloseTo(-0.150002, 5);
    expect(fit.warnings).toEqual([]);
  });
  it("does not take a point with means of e^200 for the solution", () => {
    const x = [-0.2, 0, -1, 1, -0.4, 2.1, -2.7, -0.8, -0.6, 0.8, -1.6, -0.2, -0.4, -0.3, 699.7, -1.6, -1.8, 1.1, 0.4, -1.7, -0.2, -0.9, 0.6, -0.7];
    const d = { x: x.map((v) => Number((v + 16).toFixed(1))), id: [1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 6], y: [1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0] };
    const fit = geeglm("y ~ x", d, { ...tight, family: "poisson" });
    expect(fit.coefficients[1]).toBeCloseTo(-0.0096354115, 8);
    expect(fit.scale).toBeLessThan(1);
  });
});

describe("glmer on separated data", () => {
  const d = {
    x1: [101, 119, 143, 129, 94, 87, 126, 135, 117, 139, 127, 109, 134, 111, 109, 113, 134, 132, 115, 118, 125, 137, 119, 97, 87, 120, 111, 116, 113, 108, 138, 116, 130, 93, 119, 94, 134, 139, 144, 108],
    x2: [15, 23.6, 27.8, 26.7, 27.6, 23.2, 26.4, 30.8, 26.7, 29.4, 22.8, 28.2, 33.2, 21.1, 24.3, 32.7, 23.5, 17.4, 22.5, 23.8, 27.2, 27.8, 31.2, 21.5, 23.3, 20.6, 26.2, 22, 26, 24.1, 28.7, 24.4, 24.1, 12.5, 20.9, 19.1, 24.8, 20.1, 25.9, 28],
    g: ["drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo"],
    id: ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10"],
    y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0, 1],
  };
  it("reaches the maximum (lme4: -8.959662557, theta 40.604)", () => {
    // it stopped at -8.96919 (experiments/glmer-separated-1522/log.ja.md)
    const fit = glmer("y ~ x1 + x2 + g + (1 | id)", d, { family: "binomial" });
    expect(fit.logLik).toBeGreaterThan(-8.959664);
    expect(fit.theta[0]).toBeCloseTo(40.604, 2);
    expect(fit.warnings.some((w) => /may be separated/.test(w))).toBe(true);
  });
});

describe("clmm with a variance near 0", () => {
  // clmm#9500000313: 0.334 to 0.345 or NaN, by the order of the rows
  const d = {
    x1: [36.1, 36.8, 36.2, 36.7, 36.6, 36.5, 36.7, 35.7, 36.7, 36.3, 37.8, 36.9, 37.1, 36.8, 36.9, 37, 37.2, 37.3, 37.6, 37.1, 37.3, 37.4, 36.2, 37.7, 37.5, 36.7, 37.3, 37.2, 36, 37, 36.3, 35.5, 36.7, 36.1, 37.2, 37, 37.8, 36.9, 37.2, 36.3, 37.1, 36.2, 36.8, 3620.0000000000005, 36.3, 37.3, 36.8, 36.8, 36.3, 37.3, 37.1, 36.5, 37.7, 36.7, 36.3],
    id: ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5"],
    y: ["1", "3", "1", "5", "2", "5", "3", "4", "2", "1", "1", "3", "2", "1", "2", "2", "4", "4", "1", "3", "3", "5", "2", "5", "5", "4", "4", "1", "1", "4", "2", "3", "3", "2", "4", "5", "5", "1", "4", "2", "3", "2", "5", "4", "1", "2", "4", "5", "3", "3", "1", "1", "3", "4", "5"],
  };
  it("has the same standard errors in every order of the rows", () => {
    // a separate computation with derivatives in the variance (experiments/clmm-variance-near-zero-1522/reference.mjs)
    const expected = [0.341006, 0.282211, 0.285423, 0.366036, 0.00041997];
    const n = d.y.length;
    for (const step of [1, 2, 7, 13, 17, 54]) {
      const at = <T>(v: T[]): T[] => v.map((_, i) => v[(i * step) % n]!);
      const s = clmmSummary(clmm("y ~ x1 + (1 | id)", { x1: at(d.x1), id: at(d.id), y: at(d.y) }, { nAGQ: 7 }));
      s.values.forEach((row, i) => expect(Math.abs(row[1]! / expected[i]! - 1), `step ${step}, row ${i}`).toBeLessThan(2e-5));
    }
  });
});

describe("coxZph with a coefficient on its way to infinity", () => {
  // coxZph#9803022892: the fit stops at a coefficient of -13.6, short of the spread of 15 that was asked for before
  it("tests the other column", () => {
    const d = { x1: [10, 5, 10, 8, 3, 4, 7, 6, 4, 7, 8, 6, 7, 8, 4, 10, 7, 8, 5, 4, 6, 7, 9, 2, 2, 4, 5, 5, 7, 6, 6, 6, 3, 6, 8, 6, 5, 7, 5, 6, 5, 4], g: ["B", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A"], time: [2.8, 2.9, 35, 4.8, 4.67, 29, 17, 3, 8.35, 3.84, 19, 11, 9.6, 38, 10.6, 9.87, 9.4, 19, 5, 23.7, 28, 5.2, 13, 2.66, 25.2, 16.2, 22, 9.04, 5.8, 13, 3.6, 3.59, 20.6, 11.4, 10, 2.1, 9.8, 13.1, 9.85, 26, 6, 7.4], status: [0, 1, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1] };
    const fit = coxph("Surv(time, status) ~ x1 + g", d);
    expect(fit.warnings.join()).toContain("may be infinite");
    const z = coxZph(fit);
    expect(z.rowNames).toEqual(["x1", "GLOBAL"]);
    // survival 3.x with g as an offset, and the same test of the fit taken further (experiments/coxzph-separated-1522)
    expect(z.chisq[0]).toBeCloseTo(0.0019983, 7);
    expect(z.df).toEqual([1, 1]);
  });
});

describe("clmm with the cauchit link and adaptive quadrature", () => {
  // clmm#9700000309: log-likelihoods of -120.6 to -127.4 by the order of the rows, on peaks of the quadrature alone
  it("does not end on a peak that the likelihood does not have", () => {
    const x1 = [203, 175, 271, 329, 221, 135, 214, 237, 280, 246, 251, 201, 197, 268, 312, 229, 275, 351, 299, 274, 320, 179, 265, 144, 155, 196, 332, 213, 242, 363, 123, 215, 344, 314, 411, 213, 281, 373, 202, 378, 157, 320, 208, 291, 192, 193, 291, 254, 218, 276, 259, 206, 136, 251, 306, 243, 232, 315, 195, 301, 324, 267, 304, 158, 300, 198, 317, 169, 348, 256, 234, 188, 215, 152, 181, 293, 240, 224, 385, 323, 321, 225, 326, 237, 318, 193, 208, 228, 169, 237, 288, 237, 182, 210, 190];
    const y = [..."41123454342255451235225313435131134245341415241123525143234441114125325235352135425342224151133"];
    const id = x1.map((_, i) => `s${(i % 15) + 1}`);
    const fits = [1, 7].map((step) => {
      const at = <T>(v: T[]): T[] => v.map((_, i) => v[(i * step + step - 1) % v.length]!);
      return clmm("y ~ x1 + (1 | id)", { x1: at(x1), id: at(id), y: at(y) }, { link: "cauchit", nAGQ: 5 });
    });
    for (const fit of fits) {
      expect(fit.warnings.join()).toContain("the adaptive quadrature has no ordinary maximum here");
      expect(fit.logLik).toBeCloseTo(-129.814, 2);
      expect(clmmSummary(fit).values.at(-1)![1]).toBeCloseTo(0.00465, 4);
    }
    expect(fits[1]!.logLik).toBeCloseTo(fits[0]!.logLik, 6);
  }, 60000);
});
