// 1.31.0: the self-starting models on their own and getInitial against R (experiments/optim131-ss2.json; R's data
// rebuilt with rStats.js's rnorm after set.seed(11), the same stream). getInitial is the least-squares fit (R's
// initial values are that fit to about 1e-7, SSfol's a non-converged start: compared with R's final nls fit).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as M from "../src/models/selfStart.js";
import { setSeed } from "../src/random/rng.js";
import { rnorm } from "../src/random/continuous.js";

const R = JSON.parse(readFileSync(new URL("../experiments/optim131-ss2.json", import.meta.url), "utf8"));
const seq = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

setSeed(11);
const noise = (n: number, s: number): number[] => rnorm(n, { sd: s });
const x = seq(0.5, 10, 15);
const logis = x.map((v) => 10 / (1 + Math.exp((5 - v) / 1.2))).map(((e) => (v: number, i: number) => v + e[i]!)(noise(15, 0.15)));
const asym = x.map((v) => 3 + (-2 - 3) * Math.exp(-Math.exp(-1) * v)).map(((e) => (v: number, i: number) => v + e[i]!)(noise(15, 0.05)));
const off = x.map((v) => 8 * (1 - Math.exp(-Math.exp(-0.5) * (v - 1)))).map(((e) => (v: number, i: number) => v + e[i]!)(noise(15, 0.08)));
const orig = x.map((v) => 6 * (1 - Math.exp(-Math.exp(-1) * v))).map(((e) => (v: number, i: number) => v + e[i]!)(noise(15, 0.08)));
const tb = seq(0.25, 12, 20);
const bi = tb.map((v) => 4 * Math.exp(-v) + 1.5 * Math.exp(-Math.exp(-2) * v)).map(((e) => (v: number, i: number) => v * (1 + e[i]!))(noise(20, 0.01)));
const tf = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 7, 9, 12, 24];
const fol = tf.map((v) => 4 * Math.exp(-2.5) * Math.exp(0.4) / (Math.exp(-3) * (Math.exp(0.4) - Math.exp(-2.5))) * (Math.exp(-Math.exp(-2.5) * v) - Math.exp(-Math.exp(0.4) * v))).map(((e) => (v: number, i: number) => v * (1 + e[i]!))(noise(12, 0.02)));
const fpl = x.map((v) => 1 + 8 / (1 + Math.exp((5 - v) / 1.5))).map(((e) => (v: number, i: number) => v + e[i]!)(noise(15, 0.1)));
const gomp = x.map((v) => 7 * Math.exp(-3 * 0.6 ** v)).map(((e) => (v: number, i: number) => v + e[i]!)(noise(15, 0.05)));
const mm = x.map((v) => (12 * v) / (2.5 + v)).map(((e) => (v: number, i: number) => v + e[i]!)(noise(15, 0.1)));
const wb = x.map((v) => 10 - 8 * Math.exp(-Math.exp(-3) * v * v)).map(((e) => (v: number, i: number) => v + e[i]!)(noise(15, 0.08)));

const close = (got: Record<string, number>, want: Record<string, number>, tol: number): void => {
  for (const [k, v] of Object.entries(want)) expect(Math.abs(got[k]! - v), k).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(v)));
};

describe("getInitial: the least-squares fit, as R's (to its nls's tolerance)", () => {
  const cases: [string, string, Record<string, readonly number[]>][] = [
    ["SSlogis_noisy", "y ~ SSlogis(x, Asym, xmid, scal)", { x, y: logis }],
    ["SSasymp_noisy", "y ~ SSasymp(x, Asym, R0, lrc)", { x, y: asym }],
    ["SSasympOff_noisy", "y ~ SSasympOff(x, Asym, lrc, c0)", { x, y: off }],
    ["SSasympOrig_noisy", "y ~ SSasympOrig(x, Asym, lrc)", { x, y: orig }],
    ["SSbiexp_noisy", "y ~ SSbiexp(t, A1, lrc1, A2, lrc2)", { t: tb, y: bi }],
    ["SSfol_noisy", "y ~ SSfol(Dose, Time, lKe, lKa, lCl)", { Dose: tf.map(() => 4), Time: tf, y: fol }],
    ["SSfpl_noisy", "y ~ SSfpl(x, A, B, xmid, scal)", { x, y: fpl }],
    ["SSgompertz_noisy", "y ~ SSgompertz(x, Asym, b2, b3)", { x, y: gomp }],
    ["SSmicmen_noisy", "y ~ SSmicmen(x, Vm, K)", { x, y: mm }],
    ["SSweibull_noisy", "y ~ SSweibull(x, Asym, Drop, lrc, pwr)", { x, y: wb }],
  ];
  for (const [key, f, d] of cases) it(key, () => close(M.getInitial(f, d), R[key].fit.value.coef, 1e-5));
});

describe("the models' values and gradients", () => {
  const numGrad = (f: (p: number[]) => number[], p: number[]): number[][] => {
    const base = f(p);
    return base.map((_, i) => p.map((_, j) => {
      const h = 1e-6 * Math.max(1, Math.abs(p[j]!));
      const up = p.slice(), dn = p.slice();
      up[j]! += h; dn[j]! -= h;
      return (f(up)[i]! - f(dn)[i]!) / (2 * h);
    }));
  };
  const inputs = [0.5, 2, 5, 9];
  const models: [string, (p: number[]) => M.SelfStartValue, number[]][] = [
    ["SSlogis", (p) => M.SSlogis(inputs, p[0]!, p[1]!, p[2]!), [10, 5, 1.2]],
    ["SSfpl", (p) => M.SSfpl(inputs, p[0]!, p[1]!, p[2]!, p[3]!), [1, 9, 5, 1.5]],
    ["SSmicmen", (p) => M.SSmicmen(inputs, p[0]!, p[1]!), [12, 2.5]],
    ["SSasymp", (p) => M.SSasymp(inputs, p[0]!, p[1]!, p[2]!), [3, -2, -1]],
    ["SSasympOff", (p) => M.SSasympOff(inputs, p[0]!, p[1]!, p[2]!), [8, -0.5, 1]],
    ["SSasympOrig", (p) => M.SSasympOrig(inputs, p[0]!, p[1]!), [6, -1]],
    ["SSbiexp", (p) => M.SSbiexp(inputs, p[0]!, p[1]!, p[2]!, p[3]!), [4, 0, 1.5, -2]],
    ["SSfol", (p) => M.SSfol(4, inputs, p[0]!, p[1]!, p[2]!), [-2.5, 0.4, -3]],
    ["SSgompertz", (p) => M.SSgompertz(inputs, p[0]!, p[1]!, p[2]!), [7, 3, 0.6]],
    ["SSweibull", (p) => M.SSweibull(inputs, p[0]!, p[1]!, p[2]!, p[3]!), [10, 8, -3, 2]],
  ];
  for (const [name, f, p] of models) {
    it(name, () => {
      const g = f(p).gradient, ng = numGrad((q) => f(q).value, p);
      g.forEach((row, i) => row.forEach((v, j) => expect(Math.abs(v - ng[i]![j]!), `${name} [${i}][${j}]`).toBeLessThan(1e-6 * Math.max(1, Math.abs(v)))));
    });
  }
});
