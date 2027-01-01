// Regression tests of the fixes of 1.35.1 P3b (/regression, briefs/check-1.35.1/p3b-done.ja.md), found by the
// comparisons with R on covering arrays (test/fuzz1351-regression-*.test.ts). R's values: experiments/check1351-p3b-*.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aov } from "../src/htest/aov.js";
import type { LmFormulaResult } from "../src/models/lm.js";
import { clm, clmNominalTest, clmPredict, clmScaleTest, loglin, loglm, nls, nlsVcov, polr, polrPredict, polrSummary, psiBisquare, psiHampel, psiHuber, rlm, rq, rqPredict, rqPredictInterval, rqSummary, SSgompertz, SSweibull, modelTables, seContrast, geeglm, geeQIC, mle, mleProfile, betareg, tobit } from "../src/entries/regression.js";
import { glm } from "../src/models/glm.js";
import { cvGlmnet, glmnet, glmnetPredict } from "../src/models/glmnet.js";
import { survreg } from "../src/models/survreg.js";
import { multinomialObjective } from "./fuzz1351-regression-glmnet.shared.js";
import { noteTime } from "./helpers/timing.js";

const json = (name: string): Record<string, unknown> => JSON.parse(readFileSync(new URL(`../experiments/${name}`, import.meta.url), "utf8"));
const num = (v: unknown): number[] => [v].flat().map((x) => (x === "NA" ? Number.NaN : Number(x)));
const close = (a: readonly number[], b: readonly number[], tol: number): void => {
  expect(a.length).toBe(b.length);
  a.forEach((x, i) => expect(Math.abs(x - b[i]!), `[${i}] ${x} vs ${b[i]}`).toBeLessThanOrEqual(tol * Math.max(Math.abs(b[i]!), Number.MIN_VALUE)));
};

describe("rlm and the psi functions (experiments/check1351-p3b-fixes1.R)", () => {
  const r = json("check1351-p3b-fixes1.json") as Record<string, Record<string, unknown>>;
  const y = num(r.data!.y), x1 = num(r.data!.x1), x2 = num(r.data!.x2);

  it("fits data near 1e-300: the covariance from columns scaled by powers of 2 (X'X underflowed: 'not positive definite')", () => {
    const tiny = { y: y.map((v) => v * 1e-300), x1: x1.map((v) => v * 1e-300), x2 };
    const fit = rlm("y ~ x1 + x2", tiny);
    const plain = rlm("y ~ x1 + x2", { y, x1, x2 });
    const [p0, p1, p2] = Object.values(plain.coefficients);
    close(Object.values(fit.coefficients), [p0! * 1e-300, p1!, p2! * 1e-300], 1e-8);
    close([fit.scale], [plain.scale * 1e-300], 1e-8);
    // R's fit of the unscaled data, scaled (MASS's own fit of the data near 1e-300 is off, slope 0.593 for 0.656: NEW-reg-3)
    const [r0, r1, r2] = num(r.plain!.coefficients);
    close(Object.values(fit.coefficients), [r0! * 1e-300, r1!, r2! * 1e-300], 1e-6);
    close([fit.scale], [num(r.plain!.s)[0]! * 1e-300], 1e-6);
    expect(fit.covariance.flat().every((v) => !Number.isNaN(v))).toBe(true);
  });

  it("brackets the proposal 2 scale relative to the residuals (a fixed [0, 1] start resolved nothing near 1e-300)", () => {
    // MASS's scale is 0 here (its squares underflow: NEW-reg-3); rStats.js's fit is that of the unscaled data, scaled
    const tiny = rlm("y ~ x1 + x2", { y: y.map((v) => v * 1e-300), x1: x1.map((v) => v * 1e-300), x2 }, { scaleEst: "proposal 2" });
    const plain = rlm("y ~ x1 + x2", { y, x1, x2 }, { scaleEst: "proposal 2" });
    const [p0, p1, p2] = Object.values(plain.coefficients);
    close(Object.values(tiny.coefficients), [p0! * 1e-300, p1!, p2! * 1e-300], 1e-8);
    close([tiny.scale], [plain.scale * 1e-300], 1e-8);
    expect(num(r.tinyProposal2!.s)).toEqual([0]);
    const [r0, r1, r2] = num(r.plainProposal2!.coefficients);
    close(Object.values(tiny.coefficients), [r0! * 1e-300, r1!, r2! * 1e-300], 1e-6);
    close([tiny.scale], [num(r.plainProposal2!.s)[0]! * 1e-300], 1e-6);
  });

  it("converges on a response far from 0 (the criterion's rounding floor; it warned of non-convergence at the solution)", () => {
    const fit = rlm("y ~ x1 + x2", { y: y.map((v) => (v + 1e8) * 2 ** -20), x1, x2 });
    expect(fit.converged).toBe(true);
    expect(fit.warnings).toEqual([]);
    close(Object.values(fit.coefficients), num(r.offset!.coefficients), 1e-6);
  });

  it("ignores MM's c below 1.548 with MASS's warning", () => {
    const small = rlm("y ~ x1 + x2", { y, x1, x2 }, { method: "MM", c: 0.5 });
    const plain = rlm("y ~ x1 + x2", { y, x1, x2 }, { method: "MM" });
    expect(small.warnings).toContain("'c' must be at least 1.548 and has been ignored");
    expect(small.coefficients).toEqual(plain.coefficients);
    // MASS's MM with c 0.5 is its MM with the default c (its S start is random and rStats.js's deterministic, D0531:
    // the coefficients themselves are not compared here)
    expect(num(r.mmSmallC!.coefficients)).toEqual(num(r.mm!.coefficients));
    expect((r.warnings as unknown as string[])).toContain("'c' must be at least 1.548 and has been ignored");
  });

  it("gives NaN at a missing residual in the psi functions, as R's NA (it gave 0 or false)", () => {
    const p = r.psiNa as Record<string, unknown[]>;
    const asNum = (v: unknown[]): number[] => v.map((x) => (x === "NA" ? Number.NaN : typeof x === "boolean" ? Number(x) : Number(x)));
    const cases: [unknown, unknown[]][] = [
      [psiHuber([-2, NaN, 1]), p.huber!], [psiHuber([-2, NaN, 1], { deriv: 1 }), p.huberDeriv!],
      [psiHampel([-5, NaN, 3]), p.hampel!], [psiHampel([-5, NaN, 3], { deriv: 1 }), p.hampelDeriv!],
      [psiBisquare([-5, NaN, 2]), p.bisquare!], [psiBisquare([-5, NaN, 2], { deriv: 1 }), p.bisquareDeriv!],
    ];
    for (const [js, rv] of cases) {
      const a = (js as unknown[]).map(Number), e = asNum(rv);
      a.forEach((x, i) => (Number.isNaN(e[i]!) ? expect(x).toBeNaN() : expect(Math.abs(x - e[i]!)).toBeLessThanOrEqual(1e-14)));
    }
  });
});

describe("nls and the self-starting models (experiments/check1351-p3b-fixes2.R)", () => {
  const r = json("check1351-p3b-fixes2.json") as Record<string, Record<string, unknown>>;
  const x = num(r.data!.x), y = num(r.data!.y), yl = num(r.data!.yl);
  const vec = (a: readonly number[], e: readonly number[]): void => {
    expect(a.length).toBe(e.length);
    a.forEach((v, i) => (Number.isNaN(e[i]!) ? expect(v).toBeNaN() : expect(Math.abs(v - e[i]!)).toBeLessThanOrEqual(1e-14 * Math.max(1, Math.abs(e[i]!)))));
  };

  it("SSgompertz's gradient is 0, not NaN, where b3^(input - 1) is 0 at an input near 1e308", () => {
    const g = SSgompertz([1, 1.0000000420299999e308], 10, 2, 0.7);
    vec(g.value, num(r.gompertz!.value));
    vec(g.gradient.flat(), num(r.gompertz!.gradient));
  });

  it("SSweibull's gradient is NaN at a missing input (it gave 0 for the power's column)", () => {
    const g = SSweibull([1, NaN, 3], 10, 9, -2, 1.5);
    vec(g.value, num(r.weibull!.value));
    vec(g.gradient.flat(), num(r.weibull!.gradient));
  });

  it("starts a self-starting fit from the complete rows (a missing response made every start NaN)", () => {
    const withNa = yl.map((v, i) => (i === 6 ? Number.NaN : v));
    const fit = nls("y ~ SSlogis(x, Asym, xmid, scal)", { x, y: withNa });
    close(fit.parameterNames.map((p) => fit.coefficients[p]!), num(r.selfStartNa!.coefficients), 1e-6);
  });

  it("leaves scaleOffset out of the convergence test of \"port\" (as R): it stopped short on data of small units", () => {
    const s = 2 ** -20;
    const fit = nls("y ~ a * exp(-b * x) + cc", { x, y: y.map((v) => v * s) }, {
      start: { a: 4 * s, b: 0.2, cc: 0.5 * s }, algorithm: "port", control: { scaleOffset: 2, tol: 1e-10 },
    });
    expect(fit.converged).toBe(true);
    close(fit.parameterNames.map((p) => fit.coefficients[p]!), num(r.portOffset!.coefficients), 1e-6);
    expect(fit.deviance).toBeLessThanOrEqual(num(r.portOffset!.deviance)[0]! * (1 + 1e-9));
  });
});

