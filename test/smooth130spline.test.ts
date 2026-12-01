// 1.30.0: smooth.spline against R (experiments/smooth130-ss-cand6.json: R's spar, lambda, df, criteria and iterations;
// smooth130-log.md 7, smooth130rd-log.md)
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nknotsSmspl, predictSmoothSpline, smoothSpline, type SmoothSplineOptions } from "../src/smoothing/smoothSpline.js";
import { setSeed } from "../src/random/rng.js";
import { rnorm, runif } from "../src/random/continuous.js";

const read = (f: string): any => JSON.parse(readFileSync(new URL(`../experiments/${f}.json`, import.meta.url), "utf8"));
const S = read("smooth130-ss-cand6"), D = read("smooth130-data");
const rel = (a: number, b: number): number => Math.abs(a - b) / Math.max(1e-300, Math.abs(b));


const FLAT: Record<string, number> = { s30_cv: 1e-6, s30_df2: 3e-4, s30_pen2: 1e-6, s30_dfoff2: 1e-6 };

describe("smoothSpline: the search as R's", () => {
  // (the y are drawn after the x: rnorm(30) in one call)
  setSeed(5);
  const xs = runif(30, { min: 0, max: 10 }).map((v) => Math.round(v * 1000) / 1000).sort((a, b) => a - b);
  const noise = rnorm(30, { sd: 0.3 });
  const ys = xs.map((v, i) => Math.sin(v) + noise[i]!);
  const w30 = Array.from({ length: 30 }, (_, i) => [1, 2, 0.5][i % 3]!);
  const cases: [string, number[], number[], SmoothSplineOptions][] = [
    ["s30_gcv", xs, ys, {}], ["s30_cv", xs, ys, { cv: true }], ["s30_df5", xs, ys, { df: 5 }], ["s30_df2", xs, ys, { df: 2 }],
    ["s30_df29", xs, ys, { df: 29 }], ["cars_gcv", D.cars_speed, D.cars_dist, {}], ["cars_df10", D.cars_speed, D.cars_dist, { df: 10 }],
    ["s30_w_gcv", xs, ys, { w: w30 }], ["s30_pen2", xs, ys, { penalty: 2 }], ["s30_dfoff2", xs, ys, { dfOffset: 2 }],
  ];
  for (const [name, x, y, opts] of cases) {
    it(name, () => {
      const r = S[name];
      const f = smoothSpline(x, y, opts);
      // flat objectives (log 7.3: the research's own Brent was as far from R there): CV on these data, a df of 2 near
      // the upper end of spar, and GCV driven to 1e-22 (penalty 2, df offset 2)
      const flat = FLAT[name];
      expect(rel(f.spar, r.spar_ref), "spar").toBeLessThan(flat ?? 1e-8);
      expect(rel(f.df, r.df_ref), "df").toBeLessThan(flat === undefined ? 1e-7 : 1e-4);
      if (flat === undefined) {
        expect(rel(f.lambda, r.lambda_ref), "lambda").toBeLessThan(1e-7);
        expect(rel(f.crit, r.crit_ref), "crit").toBeLessThan(1e-7);
        expect(rel(f.penCrit, r.pen_ref), "pen.crit").toBeLessThan(1e-7);
        expect(f.iter, "iter").toBe(r.iter_ref);
      }
    });
  }
});

describe("nknotsSmspl", () => {
  it("R's table at its marks", () => {
    expect([49, 50, 100, 200, 800, 3200, 10000, 1e6].map(nknotsSmspl)).toEqual([49, 49, 62, 99, 140, 200, 205, 215]);
  });
});

describe("predictSmoothSpline", () => {
  it("inside by the B-splines, outside linear", () => {
    const f = smoothSpline(D.cars_speed, D.cars_dist, { df: 5 });
    const inside = predictSmoothSpline(f, f.x);
    inside.forEach((v, i) => expect(Math.abs(v - f.y[i]!)).toBeLessThan(1e-9));
    const [lo, hi] = [f.x[0]!, f.x[f.x.length - 1]!];
    const s = predictSmoothSpline(f, [lo], { deriv: 1 })[0]!;
    expect(predictSmoothSpline(f, [lo - 2])[0]).toBeCloseTo(f.y[0]! - 2 * s, 10);
    expect(predictSmoothSpline(f, [hi + 1], { deriv: 2 })[0]).toBe(0);
  });
});
