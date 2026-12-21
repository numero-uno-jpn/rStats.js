// 1.42.0 against R (test/fixtures/glmnb142.json from oracle/glmnb142.R, x86_64 R, MASS 7.3.66): the negative binomial
// family under glm, thetaMl / thetaMd / thetaMm, glmNb and glmNbAnova. R's fits use a tight control; rStats.js goes to
// the maximum of the likelihood, so the comparisons with R's default control (`loose`) are loose, and where R does
// not reach the maximum (underdispersion, many zeros) rStats.js is checked against the likelihood itself.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, glmAnova, glmConfint, glmCooksDistance, glmHatvalues, glmPredict, glmResiduals, glmRstandard, glmSummary, type GlmResult } from "../src/entries/tests.js";
import { glmNb, glmNbAnova, negativeBinomial, thetaMd, thetaMl, thetaMm } from "../src/entries/regression.js";
import { dnbinom } from "../src/entries/distributions.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/glmnb142.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" || v === "NaN" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const nums = (v: unknown): number[] => (Array.isArray(v) ? v : [v]).map(num);

/** Relative (absolute below 1) agreement of two arrays */
function close(label: string, actual: readonly number[], expected: readonly number[], tol: number): void {
  expect(actual.length, `${label}: length`).toBe(expected.length);
  for (let i = 0; i < actual.length; i++) {
    const [a, e] = [actual[i]!, expected[i]!];
    if (Object.is(a, e) || (Number.isNaN(a) && Number.isNaN(e))) continue;
    const err = Math.abs(a - e) / Math.max(1, Math.abs(e));
    if (!(err <= tol)) throw new Error(`${label}[${i}]: ${a}, R ${e} (${err.toExponential(2)})`);
  }
}
const d = fx.data.d as Record<string, any[]>;
const col = (m: number[][], j: number): number[] => m.map((r) => r[j]!);

/** A glm fit against R's glm_out */
function checkGlm(tag: string, fit: GlmResult, e: Record<string, any>, tol: number): void {
  close(`${tag} coefficients`, fit.coefficients, nums(e.coefficients), tol);
  close(`${tag} deviance`, [fit.deviance, fit.nullDeviance, fit.aic], nums([e.deviance, e.null_deviance, e.aic]), tol);
  expect([fit.dfResidual, fit.dfNull, fit.rank], tag).toEqual([e.df_residual, e.df_null, e.rank]);
  close(`${tag} fitted`, fit.fittedValues.filter((_, i) => fit.priorWeights[i]! > 0 || e.fitted.length === fit.fittedValues.length), nums(e.fitted), tol);
  const s = glmSummary(fit);
  close(`${tag} dispersion`, [s.dispersion], [num(e.dispersion)], tol);
  const t = e.table as number[][];
  const kept = fit.coefficients.flatMap((c, j) => (Number.isNaN(c) ? [] : [j]));
  close(`${tag} se`, kept.map((j) => s.stdError[j]!), nums(col(t, 1)), tol);
  close(`${tag} statistic`, kept.map((j) => s.statistic[j]!), nums(col(t, 2)), tol * 10);
  close(`${tag} p`, kept.map((j) => s.pValue[j]!), nums(col(t, 3)), tol * 10);
}

