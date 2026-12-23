import { describe, expect, it } from "vitest";
import { clogit, crr, predictCrr, survreg, survregPredict, survregResiduals, type DataFrame, type SurvregPredictionResult } from "../src/index.js";
import { tobit, tobitSummary } from "../src/models/tobit.js";

// A model with an intercept (or a baseline) and x, x^2 or products of x spans the same columns wherever the origin of x
// is and whatever its unit: its likelihood, predictions, their standard errors and the tests of the highest terms are
// those of the fit at the origin.
const generator = (seed: number) => (): number => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
const make = (seed: number, half: number, n = 90) => {
  const r = generator(seed);
  const pick = <T,>(f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
  const x = pick(() => Math.round((2 * r() - 1) * half * 10) / 10),
    x2 = pick(() => Math.round((2 * r() - 1) * half * 10) / 10),
    z = pick((i) => i % 2),
    g = pick((i) => "abc"[i % 3]!),
    s = pick(() => (r() < 0.5 ? "u" : "v"));
  const time = pick((i) => Math.round(1000 * (0.01 - 10 * Math.log(r()) * Math.exp((-0.5 * x[i]!) / half - 0.4 * z[i]!))) / 1000);
  const status = pick(() => (r() < 0.7 ? 1 : 0));
  return { x, x2, z, g, s, time, status };
};
const far = [[100, 1], [2000, 1], [5000, 1], [45000, 1], [45000, 86400], [45000, 1e-6], [2.46e6, 1]] as const;
/** The digits the column x^2 (or x * x2) itself holds at this origin, with a margin */
const digits = (origin: number, half: number): number => Math.max(1e-7, 1e-13 * (origin / half) ** 2);
const near = (got: readonly number[], want: readonly number[], tol: number): void => {
  expect(got.length).toBe(want.length);
  got.forEach((v, i) => expect(Math.abs(v - want[i]!)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(want[i]!))));
};

