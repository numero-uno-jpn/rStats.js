// The edge cases of 1.42.0 (negative binomial regression; experiments/glmnb142-log.md, section 4): the estimates of
// theta against the roots of their equations in 300 bits, the family's deviance and log density against 2400 bits,
// fits of degenerate and extreme data against R where R fits (test/fixtures/glmnb142edge.json from
// oracle/glmnb142edge.R, x86_64 R, MASS 7.3.66), and exact invariances where R fails.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, glmConfint, glmSummary } from "../src/entries/tests.js";
import { glmNb, glmNbAnova, negativeBinomial, thetaMd, thetaMl, thetaMm } from "../src/entries/regression.js";
import { makeFamily, negativeBinomialLogDensity } from "../src/models/glmFamily.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/glmnb142edge.json", import.meta.url), "utf8")) as Record<string, any>;
const arr = (v: unknown): number[] => (v === undefined || v === null ? [] : Array.isArray(v) ? (v as number[]) : [v as number]);
const rel = (a: number, b: number): number => (a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(b), 1e-300));

/** The estimate the roots of the fixture define: the maximum of the largest gain over the Poisson limit, the limit when S <= 0 and no maximum is above it */
function expectedMl(c: Record<string, any>): { theta: number; info: number } {
  const roots = arr(c.roots), gain = arr(c.gain), info = arr(c.info);
  let best = { theta: Infinity, info: NaN, gain: c.S_sign <= 0 ? 0 : -Infinity };
  roots.forEach((t, k) => {
    if (info[k]! > 0 && gain[k]! > best.gain) best = { theta: t, info: info[k]!, gain: gain[k]! };
  });
  return best;
}

describe("thetaMl, thetaMd and thetaMm against the roots in 300 bits", () => {
  // The relative error allowed in theta. The root is as sensitive as the data: where the score is a small difference
  // of its terms (a target of 1e8 and beyond: S is 1e-7 and less of the sum of its terms) a change of the weights in
  // their last digit moves the root by more than this
  // (errors seen: 2.5e-13 at 1e4, 1.2e-9 at 1e8, 9e-7 at 1e12, 3.6e-3 at 1e15; 1e-15 elsewhere)
  const tolerance: Record<string, number> = { target10000: 1e-11, "target1e+08": 1e-7, "target1e+12": 1e-4, "target1e+15": 0.1 };
  for (const [name, c] of Object.entries(fx.theta as Record<string, Record<string, any>>)) {
    it(name, () => {
      const options = { weights: arr(c.w) };
      const e = expectedMl(c);
      const r = thetaMl(arr(c.y), arr(c.mu), options);
      const tol = tolerance[name] ?? 1e-14;
      if (e.theta === Infinity) {
        expect(r.theta).toBe(Infinity);
        expect(r.se).toBeNaN();
        expect(r.warnings.join()).toMatch(/no overdispersion/);
      } else {
        expect(rel(r.theta, e.theta), `theta ${r.theta}, reference ${e.theta}`).toBeLessThanOrEqual(tol);
        // (the fixture's information is for the weights over their largest)
        expect(rel(r.se * Math.sqrt(c.w_max), 1 / Math.sqrt(e.info)), `se ${r.se}`).toBeLessThanOrEqual(Math.max(tol * 10, 1e-12));
        expect(r.warnings).toEqual([]);
      }
      if (c.dfr === undefined) return;
      const md = thetaMd(arr(c.y), arr(c.mu), c.dfr, options).theta;
      if (arr(c.md).length > 0) expect(rel(md, arr(c.md)[0]!), `md ${md}, reference ${arr(c.md)[0]}`).toBeLessThanOrEqual(1e-13);
      else expect(md).toBe(Infinity);
      const mm = thetaMm(arr(c.y), arr(c.mu), c.dfr, options).theta;
      if (arr(c.mm).length > 0) expect(rel(mm, arr(c.mm)[0]!), `mm ${mm}, reference ${arr(c.mm)[0]}`).toBeLessThanOrEqual(1e-13);
      else expect(mm).toBe(Infinity);
    });
  }
});