describe("the negative binomial family under glm (theta known)", () => {
  const F = fx.family;
  const fits: Record<string, () => GlmResult> = {
    log2: () => glm("Days ~ Sex + Age", d, { family: negativeBinomial(2), epsilon: 1e-14, maxit: 500 }),
    w05: () => glm("Days ~ Sex + Age + z", d, { family: negativeBinomial(0.5), weights: "w", epsilon: 1e-14, maxit: 500 }),
    sqrt: () => glm("Days ~ Age", d, { family: negativeBinomial(3, "sqrt"), epsilon: 1e-14, maxit: 500 }),
    identity: () => glm("Days ~ Age", d, { family: { family: "negative.binomial", theta: 3, link: "identity" }, epsilon: 1e-14, maxit: 500 }),
    offset: () => glm("Days ~ Sex + z + offset(lo)", d, { family: negativeBinomial(1.3), epsilon: 1e-14, maxit: 500 }),
    default: () => glm("Days ~ Sex + Age", d, { family: negativeBinomial(2) }),
    theta1e6: () => glm("Days ~ Sex + Age", d, { family: negativeBinomial(1e6), epsilon: 1e-14, maxit: 500 }),
    theta1em3: () => glm("Days ~ Sex + Age", d, { family: negativeBinomial(1e-3), epsilon: 1e-14, maxit: 500 }),
  };
  for (const [tag, make] of Object.entries(fits)) {
    it(tag, () => {
      const fit = make();
      // theta = 0.001: R's iterations stop with a gradient 20 times that of rStats.js
      checkGlm(tag, fit, F[tag], tag === "theta1em3" ? 1e-6 : 1e-9);
      if (tag === "default") expect(fit.iter).toBe(F[tag].iter);
    });
  }
  it("residuals, predictions and influence (log2)", () => {
    const fit = fits.log2!();
    const e = F.log2;
    for (const ty of ["deviance", "pearson", "working", "response"] as const) close(`resid ${ty}`, glmResiduals(fit, ty), nums(e[`resid_${ty}`]), 1e-9);
    const nd = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, (e.predict.rows as number[]).map((r) => v[r - 1])]));
    const pl = glmPredict(fit, { newdata: nd });
    const pr = glmPredict(fit, { newdata: nd, type: "response" });
    close("predict link", pl.fit, nums(e.predict.link), 1e-9);
    close("predict link se", pl.seFit, nums(e.predict.link_se), 1e-9);
    close("predict response", pr.fit, nums(e.predict.response), 1e-9);
    close("predict response se", pr.seFit, nums(e.predict.response_se), 1e-9);
    close("hat", glmHatvalues(fit), nums(e.hat), 1e-9);
    close("rstandard deviance", glmRstandard(fit, { type: "deviance" }), nums(e.rstandard_deviance), 1e-9);
    close("rstandard pearson", glmRstandard(fit, { type: "pearson" }), nums(e.rstandard_pearson), 1e-9);
    close("cooks", glmCooksDistance(fit), nums(e.cooks), 1e-9);
  });
  it("errors", () => {
    expect(() => glm("Days ~ Sex", d, { family: "negative.binomial" })).toThrow(/needs 'theta'/);
    expect(() => negativeBinomial(0)).toThrow(/positive/);
    expect(() => glm("Days ~ Sex", d, { family: { family: "poisson", theta: 2 } })).toThrow(/only used by the negative.binomial/);
    expect(() => glm([1, 2, 3], [1, -1, 2], { family: negativeBinomial(2) })).toThrow(/negative values not allowed/);
  });
});