describe("nls on a response near 1e8 (BUG-reg-1, experiments/check1351-p3b-fixes3.R)", () => {
  const r = json("check1351-p3b-fixes3.json") as Record<string, unknown>;
  const fits = r.fits as Record<string, Record<string, unknown>>;
  const start = r.start as Record<string, number>;
  const model = "y ~ a * exp(-b * x) + cc";

  it("stops at the solution where its steps are within the rounding of the residuals (it reported \"number of iterations exceeded\")", () => {
    const fit = nls(model, { x: num(r.x), y: num(r.y) }, { start });
    expect(fit.converged).toBe(true);
    close(fit.parameterNames.map((p) => fit.coefficients[p]!), num(fits.forward!.coefficients), 1e-7);
    expect(fit.deviance).toBeLessThanOrEqual(num(fits.forward!.deviance)[0]! * (1 + 1e-6));
    // R's covariance from forward differences is off here (var(b) 2.9e-4, 7.5e-3 at tol 1e-5, for the same solution);
    // with central differences it is close to the analytic one (NEW-reg-14)
    close(nlsVcov(fit).flat(), num(fits.central!.vcov), 1e-2);
  });

  it("fits a second such sample as it fits the response less a constant (R stops on both: singular gradient, minFactor)", () => {
    const x = [4.111, 5.329, 8.937, 9.269, 9.555];
    const y = [95.36743384361267, 95.36743361186981, 95.36743295383454, Number.NaN, 95.36743306064605];
    const fit = nls(model, { x, y }, { start });
    const shift = 95.3674321174622;
    const low = nls(model, { x, y: y.map((v) => v - shift) }, { start: { ...start, cc: 0 } });
    expect(fit.converged).toBe(true);
    const [a, b, cc] = fit.parameterNames.map((p) => fit.coefficients[p]!);
    // the shifted fit's residuals are not rounded at the level of 95, so it is the reference (to the rounding of y)
    close([a!, b!], [low.coefficients.a!, low.coefficients.b!], 1e-6);
    close([cc! - shift], [low.coefficients.cc!], 1e-6);
  });
});

describe("loglm's structural zeros (BUG-reg-2, BUG-reg-3, experiments/check1351-p3b-fixes4.R)", () => {
  const r = json("check1351-p3b-fixes4.json") as Record<string, unknown>;
  const counts = num(r.counts);
  const table = { counts, dim: [2, 2, 2], names: ["A", "B", "C"], levels: [["a1", "a2"], ["b1", "b2"], ["c1", "c2"]] };
  const rec = (k: string): Record<string, unknown> => r[k] as Record<string, unknown>;

  it("takes a degree of freedom off for each zero of start with a table (it took none)", () => {
    const f = loglm("~ A*B + C", table, { start: num(r.start) });
    expect(f.df).toBe(rec("startZero").df);
    close([f.lrt, f.pearson], [num(rec("startZero").lrt)[0]!, num(rec("startZero").pearson)[0]!], 1e-6);
    close(f.fit, num(rec("startZero").fit).map((v) => v), 1e-6);
  });

  it("leaves a row of a data frame with a missing frequency out (every count was NaN)", () => {
    const A = ["a1", "a2", "a1", "a2", "a1", "a2", "a1", "a2"], B = ["b1", "b1", "b2", "b2", "b1", "b1", "b2", "b2"];
    const C = ["c1", "c1", "c1", "c1", "c2", "c2", "c2", "c2"];
    const Freq = counts.map((v, i) => (i === 2 ? Number.NaN : v));
    const f = loglm("Freq ~ A*B + C", { A, B, C, Freq });
    expect(f.df).toBe(rec("frameNa").df);
    close([f.lrt, f.pearson], [num(rec("frameNa").lrt)[0]!, num(rec("frameNa").pearson)[0]!], 1e-6);
    f.fit.forEach((v, i) => expect(Math.abs(v - num(rec("frameNa").fit)[i]!)).toBeLessThanOrEqual(1e-6 * Math.max(1, Math.abs(v))));
  });
});

describe("rq's predictions and summary (BUG-reg-4, BUG-reg-5, experiments/check1351-p3b-fixes5.R)", () => {
  const r = json("check1351-p3b-fixes5.json") as Record<string, Record<string, unknown>>;
  const data = { y: num(r.data!.y), x1: num(r.data!.x1), g: r.data!.g as string[] };
  const newdata = { x1: num(r.newdata!.x1), g: r.newdata!.g as string[] };
  const fit = rq("y ~ x1 + g", data);

  it("codes new data with the fit's levels (a level missing from the new data shifted the columns)", () => {
    close(rqPredict(fit, newdata) as number[], num(r.predict), 1e-9);
    const p = rqPredictInterval(fit, newdata, { interval: "confidence" });
    const ri = r.interval as Record<string, unknown>;
    close(p.fit as number[], num(ri.fit), 1e-9);
    close(p.lower as number[], num(ri.lower), 1e-6);
    close(p.upper as number[], num(ri.upper), 1e-6);
    expect(() => rqPredict(fit, { x1: [10], g: ["d"] })).toThrow(/factor g has new level d/);
  });

  it("takes iid: true (every iid was refused as an unused argument)", () => {
    const s = rqSummary(fit, { iid: true });
    close(s.coefficients.flatMap((c) => [c.estimate, c.lower!, c.upper!]), num(r.summary), 1e-6);
    expect(() => rqSummary(fit, { iid: false })).toThrow(/iid = false is not supported/);
  });
});

describe("rq's fitted values with weights 0 (BUG-reg-6, experiments/check1351-p3b-fixes6.R)", () => {
  const r = json("check1351-p3b-fixes6.json") as Record<string, unknown>;
  const d = r.data as Record<string, unknown>;
  const data = { y: num(d.y), x1: num(d.x1), w: num(d.w) };

  it("keeps the rows of weight 0 in the fitted values and residuals (they were left out)", () => {
    const fit = rq("y ~ x1", data, { weights: "w" });
    close(Object.values(fit.coefficients) as number[], num(r.coefficients), 1e-9);
    close(fit.fittedValues as number[], num(r.fitted), 1e-9);
    // (a residual of 0 is rounding in both: compared absolutely on the scale of the response)
    const closeAbs = (a: readonly number[], b: readonly number[]): void => {
      expect(a.length).toBe(b.length);
      a.forEach((x, i) => expect(Math.abs(x - b[i]!), `[${i}] ${x} vs ${b[i]}`).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(b[i]!))));
    };
    closeAbs(fit.residuals as number[], num(r.residuals));
    const two = rq("y ~ x1", data, { weights: "w", tau: [0.25, 0.75] });
    // R's matrix is rows by tau (column major); rStats.js's one array per tau
    close((two.fittedValues as number[][]).flat(), num(r.fitted2), 1e-9);
    closeAbs((two.residuals as number[][]).flat(), num(r.residuals2));
  });
});

