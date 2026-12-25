// Faults found in the random comparison with R of 2026-12-25, second part (1.49.3; experiments/fuzz-nucbox-2026-12-25.ja.md).
// The expected values are those of R 4.6.2 (MASS, geepack, survival, stats) unless noted.
import { describe, expect, it } from "vitest";
import { arima } from "../src/timeseries/arima.js";
import { emmeans, emtrends } from "../src/models/emmeans.js";
import { lm } from "../src/models/lm.js";
import { regtest, rma } from "../src/models/metaAnalysis.js";
import { pageTest } from "../src/htest/rankTests.js";
import { coxph } from "../src/models/coxph.js";
import { coxphResiduals } from "../src/models/coxphResiduals.js";
import { coxZph } from "../src/models/coxZph.js";
import { geeglm } from "../src/models/gee.js";
import { loess } from "../src/smoothing/loess.js";
import { nls } from "../src/models/nls.js";
import { rlm } from "../src/models/rlm.js";
import { survreg } from "../src/models/survreg.js";
import { tobit } from "../src/models/tobit.js";

const near = (got: Iterable<number>, want: readonly number[], digits: number): void => {
  const g = [...got];
  expect(g).toHaveLength(want.length);
  want.forEach((v, i) => expect(g[i]).toBeCloseTo(v, digits));
};

describe("rlm with a group of one row", () => {
  it("iterates to the solution (it stopped at the first step)", () => {
    const d = {
      g: ["placebo", ...new Array<string>(11).fill("drug")],
      y: [1.9, 1.8, 0.7, 1.9, 1.7, 1.6, 1.5, 1.3, 2.3, 1.9, 2, 2.5],
    };
    const f = rlm("y ~ g", d, { psi: "bisquare" });
    near(Object.values(f.coefficients), [1.810453933, 0.089546067], 6);
  });
});

describe("rlm where the residual of a group of one row is all rounding", () => {
  it("converges, without the warning of 1000 steps at the solution", () => {
    const d = {
      x1: [3.48, 7.06, 5.31, 4.38, 4.93, 5.33, 4.63, 4.43, 4.72, 4.34, 4.19, 6.61],
      g: ["mid", "low", ...new Array<string>(10).fill("control")],
      y: [0.73, 0.67, 0.93, 0.6, 1.06, 0.54, 0.81, 0.56, 1.05, 0.88, 0.83, 0.47],
    };
    expect(rlm("y ~ x1 + g", d).warnings).toEqual([]);
    const e = {
      x1: [100118, 100127, 100136, 100119, 100132, 100101, 100108, 100111, 100112, 100148, 100111, 100142, 100142, 100135, 100121, 100103],
      g: [..."BCCCCCCCAAAAAAAA"],
      y: [0.82, 0.61, 0.59, 0.56, 0.39, 0.77, 1.1, 0.72, 0.74, 0.63, 0.6, 0.44, 0.36, 0.28, 0.88, 0.7],
    };
    expect(rlm("y ~ x1 + g", e).warnings).toEqual([]);
  });
});

describe("geeglm with an outlying covariate value", () => {
  it("fits where a fitted probability is almost 0", () => {
    const d = {
      x: [-1, -2, -1.5, -3, -2.5, -0.5, -1000, -1.2, -2.8, -2, -2.2, -1.8],
      y: [1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1],
      id: [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4],
    };
    const f = geeglm("y ~ x", d, { id: "id", family: "binomial", corstr: "exchangeable", epsilon: 1e-10, maxit: 200 });
    near(Object.values(f.coefficients), [9.1879054, 4.4645416], 4);
  });
});

describe("coxph with a group of one subject who dies first", () => {
  // (the coefficient of the third group goes to infinity with that of the second, and is reported as NaN)
  const time = [0.393, 8.86, 18, 13, 4, 1.06, 17, 7.04, 9.8, 0.631, 1.24, 2.1, 2.87, 2.3, 2.7, 7.89, 0.62, 4.8, 16, 4.2, 5.6, 6.79, 7.6, 17, 7.7, 5.7, 10, 6.67, 3.61, 16];
  const status = [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1];
  const g = ["2", ...new Array<string>(17).fill("9"), ...new Array<string>(12).fill("91")];
  const f = coxph("Surv(time, status) ~ g", { time, status, g });
  it("has the martingale residuals of the last coefficients (that subject's was 1)", () => {
    expect(Object.values(f.coefficients)[1]).toBeNaN();
    near(coxphResiduals(f, { type: "martingale" }).flat().slice(0, 8), [0, -0.7564340249, -2.5698460774, -0.2219198555, 0.6495652479, 0.8865805782, -1.3116465682, 0.4290307538], 8);
  });
  it("coxZph is that of the others", () => {
    const rest = coxph("Surv(time, status) ~ g", { time: time.slice(1), status: status.slice(1), g: g.slice(1) });
    const chisq = coxZph(f, { transform: "identity" }).chisq;
    expect(chisq[0]).toBeCloseTo(4.279400717, 8); // (R's)
    near(chisq, [...coxZph(rest, { transform: "identity" }).chisq], 8);
  });
});

