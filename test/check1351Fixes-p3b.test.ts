// Regression tests of the fixes of 1.35.1 P3b (/regression, briefs/check-1.35.1/p3b-done.ja.md), found by the
// comparisons with R on covering arrays (test/fuzz1351-regression-*.test.ts). R's values: experiments/check1351-p3b-*.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loglm, nls, nlsVcov, polr, psiBisquare, psiHampel, psiHuber, rlm, rq, rqPredict, rqPredictInterval, rqSummary, SSgompertz, SSweibull } from "../src/entries/regression.js";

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
