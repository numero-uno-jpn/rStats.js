import { describe, expect, it } from "vitest";
import { glmNb } from "../src/entries/regression.js";
import { glmer } from "../src/entries/mixed.js";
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