describe("survreg where the likelihood has no maximum", () => {
  // (found by comparing with 1.49.2 on random data: the search for a higher likelihood reported these as converged)
  it("keeps the warning where three uncensored rows are fitted exactly; a group that is all censored ends as in R, without one", () => {
    const f = tobit("y ~ x + g", { y: [0, 0, 0, 0, 0, 6.6, 0, 0, 2.22, 2.22], x: [-1.44, -0.56, -0.5, 0.48, -0.35, 6.16, 0.04, -1.24, 1.52, 1.29], g: [..."cbbabbaaaa"] }, { dist: "logistic" });
    expect(f.warnings.join()).toMatch(/did not converge/);
    const e = {
      x1: [0.12, -1.58, -0.72, -0.96, 0.13, -0.34, -1.76, -0.1, 0.74, 0.36, -0.11, 0, 0.47, -1.95, -0.27],
      x2: [21.8, 18.1, 32.7, 23.1, 19.9, 19.9, 22, 25.5, 24.6, 32, 25.8, 25.4, 18.1, 22.6, 23.7],
      g: ["B", "B", "B", "B", "C", "C", "C", "D", "D", "D", "D", "D", "D", "A", "A"],
      time: [5.58, 7.21, 8.42, 0.462, 4.07, 6.47, 6.95, 5.5, 5.73, 5.82, 7.76, 7.36, 7.78, 10.1, 7.19],
      status: [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0],
    };
    // (R 4.6.2: no warning either; its log-likelihood is the same to 3e-9 and x1, x2 and the scale to 9 digits, while the
    // intercept and the groups, on their way to infinity, stop elsewhere; experiments/fix1493-survreg-censored-group.R)
    const s = survreg("Surv(time, status) ~ x1 + x2 + g", e);
    expect(s.warnings).toEqual([]);
    expect(s.loglik[1]).toBeCloseTo(-27.4642277187, 7);
    expect(s.coefficients[1]).toBeCloseTo(-0.07106588044, 8);
    expect(s.scale[0]).toBeCloseTo(0.344246545, 8);
  });
});

describe("survreg", () => {
  it("goes on to the maximum where the iterations stop short of it", () => {
    const f = survreg("Surv(time, status) ~ x1 + g + g:x1", {
      x1: [107, 167, 134, 307, 204, 288, 255, 332, 350, 304, 309, 298, 119, 372, 265],
      g: ["C", "B", "B", "D", "A", "B", "C", "D", "A", "B", "C", "D", "C", "D", "B"],
      time: [3.23, 1.47, 0.908, 7.78, 10, 5.9, 6.43, 14.1, 11.8, 10.2, 12.8, 8.51, 3.88, 25.1, 9.64],
      status: [0, 0, 0, 0, 0, 1, 1, 1, null, 1, 1, 1, 1, 1, 1],
    });
    expect(f.loglik[1]).toBeCloseTo(-15.150651474, 6);
    // (the one usable row of group A is censored: its coefficient goes to infinity, the others are found)
    expect(f.warnings.join()).toMatch(/did not converge/);
  });

  it("says that it converged where the maximum exists", () => {
    const y = [3775.24, 20097.46, 0, 10419.8, 0, 0, 0, 5536.77, 47499.68, 21130.95, 24497.98];
    const f = tobit("y ~ x + g", { y, x: [-0.16, 0.41, -1.46, 1.18, -0.61, -8.94, -1.55, 1.74, 4.22, 0.85, -0.02], g: [..."aaaaaaabccc"] }, { dist: "logistic" });
    expect(f.loglik[1]).toBeCloseTo(-70.85502243, 6); // 1.49.2: -77.27 with the warning
    expect(f.warnings).toEqual([]);
  });
});

