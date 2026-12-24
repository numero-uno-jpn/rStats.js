// 1.49.2, r25 O4 to O7: the points of clmConfint's profile are the best fits with the coefficient held. Expected: own
// likelihood minimised over a grid of the other parameters, and the same data written in another way
import { describe, expect, it } from "vitest";
import { optim, setWarningHandler, type DataFrame } from "../src/index.js";
import { clm, clmConfint, type ClmOptions } from "../src/entries/regression.js";

const LEVEL = 3.841458820694124;
const confint = (formula: string, d: object, o: ClmOptions) => {
  setWarningHandler(() => {});
  try {
    const fit = clm(formula, d as DataFrame, o);
    return { logLik: fit.logLik, ...clmConfint(fit) };
  } finally {
    setWarningHandler(null);
  }
};
const random = (seed: number) => {
  let a = seed * 31 + 7;
  const u = (): number => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  return { u, z: (): number => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(6.283185307 * u()) };
};

describe("clmConfint, cauchit without a scale part (O4)", () => {
  const x = [6, 2, 3, 4, 7, 1, 1, 1, 2, 7, 7, 6, 0, 6, 1, 8, 2, 2, 1, 3], y = [..."babbaaaaacbbababaaaa"];
  /** -2 log L with the slope held: the thresholds t1, t1 + exp(d) from every point of a grid, the best ones refined */
  const deviance = (b: number): number => {
    const F = (v: number): number => (v < -1 ? Math.atan(-1 / v) / Math.PI : 0.5 + Math.atan(v) / Math.PI);
    const f = (p: readonly number[]): number => {
      const [t1, t2] = [p[0]!, p[0]! + Math.exp(p[1]!)];
      return -2 * x.reduce((sum, v, i) => {
        const [lo, hi] = [t1 - b * v, t2 - b * v];
        return sum + Math.log(y[i] === "a" ? F(lo) : y[i] === "c" ? F(-hi) : hi < 0 ? F(hi) - F(lo) : F(-lo) - F(-hi));
      }, 0);
    };
    const starts = Array.from({ length: 41 }, (_, i) => (i / 40) * 8 * b).flatMap((t) => [-1, 0, 1, 2, 3, 4, 5].map((d) => [t, d]))
      .map((p) => ({ p, v: f(p) })).filter((s) => Number.isFinite(s.v)).sort((p, q) => p.v - q.v).slice(0, 12);
    return Math.min(...starts.map(({ p }) => optim(Array.from(optim(p, f).par), f, { control: { reltol: 1e-14, maxit: 2000 } }).value));
  };
  it("the limits have the statistic of the level at the best maximum", () => {
    const { logLik, values, warnings } = confint("y ~ x", { x, y }, { link: "cauchit" });
    expect(warnings).toEqual([]);
    expect(deviance(8.0016) + 2 * logLik).toBeLessThan(2.1);
    expect(values[0]![1]).toBeGreaterThan(12);
    expect(values[0]![1]).toBeLessThan(16);
    values[0]!.forEach((b) => expect(deviance(b) + 2 * logLik).toBeCloseTo(LEVEL, 5));
  });
});

describe("clmConfint, the same data written in another way (O5, O6)", () => {
  /** The review's sets: 3 categories, groups g and h, weights 1 and 2; `lacks`: no third category in h = v */
  const set = (seed: number, n: number, lacks: boolean) => {
    const { u, z } = random(seed), d = { x: [] as number[], g: [] as string[], h: [] as string[], y: [] as string[], w: [] as number[] };
    u();
    for (let i = 0; i < n; i++) {
      const x = z(), g = u() < 0.5 ? "a" : "b", h = u() < 0.5 ? "u" : "v";
      const l = 0.7 * x + 0.6 * Number(g === "b") + Math.exp(0.4 * Number(g === "b")) * z(), y = 1 + [-0.8, 0.7].filter((t) => l > t).length;
      d.x.push(x); d.g.push(g); d.h.push(h); d.y.push(`c${lacks && h === "v" && y === 3 ? 2 : y}`); d.w.push(1 + Math.floor(u() * 2));
    }
    return d;
  };
  const rows = <T extends object>(d: T, at: readonly number[]): T => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, at.map((i) => (v as unknown[])[i])])) as T;
  const close = (a: number[][], b: number[][]): void => a.forEach((r, j) => r.forEach((v, i) => expect(v).toBeCloseTo(b[j]![i]!, 6)));

  it("weights 2 and rows written twice (O5)", () => {
    const d = set(56, 24, false), o: ClmOptions = { link: "cauchit", scale: "~ g", nominal: "~ h" };
    const twice = confint("y ~ x + g", rows(d, d.w.flatMap((w, i) => (w === 2 ? [i, i] : [i]))), o);
    expect(twice.values[2]![0]).toBeCloseTo(-2.65616, 5);
    expect(twice.warnings).toEqual([]);
    close(twice.values, confint("y ~ x + g", d, { ...o, weights: "w" }).values);
  });
  it("a group without a category: the order of the rows and the units (O6)", () => {
    const d = set(63, 110, true), o: ClmOptions = { link: "cloglog", nominal: "~ h", weights: "w" }, { values } = confint("y ~ x + g", d, o);
    expect(values[0]![0]).toBeCloseTo(0.4259614, 6);
    expect(values[1]![0]).toBeCloseTo(-0.2725223, 6);
    close(confint("y ~ x + g", rows(d, d.x.map((_, i) => 109 - i)), o).values, values);
    for (const unit of [1e4, 1e-5]) close(confint("y ~ x + g", { ...d, x: d.x.map((v) => v * unit) }, o).values.map((r, j) => r.map((v) => (j === 0 ? v * unit : v))), values);
    close(confint("y ~ x + g", { ...d, x: d.x.map((v) => v + 2000) }, o).values, values);
  });
});

describe("clmConfint with a scale model", () => {
  it("a jump at slope 0 in a sample of more than 100 (O7)", () => {
    const { u, z } = random(271), pick = (v: readonly number[]): number => v[Math.floor(u() * v.length)]!;
    u(); u();
    const slope = pick([0, 0.5, 1.2]), by = pick([0, 0.4, 0.8]);
    const sparse = u() < 0.35;
    const d = { x: [] as number[], g: [] as string[], y: [] as string[] };
    for (let i = 0; i < 150; i++) {
      u();
      const x = z(), b = u() < 0.5 ? 0 : 1;
      u();
      const l = slope * x + 0.6 * b + Math.exp(by * b) * z() * 1.3, y = 1 + [-1, 0.2].filter((t) => l > t).length;
      if (sparse) u();
      d.x.push(x); d.g.push(b === 0 ? "a" : "b"); d.y.push(`c${sparse && b === 1 && y === 3 ? 2 : y}`);
      u();
    }
    const { values, warnings } = confint("y ~ x", d, { link: "loglog", scale: "~ g" });
    expect(values[0]![0]).toBe(0);
    expect(warnings).toContain("the profile of x jumps at the lower limit");
  });
});
