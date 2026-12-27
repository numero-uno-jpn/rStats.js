// Faults found by the continuous comparison with R (experiments/night-1227/log.ja.md)
import { describe, expect, it } from "vitest";
import { clogit, coxph, crr, rma, survfit } from "../src/index.js";
import { coxme } from "../src/entries/mixed.js";
import { rq } from "../src/models/rq.js";

const close = (a: number, b: number, rel = 1e-9): void => expect(Math.abs(a / b - 1)).toBeLessThan(rel);

describe("a covariate with one value within every risk set", () => {
  const base = { h: ["p", "p", "p", "d", "d", "d"], status: [1, 1, 1, 0, 0, 1], time: [1.4, 3.4, 38, 70, 32, 140] };
  it.each([[3, 2], [0.3, 0.2], [0.00003, 0.00002], [5, 5.1], [0, -0.1], [300000.1, 200000.1]])("coxph gives NaN whatever its units (%d, %d)", (a, b) => {
    const fit = coxph("Surv(time, status) ~ x + strata(h)", { ...base, x: [a, a, a, a, a, b] });
    expect(fit.coefficients).toEqual([NaN]);
    expect(fit.se).toEqual([0]);
    // the curve is that without the covariate (R's for 3 and 2)
    survfit(fit).stdErr[0]!.forEach((v, i) => expect(v).toBeCloseTo([0, 0, 1, 1 / 3, 0.6009252125773316, 7 / 6][i]!, 12));
  });

  it("coxph with start: a value that differs only in rows never at risk together", () => {
    const start = [0, 0, 3, 3], time = [2, 3, 5, 6], status = [1, 1, 1, 1];
    expect(coxph(time, status, [[0.1], [0.1], [0.7], [0.7]], { start }).coefficients).toEqual([NaN]);
    // one more row over both periods, and it is estimable
    expect(coxph([...time, 6], [...status, 0], [[0.1], [0.1], [0.7], [0.7], [0.3]], { start: [...start, 0] }).coefficients[0]).not.toBeNaN();
  });

  it("the other coefficients are those of the fit without it", () => {
    const z = [3, 1, 4, 1.5, 5, 9, 2, 6], time = [3, 5, 7, 2, 9, 4, 6, 8], status = [1, 1, 0, 1, 1, 1, 1, 0], strata = [1, 1, 1, 1, 2, 2, 2, 2];
    const both = coxph(time, status, z.map((v, i) => [strata[i]! * 0.1 + 0.1, v]), { strata }), alone = coxph(time, status, z.map((v) => [v]), { strata });
    expect(both.coefficients[0]).toBeNaN();
    close(both.coefficients[1]!, alone.coefficients[0]!);
    close(both.se[1]!, alone.se[0]!);
  });

  it("clogit: a variable the sets are matched on", () => {
    const strata = [1, 1, 1, 2, 2, 2, 3, 3, 3];
    expect(clogit([1, 0, 0, 1, 0, 0, 1, 0, 0], strata.map((s) => [s * 0.3 + 0.1]), strata).coefficients).toEqual([NaN]);
  });

  it("crr and coxme stop, as for a constant", () => {
    const time = [1, 2, 3, 4, 5, 6, 7, 8], status = [0, 1, 2, 1, 1, 2, 1, 0], z = [3, 1, 4, 1, 5, 9, 2, 6];
    for (const c of [0.7, 0.5, 0.3]) expect(() => crr(time, status, time.map((_, i) => [i === 0 ? 0.1 : c]))).toThrow(/exactly singular/);
    expect(() => crr(time, status, z.map((v, i) => [v, i === 0 ? 0.1 : 0.7]))).toThrow("U[2, 2]");
    const d = { t: [3, 5, 7, 2, 9, 4, 6, 8, 1, 10, 11, 12], e: [1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1], s: [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3], g: [..."abababababab"] };
    for (const k of [0.1, 0.3, 1]) expect(() => coxme("Surv(t, e) ~ x + strata(s) + (1 | g)", { ...d, x: d.s.map((v) => v * k + 0.1) })).toThrow("one value within every risk set");
    expect(() => coxme("Surv(t, e) ~ k + (1 | g)", { ...d, k: d.t.map(() => 0.7) })).toThrow("is a constant");
  });
});

