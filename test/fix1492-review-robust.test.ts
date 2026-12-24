// 1.49.2, block J4: nls, rq, glm, rlm, gee, splines (experiments/review3/robust.md)
import { describe, expect, it } from "vitest";
import { qf, qt } from "../src/index.js";
import { periodicSpline, polySpline, predictSpline } from "../src/models/splines.js";
import { nls, nlsConfint } from "../src/models/nls.js";
import { geeAnova, geeglm } from "../src/models/gee.js";
import { glm, glmPredict } from "../src/models/glm.js";
import { rlm, rlmSummary } from "../src/models/rlm.js";
import { rq, rqAnova, rqSummary } from "../src/models/rq.js";
import { SSasympOff, SSbiexp, SSgompertz, SSlogis, SSmicmen, SSweibull, getInitial } from "../src/models/selfStart.js";

const rel = (a: number, b: number, tol: number) => expect(Math.abs(a / b - 1)).toBeLessThan(tol);

describe("R1, R9: nlsConfint does not depend on the units", () => {
  const t = [0, 1, 2, 3, 4, 6, 8, 10, 12, 15], c = [4.9, 4.1, 3.2, 2.75, 2.2, 1.4, 1.05, 0.6, 0.45, 0.2];
  /** Residual sum of squares of a exp(-b t) with b given: `a` has a closed form */
  const rss = (b: number, y: number[]) => {
    const e = t.map((v) => Math.exp(-b * v));
    const a = e.reduce((s, v, i) => s + v * y[i]!, 0) / e.reduce((s, v) => s + v * v, 0);
    return y.reduce((s, v, i) => s + (v - a * e[i]!) ** 2, 0);
  };
  for (const k of [1, 1e-3, 1e-6, 1e-7, 1e-12, 1e6]) {
    it(`y times ${k}`, () => {
      const y = c.map((v) => v * k);
      const f = nls("c ~ a*exp(-b*t)", { t, c: y }, { start: { a: 5 * k, b: 0.2 } });
      const ci = nlsConfint(f);
      expect(ci.warnings).toEqual([]);
      const f95 = qf(0.95, 1, 8);
      for (const b of ci.values[1]!) rel((rss(b, y) - f.deviance) / (f.deviance / 8), f95, 1e-7);
      rel(ci.values[1]![0]!, 0.193669, 1e-5);
      rel(ci.values[1]![1]!, 0.211978, 1e-5);
    });
  }
  it("a and K of the Michaelis-Menten model in any unit", () => {
    const conc = [0.02, 0.02, 0.06, 0.06, 0.11, 0.11, 0.22, 0.22, 0.56, 0.56, 1.1, 1.1];
    const rate = [76, 47, 97, 107, 123, 139, 159, 152, 191, 201, 207, 200];
    const ci = (kx: number, ky: number) => nlsConfint(nls("rate ~ Vm*conc/(K+conc)", { conc: conc.map((v) => v * kx), rate: rate.map((v) => v * ky) },
      { start: { Vm: 200 * ky, K: 0.05 * kx } }));
    const one = ci(1, 1);
    for (const [kx, ky] of [[1e-9, 1], [1, 1e-7], [1e-9, 1e-9], [1e9, 1e6]] as const) {
      const r = ci(kx, ky);
      expect(r.warnings).toEqual([]);
      for (const j of [0, 1]) {
        rel(r.values[0]![j]! / ky, one.values[0]![j]!, 1e-7);
        rel(r.values[1]![j]! / kx, one.values[1]![j]!, 1e-7);
      }
    }
  });
  it("a near-exact fit keeps its limits", () => {
    const y = t.map((v, i) => 5 * Math.exp(-0.2 * v) + 1e-9 * (i % 3 - 1));
    const f = nls("c ~ a*exp(-b*t)", { t, c: y }, { start: { a: 5, b: 0.2 } });
    const w = nlsConfint(f, { method: "wald" }).values[1]!, p = nlsConfint(f).values[1]!;
    // (the profile of a nearly linear problem is the Wald interval)
    rel((p[1] - p[0]) / (w[1] - w[0]), 1, 1e-3);
  });
});

