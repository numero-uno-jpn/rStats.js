// The third reading of 1.49.2 (experiments/review3/meta.md): M6
import { describe, expect, it } from "vitest";
import { pWeightedChisq } from "../src/meta/genq.js";
import { predictRmaMv, robustRma } from "../src/meta/rmaRobust.js";
import { rmaMv } from "../src/meta/rmaMv.js";
import { metabin } from "../src/meta/metabin.js";
import { metacum, metainf } from "../src/meta/metaextra.js";
import { metagen } from "../src/meta/metagen.js";

describe("the third reading: a pooled fit without a usable study", () => {
  it("M6: metacum and metainf give NaN rows, not an error about an argument that was not given", () => {
    const empty = metagen([NaN, NaN], [1, 1]);
    expect([empty.levelMa, empty.levelPredict, empty.levelHetstat]).toEqual([0.95, 0.95, 0.95]);
    expect(empty["TE.common"]).toBeNaN();
    for (const f of [metacum, metainf]) expect(() => f(empty)).not.toThrow();
    const zero = metabin([0, 0], [10, 10], [0, 0], [10, 10], { sm: "OR", method: "Inverse" });
    for (const f of [metacum, metainf]) expect(() => f(zero)).not.toThrow();
  });
});

describe("the third reading: the weighted chi-square sum with many weights (M2)", () => {
  // Imhof's integral by Simpson's rule, written out here (the library takes Ruben's series or its own quadrature)
  const imhof = (q: number, l: number[]): number => {
    const mean = l.reduce((a, b) => a + b, 0), sd = Math.sqrt(2 * l.reduce((a, b) => a + b * b, 0));
    const f = (u: number): number => {
      if (u === 0) return 0.5 * (mean - q);
      let th = 0, lr = 0;
      for (const x of l) { th += Math.atan(x * u); lr += Math.log1p(x * x * u * u); }
      return Math.sin(0.5 * th - 0.5 * q * u) / (u * Math.exp(0.25 * lr));
    };
    const N = 4000, h = 60 / sd / N;
    let s = f(0) + f(N * h);
    for (let i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * f(i * h);
    return 0.5 - (s * h) / 3 / Math.PI;
  };
  it.each([50, 200, 700])("%i unequal weights", (n) => {
    const l = Array.from({ length: n }, (_, i) => 0.1 + (5 * i) / n),
      mean = l.reduce((a, b) => a + b, 0),
      sd = Math.sqrt(2 * l.reduce((a, b) => a + b * b, 0));
    for (const q of [mean - 2 * sd, mean, mean + 2 * sd]) expect(pWeightedChisq(q, l)).toBeCloseTo(imhof(q, l), 8);
  });
});

describe("the third reading: predictRmaMv with a CR2 covariance (M1)", () => {
  const n = 36,
    cluster = Array.from({ length: n }, (_, i) => Math.floor(i / 3)),
    z = cluster.map((c) => (c === 11 ? 10 : (c * 7) % 10 / 10)),
    yi = z.map((v, i) => 0.3 + 0.05 * v + Math.sin(i * 1.7) / 3 + Math.sin(cluster[i]! * 2.3) / 4),
    vi = yi.map((_, i) => 0.02 + (i % 5) / 100),
    study = cluster.map(String),
    id = yi.map((_, i) => String(i));
  const fitAt = (shift: number) => {
    const fit = rmaMv(yi, vi, { random: "~ 1 | study/id", data: { study, id }, mods: z.map((v) => [v - shift]) });
    return { fit, robust: robustRma(fit, cluster, { clubSandwich: true }) };
  };

  it("has for the prediction at a value the interval of the intercept of the model centred there", () => {
    const raw = fitAt(0);
    for (const at of [10, 2.5]) {
      const centred = fitAt(at).robust,
        p = predictRmaMv(raw.fit, { newmods: [at], robust: raw.robust });
      expect(p["ci.lb"][0]).toBeCloseTo(centred["ci.lb"][0]!, 5);
      expect(p["ci.ub"][0]).toBeCloseTo(centred["ci.ub"][0]!, 5);
    }
  });

  it("refuses a copy of the robust result", () => {
    const raw = fitAt(0);
    expect(() => predictRmaMv(raw.fit, { newmods: [1], robust: { ...raw.robust } })).toThrow(/the object robustRma returned/);
  });
});