describe("rq and its summaries on degenerate data (experiments/check1351-p3b-fixes7.R)", () => {
  const r = json("check1351-p3b-fixes7.json") as Record<string, Record<string, unknown>>;
  const frame = (v: unknown): { y: number[]; x1: number[]; g: string[] } => {
    const d = v as Record<string, unknown>;
    return { y: num(d.y), x1: num(d.x1), g: d.g as string[] };
  };
  // R's rho carries the rounding of residuals of 1e8 (n eps 1e8 = 7e-7): rStats.js's minimum is R's within it
  const rounding = 32 * 1e8 * Number.EPSILON * 4;

  it("reaches the minimum on a response far from 0 (1e8 + y; the interior point stopped short by eps 1e8)", () => {
    const off = r.offset!;
    for (const method of ["fn", "br"] as const) {
      for (const eps of method === "fn" ? [1e-12, 1e-10] : [1e-12]) {
        const f = rq("y ~ x1 + g", frame(off.data), { tau: [0.25, 0.5, 0.75], method, eps });
        const rho = num((off[method] as Record<string, unknown>).rho);
        (f.rho as number[]).forEach((v, k) => expect(Math.abs(v - rho[k]!), `${method} eps ${eps} tau ${k}`).toBeLessThanOrEqual(rounding));
      }
    }
  });

  it("solves tied data on which the simplex cycled (\"quantile regression vertex walk cycled\")", () => {
    const f = rq("y ~ x1 + g", frame(r.tied!.data));
    close([f.rho as number], num(r.tied!.rho), 1e-12);
    // few rows: every rank interval is unbounded (R's -+.Machine$double.xmax)
    const s = rqSummary(f, { se: "rank" });
    expect(s.coefficients.every((c) => c.lower === -Infinity && c.upper === Infinity)).toBe(true);
    expect(num(r.tied!.rank).filter((_, i) => i % 3 !== 0).every((v) => Math.abs(v) === Number.MAX_VALUE)).toBe(true);
  });

  it("gives the rank intervals of few rows: unbounded, or the estimate where the statistic is past the critical value at once", () => {
    const f = rq("y ~ x1 + g", frame(r.few!.data));
    const values = (level: number): number[] => rqSummary(f, { se: "rank", level }).coefficients.flatMap((c) => [c.estimate, c.lower!, c.upper!]);
    const rValues = (k: string): number[] => num(r.few![k]).map((v) => (Math.abs(v) === Number.MAX_VALUE ? Math.sign(v) * Infinity : v));
    for (const [level, k] of [[0.5, "level5"], [0.9, "level9"]] as const) {
      values(level).forEach((v, i) => {
        const e = rValues(k)[i]!;
        if (!Number.isFinite(e)) expect(v, `${k}[${i}]`).toBe(e);
        else expect(Math.abs(v - e), `${k}[${i}] ${v} vs ${e}`).toBeLessThanOrEqual(1e-9 * Math.abs(e));
      });
    }
  });

  it("takes the nid bandwidth of level 0.95 whatever the level (BUG-reg-7: the level changed it)", () => {
    const nid = r.nid!;
    const d = nid.data as Record<string, unknown>;
    const f = rq("y ~ x1", { y: num(d.y), x1: num(d.x1) });
    for (const level of [undefined, 0.9]) {
      const s = rqSummary(f, { se: "nid", ...(level === undefined ? {} : { level }) });
      close(s.coefficients.map((c) => c.stdError), num(level === undefined ? nid.se : nid.se10), 1e-6);
    }
    const p = rqPredictInterval(f, { x1: num(nid.newdata) }, { interval: "confidence", level: 0.9 });
    close(p.lower as number[], num(nid.lower90), 1e-6);
    close(p.upper as number[], num(nid.upper90), 1e-6);
  });
});

describe("polr on many rows (experiments/fuzz1351-regression-ordinal.R, the case of polr with largeN)", () => {
  it("accepts a Newton step whose objective rose by its rounding only (2000 rows: 'score did not converge')", () => {
    const cases = (json("fuzz1351-regression-ordinal.json") as { cases: { fn: string; axes?: string[]; input: Record<string, unknown>; r: { value: Record<string, unknown> } }[] }).cases;
    const c = cases.find((k) => k.fn === "polr" && k.axes?.includes("largeN"))!;
    const f = polr("y ~ x1 + g", { y: c.input.y as string[], x1: num(c.input.x1), g: c.input.g as string[] });
    close(Object.values(f.coefficients), num(c.r.value.coefficients), 1e-6);
    close(Object.values(f.zeta), num(c.r.value.zeta), 1e-6);
    close([f.deviance], num(c.r.value.deviance), 1e-9);
  });
});

describe("polr, clm and loglin (experiments/check1351-p3b-fixes8.R; 1.35.1 P3b, p3g)", () => {
  const r = json("check1351-p3b-fixes8.json") as Record<string, Record<string, unknown>>;
  const data = r.data!;
  const x = num(data.x);
  const frame = (shift: (v: number) => number) => ({ y: data.y as string[], g: data.g as string[], x1: x.map(shift) });

  it("keeps x1 = 1e8 + x in polr, as R (BUG-reg-8: dropped as in the span of the constant, or no convergence), and fits it at the maximum", () => {
    const f = polr("y ~ x1 + g", frame((v) => 1e8 + v));
    expect(Object.keys(f.coefficients)).toEqual(r.polr8!.names);
    expect(f.warnings).toEqual([]);
    // the fit of x itself (R's): the same slopes and deviance, the cut-points moved by 1e8 times the slope (R's own fit
    // of 1e8 + x stops short: deviance 95.745 for 95.330, NEW-reg-34)
    const f0 = polr("y ~ x1 + g", frame((v) => v));
    close(Object.values(f0.coefficients), num(r.polr0!.coefficients), 1e-6);
    close(Object.values(f.coefficients), Object.values(f0.coefficients), 1e-6);
    // (1e8 + x is rounded to 1.5e-8: the slopes move by about 1e-9 relative, the cut-points by 1e8 times that)
    close(Object.values(f.zeta), Object.values(f0.zeta).map((z) => z + 1e8 * f0.coefficients.x1!), 1e-8);
    close([f.deviance], num(r.polr0!.deviance), 1e-9);
    expect(num(r.polr8!.deviance)[0]!).toBeGreaterThan(f.deviance + 0.4);
    // the summary and the predictions of the centred fit: the standard error of x1 is that of the fit of x
    const s0 = polrSummary(polr("y ~ x1 + g", frame((v) => v))).values;
    const s8 = polrSummary(f).values;
    close([s8[0]![1]!], [s0[0]![1]!], 1e-6);
    const probs = (fit: ReturnType<typeof polr>): number[] => (polrPredict(fit, { type: "probs" }) as { values: number[][] }).values.flat();
    close(probs(f), probs(polr("y ~ x1 + g", frame((v) => v))), 1e-6);
  });

  it("drops x1 = 1e12 + x in polr, as R (a residual below about 1e-11 of the column's norm)", () => {
    const f = polr("y ~ x1 + g", frame((v) => 1e12 + v));
    expect(Object.keys(f.coefficients)).toEqual(r.polr12!.names);
    expect(f.warnings).toContain("design appears to be rank-deficient, so dropping some coefs");
  });

  it("drops x1 = 1e8 + x in clm, as R (BUG-reg-8: the norm about the mean kept it), and keeps 1e5 + x", () => {
    const f8 = clm("y ~ x1 + g", frame((v) => 1e8 + v));
    expect(f8.coefNames).toEqual(r.clm8!.names);
    expect(f8.aliased.beta).toEqual([true, false, false]);
    close([f8.logLik], num(r.clm8!.logLikG), 1e-9);
    close(f8.coefficients.filter((v) => !Number.isNaN(v)), num(r.clm8!.coefficients).filter((v) => !Number.isNaN(v)), 1e-6);
    const f5 = clm("y ~ x1 + g", frame((v) => 1e5 + v));
    expect(f5.coefNames).toEqual(r.clm5!.names);
    expect(f5.aliased.beta).toEqual([false, false, false]);
    // at the maximum: the fit of x (R's own fit of 1e5 + x stops short, logLik -48.146 for -47.665)
    close([f5.logLik], num(r.clm0!.logLik), 1e-9);
    close(f5.coefficients.slice(3), num(r.clm0!.coefficients).slice(3), 1e-6);
  });

  it("leaves the rows of weight 0 out of clm's fitted values and predictions, as R", () => {
    const w0 = r.weights0!;
    const d = w0.data as Record<string, unknown>;
    const f = clm("y ~ x", { y: d.y as string[], x: num(d.x), w: num(d.w) }, { weights: "w" });
    close(f.fittedValues, num(w0.fitted), 1e-6);
    close(clmPredict(f).fit as number[], num(w0.predict), 1e-6);
  });

  it("gives R's warnings of predict.clm: classes without standard errors, a rank-deficient fit", () => {
    const f8 = clm("y ~ x1 + g", frame((v) => 1e8 + v));
    const nd = { x1: x.slice(0, 3), g: (data.g as string[]).slice(0, 3) };
    const pc = clmPredict(f8, { newdata: nd, type: "class", seFit: true });
    expect(pc.warnings).toEqual(r.warnings!.class);
    expect(pc.fit).toEqual(r.warnings!.classFit);
    expect(clmPredict(f8, { newdata: nd }).warnings).toEqual([r.warnings!.prob]);
  });

  it("gives R's Wald limits of the cumulative probabilities, on the probability scale (BUG-reg-9: logit limits)", () => {
    const f = clm("y ~ x1 + g", frame((v) => v));
    const nd = { x1: x.slice(0, 4), g: (data.g as string[]).slice(0, 4) };
    const p = clmPredict(f, { newdata: nd, type: "cum.prob", interval: true, level: 0.9 });
    const cp = r.cumprob!;
    close((p.cprob1 as number[][]).flat(), num(cp.cprob1), 1e-6);
    // (absolute: the limits of the last category are 1 with a standard error 0, and some lower limits are below 0)
    const near = (a: number[], b: number[]): void => a.forEach((v, i) => expect(Math.abs(v - b[i]!), `[${i}]`).toBeLessThanOrEqual(1e-6));
    near((p.lwr1 as number[][]).flat(), num(cp.lwr1));
    near((p.upr1 as number[][]).flat(), num(cp.upr1));
    near((p.lwr2 as number[][]).flat(), num(cp.lwr2));
  });

  it("gives R's NA row in nominal_test for a term without estimable columns (scale_test keeps its row of 0 df)", () => {
    const f = clm("y ~ x1 + g", { ...frame((v) => v), x1: x.map(() => 3) });
    const nt = clmNominalTest(f).values.flat();
    const st = clmScaleTest(f).values.flat();
    const rn = num(r.tests!.nominal), rs = num(r.tests!.scale);
    const same = (a: number[], b: number[]): void => b.forEach((v, i) => (Number.isNaN(v) ? expect(a[i], `[${i}]`).toBeNaN() : expect(Math.abs(a[i]! - v), `[${i}]`).toBeLessThanOrEqual(1e-5 * Math.max(1, Math.abs(v)))));
    same(nt, rn);
    same(st, rs);
  });

  it("does not warn about the contrasts of a location variable absent from the scale formula, as R", () => {
    const f = clm("y ~ x1 + g", frame((v) => v), { scale: "~ x1", contrasts: { g: "contr.sum" } });
    expect(f.warnings).toEqual(r.scaleContrasts!.warnings ?? []);
    close([f.logLik], num(r.scaleContrasts!.logLik), 1e-8);
  });

  it("refuses a negative or fractional maxIter (clm) and maxit below 1 (polr), as multinom's maxit", () => {
    const d = frame((v) => v);
    for (const maxIter of [-1, 0.5]) expect(() => clm("y ~ x1 + g", d, { maxIter })).toThrow("'maxIter' must be a non-negative integer");
    for (const maxit of [-1, 0, 0.5]) expect(() => polr("y ~ x1 + g", d, { maxit })).toThrow("'maxit' must be a positive integer");
  });

  it("gives NaN for loglin with a missing count, without a warning, as R's NA (experiments/check1351-p3b-loglinnaprobe1.txt; it was an error)", () => {
    const t = { counts: [5, 3, NaN, 2, 6, 4, 7, 9], dim: [2, 2, 2], names: ["A", "B", "C"] };
    const l = loglin(t, [["A", "B"], ["C"]]);
    expect(l.df).toBe(3);
    expect(Number.isNaN(l.lrt) && Number.isNaN(l.pearson)).toBe(true);
    expect(l.fit.every(Number.isNaN)).toBe(true);
    expect(l.warnings).toEqual([]);
    expect(loglm("~ A*B + C", t).warnings).toEqual([]);
    expect(() => loglin({ ...t, counts: [5, 3, -1, 2, 6, 4, 7, 9] }, [["A", "B"], ["C"]])).toThrow();
  });
});