describe("R7, R11: starts of falling and negative curves", () => {
  const x = Array.from({ length: 24 }, (_, i) => 0.6 + 0.5 * i);
  const noise = x.map((_, i) => 0.1 * Math.sin(5 * i));
  const add = (v: number[]) => v.map((a, i) => a + noise[i]!);
  it("a falling SSweibull: the smaller of the two minima, the same from nls and getInitial", () => {
    // (data of the report, rounded to 4 decimals)
    const xr = [0.6844, 1.074, 1.4088, 1.8808, 2.2552, 2.6018, 3.0209, 3.4816, 3.8489, 4.2144, 4.6972, 5.0241, 5.4016, 5.813, 6.2588, 6.687, 7.0315, 7.4427, 7.8038, 8.2603, 8.6078, 9.0447, 9.4698, 9.8287, 10.2936, 10.6456, 11.0946, 11.4489, 11.8522, 12.2816];
    const yr = [17.305, 17.2241, 16.5706, 15.6517, 14.8735, 14.4502, 13.4427, 12.7115, 12.3536, 11.9901, 10.914, 10.8859, 10.6983, 10.2911, 9.937, 9.7398, 9.5386, 9.5269, 9.4052, 9.4911, 9.3725, 9.4119, 9.6162, 9.1362, 9.345, 9.4156, 9.3608, 9.4256, 9.6023, 9.6479];
    for (const k of [1, 1000]) {
      const d = { x: xr, y: yr.map((v) => v * k) };
      const best = nls("y ~ SSweibull(x, A, D, l, p)", d, { start: { A: 9.4 * k, D: -8.5 * k, l: -2.44, p: 1.88 } });
      for (const g of [getInitial("y ~ SSweibull(x, A, D, l, p)", d), nls("y ~ SSweibull(x, A, D, l, p)", d).coefficients]) {
        for (const n of ["A", "D", "l", "p"]) rel(g[n]!, best.coefficients[n]!, 1e-6);
      }
    }
  });
  const cases: [string, number[], string[]][] = [
    ["SSlogis", SSlogis(x, -10, 5, 1.2).value, ["a", "m", "s"]],
    ["SSasympOff", SSasympOff(x, -10, -1, 0.3).value, ["a", "l", "c"]],
    ["SSbiexp", SSbiexp(x, -8, 0.5, -3, -1.8).value, ["a", "l", "b", "k"]],
    ["SSgompertz", SSgompertz(x, -10, 3, 0.6).value, ["a", "b", "c"]],
    ["SSmicmen", SSmicmen(x, -10, 3).value, ["v", "k"]],
    ["SSweibull", SSweibull(x, -10, -8, -2.5, 2).value, ["a", "d", "l", "p"]],
  ];
  const scaleNames: Record<string, number[]> = { SSlogis: [0], SSasympOff: [0], SSbiexp: [0, 2], SSgompertz: [0], SSmicmen: [0], SSweibull: [0, 1] };
  for (const [model, curve, names] of cases) {
    it(`${model} below 0 is the fit of -y with its asymptotes negated`, () => {
      const y = add(curve), f = `y ~ ${model}(x, ${names.join(", ")})`;
      const down = nls(f, { x, y }).coefficients, up = nls(f, { x, y: y.map((v) => -v) }).coefficients;
      names.forEach((n, i) => rel(down[n]!, scaleNames[model]!.includes(i) ? -up[n]! : up[n]!, 1e-5));
    });
  }
});

/**
 * The step of T(b) at which the rank test of "the coefficient of c is b" first passes the critical value, from the
 * definition: T(b) = -V'(b) / scale, V(b) the minimum over g of the check loss of y - b c - g o (`o` the other column;
 * the minimum is at a g that fits one row exactly). Returns the kink there and the one before it.
 */
function crossing(y: number[], c: number[], o: number[], tau: number, est: number, crit: number, dir: 1 | -1): [number, number] {
  const n = y.length;
  const V = (b: number) => {
    let m = Infinity;
    for (let k = 0; k < n; k++) {
      if (o[k] === 0) continue;
      const g = (y[k]! - b * c[k]!) / o[k]!;
      let s = 0;
      for (let i = 0; i < n; i++) { const r = y[i]! - b * c[i]! - g * o[i]!; s += r * (tau - (r < 0 ? 1 : 0)); }
      m = Math.min(m, s);
    }
    return m;
  };
  const ks: number[] = [];
  for (let i = 0; i < n; i++) {
    if (o[i] === 0 && c[i] !== 0) ks.push(y[i]! / c[i]!);
    for (let k = 0; k < i; k++) {
      const det = c[i]! * o[k]! - c[k]! * o[i]!;
      if (Math.abs(det) > 1e-12) ks.push((y[i]! * o[k]! - y[k]! * o[i]!) / det);
    }
  }
  const sorted = ks.filter((v) => (v - est) * dir > 1e-9).sort((a, b) => (a - b) * dir);
  const pts = [est, ...sorted.filter((v, i) => i === 0 || Math.abs(v - sorted[i - 1]!) > 1e-9)];
  const soo = o.reduce((s, v) => s + v * v, 0), sco = c.reduce((s, v, i) => s + v * o[i]!, 0);
  const scale = Math.sqrt(tau * (1 - tau) * c.reduce((s, v, i) => s + (v - (sco / soo) * o[i]!) ** 2, 0));
  let last: { b: number; t: number } | undefined;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!, e = pts[i + 1] ?? a + dir * (1 + Math.abs(a)), t = -(V(e) - V(a)) / (e - a) / scale;
    if (last !== undefined && Math.abs(t - last.t) < 1e-7) continue;
    if (dir < 0 ? t >= crit - 1e-9 : t <= -crit + 1e-9) return last === undefined ? [est, est] : [last.b, a];
    last = { b: a, t };
  }
  return [dir * Infinity, dir * Infinity];
}

