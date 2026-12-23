// 1.31.0's edge cases (session 52, experiments/optim131-log.md section 8): scales, shifts, extreme inputs and wrong input
// for nlm, nlminb, constrOptim, polyroot, mle, getInitial and the self-starting models. Against R where R solves the
// problem (experiments/optim131-edge*.json), and the invariances where R fails too or rStats.js goes further.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { constrOptim, nlm, nlminb, polyroot } from "../src/entries/numerics.js";
import { getInitial, mle, mleSummary } from "../src/entries/regression.js";
import * as M from "../src/models/selfStart.js";
import { setSeed } from "../src/random/rng.js";
import { rnorm } from "../src/random/continuous.js";
import { expectWithin } from "./helpers/timing.js";

const R1 = JSON.parse(readFileSync(new URL("../experiments/optim131-edge.json", import.meta.url), "utf8"));
const R2 = JSON.parse(readFileSync(new URL("../experiments/optim131-edge2.json", import.meta.url), "utf8"));
const rel = (a: number, b: number): number => (a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(b), 1e-300));
const seq = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

describe("nlm and nlminb on scaled problems", () => {
  const q2 = (c: number) => (x: number[]) => (x[0]! - c) ** 2 / (c * c) + (x[1]! + 2 * c) ** 2 / (c * c);
  it("nlm with typsize solves every scale R solves (1e+-8, 1e+-100)", () => {
    for (const c of [1e8, 1e-8, 1e100, 1e-100]) {
      const r = nlm(q2(c), [0, 0], { typsize: [c, c] });
      expect(R1.nlmTyp[`c${c === 1e8 ? "1e+08" : c === 1e-8 ? "1e-08" : c === 1e100 ? "1e+100" : "1e-100"}_s1`].code).toBe(1);
      expect(r.code).toBe(1);
      expect(rel(r.estimate[0]!, c), `${c}`).toBeLessThan(1e-6);
      expect(rel(r.estimate[1]!, -2 * c), `${c}`).toBeLessThan(1e-6);
    }
  });
  it("nlminb's scale works as R's (it had no effect before 1.31.0)", () => {
    for (const [c, k] of [[1e8, "c1e+08_s1"], [1e-8, "c1e-08_s1"], [1e100, "c1e+100_s1"], [1e-100, "c1e-100_s1"]] as const) {
      const r = nlminb([0, 0], q2(c), { scale: 1 / c });
      const want = R1.nlminbScale[k].par as number[];
      // the exact optimum (c, -2c) to nlminb's rel.tol 1e-10; R's to 1e-8 (R is 7e-9 off at 1e100)
      expect(rel(r.par[0]!, c), k).toBeLessThan(1e-10);
      expect(rel(r.par[1]!, -2 * c), k).toBeLessThan(1e-10);
      expect(rel(r.par[0]!, want[0]!), k).toBeLessThan(1e-8);
      expect(r.convergence).toBe(0);
      // and with bounds, the solution on them
      const b = nlminb([0, 0], q2(c), { scale: 1 / c, lower: [-c, -c], upper: [0.5 * c, 0] });
      expect(rel(b.par[0]!, 0.5 * c)).toBeLessThan(1e-14);
      expect(rel(b.par[1]!, -c)).toBeLessThan(1e-14);
    }
    // a gradient and a hessian are scaled with the parameters
    const c = 1e8, f = q2(c);
    const g = (x: number[]) => [(2 * (x[0]! - c)) / (c * c), (2 * (x[1]! + 2 * c)) / (c * c)];
    const h = () => [[2 / (c * c), 0], [0, 2 / (c * c)]];
    const r = nlminb([0, 0], f, { scale: 1 / c, gradient: g, hessian: h });
    expect(rel(r.par[0]!, c)).toBeLessThan(1e-12);
    expect(rel(r.par[1]!, -2 * c)).toBeLessThan(1e-12);
    expect(() => nlminb([0], f, { scale: 0 })).toThrow(/scale/);
  });
  it("where R stops at the start (no scale given), so does nlm: the documented limit; nlminb reaches the minimum (1.49.2)", () => {
    // R's nlminb: the start with convergence 0, for the minimum (1e8, -2e8). Its differences of 1e-9 at 0 are lost
    expect(R1.nlminb["c1e+08_s1"].par).toEqual([0, 0]);
    const r = nlminb([0, 0], q2(1e8));
    expect(rel(r.par[0]!, 1e8)).toBeLessThan(1e-6);
    expect(rel(r.par[1]!, -2e8)).toBeLessThan(1e-6);
    expect(R1.nlm["c1e+08_s1"].est).toEqual([0, 0]);
    expect(Math.max(...nlm(q2(1e8), [0, 0]).estimate.map(Math.abs)) / 1e8).toBeLessThan(1e-6);
  });
});