describe("aov helpers (experiments/check1351-p3h-fixes1.R; 1.35.1 P3b, p3h)", () => {
  const r = json("check1351-p3h-fixes1.json") as Record<string, unknown>;
  it("gives se.contrast and model.tables' standard errors of a response near 1e301 (the sum of squares overflowed: Inf; R's Inf)", () => {
    const y = num(r.y);
    const A = y.map((_, i) => ["a", "b", "c"][i % 3]!), B = y.map((_, i) => (i < 6 ? "p" : "q"));
    const d = { y: y.map((v) => v * 2 ** 1000), A, B };
    expect(r.seContrastScaled).toBe("Inf");
    const f = aov("y ~ A + B", d) as LmFormulaResult;
    const s = seContrast(f, ["a", "b", "c"].map((g) => A.map((v) => v === g)), { coef: [-1, 0.5, 0.5] }) as number;
    close([s / 2 ** 1000], num(r.seContrast), 1e-12);
    const mt = modelTables(f, d, { se: true });
    close(["A", "B"].map((k) => mt.se![k]! / 2 ** 1000), num(r.se), 1e-12);
  });
});

describe("geeglm (experiments/check1351-p3h-fixes2.R; 1.35.1 P3b, p3h)", () => {
  const r = json("check1351-p3h-fixes2.json") as Record<string, unknown>;
  it("fits a column near 1e-301 (x1 times 2^-1000) as the unscaled one, scaled back (it threw \"singular working information matrix\"; R's covariances NaN)", () => {
    const y = num(r.y), x1 = num(r.x1), x2 = num(r.x2);
    const id = y.map((_, i) => Math.floor(i / 4) + 1);
    expect(num(r.scaledVcov).every(Number.isNaN)).toBe(true);
    const f = geeglm("y ~ x1 + x2", { y, x1: x1.map((v) => v * 2 ** -1000), x2, id }, { id: "id", corstr: "exchangeable", epsilon: 1e-10, maxit: 200 });
    const s = [1, 2 ** 1000, 1];
    close(f.coefficients.map((b, j) => b / s[j]!), num(r.coefficients), 1e-6);
    // (R's vcov by columns; the variance of x1's coefficient, 0.009 times 2^2000, is beyond the double range: Infinity)
    const rv = num(r.vcov);
    expect(f.covariance[1]![1]).toBe(Infinity);
    for (const [j, k] of [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]] as const) close([f.covariance[j]![k]! / (s[j]! * s[k]!)], [rv[k * 3 + j]!], 1e-5);
    close(f.alpha, num(r.alpha), 1e-6);
  });
});

describe("geeglm's waves (experiments/check1351-p3h-fixes3.R; 1.35.1 P3b, p3h)", () => {
  const r = json("check1351-p3h-fixes3.json") as Record<string, Record<string, unknown>>;
  it("takes the waves by their rank among the distinct wave values, as geepack (waves 1, 2, 4, 5 are 1, 2, 3, 4 to AR(1))", () => {
    const d = { y: num(r.y), x1: num(r.x1), x2: num(r.x2), id: num(r.id), wave: num(r.wave) };
    const fit = (wave: number[]) => geeglm("y ~ x1 + x2", { ...d, wave }, { id: "id", waves: "wave", family: "poisson", corstr: "ar1", epsilon: 1e-12, maxit: 1000 });
    const gap = fit(d.wave);
    close(gap.coefficients, num(r.gap!.coefficients), 1e-8);
    close(gap.alpha, num(r.gap!.alpha), 1e-6);
    const w6 = [...d.wave];
    w6[3] = 6;
    const six = fit(w6);
    close(six.coefficients, num(r.six!.coefficients), 1e-8);
    close(six.alpha, num(r.six!.alpha), 1e-6);
  });
});

describe("geeglm's stopping rule, weights, columns and responses near 1e8 (experiments/check1351-p3k-fixes1.R; 1.35.1 P3, p3k)", () => {
  const r = json("check1351-p3k-fixes1.json") as Record<string, unknown>;
  const d = { y: num(r.y), x1: num(r.x1), x2: num(r.x2), id: num(r.id), w: num(r.w) };
  const exch = (data: Record<string, number[]>, epsilon: number, extra: Record<string, unknown> = {}) =>
    geeglm("y ~ x1 + x2", data, { id: "id", corstr: "exchangeable", epsilon, maxit: 100, ...extra });
  it("stops as geepack: every absolute change of the coefficients, alpha and the scale within epsilon (it took epsilon relative to the largest coefficient)", () => {
    const stops = r.stops as unknown[];
    [0.09, 0.08, 0.01, 1.1e-4].forEach((e, k) => close(exch(d, e).coefficients, num(stops[k]), 1e-12));
    // the response times 1e6: the scale's change (times 1e12) holds the iterations to the 10th
    close(exch({ ...d, y: d.y.map((v) => v * 1e6) }, 0.01).coefficients, num(r.big), 1e-12);
  });
  it("estimates the scale as sum(w r^2 / V) / sum(w) and alpha with the pair weights w_j w_k, as geepack (BUG-reg-13: divided by n, unweighted pairs)", () => {
    const wv = r.weighted as Record<string, unknown>;
    const f = exch(d, 1e-12, { weights: "w", maxit: 200 });
    close(f.coefficients, num(wv.coefficients), 1e-8);
    close(f.alpha, num(wv.alpha), 1e-8);
    close([f.scale], num(wv.scale), 1e-8);
    const g = r.d208 as Record<string, unknown>;
    const dg = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, num(v)]));
    const fg = geeglm("y ~ x1 + x2", dg, { id: "id", waves: "wave", family: "Gamma", link: "log", weights: "w", offset: "off", epsilon: 1e-10, maxit: 200 });
    close([fg.scale], num(r.gammaScale), 1e-8);
  });
  it("fits x1 = 1e8 + x centred, as R's fit of x1 - 1e8 (BUG-reg-10: binomial 'singular working information matrix'; the sandwich lost digits)", () => {
    const g = r.d516 as Record<string, unknown>;
    const db = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, num(v)]));
    const f = geeglm("y ~ x1 + x2", db, { id: "id", family: "binomial", corstr: "exchangeable", epsilon: 1e-10, maxit: 200 });
    const c = r.centred as Record<string, unknown>;
    const b = num(c.coefficients), v = num(c.vcov);
    close(f.coefficients.slice(1), b.slice(1), 1e-7);
    close([f.coefficients[0]! + 1e8 * f.coefficients[1]!], [b[0]!], 1e-6);
    // the slopes' covariances (R's vcov by columns)
    for (const [j, k] of [[1, 1], [1, 2], [2, 2]] as const) close([f.covariance[j]![k]!], [v[k * 3 + j]!], 1e-6);
    close(f.alpha, num(c.alpha), 1e-6);
  });
  it("passes on the starting glm's warnings, as geepack (BUG-reg-11: dropped)", () => {
    const s = r.startWarn as Record<string, unknown>;
    const f = exch({ ...d, y: num(s.y), x1: num(s.x1) }, 1e-10, { family: "binomial", maxit: 200 });
    expect(f.warnings).toEqual([s.warnings].flat());
    close(f.coefficients, num(s.coefficients), 1e-6);
  });
  it("converges on a response near 1e8 at epsilon 1e-10, as R's values, without a warning (BUG-reg-12: the slopes stopped 1e-2 short)", () => {
    const s = r.nearBig as Record<string, unknown>;
    const f = exch({ ...d, y: d.y.map((v) => v + 1e8) }, 1e-10, { maxit: 200 });
    expect(f.warnings).toEqual([]);
    close(f.coefficients.slice(1), num(s.coefficients).slice(1), 1e-7);
    close([f.coefficients[0]!], [num(s.coefficients)[0]!], 1e-12);
    close(f.covariance.flat(), num(s.vcov), 1e-6);
    close(f.alpha, num(s.alpha), 1e-7);
    close([f.scale], num(s.scale), 1e-8);
  });
  it("gives QICC on as few clusters as parameters plus one or fewer, as R (it gave NaN)", () => {
    const g = r.d645 as Record<string, unknown>;
    const dq = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, num(v)]));
    const q = geeQIC(geeglm("y ~ x1 + x2", dq, { id: "id", corstr: "independence", epsilon: 1e-10, maxit: 200 }));
    close([q.QIC, q.QICu, q.Q, q.CIC, q.params, q.QICC], num(r.qic3), 1e-8);
  });
});