describe("the family's unit deviance and log density against 2400 bits", () => {
  type Grid = { y: number[]; mu: number[]; theta: number[]; dev: number[]; logdens: number[] };
  const F = fx.family as Grid & { poisson: { y: number[]; mu: number[]; logdens: number[] } };
  /** The relative error (absolute below 1e-290, where the doubles end) */
  const error = (v: number, e: number): number => (v === e ? 0 : Math.abs(v - e) / Math.max(Math.abs(e), 1e-290));
  const deviance = (g: { y: number[]; mu: number[]; theta: number[]; dev: number[] }, tol: number): void => {
    for (let k = 0; k < g.y.length; k++) {
      const [y, mu, theta, e] = [g.y[k]!, g.mu[k]!, g.theta[k]!, g.dev[k]!];
      const v = makeFamily({ family: "negative.binomial", theta }).devContribution(y, mu, 1);
      if (!(error(v, e) <= tol) || v < 0) throw new Error(`dev(y = ${y}, mu = ${mu}, theta = ${theta}) = ${v}, reference ${e} (${error(v, e).toExponential(2)})`);
    }
  };
  it("deviance over y, mu from 1e-300 to 1e300 and theta from 1e-300 to 1e300 (0 at y = mu, never negative)", () => deviance(F, 1e-12));
  it("deviance near the mean (the forms for far responses lose digits there)", () => deviance(fx.family_near, 1e-13));
  it("log density", () => {
    for (let k = 0; k < F.y.length; k++) {
      const [y, mu, theta, e] = [F.y[k]!, F.mu[k]!, F.theta[k]!, F.logdens[k]!];
      // (dnbinom itself at x = 1e100 with size = 1e300 is far off: not this family's formula, left as a candidate)
      if (y === 1e100 && theta === 1e300) continue;
      const v = negativeBinomialLogDensity(y, theta, mu);
      // a response that is not an integer: the continuous form of the density's formula, to 5e-11 at y = 1e-5
      const tol = Number.isInteger(y) ? 1e-12 : 1e-10;
      if (!(error(v, e) <= tol)) throw new Error(`logdens(y = ${y}, mu = ${mu}, theta = ${theta}) = ${v}, reference ${e} (${error(v, e).toExponential(2)})`);
    }
    for (let k = 0; k < F.poisson.y.length; k++) {
      const [y, mu, e] = [F.poisson.y[k]!, F.poisson.mu[k]!, F.poisson.logdens[k]!];
      const v = negativeBinomialLogDensity(y, Infinity, mu);
      if (!(error(v, e) <= 1e-12)) throw new Error(`Poisson logdens(y = ${y}, mu = ${mu}) = ${v}, reference ${e} (${error(v, e).toExponential(2)})`);
    }
  });
});

const base142 = JSON.parse(readFileSync(new URL("./fixtures/glmnb142.json", import.meta.url), "utf8")) as Record<string, any>;
const d = base142.data.d as Record<string, any[]>;
const FORMULA = "Days ~ Sex + Age + z";