describe("constrOptim on a scaled box: R's results (its barrier's mu is absolute)", () => {
  for (const [c, k] of [[1, "Nelder-Mead_c1"], [1e8, "Nelder-Mead_c1e+08"], [1e-8, "Nelder-Mead_c1e-08"], [1e-100, "Nelder-Mead_c1e-100"]] as const) {
    it(k, () => {
      const r = constrOptim([c, c], (x) => ((x[0]! - 0.5 * c) / c) ** 2 + ((x[1]! - 3 * c) / c) ** 2, [[1, 0], [-1, 0], [0, 1], [0, -1]], [0, -2 * c, 0, -2 * c], { method: "Nelder-Mead" });
      const want = R2.plain[k].par as number[];
      expect(Math.abs(r.par[0]! / c - want[0]!)).toBeLessThan(1e-6);
      expect(Math.abs(r.par[1]! / c - want[1]!)).toBeLessThan(1e-6);
    });
  }
});

describe("mle with parscale on scaled data", () => {
  it("x 1e8 with parscale: the estimates of the unscaled data (R: the same, its standard errors 1 % off)", () => {
    const base = [4.1, 5.3, 3.8, 6.0, 5.1, 4.7, 5.6, 4.4, 5.0, 4.9];
    const fit = (c: number) => {
      const xs = base.map((v) => v * c);
      const nll = (p: Record<string, number>) => -xs.reduce((a, v) => a - Math.log(p.s!) - 0.5 * ((v - p.m!) / p.s!) ** 2, 0);
      return mle(nll, { start: { m: 5 * c, s: c }, method: "L-BFGS-B", lower: { m: -Infinity, s: 1e-3 * c }, control: { parscale: [c, c] } });
    };
    const a = fit(1), b = fit(1e8);
    expect(rel(b.coef.m! / 1e8, a.coef.m!)).toBeLessThan(1e-5);
    expect(rel(b.coef.s! / 1e8, a.coef.s!)).toBeLessThan(1e-5);
    expect(rel(mleSummary(b).stdError[0]! / 1e8, mleSummary(a).stdError[0]!)).toBeLessThan(0.05);
    expect(rel(R1.mlePs["c1e+08"].coef[0], 4.89)).toBeLessThan(1e-5);
  });
});