describe("rq", () => {
  let s = 5;
  const u = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  const kinds: [string, (n: number) => { x: number[]; y: number[] }][] = [
    ["Likert y and x", (n) => { const x = Array.from({ length: n }, () => 1 + Math.floor(5 * u())); return { x, y: x.map((v) => Math.min(5, Math.max(1, Math.round(v / 2 + 3 * u())))) }; }],
    ["Likert y, continuous x", (n) => { const x = Array.from({ length: n }, () => Math.round(300 * u()) / 100); return { x, y: x.map((v) => Math.min(5, Math.max(1, Math.round(v / 2 + 3 * u())))) }; }],
    ["y with one decimal, two groups", (n) => ({ x: Array.from({ length: n }, (_, i) => i % 2), y: Array.from({ length: n }, () => Math.round(10 * u()) / 10) })],
  ];
  for (const [name, make] of kinds) {
    it(`R3: the rank intervals of tied data end where T(b) passes the critical value: ${name}`, () => {
      for (let rep = 0; rep < 60; rep++) {
        const n = [8, 12, 20][rep % 3]!, tau = [0.5, 0.25, 0.75, 0.9][Math.floor(rep / 3) % 4]!;
        const { x, y } = make(n), one = x.map(() => 1), crit = qt(0.95, n - 2) as number;
        const [a, b] = rqSummary(rq("y ~ x", { x, y }, { tau }), { se: "rank" }).coefficients;
        for (const [r, c, o] of [[a!, one, x], [b!, x, one]] as const) {
          for (const dir of [-1, 1] as const) {
            const v = (dir < 0 ? r.lower : r.upper)!;
            const [inner, outer] = crossing(y, c, o, tau, r.estimate, crit, dir);
            if (!Number.isFinite(outer)) { expect(v).toBe(outer); continue; }
            expect((v - inner) * dir).toBeGreaterThan(-1e-7);
            expect((outer - v) * dir).toBeGreaterThan(-1e-7);
          }
        }
      }
    });
  }
  it("R3: the report's data with two predictors; the order of the rows does not matter", () => {
    const y = [4, 5, 4, 1, 1, 1, 2, 6, 3, 2, 0, 2], x1 = [0, 3, 1, 3, 2, 2, 4, 1, 2, 0, 2, 0], x2 = [0, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0];
    const at = (idx: number[]) => rqSummary(rq("y ~ x1 + x2", { y: idx.map((i) => y[i]!), x1: idx.map((i) => x1[i]!), x2: idx.map((i) => x2[i]!) }, { tau: 0.75 })).coefficients;
    const a = at(y.map((_, i) => i)), b = at(y.map((_, i) => 11 - i));
    a.forEach((r, j) => {
      expect(r.lower!).toBeLessThanOrEqual(r.estimate);
      expect(r.upper!).toBeGreaterThanOrEqual(r.estimate);
      expect(b[j]!.lower!).toBeCloseTo(r.lower!, 9);
      if (Number.isFinite(r.upper!)) expect(b[j]!.upper!).toBeCloseTo(r.upper!, 9);
      else expect(b[j]!.upper).toBe(r.upper);
    });
  });
  it("R2: rqAnova tests the slopes whatever the place of the constant column, and needs one", () => {
    const n = 80, x = Array.from({ length: n }, () => Math.round(600 * u()) / 100), y = x.map((v) => 1 + v + (1 + v) * u());
    const d = { x, y, one: x.map(() => 1), two: x.map(() => 2), g: x.map((_, i) => (i % 2 ? "a" : "b")) };
    const F = (f: string) => rqAnova(rq(f, d, { tau: [0.25, 0.75] })).statistic;
    const right = F("y ~ x");
    for (const f of ["y ~ 0 + one + x", "y ~ 0 + x + one", "y ~ 0 + x + two"]) rel(F(f), right, 1e-8);
    expect(rqAnova(rq("y ~ 0 + x + one", d, { tau: [0.25, 0.75] }), false).map((r) => r.df)).toEqual([1]);
    for (const f of ["y ~ 0 + x", "y ~ 0 + g"]) expect(() => F(f)).toThrow(/requires an intercept/);
  });
  it("R12: method fn on small tied data whose interior point turns singular", () => {
    const d = { x: [0, 1, 2, 0, 0, 2, 1, 0, 2], z: [1, 1, 2, 2, 2, 1, 1, 1, 1], y: [1, 2, 1, 2, 0, 0, 0, 1, 0] };
    const fit = rq("y ~ x + z", d, { tau: 0.25, method: "fn" });
    const loss = (a: number, b: number, c: number) => d.y.reduce((t, v, i) => { const r = v - a - b * d.x[i]! - c * d.z[i]!; return t + r * (0.25 - (r < 0 ? 1 : 0)); }, 0);
    // the minimum over the planes through three rows
    let best = Infinity;
    for (let i = 0; i < 9; i++) for (let j = 0; j < i; j++) for (let k = 0; k < j; k++) {
      const [a, b, c] = [i, j, k].map((r) => [1, d.x[r]!, d.z[r]!, d.y[r]!]) as [number[], number[], number[]];
      const det = (p: number, q: number, r: number) => a[p]! * (b[q]! * c[r]! - b[r]! * c[q]!) - a[q]! * (b[p]! * c[r]! - b[r]! * c[p]!) + a[r]! * (b[p]! * c[q]! - b[q]! * c[p]!);
      const D = det(0, 1, 2);
      if (D !== 0) best = Math.min(best, loss(det(3, 1, 2) / D, det(0, 3, 2) / D, det(0, 1, 3) / D));
    }
    const [a, b, c] = Object.values(fit.coefficients) as number[];
    expect(loss(a!, b!, c!)).toBeCloseTo(best, 10);
  });
});