describe("invariances of glmNb (R fails or is loose there)", () => {
  const b = glmNb(FORMULA, d);
  const sb = glmSummary(b);
  const zi = b.model.columnNames.indexOf("z");
  it("a covariate times 1e-300 to 2^1000, and plus 1e8", () => {
    for (const s of [1e-300, 1e-150, 1e150, 1e300, 2 ** 1000]) {
      const f = glmNb(FORMULA, { ...d, z: d.z!.map((v) => v * s) });
      expect(rel(f.coefficients[zi]! * s, b.coefficients[zi]!), `slope, ${s}`).toBeLessThanOrEqual(1e-12);
      expect(rel(f.theta, b.theta), `theta, ${s}`).toBeLessThanOrEqual(1e-13);
      expect(rel(f.twoLogLik, b.twoLogLik), `twoLogLik, ${s}`).toBeLessThanOrEqual(1e-13);
      expect(rel(glmSummary(f).stdError[zi]! * s, sb.stdError[zi]!), `se, ${s}`).toBeLessThanOrEqual(1e-12);
    }
    const f = glmNb(FORMULA, { ...d, z: d.z!.map((v) => v + 1e8) });
    expect(rel(f.theta, b.theta)).toBeLessThanOrEqual(1e-8);
    expect(rel(f.coefficients[zi]!, b.coefficients[zi]!)).toBeLessThanOrEqual(1e-5);
  });
  it("the weights times 1e-300 to 1e300: the same fit, the log-likelihood times the factor", () => {
    const bw = glmNb(FORMULA, d, { weights: "w" });
    for (const s of [1e-300, 1e-200, 1e-100, 1e100, 1e200, 1e300]) {
      const f = glmNb(FORMULA, { ...d, w: d.w!.map((v) => v * s) }, { weights: "w" });
      f.coefficients.forEach((v, j) => expect(rel(v, bw.coefficients[j]!), `coefficient ${j}, ${s}`).toBeLessThanOrEqual(1e-11));
      expect(rel(f.theta, bw.theta), `theta, ${s}`).toBeLessThanOrEqual(1e-13);
      // (twoLogLik was 2 rank - aic: 0 for the small factors)
      expect(rel(f.twoLogLik / s, bw.twoLogLik), `twoLogLik, ${s}`).toBeLessThanOrEqual(1e-13);
      expect(rel(f.seTheta * Math.sqrt(s), bw.seTheta), `seTheta, ${s}`).toBeLessThanOrEqual(1e-12);
    }
  });
  it("rows of weight 0 are rows left out", () => {
    const w = d.w!.map((v, i) => (i % 5 === 0 ? 0 : v));
    const keep = w.flatMap((v, i) => (v > 0 ? [i] : []));
    const sub = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, keep.map((i) => v[i])]));
    const f = glmNb(FORMULA, { ...d, w }, { weights: "w" });
    const g = glmNb(FORMULA, { ...sub, w: keep.map((i) => w[i]!) }, { weights: "w" });
    expect([f.coefficients, f.theta, f.seTheta, f.twoLogLik, f.aic, f.dfResidual]).toEqual([g.coefficients, g.theta, g.seTheta, g.twoLogLik, g.aic, g.dfResidual]);
  });
  it("an offset of -700 to 10000 moves the intercept only", () => {
    for (const c of [-700, -30, 300, 700, 1e4]) {
      const f = glmNb(`${FORMULA} + offset(o)`, { ...d, o: d.z!.map(() => c) });
      expect(rel(f.coefficients[0]! + c, b.coefficients[0]!), `intercept, ${c}`).toBeLessThanOrEqual(1e-10);
      expect(rel(f.theta, b.theta), `theta, ${c}`).toBeLessThanOrEqual(1e-12);
      expect(rel(f.twoLogLik, b.twoLogLik), `twoLogLik, ${c}`).toBeLessThanOrEqual(1e-13);
    }
  });
  it("initTheta from 1e-300 to 1e300 reaches the same fit", () => {
    for (const t of [1e-300, 1e-4, 1, 1e8, 1e300]) {
      const f = glmNb(FORMULA, d, { initTheta: t });
      expect(rel(f.theta, b.theta), `theta from ${t}`).toBeLessThanOrEqual(1e-12);
      expect(rel(f.twoLogLik, b.twoLogLik)).toBeLessThanOrEqual(1e-13);
    }
  });
  it("counts times 1e12 to 1e150: a fit at the root of the score (R: NaN from 1e12)", () => {
    // without zeros theta settles (the counts are a gamma mixture in effect); with zeros it keeps falling
    const positive = (d.Days as number[]).map((v) => v + 1);
    const thetas = [1e12, 1e50, 1e100, 1e150].map((s) => glmNb(FORMULA, { ...d, Days: positive.map((v) => v * s) }).theta);
    for (const t of thetas) expect(rel(t, thetas[0]!)).toBeLessThanOrEqual(1e-9);
    let previous = Infinity;
    for (const s of [1e6, 1e12, 1e15, 1e50, 1e150]) {
      const f = glmNb(FORMULA, { ...d, Days: (d.Days as number[]).map((v) => v * s) });
      expect(f.converged && f.warnings.length === 0, `counts times ${s}`).toBe(true);
      expect(f.theta).toBeLessThan(previous);
      previous = f.theta;
      // (from 1e15 the score had lost the zeros' terms, and the result was the Poisson limit)
      expect(rel(thetaMl(f).theta, f.theta), `thetaMl of the fit, ${s}`).toBeLessThanOrEqual(1e-9);
    }
  });
});

