// 1.48.0 A1 (W1 of 1.47.0: tobit's numericState and arima0's / autoArima's scaledFit, dropped in 1.41.0 as not
// changing numbers): with a covariate or a series far from unit scale, the state of the scaled fit keeps the predictions
// accurate (experiments/w148/a1/c16-tobit-state.mts, c17-arima-scaled.mts). Exact powers of two, so that the answers
// are the base answers times the power.
import { describe, expect, it } from "vitest";
import { tobit } from "../src/models/tobit.js";
import { survregPredict, survregResiduals } from "../src/models/survreg.js";
import { arima0 } from "../src/timeseries/statsTs.js";
import { autoArima } from "../src/timeseries/autoArima.js";
import { predictArima } from "../src/timeseries/arima.js";
import { forecast } from "../src/entries/timeseries.js";

const rel = (a: readonly number[], b: readonly number[]): number => Math.max(...a.map((v, i) => Math.abs(v - b[i]!) / Math.max(Math.abs(b[i]!), 1e-300)));

describe("tobit keeps its inner fit's numericState", () => {
  const n = 40;
  const x = Array.from({ length: n }, (_, i) => (i % 7) - 3 + i / 50);
  const z = Array.from({ length: n }, (_, i) => ((i * 5) % 11) / 3);
  const y = x.map((v, i) => Math.max(0, 1 + 0.8 * v - 0.5 * z[i]! + Math.sin(i * 1.7)));
  const seFit = (k: number, ky = 0): number[] => {
    const xs = x.map((v) => v * 2 ** k); const yy = y.map((v) => v * 2 ** ky);
    const p = survregPredict(tobit("yy ~ xs + z", { yy, xs, z } as never) as never, { seFit: true } as never) as { seFit: number[] };
    return p.seFit.map((v) => v / 2 ** ky);
  };
  const base = seFit(0);
  it("the standard errors of the linear predictor do not depend on a covariate's scale (2^+-900, 2^+-1000)", () => {
    for (const k of [-900, 900, -1000, 1000]) expect(rel(seFit(k), base), `k ${k}`).toBeLessThan(1e-12);
  });
  it("nor with the response times 2^40 (scaled inside tobit) as well", () => {
    for (const k of [0, -900, 900]) expect(rel(seFit(k, 40), base), `k ${k}`).toBeLessThan(1e-12);
  });
  it("dfbeta of the scaled covariate is its base value over the power", () => {
    const d0 = (survregResiduals(tobit("y ~ x + z", { y, x, z } as never) as never, { type: "dfbeta" } as never) as number[][]).map((r) => r[1]!);
    for (const k of [-900, 900]) {
      const xs = x.map((v) => v * 2 ** k);
      const d = (survregResiduals(tobit("y ~ xs + z", { y, xs, z } as never) as never, { type: "dfbeta" } as never) as number[][]).map((r) => r[1]! * 2 ** k);
      expect(rel(d, d0), `k ${k}`).toBeLessThan(1e-12);
    }
  });
});

describe("arima0 and autoArima far from unit scale", () => {
  const x = Array.from({ length: 60 }, (_, i) => 10 + Math.sin(i / 3) * 3 + ((i * 7) % 5) / 2 + i / 20);
  it("autoArima keeps the chosen fit's scaledFit: forecasts and intervals scale exactly (2^+-1000)", () => {
    const fc = (s: number): { mean: number[]; up: number[] } => {
      const r = forecast(autoArima(x.map((v) => v * s)) as never, { h: 4, level: [95] }) as unknown as { mean: number[]; upper: number[][] };
      return { mean: r.mean.map((v) => v / s), up: r.upper.map((u) => u[0]! / s) };
    };
    const b = fc(1);
    for (const k of [500, -500, 1000, -1000]) {
      const v = fc(2 ** k);
      expect(rel(v.mean, b.mean), `k ${k}`).toBeLessThan(1e-11);
      expect(rel(v.up, b.up), `k ${k}`).toBeLessThan(1e-11);
    }
  });
  it("arima0 fits a series beyond 2^+-30 divided by a power of two: the same forecasts at every far scale", () => {
    const pr = (s: number): { pred: number[]; se: number[] } => { const p = predictArima(arima0(x.map((v) => v * s), { order: [1, 0, 1] }), 4); return { pred: p.pred.map((v) => v / s), se: p.se.map((v) => v / s) }; };
    const b = pr(1); const ref = pr(2 ** 40);
    for (const k of [500, -500, 1000, -1000]) {
      const v = pr(2 ** k);
      expect(rel(v.pred, ref.pred), `k ${k}`).toBeLessThan(1e-12);
      expect(rel(v.se, ref.se), `k ${k}`).toBeLessThan(1e-12);
    }
    // (an ordinary series is fitted as before, on its own scale: Nelder-Mead stops within 1e-7 of the standardised fit)
    expect(rel(ref.pred, b.pred)).toBeLessThan(1e-7);
    expect(rel(ref.se, b.se)).toBeLessThan(1e-7);
  });
});