describe("thetaMl, thetaMd, thetaMm", () => {
  const T = fx.theta;
  for (const tag of ["quine", "weighted", "small"]) {
    it(tag, () => {
      const e = T[tag];
      const o = e.weights === null || e.weights === undefined ? {} : { weights: nums(e.weights) };
      const ml = thetaMl(nums(e.y), nums(e.mu), o);
      close("ml", [ml.theta, ml.se], [num(e.ml), num(e.ml_se)], 1e-9);
      // R's default: within its eps, and its SE one Newton step behind
      close("ml default", [ml.theta, ml.se], [num(e.ml_default), num(e.ml_default_se)], 1e-3);
      close("md", [thetaMd(nums(e.y), nums(e.mu), e.dfr, o).theta], [num(e.md)], 1e-9);
      close("mm", [thetaMm(nums(e.y), nums(e.mu), e.dfr, o).theta], [num(e.mm)], 1e-9);
    });
  }
  it("a fitted glm", () => {
    const gp = glm("Days ~ Sex + Age", d, { family: "poisson", epsilon: 1e-14, maxit: 500 });
    close("fit", [thetaMl(gp).theta, thetaMd(gp).theta, thetaMm(gp).theta], nums([T.fit.ml, T.fit.md, T.fit.mm]), 1e-9);
  });
  it("many zeros: the root that R's iteration misses", () => {
    const e = T.zeros;
    const ml = thetaMl(nums(e.y), nums(e.mu));
    // R: an error with a tight eps, 776 with "iteration limit reached" by default; the likelihood has its maximum at
    // the root of the score (0.108), and md and mm agree with R
    expect(nums(e.ml)).toEqual([]);
    expect(num(e.ml_default)).toBeGreaterThan(100);
    const ll = (t: number): number => nums(e.y).reduce((s, y, i) => s + dnbinom(y, t, { mu: num(e.mu[i]), log: true }), 0);
    expect(ml.theta).toBeGreaterThan(0.1);
    expect(ml.theta).toBeLessThan(0.12);
    for (const t of [ml.theta * 0.99, ml.theta * 1.01, num(e.ml_default)]) expect(ll(ml.theta)).toBeGreaterThan(ll(t));
    close("md", [thetaMd(nums(e.y), nums(e.mu), e.dfr).theta], [num(e.md)], 1e-9);
    close("mm", [thetaMm(nums(e.y), nums(e.mu), e.dfr).theta], [num(e.mm)], 1e-9);
  });
  it("no overdispersion: Infinity", () => {
    const e = T.under;
    const ml = thetaMl(nums(e.y), nums(e.mu));
    expect([ml.theta, ml.se]).toEqual([Infinity, NaN]);
    expect(ml.warnings[0]).toMatch(/no overdispersion/);
    // R: theta.md 0 with "estimate truncated at zero", theta.mm Inf
    expect(num(e.md)).toBe(0);
    expect(e.mm).toBe(null); // Inf (written as null)
    expect(thetaMd(nums(e.y), nums(e.mu), e.dfr).theta).toBe(Infinity);
    expect(thetaMm(nums(e.y), nums(e.mu), e.dfr).theta).toBe(Infinity);
  });
  it("errors", () => {
    expect(() => thetaMl([0, 0, 0], [1, 1, 1])).toThrow(/all the responses are zero/);
    expect(() => thetaMl([1, 2], [1])).toThrow(/same length/);
    expect(() => thetaMl([1, -2], [1, 1])).toThrow(/non-negative/);
    expect(() => thetaMd([1, 2], [1, 1], 0)).toThrow(/dfr must be positive/);
  });
});