describe("the Poisson limit", () => {
  const du = base142.data.du as Record<string, number[]>;
  const data = { ...du, g: du.y!.map((_, i) => (i % 2 ? "a" : "b")) };
  const f = glmNb("y ~ x + g", data);
  const p = glm("y ~ x + g", data, { family: "poisson", epsilon: 1e-14, maxit: 100 });
  it("is the Poisson fit, for the functions on it too", () => {
    expect([f.theta, f.seTheta, f.iter, f.converged]).toEqual([Infinity, NaN, 0, true]);
    f.coefficients.forEach((v, j) => expect(Math.abs(v - p.coefficients[j]!)).toBeLessThanOrEqual(1e-10));
    expect(rel(f.twoLogLik, 2 * p.rank - p.aic)).toBeLessThanOrEqual(1e-13);
    expect(rel(f.aic, p.aic + 2)).toBeLessThanOrEqual(1e-13);
    const [s, sp] = [glmSummary(f), glmSummary(p)];
    expect(s.dispersion).toBe(1);
    s.stdError.forEach((v, j) => expect(rel(v, sp.stdError[j]!)).toBeLessThanOrEqual(1e-9));
    const [c, cp] = [glmConfint(f), glmConfint(p)];
    c.lower.forEach((v, j) => expect(Math.abs(v - cp.lower[j]!)).toBeLessThanOrEqual(1e-7));
    const a = glmNbAnova(glmNb("y ~ 1", data), f);
    expect(a.rows[1]!.df).toBe(2);
    expect(a.rows[1]!.pValue).toBeGreaterThan(0.5);
  });
  it("negativeBinomial(Infinity) under glm is the Poisson family with an estimated dispersion", () => {
    const g = glm("y ~ x + g", data, { family: negativeBinomial(Infinity), epsilon: 1e-14, maxit: 100 });
    g.coefficients.forEach((v, j) => expect(Math.abs(v - p.coefficients[j]!)).toBeLessThanOrEqual(1e-12));
    expect([rel(g.deviance, p.deviance), rel(g.aic, p.aic)].every((e) => e <= 1e-13)).toBe(true);
  });
  it("degenerate data: one row per level, one row, constant and 0/1 responses", () => {
    for (const fit of [glmNb("y ~ f", { y: [3, 0, 7, 12, 1], f: ["a", "b", "c", "d", "e"] }), glmNb("y ~ 1", { y: [4] }), glmNb("y ~ x", { y: [5, 5, 5, 5, 5, 5], x: [1, 2, 3, 4, 5, 6] }), glmNb("y ~ x", { y: [0, 1, 0, 1, 1, 0, 1, 1, 0, 1], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] })]) {
      expect(fit.theta).toBe(Infinity);
      expect(fit.warnings.join()).toMatch(/no overdispersion/);
    }
    expect(() => glmNb("y ~ x", { y: [0, 0, 0, 0], x: [1, 2, 3, 4] })).toThrow(/all the responses are zero/);
  });
});

