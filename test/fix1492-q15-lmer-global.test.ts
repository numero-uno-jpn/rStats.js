// lmer returns the global minimum of its criterion over theta (experiments/fix1492/Q15). The expected values are the
// minima of the criterion written out here (V = I + theta^2 ZZ', its determinant and the generalised least squares).
import { describe, expect, it } from "vitest";
import { lmer } from "../src/entries/mixed.js";

const cholesky = (a: number[][]): number[][] => {
  const l = a.map((r) => r.map(() => 0));
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j <= i; j++) {
      const v = a[i]![j]! - l[i]!.slice(0, j).reduce((s, e, k) => s + e * l[j]![k]!, 0);
      l[i]![j] = i === j ? Math.sqrt(v) : v / l[j]![j]!;
    }
  }
  return l;
};
const forward = (l: number[][], b: number[]): number[] => {
  const x: number[] = [];
  b.forEach((v, i) => x.push((v - x.reduce((s, e, k) => s + l[i]![k]! * e, 0)) / l[i]![i]!));
  return x;
};
/** -2 log likelihood of y ~ X + (z | g) with the random effect z b, b ~ N(0, theta^2 sigma^2) */
const criterion = (y: number[], x: number[][], g: string[], theta: number, reml: boolean, z = y.map(() => 1)): number => {
  const p = x[0]!.length;
  const l = cholesky(y.map((_, i) => y.map((_, j) => (i === j ? 1 : 0) + (g[i] === g[j] ? theta * theta * z[i]! * z[j]! : 0))));
  const cols = [...x[0]!.map((_, k) => x.map((r) => r[k]!)), y].map((c) => forward(l, c));
  const c = cholesky(cols.map((a) => cols.map((b) => a.reduce((s, v, i) => s + v * b[i]!, 0))));
  const logs = (m: number[][], k: number): number => 2 * m.slice(0, k).reduce((s, r, i) => s + Math.log(r[i]!), 0);
  const df = reml ? y.length - p : y.length;
  return logs(l, y.length) + (reml ? logs(c, p) : 0) + df * (1 + Math.log((2 * Math.PI * c[p]![p]! ** 2) / df));
};
const lowest = (f: (theta: number) => number): number => {
  let best = f(0);
  for (let e = -10; e <= 10; e += 0.02) best = Math.min(best, f(2 ** e));
  return best;
};

/** The first slope */
const slopeOf = (fit: { fixef: number[] }): number => fit.fixef[1]!;

const x1 = [4, 5, 2, 3, 4, 3, 5, 5, 4], y = [27.2, 21.2, 34.1, 25.4, 17.7, 28.7, 30.6, 23.3, 21];
const id = ["s1", "s2", "s3", "s4", "s5", "s6", "s6", "s7", "s7"];

describe("one scalar random effect", () => {
  it("is fitted at the lower of two minima (lmer#434 of the random comparison; R gives this fit)", () => {
    const fit = lmer("y ~ x1 + (1 | id)", { x1, y, id });
    expect(fit.logLik).toBeCloseTo(-23.0232421921, 8);
    expect(slopeOf(fit)).toBeCloseTo(0.9688177, 5);
    expect(-2 * fit.logLik).toBeLessThan(lowest((t) => criterion(y, x1.map((v) => [1, v]), id, t, true)) + 1e-5);
    expect(fit.logLik).toBeCloseTo(lmer("y ~ x1 + (1 | id)", { x1, y, id }, { start: [5] }).logLik, 8);
  });
  it.each([[1, 0], [1000, 0], [1e-3, 0], [1, 2000], [12, 45000]])("in every unit and origin of the covariate (%d, %d)", (unit, origin) => {
    const fit = lmer("y ~ x + (1 | id)", { x: x1.map((v) => v * unit + origin), y, id }, { REML: false });
    const own = lmer("y ~ x1 + (1 | id)", { x1, y, id }, { REML: false });
    expect(fit.logLik).toBeCloseTo(own.logLik, 7);
    expect(slopeOf(fit) * unit).toBeCloseTo(slopeOf(own), 5);
  });
  it("is the lowest of a fine grid on small sets with ties and outliers", () => {
    let seed = 7;
    const u = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 150; k++) {
      const d = { y: [] as number[], x: [] as number[], g: [] as string[] };
      for (let i = 0; i < 5 + (k % 4); i++) {
        const a = 4 * u();
        for (let j = 0; j < 1 + Math.floor(2.5 * u()); j++) { d.g.push(`g${i}`); d.x.push(1 + Math.floor(5 * u())); d.y.push(Math.round(10 * (20 + a + 6 * u())) / 10); }
      }
      if (k % 2 === 0) d.x[2]! *= 20;
      if (d.y.length - new Set(d.g).size < 2) continue;
      const slope = k % 3 === 0, reml = k % 5 !== 0;
      const fit = lmer(slope ? "y ~ x + (0 + x | g)" : "y ~ x + (1 | g)", d, { REML: reml });
      const best = lowest((t) => criterion(d.y, d.x.map((v) => [1, v]), d.g, t, reml, slope ? d.x : undefined));
      expect(-2 * fit.logLik, `set ${k}`).toBeLessThan(best + 1e-5);
    }
  });
  it("leaves the start of a caller alone", () => {
    expect(lmer("y ~ x1 + (1 | id)", { x1, y, id }, { start: [0.7] }).logLik).toBeCloseTo(-23.1125643, 6);
  });
});