describe("glmNb", () => {
  const N = fx.nb;
  // R's tight control is still about 1e-9 from the maximum; its theta.ml inside glm.nb keeps its own eps, which leaves
  // theta within about 1e-7 for large counts and its standard error (one Newton step behind) within 1e-5; the aliased
  // fit is R's default control
  const tols: Record<string, number> = { big: 1e-6, aliased: 1e-5 };
  const fits: Record<string, () => GlmResult & { theta: number; seTheta: number; twoLogLik: number }> = {
    m1: () => glmNb("Days ~ Sex + Age", d),
    m0: () => glmNb("Days ~ Sex", d),
    m2: () => glmNb("Days ~ Sex * Age", d),
    weights: () => glmNb("Days ~ Sex + Age", d, { weights: "w" }),
    offset: () => glmNb("Days ~ Sex + Age + offset(lo)", d),
    sqrt: () => glmNb("Days ~ Age + z", d, { link: "sqrt" }),
    identity: () => glmNb("Days ~ Age", d, { link: "identity" }),
    intercept: () => glmNb("Days ~ 1", d),
    aliased: () => glmNb("Days ~ Age + dup", d),
    big: () => glmNb("big ~ Sex + Age", d),
    zeros_init: () => glmNb("y ~ x", fx.data.dz),
    small: () => glmNb("y ~ x", fx.data.ds),
    numeric: () => glmNb("Days ~ z", d),
  };
  for (const [tag, make] of Object.entries(fits)) {
    it(tag, () => {
      const e = N[tag];
      const fit = make();
      expect(fit.warnings.filter((w) => !/zero weight/.test(w)), tag).toEqual([]);
      expect(fit.converged).toBe(true);
      const tol = tols[tag] ?? 2e-8;
      checkGlm(tag, fit, e, tol);
      close(`${tag} theta`, [fit.theta, fit.twoLogLik], nums([e.theta, e.twologlik]), tol);
      close(`${tag} seTheta`, [fit.seTheta], [num(e.se_theta)], 2e-5);
      close(`${tag} theta is the root of its score`, [thetaMl(fit).theta], [fit.theta], 1e-11);
      expect(fit.aic).toBeCloseTo(-fit.twoLogLik + 2 * (fit.rank + 1), 8);
      if (e.confint !== undefined) {
        const ci = glmConfint(fit);
        const kept = fit.coefficients.flatMap((c, j) => (Number.isNaN(c) ? [] : [j]));
        // R's profile is interpolated by a spline
        close(`${tag} confint lower`, kept.map((j) => ci.lower[j]!), nums(col(e.confint, 0)), 1e-4);
        close(`${tag} confint upper`, kept.map((j) => ci.upper[j]!), nums(col(e.confint, 1)), 1e-4);
      }
    });
  }
  it("R's default control is within its stopping rule", () => {
    const e = fx.loose.m1;
    const fit = fits.m1!();
    close("coefficients", fit.coefficients, nums(e.coefficients), 1e-5);
    close("theta", [fit.theta, fit.seTheta, fit.twoLogLik], nums([e.theta, e.se_theta, e.twologlik]), 1e-5);
  });
  it("the matrix form and initTheta reach the same maximum", () => {
    const a = fits.numeric!();
    const b = glmNb(d.z as number[], d.Days as number[]);
    const c = glmNb("Days ~ z", d, { initTheta: 7 });
    close("matrix", [...b.coefficients, b.theta, b.twoLogLik], [...a.coefficients, a.theta, a.twoLogLik], 1e-12);
    close("initTheta", [...c.coefficients, c.theta, c.twoLogLik], [...a.coefficients, a.theta, a.twoLogLik], 1e-10);
  });
  it("many zeros: the maximum, where R's default start returns the Poisson fit", () => {
    const fit = fits.zeros_init!();
    const R = fx.loose.zeros;
    expect(num(R.theta)).toBeGreaterThan(1e5);
    expect(fit.twoLogLik).toBeGreaterThan(num(R.twologlik) + 100);
    expect(num(R.twologlik)).toBeCloseTo(num(fx.poisson.zeros.twologlik), 1);
  });
  it("no overdispersion: the Poisson fit with theta = Infinity", () => {
    const fit = glmNb("y ~ x", fx.data.du);
    const P = fx.poisson.under;
    expect([fit.theta, fit.seTheta]).toEqual([Infinity, NaN]);
    expect(fit.warnings.some((w) => /no overdispersion/.test(w))).toBe(true);
    close("coefficients", fit.coefficients, nums(P.coefficients), 1e-10);
    close("likelihood", [fit.twoLogLik, fit.deviance], nums([P.twologlik, P.deviance]), 1e-10);
    // R stops at its iteration limit, just below the Poisson likelihood
    expect(fx.loose.under.warnings).toContain("iteration limit reached");
    expect(fit.twoLogLik).toBeGreaterThanOrEqual(num(fx.loose.under.twologlik));
    expect(glmSummary(fit).dispersion).toBe(1);
  });
  it("errors and warnings", () => {
    const du = fx.data.du as { x: number[]; y: number[] };
    expect(() => glmNb(du.x, du.x.map(() => 0))).toThrow(/all the responses are zero/);
    expect(typeof fx.loose.allzero.error).toBe("string");
    expect(() => glmNb(du.x, du.y.map((v) => v - 3))).toThrow(/negative values not allowed/);
    expect(typeof fx.loose.negative.error).toBe("string");
    const ds = fx.data.ds as { x: number[]; y: number[] };
    const ni = glmNb(ds.x, ds.y.map((v) => v + 0.5));
    expect(ni.warnings.some((w) => /non-integer x = 1.500000/.test(w))).toBe(true);
    expect(fx.loose.nonint.warnings.some((w: string) => /non-integer x = 1.500000/.test(w))).toBe(true);
    close("non-integer theta", [ni.theta], [num(fx.loose.nonint.theta)], 1e-4);
    expect(() => glmNb(du.x, du.y, { initTheta: -1 })).toThrow(/initTheta/);
  });
  it("large counts (R: NaN and 'alternation limit reached')", () => {
    const big = (d.Days as number[]).map((v) => v * 1e12);
    const fit = glmNb("b ~ Sex + Age", { ...d, b: big });
    expect(fx.loose.big12.warnings).toContain("alternation limit reached");
    expect(fx.loose.big12.se_theta).toBe(null);
    expect(fit.converged).toBe(true);
    expect(fit.warnings).toEqual([]);
    // with zeros among the counts theta keeps decreasing as the counts grow (1.147, 0.439 at 1e6)
    expect(fit.theta).toBeGreaterThan(0.2);
    expect(fit.theta).toBeLessThan(fits.big!().theta);
    close("theta is the root of its score", [thetaMl(fit).theta], [fit.theta], 1e-11);
    const moved = glm("b ~ Sex + Age", { ...d, b: big }, { family: negativeBinomial(fit.theta * 1.001), epsilon: 1e-12, maxit: 200 });
    expect(fit.twoLogLik).toBeGreaterThan(2 * moved.rank - moved.aic);
  });
});