describe("survreg: the fit does not depend on the origin and unit of a covariate", () => {
  const forms = ["x + I(x^2)", "(x + I(x^2)) * z", "x * x2", "x * x2 * z", "x * z * g + strata(s)", "x + I(x^2) + strata(s)", "x * z + cluster(g)"];
  it.each(forms.flatMap((f) => [3, 15].map((h) => [f, h] as const)))("%s, half-range %d", (form, half) => {
    const d = make(form.length + half, half);
    const at = (o: number, u: number) => {
      const q = (v: number): number => (v + o) * u;
      const fit = survreg(`Surv(time, status) ~ ${form}`, { ...d, x: d.x.map(q), x2: d.x2.map(q) }, { dist: "weibull" });
      const nd = { x: [-half / 2, 0, half].map(q), x2: [half / 3, 0, -half].map(q), z: [0, 1, 1], g: ["a", "b", "c"], s: ["u", "v", "u"] };
      const p = survregPredict(fit, { newdata: nd as DataFrame, type: "uquantile", p: 0.4, seFit: true }) as SurvregPredictionResult;
      return { fit, p, ld: survregResiduals(fit, { type: "ldcase" }) as number[] };
    };
    const a = at(0, 1);
    for (const [o, u] of far) {
      const b = at(o, u),
        tol = 10 * digits(o, half);
      expect(b.fit.coefficients.every(Number.isFinite)).toBe(true);
      expect(b.fit.warnings).toEqual(a.fit.warnings);
      expect(b.fit.iter).toBe(a.fit.iter);
      near([b.fit.loglik[1]], [a.fit.loglik[1]], tol);
      near(b.p.fit as number[], a.p.fit as number[], tol);
      near(b.p.seFit as number[], a.p.seFit as number[], tol);
      near(b.ld, a.ld, tol);
    }
  });
  it("the standard errors of x + x^2 at 45000 (review S1) and without an intercept", () => {
    const d = make(3, 3);
    const se = (o: number) =>
      (survregPredict(survreg("Surv(time, status) ~ x + I(x^2)", { ...d, x: d.x.map((v) => v + o) }), { newdata: { x: [o - 2, o, o + 3] }, type: "response", seFit: true }) as SurvregPredictionResult).seFit as number[];
    near(se(45000), se(0), 1e-5);
    const two = survreg(d.time, d.status, d.x.map((v, i) => [1, v, d.x2[i]!]), { intercept: false }),
      two45 = survreg(d.time, d.status, d.x.map((v, i) => [1, v + 45000, d.x2[i]! + 45000]), { intercept: false });
    near([two45.loglik[1], ...two45.coefficients.slice(1), ...two45.se.slice(1)], [two.loglik[1], ...two.coefficients.slice(1), ...two.se.slice(1)], 1e-8);
  });
  it("starting values are those of the design's coefficients", () => {
    const d = make(8, 15), e = { ...d, x: d.x.map((v) => v + 45000) };
    const m = survreg("Surv(time, status) ~ x * z", e);
    const again = survreg("Surv(time, status) ~ x * z", e, { init: [...m.coefficients, Math.log(m.scale[0]!)] });
    expect(again.iter).toBeLessThanOrEqual(2);
    near([again.loglik[1]], [m.loglik[1]], 1e-10);
  });
  it("an exact alias is dropped at every origin", () => {
    const d = make(5, 15);
    for (const o of [0, 2000, 45000, 2.46e6]) {
      const x = d.x.map((v) => v + o);
      const m = survreg("Surv(time, status) ~ x + z + y + I(x^2)", { ...d, x, y: x.map((v, i) => 0.3 * v + 7 * d.z[i]!) });
      expect(m.coefficients.map(Number.isNaN)).toEqual([false, false, false, true, false]);
    }
  });
  it("a separated group: the likelihood is that at the origin", () => {
    // in group c the only event is at the least x: the slope there grows without bound
    const x = [-10.3, -30.3, 61, -5.3, 10.1, 8.2, 43.8, 8.1, 54.5, -4.4, -24.2, 25.4, 8, -25.8, -18, 3, -12, 30, 17, -20, 5, -7];
    const g = [..."bbbbbbbbbb", ..."ccccc", ..."aaaaaaa"];
    const time = [1.23, 4.83, 2.61, 2.5, 4.06, 6.45, 0.33, 2.59, 13.27, 0.42, 11.37, 18.55, 3.3, 3.13, 11.96, 1, 7, 2, 5, 3, 8, 4];
    const status = [0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1];
    const at = (o: number) => survreg("Surv(time, status) ~ x * g", { time, status, g, x: x.map((v) => v + o) });
    const a = at(0);
    for (const o of [2000, 45000]) near([at(o).loglik[1]], [a.loglik[1]], 1e-7);
  });
});

describe("tobit far from the origin", () => {
  it.each([3, 15])("predictions, the Wald test and dfbetas, half-range %d", (half) => {
    const d = make(21 + half, half);
    const y = d.x.map((v, i) => v / half + d.z[i]! + Math.log(d.time[i]!) / 4);
    const at = (o: number, k = 1) => {
      const fit = tobit("y ~ (x + I(x^2)) * z", { y: y.map((v) => v * k), z: d.z, x: d.x.map((v) => v + o) });
      const p = survregPredict(fit, { newX: [[o - 1, (o - 1) ** 2, 0, 0, 0], [o + 2, (o + 2) ** 2, 1, o + 2, (o + 2) ** 2]], seFit: true }) as SurvregPredictionResult;
      return { ll: fit.loglik[1], se: (p.seFit as number[]).map((v) => v / k), wald: tobitSummary(fit).wald!.statistic };
    };
    const a = at(0);
    for (const [o, k] of [[2000, 1], [45000, 1], [45000, 2 ** 40]] as const) {
      const b = at(o, k);
      if (k === 1) near([b.ll], [a.ll], 1e-6);
      near(b.se, a.se, 1e-5);
      near([b.wald], [a.wald], 1e-5);
    }
  });
});