describe("rma where a few studies are far more precise than the others", () => {
  it("the standard error of tau2 (70 digits)", () => {
    close(rma([1.3, 6.4], [0.0001, 54000], { method: "REML" })["se.tau2"], 38183.7662548);
    const data = { x1: [4.5, 5, 5.1, 3.9], g: ["drug", "drug", "placebo", "placebo"] };
    close(rma([0.3, 1.3, 0, 0.4], [0.000001, 1.8, 0.48, 0.04], { data, mods: "~ x1 + g", method: "REML" })["se.tau2"], 1.13890276723);
    for (const v of [1e-2, 1e-4, 1e-6, 1e-8, 1e-12]) close(rma([1.3, 1.4], [v, 10], { method: "REML" })["se.tau2"], (10 + v) / Math.SQRT2);
  });

  it("DerSimonian-Laird does not depend on the scale of the estimates, nor on how small a variance is", () => {
    const yi = [-1.7, -0.22, -1.94, -0.37, -1.25], vi = [3.1, 0.0908, 1.81, 22.6], x = [3.2, 2.4, 3.4, 1.3, 0.8];
    const fit = (v: number, k = 1) => rma(yi.map((y) => y * k), [v, ...vi].map((s) => s * k * k), { mods: x.map((m) => [m]), method: "DL" });
    const limit = fit(1e-9);
    for (const v of [1e-10, 1e-12, 1e-15]) {
      expect(Math.abs(fit(v).tau2 - limit.tau2)).toBeLessThan(1e-6 * limit["se.tau2"]);
      close(fit(v)["se.tau2"], limit["se.tau2"], 1e-6);
    }
    close(fit(1e-12, 1024)["se.tau2"] / 2 ** 20, limit["se.tau2"], 1e-6);
  });

  it("Sidik-Jonkman with equal estimates: 0 for tau2 and its standard error, as metafor", () => {
    const fit = rma([0.1, 0.1], [0.15, 0.11], { method: "SJ" });
    expect([fit.tau2, fit["se.tau2"]]).toEqual([0, 0]);
  });
});

describe("rq with many coefficients", () => {
  /** Normal data with a true slope of 1 for each of p covariates, from a fixed linear congruential sequence */
  const data = (n: number, p: number): { d: Record<string, number[]>; formula: string } => {
    let u = 11;
    const unif = (): number => (u = (Math.imul(u, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    const normal = (): number => Math.sqrt(-2 * Math.log(1 - unif())) * Math.cos(2 * Math.PI * unif());
    const names = Array.from({ length: p }, (_, j) => `x${j}`);
    const d: Record<string, number[]> = Object.fromEntries(names.map((k) => [k, Array.from({ length: n }, normal)]));
    d.y = Array.from({ length: n }, (_, i) => names.reduce((s, k) => s + d[k]![i]!, 0) + normal());
    return { d, formula: `y ~ ${names.join(" + ")}` };
  };

  it("the default does not end in an error after 100 steps; the minimum is the interior point's", () => {
    for (const [n, p] of [[300, 12], [150, 20]] as const) {
      const { d, formula } = data(n, p);
      for (const tau of [0.25, 0.5]) {
        const fit = rq(formula, d, { tau }), other = rq(formula, d, { tau, method: "fn" });
        close(fit.rho as number, other.rho as number, 1e-10);
        expect(fit.warnings).toEqual([]);
      }
    }
    // (the walk of these takes more than 100 steps: with maxit 100, as the default was until 1.49.3, it is an error)
    const { d, formula } = data(150, 20);
    expect(() => [0.25, 0.5].map((tau) => rq(formula, d, { tau, maxit: 100 }))).toThrow("within maxit");
  });

  it("a limit that is given is kept", () => {
    const { d, formula } = data(300, 12);
    expect(() => rq(formula, d, { maxit: 5 })).toThrow("within maxit");
  });
});

describe("the curves of a Cox model for a row far above the centre of the linear predictor", () => {
  // (R's curve is 1 up to the last event and 0.169 there; with x1 - 37 it is this one. experiments/night-1227/cox-curve-power.R)
  const d = {
    x1: [36.1, 36.5, 36.2, 36.6, 36.4, 36.6, 37.1, 37, 36.9, 36.8, 37, 36.2, 36.9, 37.2, 36.6, 35.9, 36.2, 36.9, 36.7, 37, 37, 36.9, 37.4, 36.1, 36.4, 37, 37, 36.3, 37.5, 36.6, 36.9, 37.3, 37.2, 36.6, 36.7, 36.3, 37, 38, 36.4, 37, 37.1],
    h: ["low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control"],
    time: [96, 14.8, 157.3, 15.2, 123.3, 5.1, 250, 71.4, 15.7, 112.7, 41.4, 95.8, 51.5, 21, 0.7, 66.6, 3.8, 13, 64.3, 38.5, 164.1, 89.6, 41.8, 272.9, 213.3, 54.8, 81.7, 137.4, 67.6, 28.4, 55, 88.7, 51.2, 38.3, 16.7, 94.5, 149.5, 10, 13.2, 111.3, 0.1],
    status: [0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0],
  };
  it.each([0, 37])("does not depend on the origin of the covariate (%d)", (origin) => {
    const fit = coxph("Surv(time, status) ~ x1 + h + x1:h", { ...d, x1: d.x1.map((v) => v - origin) });
    const { surv } = survfit(fit, { newdata: { x1: [36.15 - origin], h: ["control"] } });
    close(surv[0]!.at(-1)!, 0.23803545052350, 1e-8);
    close(surv[0]!.at(-3)!, 0.72628481422983, 1e-8);
  });
});