describe("mle's start outside its bounds and profile's grid at the edges (experiments/check1351-p3k-fixes2.R; 1.35.1 P3, p3k)", () => {
  const r = json("check1351-p3k-fixes2.json") as Record<string, Record<string, unknown>>;
  const X = num(r.x);
  const nll = (p: Record<string, number>): number => {
    const s = Math.exp(p.lsig!);
    let t = 0;
    for (const v of X) {
      const d = (v - p.mu!) / s;
      t = t + 0.5 * d * d;
    }
    return t + X.length * (p.lsig! + 0.91893853320467267);
  };
  it("moves a start outside the bounds onto them, with R's warning (it optimised from outside: the bound's estimate differed)", () => {
    const f = mle(nll, { start: { mu: 0, lsig: 0 }, lower: { mu: 2, lsig: -5 }, upper: { mu: 10, lsig: 5 } });
    expect(f.warnings).toEqual([r.below!.warnings].flat());
    close([f.coef.mu!, f.coef.lsig!], num(r.below!.coef), 1e-6);
    close([f.min], num(r.below!.min), 1e-9);
  });
  it("profiles the estimate alone at zmax 0 and at alpha 0 (it took a step each way; at alpha 0 it threw), and refuses alpha outside [0, 1) as R", () => {
    const f = mle(nll, { start: { mu: 1, lsig: 0 } });
    for (const p of mleProfile(f, { zmax: 0 })) expect(p.z).toEqual(num(r.zmax0![p.name]));
    for (const p of mleProfile(f, { alpha: 0, maxsteps: 3 })) expect(p.z).toEqual(num(r.alpha0![p.name]));
    expect(r.alphaNeg!.error).toBeDefined();
    expect(() => mleProfile(f, { alpha: -1 })).toThrow(RangeError);
  });
});