describe("fits of degenerate and extreme data against R", () => {
  const R = fx.fits as Record<string, Record<string, any>>;
  const trend = (y: number[]): { y: number[]; x: number[] } => ({ y, x: y.map((_, i) => i - Math.floor(y.length / 2)) });
  /** theta, the coefficients and the log-likelihood of a fit against R's (the standard error of theta loosely: R's is one step behind) */
  const check = (tag: string, fit: ReturnType<typeof glmNb>, e: Record<string, any>, tol: number): void => {
    expect(e.error, `${tag}: R`).toBeUndefined();
    expect(rel(fit.theta, e.theta), `${tag}: theta ${fit.theta}, R ${e.theta}`).toBeLessThanOrEqual(tol);
    arr(e.coefficients).forEach((v, j) => expect(Math.abs(fit.coefficients[j]! - v), `${tag}: coefficient ${j}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(v))));
    expect(rel(fit.twoLogLik, e.twologlik), `${tag}: twoLogLik`).toBeLessThanOrEqual(Math.min(tol, 1e-9));
    expect(rel(fit.seTheta, e.se_theta), `${tag}: seTheta`).toBeLessThanOrEqual(Math.max(tol, 1e-4));
  };
  const TREND10 = [0, 0, 0, 1, 2, 1, 6, 4, 47, 128], TREND6 = [0, 0, 0, 2, 0, 16], TREND12 = [0, 0, 0, 0, 0, 1, 2, 6, 3, 8, 52, 217];

  it("an inner maximum of theta beside the Poisson limit (S <= 0 at the Poisson fit; R finds it too)", () => {
    for (const [tag, y, e] of [["trend10", TREND10, R.trend10_init!], ["trend6", TREND6, R.trend6_init!], ["trend12", TREND12, R.trend12_init_small!]] as const) {
      const fit = glmNb("y ~ x", trend([...y]));
      check(tag, fit, e, 1e-7);
      expect(fit.warnings).toEqual([]);
      const p = R[`${tag}_poisson`]!;
      expect(fit.twoLogLik).toBeGreaterThan(2 * p.rank - p.aic);
    }
    // R's default start reaches the same maximum
    expect(rel(R.trend10!.theta, R.trend10_init!.theta)).toBeLessThanOrEqual(1e-7);
  });

  it("a maximum that the Poisson fit's means do not show (R's default start runs to the limit: probe 4)", () => {
    // y on x = i - n/2; R's glm.nb with init.theta at the maximum (theta, 2 log-likelihood) and from its default start
    // (theta, with "iteration limit reached"; an error in case h), from experiments/glmnb142-probe4.txt
    const cases: [number[], number, number, number][] = [
      [[0, 1, 1, 0, 13], 2.25158211573, -16.1891846906, 7823.108839],
      [[1, 1, 3, 1, 0, 1, 2, 4, 13, 31, 81, 214], 2.9287211067, -70.6460942453, 682.011904255],
      [[0, 0, 0, 0, 1, 0, 1, 9, 10, 66, 289, 922], 563.388483045, -49.9221811787, 15336.7333194],
      [[0, 1, 0, 1, 0, 8], 2.92061491939, -16.1770759917, 1852.50349524],
      [[3, 0, 2, 0, 0, 1, 4, 9, 29, 80, 242], 0.997016979989, -69.1528634877, 203.202672463],
      [[3, 0, 0, 0, 3, 1, 2, 4, 12, 31, 83, 223], 2.40588582338, -71.9224963858, 104.031385844],
      [[2, 3, 0, 0, 1, 3, 6, 15, 35], 4.49087148023, -44.3085652942, 3506.77413639],
      [[3, 0, 0, 0, 3, 1, 2, 5, 16, 48, 149, 458], 1.38020103943, -78.8721136747, NaN],
    ];
    for (const [y, theta, twoLogLik] of cases) {
      const data = { y, x: y.map((_, i) => i - y.length / 2) };
      const fit = glmNb("y ~ x", data);
      expect(rel(fit.theta, theta), `theta ${fit.theta}, R from init.theta ${theta}`).toBeLessThanOrEqual(1e-7);
      expect(rel(fit.twoLogLik, twoLogLik)).toBeLessThanOrEqual(1e-10);
      const p = glm("y ~ x", data, { family: "poisson" });
      expect(fit.twoLogLik).toBeGreaterThan(2 * p.rank - p.aic);
      expect(fit.converged && fit.warnings.length === 0).toBe(true);
    }
  });

  it("few rows, one positive count, a level of zeros", () => {
    check("n = 2", glmNb("y ~ 1", { y: [4, 40] }), R.n2_tight!, 1e-9);
    check("one positive count", glmNb("y ~ 1", { y: [0, 0, 0, 0, 0, 0, 0, 3] }), R.one_nonzero_tight!, 1e-8);
    // (the coefficient of the level of zeros runs to -Inf: R stops at -20.3, rStats.js at -32.4, with a warning)
    const z = glmNb("y ~ f", { y: [0, 0, 0, 0, 3, 9, 1, 30, 2, 14, 0, 55], f: ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"] });
    expect(rel(z.theta, R.zero_level!.theta)).toBeLessThanOrEqual(1e-7);
    expect(rel(z.twoLogLik, R.zero_level!.twologlik)).toBeLessThanOrEqual(1e-9);
    expect(z.warnings.join()).toMatch(/separated/);
  });

  it("where R fails: one large count among zeros, a saturated model, constant responses", () => {
    // R: theta 3.5e8 with "iteration limit reached" and NaN (1e22 under a tight control); the mean is 1e5, and the
    // root of the score for it is in the fixture
    expect(R.one_large!.theta).toBeGreaterThan(1e8);
    const one = glmNb("y ~ 1", { y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1e6] });
    expect(rel(one.theta, arr(fx.theta.one_large.roots)[0]!)).toBeLessThanOrEqual(1e-10);
    expect(R.saturated!.theta).toBeGreaterThan(1e5);
    expect(typeof R.constant!.error).toBe("string");
  });

  it("links: sqrt and identity as R, and R's errors where the first fit has no valid start", () => {
    check("sqrt", glmNb("Days ~ Age + z", d, { link: "sqrt" }), R.sqrt_tight!, 1e-7);
    check("identity", glmNb("Days ~ Age", d, { link: "identity" }), R.identity_age!, 1e-7);
    const steep = { y: [0, 0, 0, 1, 0, 2, 9, 14, 30, 55], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
    // (sqrt: the restarted fit stops at a mean of 0 short of the maximum, so the error stays)
    expect(R.sqrt_steep!.error).toMatch(/no valid set of coefficients/);
    expect(() => glmNb("y ~ x", steep, { link: "sqrt" })).toThrow(/no valid set of coefficients/);
    // identity: R stops there too; 1.49.2 starts the first fit again (D1013). The mean of x = 1 is 0 at the maximum:
    // 2 log L from a random search over the three parameters, experiments/review4/fuzz5k/glm-restart-nb.mjs
    expect(R.identity_steep!.error).toMatch(/no valid set of coefficients/);
    const id = glmNb("y ~ x", steep, { link: "identity" });
    expect(id.twoLogLik).toBeCloseTo(-52.928288, 5);
    expect(id.warnings).toContain("glm.fit: algorithm stopped at boundary value");
    expect(R.identity!.error).toMatch(/no valid set of coefficients/);
    expect(glmNb("Days ~ Age + z", d, { link: "identity" }).twoLogLik).toBeGreaterThan(glmNb("Days ~ Age", d, { link: "identity" }).twoLogLik - 1e-6);
  });

  it("a covariate plus 1e8 and 1e12: R's fit, and the aliased column as R", () => {
    const f8 = glmNb(FORMULA, { ...d, z: d.z!.map((v) => v + 1e8) });
    expect(rel(f8.theta, R.z_plus_1e8!.theta)).toBeLessThanOrEqual(1e-7);
    const f12 = glmNb(FORMULA, { ...d, z: d.z!.map((v) => v + 1e12) });
    expect([f12.rank, R.z_plus_1e12!.rank]).toEqual([5, 5]);
    expect(rel(f12.theta, R.z_plus_1e12!.theta)).toBeLessThanOrEqual(1e-6);
  });

  it("weights times 1e100 as R; times 1e-100 R stops at its first iteration", () => {
    const fit = glmNb(FORMULA, d, { weights: "w" });
    check("weights", fit, R.w!, 1e-7);
    const e = R.w_1e100!;
    expect(rel(fit.theta, e.theta)).toBeLessThanOrEqual(1e-7);
    expect(rel(fit.twoLogLik * 1e100, e.twologlik)).toBeLessThanOrEqual(1e-9);
    // (R: theta 0.983 for 1.129; rStats.js's fit does not depend on the scale of the weights, see the invariances)
    expect(rel(R.w_1em100!.theta, R.w!.theta)).toBeGreaterThan(0.1);
  });

  it("a response that is not an integer: the likelihood as R's, the warnings from the Poisson start only", () => {
    const y = [1, 5, 20, 0, 3, 44, 2, 9].map((v) => v + 0.5), x = [1, 2, 3, 1.5, 2.5, 4, 0.5, 3.5];
    const g = glm(x, y, { family: negativeBinomial(2), epsilon: 1e-14, maxit: 500 });
    const e = R.noninteger_glm!;
    arr(e.coefficients).forEach((v, j) => expect(Math.abs(g.coefficients[j]! - v)).toBeLessThanOrEqual(1e-10));
    expect(rel(g.aic, e.aic)).toBeLessThanOrEqual(1e-13);
    expect([g.warnings, arr(e.warnings)]).toEqual([[], []]);
    // R's deviance takes log(max(1, y) / mu): for 0 < y < 1 it is not the deviance (2 y log y too large)
    expect(Math.abs(g.deviance - 2 * 0.5 * Math.log(0.5) - e.deviance)).toBeLessThanOrEqual(1e-10);
    const fit = glmNb(x, y);
    check("glmNb", { ...fit, seTheta: R.noninteger!.se_theta }, R.noninteger!, 1e-9);
    expect(fit.warnings.filter((w) => /^non-integer x = /.test(w)).length).toBe(8);
    expect((R.noninteger!.warnings as string[]).filter((w) => /^non-integer x = /.test(w)).length).toBe(8);
    expect([glmNb(x, y, { initTheta: 5 }).warnings, arr(R.noninteger_init!.warnings)]).toEqual([[], []]);
  });

  it("theta at its ends under glm: R's iterations, and the likelihood where R's is lost", () => {
    // (R's deviance for a small theta is a difference of terms that agree in their leading digits: 1e-8 and 1e-4 off)
    for (const [e, theta, devTol] of [[R.glm_theta_1em8!, 1e-8, 1e-6], [R.glm_theta_1em12!, 1e-12, 1e-3], [R.glm_theta_1e8!, 1e8, 1e-9]] as const) {
      const g = glm(FORMULA, d, { family: negativeBinomial(theta) });
      arr(e.coefficients).forEach((v, j) => expect(Math.abs(g.coefficients[j]! - v), `theta ${theta}, coefficient ${j}`).toBeLessThanOrEqual(1e-9));
      // (theta = 1e-12: one iteration and "converged", as R: the deviance is tiny beside the 0.1 of glm's criterion)
      expect(g.iter).toBe(e.iter);
      expect(rel(g.deviance, e.deviance), `theta ${theta}, deviance`).toBeLessThanOrEqual(devTol);
      expect(rel(g.aic, e.aic), `theta ${theta}, aic`).toBeLessThanOrEqual(1e-10);
    }
    // theta = 1e100: R's aic is 12 = 2 rank (its log-likelihood is 0 there); rStats.js's is the Poisson fit's
    expect(R.glm_theta_1e100!.aic).toBe(12);
    const g = glm(FORMULA, d, { family: negativeBinomial(1e100) });
    expect(rel(g.aic, glm(FORMULA, d, { family: "poisson" }).aic)).toBeLessThanOrEqual(1e-12);
  });

  it("counts near 1e150 and beyond (R: a deviance of 0, then an error)", () => {
    expect(R.glm_y_1e150!.deviance).toBe(0);
    expect(typeof R.glm_y_1e200!.error).toBe("string");
    const big = (s: number): number[] => (d.Days as number[]).map((v) => (v + 1) * s);
    const g = glm("b ~ Age", { ...d, b: big(1e150) }, { family: negativeBinomial(2) });
    const g0 = glm("b ~ Age", { ...d, b: big(1) }, { family: negativeBinomial(2) });
    expect(g.converged && g.deviance > 0).toBe(true);
    g.coefficients.slice(1).forEach((v, j) => expect(Math.abs(v - g0.coefficients[j + 1]!)).toBeLessThan(0.05));
    expect(() => glm("b ~ Age", { ...d, b: big(1e200) }, { family: negativeBinomial(2) })).toThrow(/counts above 1e153/);
    expect(() => glmNb("b ~ Age", { ...d, b: big(1e200) })).toThrow(/counts above 1e153/);
    // the Poisson limit takes them, as the Poisson family does
    const p = glm("b ~ Age", { ...d, b: big(1e200) }, { family: negativeBinomial(Infinity) });
    const q = glm("b ~ Age", { ...d, b: big(1e200) }, { family: "poisson" });
    p.coefficients.forEach((v, j) => expect(rel(v, q.coefficients[j]!)).toBeLessThanOrEqual(1e-12));
  });
});

describe("the ends of the doubles in thetaMl, thetaMd and thetaMm", () => {
  it("an estimate below 1e-300 is 0 with R's warning", () => {
    for (const r of [thetaMl([1, 0, 3, 0], [1e-300, 1e-300, 1e-300, 1e-300]), thetaMd([1, 20, 3, 40], [10, 10, 10, 10], 1e-300), thetaMm([1, 20, 3, 40], [10, 10, 10, 10], 1e-300)]) {
      expect(r.theta).toBe(0);
      expect(r.warnings).toEqual(["estimate truncated at zero"]);
    }
  });
  it("errors of the arguments", () => {
    expect(() => thetaMl([0, 0, 0], [1, 1, 1])).toThrow(/all the responses are zero/);
    expect(() => thetaMl([0, 1, 5], [0, 1, 1])).toThrow(/means must be positive/);
    expect(() => thetaMl([0, 1, 5], [1, 1])).toThrow(/same length/);
    expect(() => thetaMd([1, 20, 3, 40], [10, 10, 10, 10], 0)).toThrow(/dfr must be positive/);
    expect(() => thetaMl([1, 2], [1, 1], { weights: [0, 0] })).toThrow(/no observation of positive weight/);
  });
});

// found by the covering arrays (test/fuzz1351-regression-glmnb.test.ts): x in units of 1e-298 with a spread of 1e-8
describe("glmNb on cases of the covering arrays", () => {
  const x = [9.5367431640625005e-299, 9.5367431640625005e-299, 9.5367432594299324e-299, 9.5367432594299324e-299, 9.5367430686950686e-299];
  it("no false root of the score near 1e162 where the likelihood rises to the Poisson limit (#66)", () => {
    const d = { y: [0.5, 0, 13.5, 0.5, 27.5], x, x2: x.map((v) => 2 * v), g: ["a", "a", "b", "a", "b"], w: [2.435, 1.044, 2.345, 2.913, 1.811] };
    const f = glmNb("y ~ x + g + x2", d, { weights: "w", contrasts: { g: "contr.sum" }, initTheta: 0.5, link: "sqrt" });
    // (the score beyond 1000 max(y, mu) has the sign of -S, here positive: its computed sign there is rounding)
    expect(f.theta).toBe(Infinity);
    expect(f.warnings.some((w) => /^no overdispersion/.test(w))).toBe(true);
  });
  it("a refit that fails from the previous linear predictors starts again from the family's start (#632)", () => {
    const x2 = [9.5367429733276367e-299, 9.5367429733276367e-299, 9.5367432594299324e-299, 9.5367430686950686e-299, 9.5367431640625005e-299];
    const d = { y: [0, 2, NaN, 0, 3], x: x2, g: ["b", "a", "b", "a", "a"], w: [3, 3, 4, 4, 1] };
    // R's glm.nb (control epsilon 1e-12): theta 2.4947341610704683, "alternation limit reached" (separated data)
    expect(rel(glmNb("y ~ x + g", d, { weights: "w" }).theta, 2.4947341610704683)).toBeLessThan(1e-6);
  });
});