describe("nls with an outlier", () => {
  it("converges (it ended in 'number of iterations exceeded')", () => {
    const f = nls("y ~ a / (1 + exp((b - x) / c))", { x: [6.7, 2, 6.6, 10, 6.3, 8, 2.4, 9.8], y: [28, 0.8, 6.5, 8.7, 5, 7, 1.7, 8.4] }, { start: { a: 8, b: 5, c: 1.2 } });
    near(Object.values(f.coefficients), [10.6042, 3.1665, 0.4631], 3);
  });
});

describe("arima with CSS estimates that are not stationary", () => {
  it("fits by maximum likelihood, at least as high as R and as method ML", () => {
    const y = [6.7, 7.6, 9.9, 11.6, 5.8, 9.2, 6.5, 11.1, 5.3, 6, 8.4, 10.1, 4.7, 4.4, 5.5, 8.2, 8, 5.7, 10.6, 7.3, 8.6, 7, 6.7, 6.9];
    const f = arima(y, { order: [2, 0, 2] });
    expect(f.method).toBe("CSS-ML");
    expect(f.loglik).toBeGreaterThan(-49.607019); // R's
    expect(f.loglik).toBeGreaterThanOrEqual(arima(y, { order: [2, 0, 2], method: "ML" }).loglik - 1e-6);
  });
});

describe("loess", () => {
  it("refuses a parametric or dropSquare that is no predictor", () => {
    const d = { x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], z: [2, 1, 4, 3, 6, 5, 8, 7, 10, 9], y: [1, 3, 2, 5, 4, 6, 8, 7, 9, 10] };
    expect(() => loess("y ~ x + z", d, { parametric: ["nosuch"] as never })).toThrow(RangeError);
    expect(() => loess("y ~ x + z", d, { dropSquare: [2] })).toThrow(/dropSquare/);
    expect(loess("y ~ x + z", d, { parametric: [1], span: 1 }).fitted).toHaveLength(10);
  });
});

describe("an array in the place of the options (claude-code-work #27)", () => {
  const yi = [0.1, 0.3, -0.2, 0.5, 0.4, 0.2], vi = [0.02, 0.05, 0.03, 0.08, 0.04, 0.06];
  it("is an error", () => {
    expect(() => regtest(rma(yi, vi), [1, 2, 3])).toThrow(/unknown option '0'/);
    expect(() => rma({ yi, vi } as never, [1, 2, 3])).toThrow(/unknown option '0'/);
    expect(() => pageTest([[1, 2, 3], [2, 1, 3], [1, 3, 2]], [1, 2, 3] as never)).toThrow(/unknown option '0'/);
    expect(regtest(yi, vi).pval).toBeCloseTo(regtest(rma(yi, vi)).pval, 12);
  });
});

describe("emtrends after emmeans on the same fit (claude-code-work #28)", () => {
  it("has its own name in model.fn, and the same result", () => {
    const d = { y: [1, 3, 2, 5, 4, 6, 7, 9], x: [1, 2, 3, 4, 1, 2, 3, 4], g: ["a", "a", "a", "a", "b", "b", "b", "b"] };
    const f1 = lm("y ~ x * g", d), f2 = lm("y ~ x * g", d);
    emmeans(f2, "g");
    const a = emtrends(f1, "g", { var: "x" }), b = emtrends(f2, "g", { var: "x" });
    expect(b.model.fn).toBe("emtrends");
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });
});