describe("glm, betareg, tobit and geeglm (experiments/check1351-p3l-fixes1.R, check1351-p3l-geeprobe1.R; 1.35.1 P3, p3l)", () => {
  const r = json("check1351-p3l-fixes1.json") as Record<string, Record<string, unknown>>;
  const value = (k: string): Record<string, unknown> => r[k]!.value as Record<string, unknown>;
  it("gives no separation warning for an identity link on a response near 1e8 (BUG-reg-14: its last step of eta, in the response's units, was taken as unitless)", () => {
    // the starting glm of geeglm #131 of fuzz1351-regression-gee (35c18e42)
    const d = { y: [100000002.35, 100000001.552, 100000001.634, 100000002.201, 100000000.529, 100000001.488], x1: [-1.522, 1.913, 0.89, 0.662, -0.837, -0.085],
      x2: [0.6, 0.284, 0.208, 0.917, 0.882, 0.858], w: [1, 0, 1, 1, 1, 1], off: [0.302, 0.247, 0.039, 0.473, 0.005, 0.363] };
    const f = glm("y ~ x1 + x2", d, { family: { family: "Gamma", link: "identity" }, weights: "w", offset: d.off });
    expect(f.warnings).toEqual([r.glm!.warnings].flat());
    close(Object.values(f.coefficients), num(value("glm").coefficients), 1e-6);
  });
  // the data of predict.betareg #1338 of fuzz1351-regression-tobit at 35c18e42 (an outlier at 0.999, ties, a missing y)
  const bsrc = readFileSync(new URL("../experiments/check1351-p3l-fixes1.R", import.meta.url), "utf8").split("\n").find((l) => l.startsWith("bd <- "))!;
  const vecOf = (name: string): string[] => bsrc.match(new RegExp(`[(, ]${name} = (?:factor\\()?c\\(([^)]*)\\)`))![1]!.split(", ").map((s) => s.replace(/"/g, ""));
  const bd = { y: vecOf("y").map((s) => (s === "NA" ? Number.NaN : Number(s))), x: vecOf("x").map(Number), z: vecOf("z").map(Number), g: vecOf("g") };
  it("converges where the Fisher scoring oscillated about the maximum to maxit (BUG-reg-19: \"did not converge\", slow)", () => {
    const f = betareg("y ~ x + g | z", bd);
    expect(f.warnings).toEqual([]);
    expect(f.converged).toBe(true);
    close([...f.coefficients.mean, ...f.coefficients.precision], num(value("betareg").coefficients), 1e-8);
    close([f.loglik], num(value("betareg").loglik), 1e-12);
  });
  it("takes maxit as R: its optimiser's limit, the scoring following to the maximum (BUG-reg-18: maxit 2 stopped short without a warning; below 1 an error)", () => {
    for (const m of [2, 0, -1, 0.5]) {
      const f = betareg("y ~ x + g | z", bd, { maxit: m });
      expect(f.warnings).toEqual([]);
      // (R stops its scoring at fstol 1e-8: its fits for the four maxit differ from each other by 1e-8)
      close([...f.coefficients.mean, ...f.coefficients.precision], num(value(`betareg.maxit${m}`).coefficients), 1e-7);
    }
  });
  it("fits a tobit model with right = 0 (a lower bound of 0 with no upper one was read as no bound: \"initial iteration failed\")", () => {
    const td = { x: num(r.tobitData!.x), y: num(r.tobitData!.y) };
    const f = tobit("y ~ x", td, { left: -1, right: 0 });
    close(f.coefficients, num(value("tobit").coefficients), 1e-6);
    close(f.scale, num(value("tobit").scale), 1e-6);
    close(f.loglik, num(value("tobit").loglik), 1e-9);
  });
  it("reads zcor and reports unstructured alpha in geepack's order of the pairs (1:2, 1:3, 1:4, 2:3, ...; it took 2:1, 3:1, 3:2, 4:1, ...)", () => {
    const txt = readFileSync(new URL("../experiments/check1351-p3l-geeprobe1.txt", import.meta.url), "utf8");
    const line = (k: string): number[] => txt.split("\n").find((l) => l.startsWith(`${k} `))!.slice(k.length + 1).trim().split(/\s+/).map(Number);
    const x1 = [-0.655, 0.894, 1.1, 2.476, 1.585, -2.208, -3.785, 0.977, 2.933, 2.82, -1.154, 1.019, 0.537, -4.233, 3.999, -6.936, -1.332, 3.232, -0.791, -2.931, -1.079, -0.427, 1.857, 3.945, 2.502, 1.146, 2.872, -0.141, -0.366, -0.351, -0.146, -1.436];
    const x2 = [0.913, 0.713, 0.407, 0.084, 0.222, 0.105, 0.68, 0.421, 1, 0.587, 0.054, 0.72, 0.652, 0.071, 0.333, 0.371, 0.022, 0.417, 0.182, 0.494, 0.078, 0.884, 0.621, 0.842, 0.163, 0.592, 0.696, 0.848, 0.041, 0.341, 0.866, 0.93];
    const w = [2, 4, 3, 1, 3, 1, 2, 5, 5, 3, 3, 5, 1, 5, 1, 1, 3, 3, 2, 5, 3, 3, 1, 2, 5, 2, 2, 4, 5, 4, 1, 2];
    const id = x1.map((_, i) => Math.floor(i / 4) + 1), waves = x1.map((_, i) => [1, 2, 4, 5][i % 4]!);
    const data = { y: line("y"), x1, x2 };
    // the weighted unstructured fit (BUG-reg-13: the weights w_j w_k of the pairs, checked here for ar1, unstructured, userdefined)
    const u = geeglm("y ~ x1 + x2", data, { id, waves, weights: w, corstr: "unstructured", epsilon: 1e-12, maxit: 500 });
    close(u.alpha, line("unstructured w alpha"), 1e-10);
    close(u.coefficients, line("unstructured w coef"), 1e-10);
    const a = geeglm("y ~ x1 + x2", data, { id, waves, weights: w, corstr: "ar1", epsilon: 1e-12, maxit: 500 });
    close(a.alpha, line("ar1 w alpha"), 1e-9);
    close(a.coefficients, line("ar1 w coef"), 1e-10);
    // userdefined: zcor's rows in geepack's order (adjacent pairs, the others); both iterations cycle to maxit, at the same point
    const zcor: number[][] = [];
    for (let g = 0; g < 8; g++) for (let j = 1; j <= 3; j++) for (let k = j + 1; k <= 4; k++) zcor.push([k - j === 1 ? 1 : 0, k - j > 1 ? 1 : 0]);
    const ud = geeglm("y ~ x1 + x2", data, { id, waves, weights: w, corstr: "userdefined", zcor, epsilon: 1e-12, maxit: 500 });
    close(ud.coefficients, line("userdefined w coef"), 1e-10);
    close(ud.alpha, line("userdefined w alpha"), 1e-10);
  });
});

describe("polr's warnings and separated data (experiments/fuzz1351-regression-ordinal.json, R's values there; 1.35.1 P3, p3m)", () => {
  const cases = (json("fuzz1351-regression-ordinal.json") as { cases: { input: Record<string, unknown>; opts: Record<string, unknown>; r: { value: Record<string, unknown>; warnings: string[] } }[] }).cases;
  const strs = (v: unknown): (string | null)[] => [v].flat().map((x) => (x === "NA" ? null : String(x)));
  const frame = (i: Record<string, unknown>): Record<string, (number | string | null)[]> => {
    const f: Record<string, (number | string | null)[]> = { y: strs(i.y), x1: num(i.x1), x2: num(i.x2), g: strs(i.g) };
    for (const k of ["x3", "w"]) if (i[k] !== undefined) f[k] = num(i[k]);
    return f;
  };
  it("gives the starting glm's warning before the rank deficiency's, as R (seed 1351011 #407: the other order)", () => {
    const c = cases[407]!;
    const f = polr(String(c.input.formula), frame(c.input), { method: "cloglog", maxit: 500, contrasts: { g: "contr.sum" } });
    expect(f.warnings).toEqual(c.r.warnings);
    close(Object.values(f.coefficients), num(c.r.value.coefficients), 1e-7);
    close([f.deviance], num(c.r.value.deviance), 1e-12);
  });
  it("fits separated data from a given start whose Hessian is not positive definite at the end, with a warning (seed 1351010 #377: an error until 1.52.1)", () => {
    const c = cases[377]!;
    const f = polr(String(c.input.formula), frame(c.input), { reltol: 1e-10, start: num(c.opts.start), weights: "w", levels: { g: strs((c.opts.levels as Record<string, unknown>).g) as string[] } });
    expect(f.warnings).toContain("the data are separated: some coefficients have no finite maximum likelihood estimate");
    expect(Object.values(f.coefficients).every(Number.isFinite)).toBe(true);
  });
});

describe("glmnet on columns of extreme units, at limits of tiny width, and its path (experiments/fuzz1351-regression-glmnet.json; 1.35.1 P3, p3m)", () => {
  // (the cases of the experiment's run before its arrays were made again, by their index there: 1.35.1 P3, p3p)
  const cases = (json("check1351-p3p-glmnet-p3mcases.json") as { cases: Record<number, { input: { x: unknown[][]; y: unknown }; opts: Record<string, unknown>; r: { value: Record<string, unknown> } }> }).cases;
  const xOf = (i: number): number[][] => cases[i]!.input.x.map((r) => num(r));
  const yOf = (i: number): number[] => num(cases[i]!.input.y);
  it("fits x near 1e300 with coefficient limits (BUG-reg-22: the scale overflowed, NaN coefficients ran to maxit for minutes)", () => {
    const t0 = performance.now();
    const f = glmnet(xOf(35), yOf(35), { alpha: 0, lambda: [0.5, 0.1, 0.01], lowerLimits: 0, upperLimits: 2, thresh: 1e-4 });
    noteTime(performance.now() - t0, 5000);
    expect(f.converged.every(Boolean)).toBe(true);
    // finite and within the limits (R's coefficient of x1 is 0 at every lambda, rStats.js's near 4e-301: an effect of
    // 0.4 on x1's scale, not compared here)
    for (const row of f.beta) for (const b of row) expect(b >= 0 && b <= 2).toBe(true);
  });
  it("fits x near 1e308 unstandardized (the weighted mean overflowed: NaN coefficients and a fit that did not return)", () => {
    const t0 = performance.now();
    const f = glmnet(xOf(7), yOf(7), { family: "binomial", nlambda: 2, lambdaMinRatio: 0.5, standardize: false, lowerLimits: 0, upperLimits: 2, offset: num(cases[7]!.opts.offset) });
    noteTime(performance.now() - t0, 5000);
    expect(f.a0.every(Number.isFinite) && f.beta.flat().every(Number.isFinite)).toBe(true);
  });
  it("converges at limits whose width on the standardized scale is near 1e-307 (0 was at the lower limit only: no lambda converged)", () => {
    const c = cases[513]!;
    const f = glmnet(xOf(513), yOf(513), { alpha: 0, lambdaMinRatio: 0.5, thresh: 1e-10, weights: num(c.opts.weights), offset: num(c.opts.offset), penaltyFactor: [0.5, 1, 2], lowerLimits: 0, upperLimits: 2 });
    expect(f.converged.every(Boolean)).toBe(true);
  });
  it("does not stop the path before 5 lambdas, as R (glmnet.control's mnlam; it stopped at 2 of 3 given lambdas)", () => {
    const c = cases[3]!;
    const f = glmnet(xOf(3), yOf(3), { family: "poisson", alpha: 0, lambdaMinRatio: 0.5, dfmax: 2, fdev: 2, lambda: num(c.opts.lambda), offset: num(c.opts.offset), penaltyFactor: num(c.opts["penalty.factor"]), lowerLimits: [-0.5, -Infinity, -1] });
    expect(f.lambda.length).toBe(num(c.r.value.lambda).length);
    close(f.lambda, num(c.r.value.lambda), 1e-12);
  });
});

describe("survreg with a weight of 1e8 and an outlier (BUG-reg-15; experiments/check1351-p3o-survfloor1.{R,txt})", () => {
  // 8 rows, the first of weight 1e8 and the last an outlier at 50: the start's scale (0.0077, from the weighted
  // variance) puts the outlier's z near 6400, where its log-density is -Infinity. rStats.js's derivatives of the
  // right-censored extreme value rows cancelled exp(z)^2 and its outer product of the scores overflowed (NaN, or a
  // zero step taken as convergence); now the start's scale is raised until the likelihood and the scores are finite.
  // R's survreg puts -200 for the outlier's term (experiments/check1351-p3m-survprobe3.txt) and reports a log-likelihood
  // of 581451702.7 at estimates where the true one is -Inf (NEW-reg-82: not compared)
  const y = [1, 1.1, 0.9, 1.05, 0.95, 1.2, 0.8, 50];
  const w = [1e8, 1, 1, 1, 1, 1, 1, 1];
  const trueLoglik = (mu: number, s: number): number => y.reduce((t, v, i) => {
    const z = (v - mu) / s;
    return t + w[i]! * (z - Math.exp(z) - Math.log(s));
  }, 0);
  it("converges to the maximum of the likelihood (R's true log-likelihood there and around it, from the experiment)", () => {
    const f = survreg(y, y.map(() => 1), y.map(() => []), { dist: "extreme", weights: w });
    expect(f.warnings).toEqual([]);
    const [mu] = f.coefficients, s = f.scale[0]!;
    // the experiment's values (R's arithmetic) at rStats.js's estimates as it reported them then
    close([mu!, s], [1.204588762360385, 3.1149193758506337], 1e-9);
    close([f.loglik[1]], [-220188354.2452313], 1e-12);
    close([trueLoglik(mu!, s)], [f.loglik[1]], 1e-12);
    // a maximum: every step of 1e-4 in the location or the scale lowers it (R's values: -220188362.55, -220188362.54,
    // -220188354.2968, -220188354.2968)
    for (const [m, sc] of [[mu!, s * (1 - 1e-4)], [mu!, s * (1 + 1e-4)], [mu! - 1e-4, s], [mu! + 1e-4, s]] as const) expect(trueLoglik(m, sc)).toBeLessThan(f.loglik[1]);
  });
  it("right-censored extreme value rows far in the upper tail have finite scores (the general derivatives overflowed from z near 355)", () => {
    const time = [1, 1.1, 0.9, 1.05, 0.95, 1.2, 0.8, 50], status = [1, 1, 1, 1, 1, 1, 1, 0];
    const f = survreg(time, status, time.map(() => []), { dist: "extreme", weights: w });
    expect(f.coefficients.every(Number.isFinite) && Number.isFinite(f.loglik[1]) && f.var.flat().every(Number.isFinite)).toBe(true);
  });
});

describe("glmnet's null deviance and the ends of its path by dfmax and pmax (1.35.1 P3, p3o; experiments/check1351-p3o-glmnetprobe{1,2}.txt)", () => {
  // a small gaussian design: y on three columns
  const x = Array.from({ length: 20 }, (_, i) => [Math.sin(i + 1), Math.cos(2 * i + 1), ((i * 7) % 11) / 5 - 1]);
  const y = x.map((r, i) => r[0]! - 0.5 * r[1]! + 0.25 * r[2]! + Math.sin(3 * i) / 2);
  it("reports the null deviance with the weights as given, as R (it was per normalised weight: off by sum(w) / n)", () => {
    const w = x.map((_, i) => 1 + (i % 4));
    const f = glmnet(x, y, { weights: w });
    const W = w.reduce((a, b) => a + b, 0), ybar = y.reduce((a, v, i) => a + w[i]! * v, 0) / W;
    close([f.nullDev], [y.reduce((a, v, i) => a + w[i]! * (v - ybar) ** 2, 0)], 1e-12);
    // binomial and multinomial likewise: doubling the weights doubles it
    const yb = y.map((v) => (v > 0 ? 1 : 0)), yc = y.map((v) => (v > 0.5 ? "a" : v > -0.5 ? "b" : "c"));
    const fb = glmnet(x, yb, { family: "binomial", weights: w }), fb2 = glmnet(x, yb, { family: "binomial", weights: w.map((v) => 2 * v) });
    close([fb2.nullDev], [2 * fb.nullDev], 1e-12);
    const fm = glmnet(x, yc as never, { family: "multinomial", weights: w }) as unknown as { nullDev: number };
    const counts = ["a", "b", "c"].map((k) => yc.reduce((a, v, i) => a + (v === k ? w[i]! : 0), 0));
    close([fm.nullDev], [-2 * counts.reduce((a, n) => a + n * Math.log(n / W), 0)], 1e-9);
  });
  it("does not end a path of given lambdas by dfmax, and ends an automatic one after the 5th lambda at the earliest (R: 6 of 6 given, 5 automatic)", () => {
    const lambda = [0.9, 0.7, 0.5, 0.3, 0.1, 0.05];
    expect(glmnet(x, y, { dfmax: 1, lambda }).lambda.length).toBe(6);
    const auto = glmnet(x, y, { dfmax: 1 });
    const over = auto.df.findIndex((d) => d > 1);
    expect(auto.lambda.length).toBe(Math.max(5, over + 1));
  });
  it("ends the path before the lambda where pmax is passed, with R's warning", () => {
    const f = glmnet(x, y, { pmax: 1 });
    const full = glmnet(x, y);
    const k = full.beta.findIndex((b) => b.filter((v) => v !== 0).length > 1);
    expect(f.lambda.length).toBe(k);
    expect(f.warnings).toContain(`from glmnet C++ code (error code -${10000 + k + 1}); Number of nonzero coefficients along the path exceeds pmax=1 at ${k + 1}th lambda value; solutions for larger lambdas returned`);
  });
});

describe("glmnet and cv.glmnet: the fixes of 1.35.1 P3 p3p (R's values: experiments/check1351-p3p-glmnetprobe6.txt, -glmnetnoint1.txt)", () => {
  const p6 = JSON.parse(readFileSync(new URL("../experiments/check1351-p3p-glmnetprobe6.txt", import.meta.url), "utf8")) as Record<string, any>;
  const x = p6.x as number[][], fold = p6.fold as number[], lambda = p6.lambda as number[];
  const cvClose = (got: { cvm: number[]; cvsd: number[]; nzero: number[]; lambdaMin: number; lambda1se: number }, r: Record<string, any>): void => {
    close(got.cvm, num(r.cvm), 1e-7);
    close(got.cvsd, num(r.cvsd), 1e-6);
    expect(got.nzero).toEqual(num(r.nzero));
    close([got.lambdaMin, got.lambda1se], [r.lambda_min, r.lambda_1se], 1e-9);
  };
  it("weights cvm and cvsd by the observation weights (they were unweighted)", () => {
    cvClose(cvGlmnet(x, p6.yg, { weights: p6.w, foldid: fold, lambda, typeMeasure: "mse", thresh: 1e-14 }), p6.g_mse_grouped);
    cvClose(cvGlmnet(x, p6.yg, { weights: p6.w, foldid: fold, lambda, typeMeasure: "mse", grouped: false, thresh: 1e-14 }), p6.g_mse_ungrouped);
  });
  it("sums the binomial mse and mae over both classes and the multinomial ones over the classes (half and a third of R's)", () => {
    cvClose(cvGlmnet(x, p6.yb, { family: "binomial", weights: p6.w, foldid: fold, lambda, typeMeasure: "mse", thresh: 1e-14 }), p6.b_mse);
    cvClose(cvGlmnet(x, p6.yb, { family: "binomial", foldid: fold, lambda, typeMeasure: "mae", thresh: 1e-14 }), p6.b_mae);
    // (nzero: the columns with a coefficient in some class; it summed the classes' counts)
    cvClose(cvGlmnet(x, p6.ym, { family: "multinomial", foldid: fold, lambda, typeMeasure: "mae", thresh: 1e-14 }), p6.m_mae);
  });
  it("takes lambda.1se as the largest lambda within one standard error (it took the smallest)", () => {
    const cv = cvGlmnet(x, p6.yg, { foldid: fold, thresh: 1e-14 });
    close([cv.lambdaMin, cv.lambda1se], [p6.g_auto.lambda_min, p6.g_auto.lambda_1se], 1e-9);
  });
  it("replaces a measure the family has not, with R's warning (a gaussian misclassification error was computed)", () => {
    const cv = cvGlmnet(x, p6.yg, { foldid: fold, lambda, typeMeasure: "class", thresh: 1e-14 });
    expect(cv.name).toBe("mse");
    expect(cv.warnings).toEqual([p6.g_class.warnings].flat());
    cvClose(cv, p6.g_class);
    expect(cvGlmnet(x, p6.ym, { family: "multinomial", foldid: fold, lambda, typeMeasure: "auc" }).warnings).toContain("Only deviance, class, mse, mae available as type.measure for Multinomial models; deviance used instead");
  });
  it("fits a grouped multinomial model with an upper limit of 0 (the classes were centered: every column 0)", () => {
    const f = glmnet(x, p6.ym, { family: "multinomial", typeMultinomial: "grouped", upperLimits: 0, lambda: [0.1, 0.02], thresh: 1e-14 }) as unknown as { beta: Record<string, number[][]>; devRatio: number[]; converged: boolean[] };
    expect(f.converged.every(Boolean)).toBe(true);
    // R's beta by class, each column-major (columns by lambda): at each lambda R's coefficients within 1e-6, or R short
    // of the optimum there (its penalized objective, with rStats.js's intercepts, above rStats.js's: at the second
    // lambda R's coefficient 1e-6 off, its objective 3e-13 above)
    const rb = num(p6.m_grouped_upper0.beta), fm = f as unknown as { a0: number[][] };
    const input = { x, y: p6.ym }, opts = { family: "multinomial", "type.multinomial": "grouped" };
    for (const [m, lam] of [0.1, 0.02].entries()) {
      const js = ["a", "b", "c"].map((k) => f.beta[k]!.map((col) => col[m]!)), rs = [0, 1, 2].map((k) => [0, 1, 2].map((j) => rb[k * 6 + m * 3 + j]!));
      const agree = js.flat().every((v, i) => Math.abs(v - rs.flat()[i]!) <= 1e-6 * Math.max(...rs.flat().map(Math.abs)));
      const a0 = fm.a0.map((row) => row[m]!);
      expect(agree || multinomialObjective(input, opts, lam, a0, js) < multinomialObjective(input, opts, lam, a0, rs), `lambda ${lam}`).toBe(true);
      // (dev.ratio near R's 0.3704 and 0.5348, where every column was 0 before: R's is the one stopped short)
      expect(Math.abs(f.devRatio[m]! - num(p6.m_grouped_upper0.dev_ratio)[m]!)).toBeLessThan(1e-3);
    }
  });
  it("finishes a multinomial cross-validation with limits that bind (the KKT residual ignored the limits: maxit passes per lambda)", () => {
    const t0 = performance.now();
    const cv = cvGlmnet(x, p6.ym, { family: "multinomial", foldid: fold, lowerLimits: 0, upperLimits: 0, lambda, typeMeasure: "mae" });
    noteTime(performance.now() - t0, 5000);
    expect(cv.cvm.every(Number.isFinite)).toBe(true);
  });
  it("gives R's errors for limits of the wrong sign (an upper limit below 0 was taken)", () => {
    expect(() => glmnet(x, p6.yg, { upperLimits: -0.5 })).toThrow("Upper limits should be non-negative");
    expect(() => glmnet(x, p6.yg, { lowerLimits: 0.5 })).toThrow("Lower limits should be non-positive");
  });
  it("standardizes by the standard deviation about the mean without an intercept (the root mean square about 0 was 0.06 to 0.14 off)", () => {
    const d = JSON.parse(readFileSync(new URL("../experiments/check1351-p3p-glmnetnoint1.txt", import.meta.url), "utf8")) as Record<string, any>;
    for (const [fam, y] of [["gaussian", d.yg], ["poisson", d.yp]] as const) for (const alpha of [1, 0.5]) for (const weighted of [false, true]) {
      const f = glmnet(d.x, y, { family: fam, alpha, intercept: false, lambda: [0.5, 0.1, 0.01], thresh: 1e-14, ...(weighted ? { weights: d.w } : {}) });
      close(f.beta.flat(), num(d[`${fam}_a${alpha}_w${weighted ? "TRUE" : "FALSE"}`].beta), 1e-6);
    }
  });
  it("halves an IRLS step that raises the objective (case 206 of the experiment: a column near 1e294 and a weight of 1e8 alternated, dev.ratio NaN)", () => {
    const xs = [[1.4305114746093751e294, -0.5, -2], [-4.7683715820312503e293, 0.5, 0.5], [4.7683715820312504e295, 0, -2.5], [9.5367431640625005e293, -1, -2.5], [9.5367431640625005e293, -1, -1]];
    const f = glmnet(xs, [1, 0, 0, 1, 1], { family: "binomial", lambdaMinRatio: 0.5, standardize: false, dfmax: 2, weights: [1, 1e8, 4, 5, 2],
      offset: [0.21, 0.117, -0.068, 0.277, -0.202], lowerLimits: -1, upperLimits: 2 });
    expect(f.converged.every(Boolean)).toBe(true);
    expect(f.devRatio.every(Number.isFinite)).toBe(true);
  });
  it("reports no coefficient as nonzero where df does not count it (a -3e-16 residue at the first lambda; R's [] at s 2, case 744)", () => {
    const c = (JSON.parse(readFileSync(new URL("../experiments/fuzz1351-regression-glmnet.json", import.meta.url), "utf8")) as { cases: { fn: string; input: { x: unknown[][]; y: unknown }; opts: Record<string, unknown>; r: { value: Record<string, unknown> } }[] }).cases
      .find((e) => e.fn === "predict.glmnet" && e.opts.type === "nonzero" && num(e.opts.s)[0] === 2 && num(e.input.x[0]![0])[0]! > 1e8)!;
    const f = glmnet(c.input.x.map((r) => num(r)), num(c.input.y));
    expect(f.beta[0]!.every((v) => v === 0)).toBe(true);
    expect(glmnetPredict(f, [num(c.input.x[0])], { s: 2, type: "nonzero" })).toEqual([[]]);
    expect(num(c.r.value.lengths)).toEqual([0]);
  });
});

describe("clm, polr and cv.glmnet: the fixes of 1.35.1 P3 p3r (R's values: experiments/check1351-p3p-ordinal-seed15-cases.json, check1351-p3r-*)", () => {
  type Case = { fn: string; input: Record<string, unknown>; opts: Record<string, unknown>; r: { value: Record<string, unknown>; warnings: string[] } };
  const s15 = (json("check1351-p3p-ordinal-seed15-cases.json") as { cases: Record<string, Case> }).cases;
  const s16 = (json("check1351-p3r-ordinal-seed16-cases.json") as { cases: Record<string, Case> }).cases;
  const strs = (v: unknown): (string | null)[] => [v].flat().map((x) => (x === "NA" ? null : String(x)));
  const frame = (i: Record<string, unknown>): Record<string, (number | string | null)[]> => {
    const d: Record<string, (number | string | null)[]> = { y: strs(i.y), x1: num(i.x1), x2: num(i.x2), g: strs(i.g) };
    for (const k of ["x3", "w", "o"]) if (i[k] !== undefined) d[k] = num(i[k]);
    return d;
  };
  it("clm reaches the maximum under a weight of 1e8 (the regularisation's 1 was not in the scaled weights' units: code 1 at a log-likelihood of -17548.6; seed 1351015 #2331)", () => {
    const c = s15["2331"]!;
    const f = clm("y ~ x1 + g + x3", frame(c.input), { threshold: "equidistant", nominal: "~ x2", contrasts: { g: "contr.sum" }, weights: num(c.opts.weights) });
    expect(f.convergence.code).toBe(0);
    close([f.logLik], num(c.r.value.logLik), 1e-9);
    close(f.coefficients.slice(0, 7), num(c.r.value.coefficients).slice(0, 7), 1e-6);
  });
  it("polr gives the warning of R's starting glm on fractional weights (\"non-integer #successes in a binomial glm!\"; seed 1351015 #568)", () => {
    const c = s15["568"]!;
    // (and that of separated data since 1.52.2, which R does not have)
    const f = polr("y ~ x1 + g + x3", frame(c.input), { maxit: 500, weights: "w", offset: num(c.opts.offset), levels: { g: ["c", "a", "b"] } });
    expect(f.warnings).toEqual([...c.r.warnings as string[], "the data are separated: some coefficients have no finite maximum likelihood estimate"]);
  });
  it("polr reaches the maximum under a weight of 1e8 (its score tolerance grew with the total weight: a deviance 5.3e-5 above R's; seed 1351016 #625, experiments/check1351-p3r-polrdev2.txt)", () => {
    const c = s16["625"]!;
    const f = polr("y ~ x1 + g + x3", frame(c.input), { weights: "w", levels: { g: ["c", "a", "b"] } });
    close([f.deviance], num(c.r.value.deviance), 1e-10);
    close(Object.values(f.coefficients), num(c.r.value.coefficients), 1e-6);
  });
  const glmnetCases = (json("fuzz1351-regression-glmnet.json") as { cases: (Case & { set: number; seed: number })[] }).cases;
  const glmnetCase = (set: number, seed: number): Case => glmnetCases.find((c) => c.fn === "cv.glmnet" && c.set === set && c.seed === seed)!;
  it("counts a multinomial nzero as R: ungrouped the median over the classes (case 437 with x1 set to 0, R 0 0 1: experiments/check1351-p3r-glmnetnzero1.txt), grouped the rows with the intercepts' (probe6's data, R 2 2 2 3 4)", () => {
    const c = glmnetCase(1351002, 1166756221);
    const x = (c.input.x as unknown[][]).map((r) => num(r).map((v, j) => (j === 0 ? 0 : v)));
    const o = c.opts;
    const cv = cvGlmnet(x, strs(c.input.y) as string[], {
      family: "multinomial", typeMultinomial: "ungrouped", typeMeasure: "deviance", grouped: true, standardize: false, intercept: true, dfmax: 2, fdev: 2, devmax: 0.5,
      lambda: num(o.lambda), weights: num(o.weights), penaltyFactor: num(o["penalty.factor"]), lowerLimits: -1, foldid: num(o.foldid), thresh: 1e-14,
    });
    expect(cv.nzero).toEqual([0, 0, 1]);
    const p6 = json("check1351-p3p-glmnetprobe6.txt") as Record<string, unknown>;
    const g = cvGlmnet(p6.x as number[][], p6.ym as string[], { family: "multinomial", typeMultinomial: "grouped", foldid: p6.fold as number[], lambda: p6.lambda as number[], thresh: 1e-14 });
    expect(g.nzero).toEqual([2, 2, 2, 3, 4]);
  });
  it("keeps cv.glmnet's whole master path where a fold's path is shorter (it was cut to the shortest: 6 lambdas against R's 100; case 313, experiments/check1351-p3r-glmnetfoldlen1.txt)", () => {
    const c = glmnetCase(1351001, 1531596843);
    const o = c.opts;
    const cv = cvGlmnet((c.input.x as unknown[][]).map((r) => num(r)), num(c.input.y), {
      typeMeasure: "deviance", grouped: true, alpha: 0, standardize: true, dfmax: 2, fdev: 0, weights: num(o.weights), lowerLimits: 0, upperLimits: 2, foldid: num(o.foldid), thresh: 1e-14,
    });
    expect(cv.lambda.length).toBe(num(c.r.value.lambda).length);
    close(cv.cvm, num(c.r.value.cvm), 1e-6);
  });
});