describe("getInitial: the same fit whatever the units of x and y (1.31.0)", () => {
  setSeed(11);
  const noise = (n: number, s: number): number[] => rnorm(n, { sd: s });
  const x = seq(0.5, 10, 15);
  const add = (v: number[], e: number[]): number[] => v.map((a, i) => a + e[i]!);
  const mul = (v: number[], e: number[]): number[] => v.map((a, i) => a * (1 + e[i]!));
  type Case = { f: string; x: number[]; y: number[]; back: (p: Record<string, number>, cx: number, cy: number) => Record<string, number>; noX?: boolean };
  const cases: Record<string, Case> = {
    SSlogis: { f: "y ~ SSlogis(x, Asym, xmid, scal)", x, y: add(x.map((v) => 10 / (1 + Math.exp((5 - v) / 1.2))), noise(15, 0.15)), back: (p, cx, cy) => ({ Asym: p.Asym! / cy, xmid: p.xmid! / cx, scal: p.scal! / cx }) },
    SSfpl: { f: "y ~ SSfpl(x, A, B, xmid, scal)", x, y: add(x.map((v) => 1 + 8 / (1 + Math.exp((5 - v) / 1.5))), noise(15, 0.1)), back: (p, cx, cy) => ({ A: p.A! / cy, B: p.B! / cy, xmid: p.xmid! / cx, scal: p.scal! / cx }) },
    SSmicmen: { f: "y ~ SSmicmen(x, Vm, K)", x, y: add(x.map((v) => (12 * v) / (2.5 + v)), noise(15, 0.1)), back: (p, cx, cy) => ({ Vm: p.Vm! / cy, K: p.K! / cx }) },
    SSasymp: { f: "y ~ SSasymp(x, Asym, R0, lrc)", x, y: add(x.map((v) => 3 + (-2 - 3) * Math.exp(-Math.exp(-1) * v)), noise(15, 0.05)), back: (p, cx, cy) => ({ Asym: p.Asym! / cy, R0: p.R0! / cy, lrc: p.lrc! + Math.log(cx) }) },
    SSasympOff: { f: "y ~ SSasympOff(x, Asym, lrc, c0)", x, y: add(x.map((v) => 8 * (1 - Math.exp(-Math.exp(-0.5) * (v - 1)))), noise(15, 0.08)), back: (p, cx, cy) => ({ Asym: p.Asym! / cy, lrc: p.lrc! + Math.log(cx), c0: p.c0! / cx }) },
    SSasympOrig: { f: "y ~ SSasympOrig(x, Asym, lrc)", x, y: add(x.map((v) => 6 * (1 - Math.exp(-Math.exp(-1) * v))), noise(15, 0.08)), back: (p, cx, cy) => ({ Asym: p.Asym! / cy, lrc: p.lrc! + Math.log(cx) }) },
    SSgompertz: { f: "y ~ SSgompertz(x, Asym, b2, b3)", x, y: add(x.map((v) => 7 * Math.exp(-3 * 0.6 ** v)), noise(15, 0.05)), back: (p, _cx, cy) => ({ Asym: p.Asym! / cy, b2: p.b2!, b3: p.b3! }), noX: true },
    SSweibull: { f: "y ~ SSweibull(x, Asym, Drop, lrc, pwr)", x, y: add(x.map((v) => 10 - 8 * Math.exp(-Math.exp(-3) * v * v)), noise(15, 0.08)), back: (p, cx, cy) => ({ Asym: p.Asym! / cy, Drop: p.Drop! / cy, lrc: p.lrc! + p.pwr! * Math.log(cx), pwr: p.pwr! }) },
  };
  const tb = seq(0.25, 12, 20);
  cases.SSbiexp = { f: "y ~ SSbiexp(x, A1, lrc1, A2, lrc2)", x: tb, y: mul(tb.map((v) => 4 * Math.exp(-v) + 1.5 * Math.exp(-Math.exp(-2) * v)), noise(20, 0.01)), back: (p, cx, cy) => ({ A1: p.A1! / cy, lrc1: p.lrc1! + Math.log(cx), A2: p.A2! / cy, lrc2: p.lrc2! + Math.log(cx) }) };
  const scales: [number, number][] = [[1e8, 1], [1, 1e8], [1e-8, 1e-8], [1e100, 1e-100], [1e-100, 1e100], [2 ** 900, 1], [1, 2 ** -900], [1e300, 1]];
  for (const [name, d] of Object.entries(cases)) {
    it(name, () => {
      const base = getInitial(d.f, { x: d.x, y: d.y });
      for (const [cx, cy] of scales) {
        if (d.noX && cx !== 1) continue;
        const p = d.back(getInitial(d.f, { x: d.x.map((v) => v * cx), y: d.y.map((v) => v * cy) }), cx, cy);
        for (const k of Object.keys(base)) expect(Math.abs(p[k]! - base[k]!) / Math.max(Math.abs(base[k]!), 1e-3), `${name} ${cx} ${cy} ${k}`).toBeLessThan(1e-7);
      }
    });
  }
  it("SSfol: time and response scaled (the dose as given)", () => {
    setSeed(11);
    const tf = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 7, 9, 12, 24];
    const fol = mul(tf.map((v) => 4 * Math.exp(-2.5) * Math.exp(0.4) / (Math.exp(-3) * (Math.exp(0.4) - Math.exp(-2.5))) * (Math.exp(-Math.exp(-2.5) * v) - Math.exp(-Math.exp(0.4) * v))), rnorm(12, { sd: 0.02 }));
    const f = "y ~ SSfol(Dose, t, lKe, lKa, lCl)", dose = tf.map(() => 4);
    const base = getInitial(f, { Dose: dose, t: tf, y: fol });
    for (const [ct, cy] of [[1e8, 1], [1, 1e-8], [1e-100, 1e100]] as const) {
      const p = getInitial(f, { Dose: dose, t: tf.map((v) => v * ct), y: fol.map((v) => v * cy) });
      const lt = Math.log(ct), ly = Math.log(cy);
      expect(Math.abs(p.lKe! + lt - base.lKe!)).toBeLessThan(1e-7);
      expect(Math.abs(p.lKa! + lt - base.lKa!)).toBeLessThan(1e-7);
      expect(Math.abs(p.lCl! + lt + ly - base.lCl!)).toBeLessThan(1e-7);
    }
  });
  it("a shifted location (SSlogis, x + 1e4) and wrong input", () => {
    const d = cases.SSlogis!;
    const a = getInitial(d.f, { x: d.x, y: d.y }), b = getInitial(d.f, { x: d.x.map((v) => v + 1e4), y: d.y });
    expect(Math.abs(b.xmid! - 1e4 - a.xmid!)).toBeLessThan(1e-6);
    expect(rel(b.scal!, a.scal!)).toBeLessThan(1e-6);
    expect(() => getInitial(d.f, { x: [1, 2, 3], y: [1, 2, 2.5] })).toThrow(/observations/);
    expect(() => getInitial("y ~ x", { x: d.x, y: d.y })).toThrow(/self-starting/);
  });
});