// The independent review of the changes (2026-12-25, experiments/fuzz-nucbox-2026-12-25.ja.md, last section)
describe("1.49.3: after the review", () => {
  it("survreg: the search ends at the same maximum when every row is repeated", () => {
    const d = { time: [1, 24, 20, 8, 12], status: [0, 1, 1, 1, 0], g: [1, 0, 0, 1, 0] };
    for (const m of [1, 20, 100, 300]) {
      const rep = (v: number[]) => Array.from({ length: 5 * m }, (_, i) => v[i % 5]!);
      const f = survreg("Surv(time, status) ~ g", { time: rep(d.time), status: rep(d.status), g: rep(d.g) });
      expect(f.warnings).toEqual([]);
      expect(f.loglik[1]! / m).toBeCloseTo(-4.551102236, 7);
      expect(f.coefficients[1]).toBeCloseTo(-1.061803912, 6);
    }
  });

  it("survreg: a group whose rows are all censored still ends as in 1.49.2, from the null fit (R stops at -11.97 with a warning)", () => {
    const d = {
      time: [17.8, 20.3, 21, 23.5, 15, 29, 18, 2.1, 9.4, 8, 12.6, 19.7, 7, 7, 30, 8.5, 6.8, 6.6],
      status: [0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      x: [1.1, 1.1, 2.7, 0.3, 0.7, -1.5, 1, 10, 0.6, 0.9, 1.2, -0.3, -0.6, -0.1, 0, -1.7, 80, 0.2],
      g: ["0", "1", "2", "0", "1", "s", "0", "1", "2", "0", "s", "s", "0", "1", "s", "0", "s", "2"],
    };
    const f = survreg("Surv(time, status) ~ x + g", d);
    expect(f.warnings).toEqual([]);
    expect(f.iter).toBe(21);
    expect(f.loglik[1]).toBeCloseTo(-10.803989262, 7);
  });

  it("rlm: with a loose acc one row of a huge weight does not end the iteration early", () => {
    const x = [2.4, -3, 3.4, -4.5, -1.8, 4.7, -2.7, -1.5, 1.4, -3.1, -1.7, -2.7, 3.6, -7.3, 1.2, 1];
    const z = [-1.2, -0.6, 0.2, -1.3, -0.4, -0.7, 1.9, -1.1, -0.5, -0.3, -0.3, 1.5, -1.6, -1.3, 0.1, -0.9];
    const y = [5.2, -4.2, 15.7, -8.3, -1.6, 10.7, -5.5, -1.6, 5.1, -0.4, -1.3, -5.2, 7.2, -13.4, 1.7, 2.9];
    const weights = x.map((_, i) => (i === 0 ? 1e8 : 1));
    const fit = (acc: number) => rlm("y ~ x + z", { x, z, y }, { method: "MM", weights, acc });
    const loose = fit(1e-4), fine = fit(1e-10);
    const moved = Math.max(...loose.residuals.map((r, i) => Math.abs(r - fine.residuals[i]!))) / fine.scale;
    expect(moved).toBeLessThan(2e-3);
  });

  // (R 4.6.2 on 60 such sets: experiments/fix1493-rlm-singular.R; these are its cases 3 and 9)
  it("rlm: goes on where the weights of a small group reach 0 on the way, as R", () => {
    const f = rlm("y ~ x + g", { y: [43.2, 12.6, 25.9, 37.7, 24.8, 48.8, 34.8, 51.3, 32.9, 32, 33.1, 33.6, 35.2, 31.3, 30.7, 6.4, 38.8, 35.2, 30.2, 46.3, 46.5, 35.7, 29.6, -3.1, 42.4, 39.7, 64.5, 48.4, 35.3, 30.8, 39.8, 35.7, 39.7, 38.2, 32.5, 44.6, 39.9, 29.4, 35.6, 46.6, 25.5, 34.2, 46, 42.1, 31.6, 30.1, 6.2, 36.6, 30.7, 38.5], x: [59.2, 70.6, 41.2, 50.3, 28, 70.4, 43.1, 75.3, 40.4, 49.6, 42.7, 40.9, 55.5, 45.1, 38.1, 48.6, 52.9, 40.2, 42.2, 73.2, 55.3, 51, 47.3, 33.2, 58.9, 56.4, 43.8, 66.3, 48.8, 43.1, 51.6, 51.6, 62.4, 54.8, 43.7, 64.8, 63.1, 43.1, 36.1, 68.5, 37.4, 46.2, 68.5, 60.2, 45.8, 44.5, 54.5, 52.4, 50.8, 61.8], g: [..."ddcabcabcabcabcabcabcabcabcabcabcabcabcabcabcabcab"] }, { psi: "bisquare" });
    expect(f.converged).toBe(true);
    expect(f.warnings).toEqual([]);
    [7.8718251748, 0.5497524149, -0.3721570394, 1.5933188706, 2.7828318633].forEach((v, i) => expect(Object.values(f.coefficients)[i]).toBeCloseTo(v, 7));
    expect(f.scale).toBeCloseTo(3.25727018, 7);
  });

  it("rlm: a coefficient whose rows all end with weight 0 is an error that names it (NA in R)", () => {
    expect(() => rlm("y ~ x + g", { y: [57.1, 5.9, 37.8, 39.4, 34.4, 43.8, 44.7, 38.5, 46.3, 33.2, 34.6, 35, 41.8, 71.2, 3.6, 32, 49.4, 63, 42.3, 32.2], x: [39.8, 46.5, 49.2, 56.2, 50.9, 57.4, 67, 64.2, 67.5, 46.9, 47.9, 39.4, 56.5, 55.7, 42, 59.7, 62.6, 43.3, 62.7, 38], g: [..."ddcabcabcabcabcabcab"] }, { psi: "bisquare" }))
      .toThrow("the coefficient 'gd' cannot be estimated: the robust weights of all the rows that determine it are 0");
  });
});