describe("rlm", () => {
  const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], y = [2.1, 3.9, 6.3, 7.8, 10.4, 11.9, 14.6, 15.7, 18.2, 25];
  const d = { x: [...x, 3, 5, 7, 8, 2, 4], y: [...y, 50, 0, 1, 2, 3, 4], w: [...x.map(() => 1), 0, 0, 0, 0, 0, 0] };
  for (const o of [{}, { scaleEst: "proposal 2" }, { method: "MM" }, { init: "lts" }, { psi: "bisquare" }, { wtMethod: "case" }] as const) {
    it(`R5: rows of weight 0 change nothing: ${JSON.stringify(o)}`, () => {
      const a = rlm("y ~ x", { x, y }, o), b = rlm("y ~ x", d, { ...o, weights: "w" });
      const A = rlmSummary(a).values, B = rlmSummary(b).values;
      expect(B).toEqual(A);
      expect(b.scale).toBe(a.scale);
      expect(b.fittedValues).toHaveLength(16);
      expect(b.residuals[10]!).toBeCloseTo(50 - (a.coefficients["(Intercept)"]! + 3 * a.coefficients.x!), 12);
    });
  }
  it("R5: MASS's fit of the ten rows (experiments/fix1492/J4/02-rlm-gee-glm.txt)", () => {
    const f = rlm("y ~ x", d, { weights: "w" });
    rel(f.coefficients.x!, 2.0593038187, 1e-4);
    rel(f.scale, 0.4115881781, 1e-3);
  });
});