describe("the self-starting models at extreme inputs: the limits, not 0 * Infinity", () => {
  it("logistic, four-parameter logistic, Michaelis-Menten, Weibull", () => {
    const l = M.SSlogis([-1e3, 1e3], 1, 0, 1);
    expect(l.value).toEqual([0, 1]);
    expect(l.gradient.flat().every(Number.isFinite)).toBe(true);
    expect(l.gradient[0]).toEqual([0, -0, 0]);
    const f = M.SSfpl([-1e3, 1e3], 0, 1, 0, 1);
    expect(f.gradient.flat().every(Number.isFinite)).toBe(true);
    const m = M.SSmicmen([1e308], 2, 1);
    expect(m.value[0]).toBe(2);
    expect(m.gradient[0]!.every(Number.isFinite)).toBe(true);
    const w = M.SSweibull([1e300], 10, 8, -3, 2);
    expect(w.value[0]).toBe(10);
    expect(w.gradient[0]).toEqual([1, 0, 0, 0]);
  });
});

describe("polyroot at the ends", () => {
  const sorted = (r: { re: number[]; im: number[] }): number[] => r.re.slice().sort((a, b) => a - b);
  it("coefficients scaled by 1e+-300 and 1e-320, roots of 1e+-150, leading zeros, errors", () => {
    for (const s of [1e300, 1e-300, 1e-320]) expect(sorted(polyroot([6 * s, -5 * s, s]))).toEqual([2, 3]);
    for (const r0 of [1e150, 1e-150]) {
      const r = sorted(polyroot([-(r0 * r0), 0, 1]));
      expect(rel(r[0]!, -r0)).toBeLessThan(1e-15);
      expect(rel(r[1]!, r0)).toBeLessThan(1e-15);
    }
    expect(polyroot([2, 1, 0, 0]).re).toEqual([-2]);
    expect(polyroot([0, 0]).re).toEqual([]);
    expect(() => polyroot([1, NaN, 1])).toThrow(/invalid polynomial coefficient/);
    expect(() => polyroot([1, Infinity, 1])).toThrow(/invalid polynomial coefficient/);
  });
  it("degree 200: the roots of unity to 1e-15 within a second", () => {
    const z = new Array<number>(201).fill(0);
    z[0] = -1; z[200] = 1;
    // (about 0.5 s; the limit is a guard, test/helpers/timing.ts)
    const r = expectWithin(5000, () => polyroot(z), "polyroot 200");
    expect(Math.max(...r.re.map((v, i) => Math.abs(Math.hypot(v, r.im[i]!) - 1)))).toBeLessThan(1e-15);
  });
});

describe("wrong input", () => {
  it("errors with R's texts or rStats.js's documented ones", () => {
    expect(() => nlm(() => NaN, [0])).toThrow(/not finite/);
    expect(() => nlm(() => 1, [])).toThrow(/invalid parameter length/);
    expect(() => nlminb([], () => 1)).toThrow(/nonempty/);
    expect(() => nlminb([0], () => Infinity)).toThrow(/not finite/);
    expect(() => constrOptim([0, 1], (x) => x[0]! ** 2, [[1, 0]], [0], { method: "Nelder-Mead" })).toThrow(/interior/);
    // a non-finite value away from the start is avoided, not an error
    expect(Math.abs(nlminb([0], (x) => (x[0]! > 5 ? NaN : (x[0]! - 4) ** 2)).par[0]! - 4)).toBeLessThan(1e-6);
  });
});
