// 1.49.2, block Q10 (experiments/review4/round4/loessarima.md, LA1, LA2, LA5): every fitted and predicted value of
// loess over the kinds of data of experiments/fix1492/Q10/log.md against the exact local least squares fit, computed here
// by orthogonal columns. Where 1.49.1 was within 1 % of the range of y (the fixture lists the others), it must be too.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loess, predictLoess } from "../src/smoothing/loess.js";
import { type Case, cases, exactLocal } from "./helpers/loessKinds.js";

const known = JSON.parse(readFileSync(new URL("./fixtures/fix1492-q10-loess.json", import.meta.url), "utf8")) as Record<string, { off: number[]; first?: number[] }>;

const valuesOf = ({ x, y, options, at }: Case): number[] => {
  const fit = loess(x, y, { ...options, statistics: "none" });
  return [...fit.fitted, ...predictLoess(fit, at).fit];
};

describe("loess: right wherever 1.49.1 was (LA1)", () => {
  for (const [kind, list] of Object.entries(cases())) {
    it(kind, () => {
      for (const c of list) {
        const { off, first } = known[c.name]!, values = valuesOf(c), range = Math.max(...c.y) - Math.min(...c.y);
        const wrong = [...c.x, ...c.at].flatMap((x0, i) => {
          const e = exactLocal(c, x0);
          return e.growth <= 100 && !off.includes(i) && !(Math.abs(values[i]! - e.value) <= 0.01 * range) ? [{ name: c.name, x0, got: values[i], exact: e.value }] : [];
        });
        expect(wrong).toEqual([]);
        // the values of 1.49.1 themselves, or nearer to the local fit (block Q12: beside the largest values of skewed x)
        first?.forEach((v, i) => {
          const e = exactLocal(c, c.x[i]!).value;
          if (Math.abs(values[i]! - e) >= Math.abs(v - e)) expect(values[i]! / v).toBeCloseTo(1, 11);
        });
      }
    });
  }
});

describe("loess: two groups of points and a gap (LA1)", () => {
  // the review's example: the first group lies on 20 + 4 x
  const group = (from: number, f: (d: number) => number): { x: number[]; y: number[] } => {
    const d = Array.from({ length: 20 }, (_, i) => i * 0.15);
    return { x: d.map((v) => from + v), y: d.map(f) };
  };
  const a = group(0, (d) => 20 + 4 * d);
  const both = (gap: number): { x: number[]; y: number[] } => { const b = group(gap + 3, () => 40); return { x: [...a.x, ...b.x], y: [...a.y, ...b.y] }; };
  for (const degree of [1, 2] as const) {
    it(`keeps the line of the first group, degree ${degree}`, () => {
      for (const gap of [40, 287.5369, 287.537, 717, 1e4, 1e6]) {
        const { x, y } = both(gap), fit = loess(x, y, { span: 0.3, degree });
        a.y.forEach((v, i) => expect(fit.fitted[i]).toBeCloseTo(v, 3)); // (degree 2 and the margin vertex: 4e-5)
        expect(fit.s).toBeLessThan(1e-3);
      }
    });
    it(`the curve in the gap does not jump with its width, nor run off, degree ${degree}`, () => {
      const curve = (gap: number): number[] => { const { x, y } = both(gap); return predictLoess(loess(x, y, { span: 0.3, degree, statistics: "none" }), Array.from({ length: 60 }, (_, i) => 2.85 + (gap * i) / 60)).fit; };
      for (let gap = 20; gap < 3000; gap *= 1.3) {
        const p = curve(gap), q = curve(gap * (1 + 1e-7));
        p.forEach((v, i) => expect(Math.abs(v - q[i]!)).toBeLessThan(0.01));
        expect(Math.max(...p)).toBeLessThan(250); // 1.49.1: 440 at a gap of 717, 1800 at 3000
        expect(Math.min(...p)).toBeGreaterThan(-10);
      }
    });
  }
  it("statistics and standard errors belong to the values", () => {
    // the operator by unit responses, as predictLoess applies it
    const { x, y } = both(717), o = { span: 0.75, degree: 1 as const }, fit = loess(x, y, o);
    const L = x.map((_, j) => loess(x, x.map((_, i) => (i === j ? 1 : 0)), { ...o, statistics: "none" }).fitted); // columns
    let one = 0, trace = 0;
    x.forEach((_, j) => { trace += L[j]![j]!; x.forEach((_, i) => { one += ((i === j ? 1 : 0) - L[j]![i]!) ** 2; }); });
    expect(fit.traceHat).toBeCloseTo(trace, 8);
    expect(fit.oneDelta).toBeCloseTo(one, 8);
    for (const x0 of [3, 30, 200]) {
      const l = L.map((_, j) => predictLoess(loess(x, x.map((_, i) => (i === j ? 1 : 0)), { ...o, statistics: "none" }), [x0]).fit[0]!);
      expect(predictLoess(fit, [x0], { se: true }).se![0]! / fit.s).toBeCloseTo(Math.hypot(...l), 6);
    }
  });
});

describe("predictLoess: an observed x is found again (LA2)", () => {
  const X: number[] = [], Y: number[] = [];
  [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].forEach((d) => { for (let j = 0; j < 5; j++) { X.push(d === 0.3 && j % 2 ? 0.1 + 0.2 : d); Y.push(25 + 10 * d + (j - 2) / 5); } });
  for (const surface of ["direct", "interpolate"] as const) for (const span of [0.1, 0.3, 0.75]) {
    it(`one predictor, ${surface}, span ${span}`, () => {
      const fit = loess(X, Y, { span, surface, degree: 1 });
      expect(predictLoess(fit, X).fit).toEqual(fit.fitted);
      expect(predictLoess(fit, [0.3, 0.1 + 0.2]).fit).toEqual([fit.fitted[10], fit.fitted[10]]);
    });
  }
  it("several predictors", () => {
    const rows = X.map((v, i) => [v, i % 2 ? 0.7 : 0.1 * 7]).concat(X.map((v) => [v, 1.1 + 2.2], X.map((v) => [v, 3.3])));
    const y = rows.map(([a, b], i) => 5 + 10 * a! + b! + (i % 3) / 10);
    for (const span of [0.03, 0.06, 0.4]) {
      const fit = loess(rows, y, { span, degree: 1 });
      expect(fit.fitted.some(Number.isNaN)).toBe(false);
      expect(predictLoess(fit, rows).fit).toEqual(fit.fitted);
    }
  });
  it("other points stay what they are", () => {
    const fit = loess(X, Y, { span: 0.75, surface: "direct" });
    const [a, b] = predictLoess(fit, [0.3, 0.3 + 1e-6]).fit as [number, number];
    expect(a).not.toBe(b);
    expect(predictLoess(fit, [NaN, 0.3]).fit).toEqual([NaN, a]);
  });
});