describe("a random slope with one point far from the others", () => {
  // lmer#9 of the random comparison
  const x = [36.8, 36.8, 36.6, 37.1, 36.6, 37.2, 36.9, 36.5, 37.5, 36.6, 35.9, 36.5, 36.8, 37.4, 36.9, 36.9, 36.6, 37.3, 36.8, 37.5, 37.2, 36.5, 36.2, 37.3, 36.4, 37.3, 36.5, 36.5, 36.3, 37.1, 36.5, 36.4, 37, 36.6, 35.8, 36.7, 366, 37.2, 36.2, 37.2, 37.3, 36.9, 36.3, 36.5, 36.3, 36.9, 36.7, 36.1, 36.9, 36.7, 36.2, 36.6];
  const x2 = [-0.81, -0.23, -0.41, 0.11, 0.8, 0.37, -0.01, 0.9, 1.7, 0.02, 0.71, -0.69, 1.27, 0.01, -0.29, 0.2, -0.48, 1.2, -0.7, -0.91, -0.4, 0.3, -1.34, 0.57, -0.2, 1.17, -0.33, -3.4, -0.11, 1.28, -0.56, -0.7, 0.6, -1.42, 0.07, -0.41, 0.19, -1.53, 1.16, 1.52, -0.08, 0.01, -0.05, 0.45, 0.59, -1.82, 0.07, -1.81, 1.07, -0.88, -0.24, 0.27];
  const g = "2020101012221020000211200212022022121112000121010122".split("");
  const yy = [5.41, 1.58, 4.42, 4.7, 3.45, 3.93, 4.59, 1.53, 7.21, 3.12, 3.6, 5.65, 4.54, 7.08, 5.67, 4.18, 1.98, 4.3, 2.16, 4.27, 7.31, 2.97, 6.5, 4.55, 3.39, 4.92, 6.57, 5.13, 3.94, 8.37, 3.65, 2.54, 6.75, 4.53, 1.65, 5.93, 5.65, 4.88, 4.88, 4.6, 3.01, 5.63, 4.24, 5.14, 4.29, 5.74, 4, 5.17, 4.96, 5.98, 5.29, 2.33];
  const group = yy.map((_, i) => `s${10 + Math.floor(i / 4)}`);
  it.each([0, 40, -2000])("reaches the higher likelihood at the origin %d", (origin) => {
    const fit = lmer("y ~ x + x2 + g + (x | id)", { x: x.map((v) => v - origin), x2, g, y: yy, id: group }, { REML: false });
    expect(fit.logLik).toBeGreaterThan(-91.19564);
  });
  it("does so for the rows in any order", () => {
    let seed = 3;
    for (let k = 0; k < 12; k++) {
      const order = x.map((_, i) => ({ i, u: (seed = (seed * 16807) % 2147483647) })).sort((a, b) => a.u - b.u).map((e) => e.i);
      const pick = <T>(v: T[]): T[] => order.map((i) => v[i]!);
      const fit = lmer("y ~ x + x2 + g + (x | id)", { x: pick(x), x2: pick(x2), g: pick(g), y: pick(yy), id: pick(group) }, { REML: false });
      expect(fit.logLik).toBeGreaterThan(-91.19564);
    }
  });
});

describe("the unit and the origin of the data", () => {
  it("do not change the standard errors of a covariate near 1e6 with a random intercept", () => {
    let seed = 11;
    const u = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const base = Array.from({ length: 48 }, () => Math.round(1024 * u()) / 1024), id2 = base.map((_, i) => `g${i % 8}`);
    const z = base.map(() => Math.round(1024 * u()) / 1024), response = base.map((b, i) => b + (i % 8) / 4 + u());
    const own = lmer("y ~ x + z + (1 | g)", { x: base, z, y: response, g: id2 });
    for (const origin of [2 ** 14, 2 ** 20, 2 ** 23]) {
      const far = lmer("y ~ x + z + (1 | g)", { x: base.map((b) => b + origin), z, y: response, g: id2 });
      for (const k of [1, 2]) {
        expect(far.coefTable.stdError[k]! / own.coefTable.stdError[k]!).toBeCloseTo(1, 7);
        expect(far.fixef[k]!).toBeCloseTo(own.fixef[k]!, 7);
      }
      expect(far.logLik).toBeCloseTo(own.logLik, 6);
    }
  });
  it("do not leave a variance next to the boundary in one unit and on it in another", () => {
    // seed 1104 of experiments/fix1492/Q15/scan3.mjs, reduced: the smaller component of the random line is 0
    let seed = 5, compared = 0;
    const u = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 40; k++) {
      const d = { x: [] as number[], y: [] as number[], g: [] as string[] };
      for (let i = 0; i < 7; i++) {
        const b = u() - 0.5;
        for (let j = 0; j < 5; j++) { const v = Math.round(64 * u()) / 16; d.x.push(v); d.g.push(`g${i}`); d.y.push(b * v + u()); }
      }
      d.x[3]! += 30;
      const own = lmer("y ~ x + (x | g)", d, { REML: false }), scaled = lmer("y ~ x + (x | g)", { ...d, y: d.y.map((v) => v * 2 ** 20) }, { REML: false });
      const zero = (f: typeof own): boolean => f.theta[0] === 0 || f.theta[2] === 0;
      expect(zero(scaled), `set ${k}`).toBe(zero(own));
      expect(scaled.logLik + 35 * 20 * Math.LN2).toBeCloseTo(own.logLik, 7);
      if (zero(own)) compared++;
    }
    expect(compared).toBeGreaterThan(5);
  });
});