describe("geeAnova", () => {
  // the data of experiments/fix1492/J4/02-rlm-gee-glm.R
  const X = [-0.96, -0.29, 0.26, -1.15, 0.2, 0.03, 0.09, 1.12, -1.22, 1.27, -0.74, -1.13, -0.72, 0.25, 0.15, -0.31, -0.95, -0.65, 1.22, 0.2, -0.58, -0.94, -0.2, -1.67, -0.48, -0.74, 1.16, 1.01, -0.07, -1.14, 0.9, 0.85, 0.73, 0.74, -0.35, 0.71, 1.3, 0.04, -0.98, 0.79, 0.79, -0.31, 1.7, -0.79, 0.35, -2.27, -0.16, 1.13];
  const Z = [-0.46, -0.9, 0.73, -0.81, 0.27, -1.74, -1.41, -0.45, -1.04, 1.36, 0.92, -0.79, 0.57, 0.92, 0.26, 0.35, 1.17, -0.48, -0.42, 0.96, -1.29, 0.19, -0.03, 0.47, 1.02, 0.27, 0.23, 0.75, 1.22, 0.38, -0.99, -0.16, 1.74, -0.35, 0.69, 1.22, 0.79, -0.01, 0.22, -0.89, 0.44, -0.89, -0.85, -0.99, -0.65, 1.05, -0.39, -0.07];
  const Y = [-0.67, 0.63, 0.4, -0.44, 1.29, 2.65, 0.43, 1.4, 1.15, 3.06, 2.1, 1.19, -0.82, 1.53, 1.45, 0.29, 2.26, 0.45, 2.37, 1.32, -1.75, 1.43, 1.2, 0.21, 3.66, 0.21, 2.71, 0.28, 3.38, 0.38, 0.36, 1.02, 1.67, 0.23, 1.09, 2.52, 3.28, 2.03, 0.04, 1.01, 3.58, 1.23, 0.34, 3.23, -0.47, -0.64, 0.01, -0.24];
  const id = X.map((_, i) => Math.floor(i / 4));
  // R's Wald statistics of the summaries: X in Y ~ X, Z in Y ~ X + Z
  const R = { "san.se": [8.678716898, 9.933749248], jack: [10.6539771, 12.595823638], j1s: [10.65399821, 12.595610772], fij: [6.932735922, 12.011349136] };
  for (const s of ["san.se", "jack", "fij"] as const) {
    it(`R6: every row uses the fit's covariance: ${s}`, () => {
      const o = { id, corstr: "exchangeable" as const, "std.err": s };
      const a = geeAnova(geeglm("Y ~ X + Z", { X, Y, Z }, o));
      expect(a.rows).toEqual(["X", "Z"]);
      a.values.forEach((v, k) => rel(v[1]!, R[s][k]!, 2e-4));
    });
  }
});

describe("glm", () => {
  const u = [1, 2, 3, 4, 5, 6, 7, 8], t = [5, 2, 3, 4, 6, 2, 1, 8], k = [10, 4, 5, 9, 8, 2, 1, 9];
  const off = t.map(Math.log);
  it("R4: new data for a fit whose offset was an array need newoffset", () => {
    const f = glm("k ~ u", { u, k }, { family: "poisson", offset: off });
    expect(() => glmPredict(f, { newdata: { u: [1, 2, 3] } })).toThrow(/newoffset/);
    const p = glmPredict(f, { newdata: { u: [1, 2, 3] }, newoffset: [0, 0, 0], type: "response" }).fit;
    // R with t = 1 in newdata (02-rlm-gee-glm.txt)
    [2.14426118, 1.951339047, 1.775774384].forEach((v, i) => rel(p[i]!, v, 1e-8));
    // a column named, an offset() term and an offset of 0 need none
    expect(glmPredict(glm("k ~ u", { u, k, off }, { family: "poisson", offset: "off" }), { newdata: { u: [1], off: [0] } }).fit).toHaveLength(1);
    expect(glmPredict(glm("k ~ u", { u, k }, { family: "poisson", offset: off.map(() => 0) }), { newdata: { u: [1] } }).fit).toHaveLength(1);
    const m = glm(u.map((v) => [v]), k, { family: "poisson", offset: off });
    expect(() => glmPredict(m, { newdata: [[1]] })).toThrow(/newoffset/);
  });
  it("R8: a group that is all 1 is reported as separated under every link", () => {
    const y = [1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0], g = y.map((_, i) => (i < 8 ? "b" : "a"));
    for (const link of ["logit", "probit", "cauchit", "cloglog"] as const) {
      for (const yy of [y, y.map((v) => 1 - v)]) {
        expect(glm("y ~ g", { y: yy, g }, { family: { family: "binomial", link } }).warnings.join(), link).toMatch(/separated/);
      }
    }
  });
});

describe("R10: predictSpline, derivatives of the order of the spline or more", () => {
  const x = [0, 1, 2.5, 3, 4.2], y = [1, 3, 2, 5, 4];
  for (const ord of [2, 3]) {
    it(`periodicSpline of order ${ord}`, () => {
      const p = periodicSpline(x, y, { period: 6, ord });
      for (let deriv = ord; deriv <= 3; deriv++) {
        expect(predictSpline(p, [0.5, 2], { deriv }).y).toEqual([0, 0]);
        expect(predictSpline(polySpline(p), [0.5, 2], { deriv }).y).toEqual([0, 0]);
      }
      expect(predictSpline(p, [0.5, 2], { deriv: ord - 1 }).y.some((v) => v !== 0)).toBe(true);
    });
  }
});