describe("glmNbAnova and glmAnova on a fit", () => {
  const A = fx.anova;
  const m0 = glmNb("Days ~ Sex", d);
  const m1 = glmNb("Days ~ Sex + Age", d);
  const m2 = glmNb("Days ~ Sex * Age", d);
  const check = (tag: string, rows: ReturnType<typeof glmNbAnova>["rows"], e: Record<string, any>): void => {
    close(`${tag} theta`, rows.map((r) => r.theta), nums(e.theta), 2e-8);
    expect(rows.map((r) => r.dfResidual)).toEqual(e.df_residual);
    close(`${tag} 2ll`, rows.map((r) => r.twoLogLik), nums(e.twologlik), 2e-8);
    close(`${tag} df`, rows.map((r) => r.df), nums(e.df), 0);
    close(`${tag} lr`, rows.map((r) => r.lrStatistic), nums(e.lr), 1e-7);
    close(`${tag} p`, rows.map((r) => r.pValue), nums(e.p), 1e-7);
  };
  it("three fits, in any order", () => {
    check("three", glmNbAnova(m0, m1, m2).rows, A.three);
    check("reversed", glmNbAnova(m2, m1, m0).rows, A.reversed);
  });
  it("the same residual df: df 0 and p 0, as R", () => {
    check("same df", glmNbAnova(m0, glmNb("Days ~ Eth", d)).rows, A.same_df);
  });
  it("one fit: the sequential table with theta held, and R's warning", () => {
    const e = A.single;
    const a = glmAnova(m1, { test: "Chisq" });
    const column = (name: string): number[] => a.table.map((r) => r[a.colNames.indexOf(name)]!);
    close("deviance", column("Deviance").slice(1), nums(e.deviance).slice(1), 1e-7);
    close("resid dev", column("Resid. Dev"), nums(e.resid_dev), 2e-8);
    close("p", column("Pr(>Chi)").slice(1), nums(e.p).slice(1), 1e-7);
    expect(a.warnings).toContain([e.warnings].flat()[0]);
  });
  it("errors", () => {
    expect(() => glmNbAnova(m1)).toThrow(/two or more/);
    expect(() => glmNbAnova(m1, glm("Days ~ Sex", d, { family: "poisson" }) as never)).toThrow(/fit of glmNb/);
  });
});
