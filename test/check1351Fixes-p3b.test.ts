// Regression tests of the fixes of 1.35.1 P3b (/regression, briefs/check-1.35.1/p3b-done.ja.md), found by the
// comparisons with R on covering arrays (test/fuzz1351-regression-*.test.ts). R's values: experiments/check1351-p3b-*.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nls, psiBisquare, psiHampel, psiHuber, rlm, SSgompertz, SSweibull } from "../src/entries/regression.js";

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