describe("crr: the fit does not depend on the origin and unit of a covariate", () => {
  const forms: Record<string, (x: number, z: number) => number[]> = { "x + x^2": (x) => [x, x * x], "x * z": (x, z) => [x, z, x * z], "(x + x^2) * z": (x, z) => [x, x * x, z, x * z, x * x * z] };
  it.each(Object.keys(forms).flatMap((f) => [3, 15].map((h) => [f, h] as const)))("%s, half-range %d", (form, half) => {
    const d = make(form.length + half, half, 60), cause = d.status.map((v, i) => (v === 0 ? 0 : i % 5 < 3 ? 1 : 2));
    const at = (o: number, u: number) => {
      const row = (v: number, z: number): number[] => forms[form]!((v + o) * u, z);
      const fit = crr(d.time, cause, d.x.map((v, i) => row(v, d.z[i]!)));
      return { fit, p: predictCrr(fit, [row(-half / 2, 0), row(half, 1)]).at(-1)!.slice(1) };
    };
    const a = at(0, 1);
    expect(a.fit.converged).toBe(true);
    for (const [o, u] of far) {
      const b = at(o, u),
        tol = Math.max(2e-5, 10 * digits(o, half));
      expect(b.fit.converged).toBe(true);
      near([b.fit.loglik, b.fit.z!.at(-1)!, ...b.p], [a.fit.loglik, a.fit.z!.at(-1)!, ...a.p], tol);
    }
  });
  it("a covariate that varies with time (cov2)", () => {
    const d = make(4, 3, 60), cause = d.status.map((v, i) => (v === 0 ? 0 : i % 5 < 3 ? 1 : 2));
    const at = (o: number) => crr(d.time, cause, d.z.map((v) => [v]), { cov2: d.x.map((v) => [v + o, (v + o) ** 2]), tf: (t) => t.map((v) => [Math.log(v + 1), Math.log(v + 1)]) });
    const a = at(0), b = at(45000);
    expect(b.converged).toBe(true);
    near([b.loglik, b.z!.at(-1)!], [a.loglik, a.z!.at(-1)!], 2e-5);
  });
});

describe("clogit, exact", () => {
  const sets = Array.from({ length: 60 }, (_, i) => Math.floor(i / 3));
  it.each([1, 2, 3, 4])("x * z and x + x^2 far from 0, data set %d", (seed) => {
    const d = make(seed, 10, 60);
    for (const row of [(x: number, z: number) => [x, z, x * z], (x: number) => [x, x * x]]) {
      const at = (o: number) => clogit(d.status, d.x.map((v, i) => row(v + o, d.z[i]!)), sets);
      const a = at(0);
      for (const o of [2000, 45000, 2.46e6]) {
        const b = at(o);
        expect(b.coefficients.every(Number.isFinite)).toBe(true);
        expect(b.warnings).toEqual(a.warnings);
        near([b.loglik[1], b.wald, b.z.at(-1)!], [a.loglik[1], a.wald, a.z.at(-1)!], 1e-4);
      }
    }
  });
  it("separated sets warn at every origin, with as many iterations as they need", () => {
    // R: experiments/fix1492/P4/01-clogit-separated.txt (z2)
    const y = Array.from({ length: 24 }, (_, i) => (i % 3 === 0 ? 1 : 0)), g = y.map((_, i) => Math.floor(i / 3));
    const z = [1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1, 0, 0];
    const x = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4, 6, 2, 6, 4];
    for (const o of [0, 2000, 45000]) {
      const at = (iterMax: number, product: boolean) => clogit(y, x.map((v, i) => (product ? [z[i]!, v + o, z[i]! * (v + o)] : [z[i]!, v + o])), g, { control: { iterMax } });
      const m = at(100, false);
      near([...m.coefficients, m.loglik[1], m.iter], [22.47945, -0.204375, -2.799258683, 21], 1e-6);
      expect(m.warnings).toEqual(["Loglik converged before variable  1 ; beta may be infinite. "]);
      expect(at(20, false).warnings).toEqual(["Ran out of iterations and did not converge"]);
      expect(at(100, true).warnings).toHaveLength(1);
      expect(at(20, true).warnings).toHaveLength(1);
    }
  });
});
