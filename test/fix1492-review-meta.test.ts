// The third reading of 1.49.2 (experiments/review3/meta.md): M6
import { describe, expect, it } from "vitest";
import { pWeightedChisq } from "../src/meta/genq.js";
import { predictRmaMv, robustRma } from "../src/meta/rmaRobust.js";
import { rmaMv } from "../src/meta/rmaMv.js";
import { rmaGlmm } from "../src/meta/rmaGlmm.js";
import { metabin } from "../src/meta/metabin.js";
import { metacum, metainf, metaSubgroup } from "../src/meta/metaextra.js";
import { discomb, netcomb, netmeta, pairwise } from "../src/meta/netmeta.js";
import { metacont } from "../src/meta/metaother.js";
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

describe("the third reading: rmaGlmm CM.EL with a large odds ratio and rare control events (M3)", () => {
  const t = { ai: [14, 14, 10, 8, 13], bi: [46, 31, 62, 27, 41], ci: [7, 9, 12, 6, 9], di: [461, 281, 392, 353, 366] };
  // the log odds ratio of each table's conditional likelihood by bisection, from the binomial coefficients
  const lf = [0];
  for (let i = 1; i <= 600; i++) lf.push(lf[i - 1]! + Math.log(i));
  const choose = (n: number, k: number) => lf[n]! - lf[k]! - lf[n - k]!;
  const moments = (i: number, u: number) => {
    const n1 = t.ai[i]! + t.bi[i]!, n2 = t.ci[i]! + t.di[i]!, m = t.ai[i]! + t.ci[i]!, x = t.ai[i]!;
    const terms: [number, number][] = [];
    for (let v = Math.max(0, m - n2); v <= Math.min(m, n1); v++) terms.push([v, choose(n1, v) + choose(n2, m - v) + v * u]);
    const top = Math.max(...terms.map((e) => e[1])), sum = terms.reduce((a, e) => a + Math.exp(e[1] - top), 0);
    const mean = terms.reduce((a, e) => a + e[0] * Math.exp(e[1] - top), 0) / sum,
      variance = terms.reduce((a, e) => a + (e[0] - mean) ** 2 * Math.exp(e[1] - top), 0) / sum;
    return { mean, variance, ll: choose(n1, x) + choose(n2, m - x) + x * u - top - Math.log(sum) };
  };
  const solve = (score: (u: number) => number) => {
    let lo = -30, hi = 30;
    for (let k = 0; k < 100; k++) {
      const mid = (lo + hi) / 2;
      if (score(mid) > 0) lo = mid; else hi = mid;
    }
    return lo;
  };
  it("gives the tests of heterogeneity", () => {
    const common = solve((u) => t.ai.reduce((a, x, i) => a + x - moments(i, u).mean, 0));
    let lrt = 0, wald = 0, w = 0, wt = 0;
    const each = t.ai.map((x, i) => solve((u) => x - moments(i, u).mean));
    each.forEach((u, i) => {
      const at = moments(i, u);
      lrt += 2 * (at.ll - moments(i, common).ll);
      w += at.variance;
      wt += at.variance * u;
    });
    each.forEach((u, i) => (wald += moments(i, u).variance * (u - wt / w) ** 2));
    const fit = rmaGlmm({ measure: "OR", model: "CM.EL", method: "EE", ...t });
    expect(fit["QE.LRT"]).toBeCloseTo(lrt, 8);
    expect(fit["QE.Wld"]).toBeCloseTo(wald, 8);
  });
});

describe("the third reading: labels and names that match nothing (M4, M5)", () => {
  it("M4: metaSubgroup refuses a missing subgroup label", () => {
    const m = metagen([0.1, 0.3, -0.2, 0.5], [0.1, 0.1, 0.1, 0.1]);
    const refit = (r: number[]) => metagen(r.map((i) => m.TE[i]!), r.map((i) => m.seTE[i]!));
    for (const missing of [null, NaN, undefined]) {
      expect(() => metaSubgroup(m, ["a", "a", missing as never, "b"], refit)).toThrow(/missing values in 'subgroup'/);
    }
  });
  it("M5: discomb and netcomb refuse an 'inactive' that names no component", () => {
    const TE = [0.1, 0.2, 0.3, 0.25], se = [0.1, 0.1, 0.1, 0.1], t1 = ["A", "B", "A+B", "A+B"],
      t2 = ["Placebo", "Placebo", "Placebo", "A"], s = ["1", "2", "3", "4"];
    expect(() => discomb(TE, se, t1, t2, s, { inactive: "placebo" })).toThrow(/names no component/);
    expect(() => netcomb(netmeta(TE, se, t1, t2, s), { inactive: "placebo" })).toThrow(/names no component/);
    expect(() => discomb(TE, se, t1, t2, s, { inactive: "Placebo" })).not.toThrow();
    // an inactive component whose only comparisons are left out
    expect(() => discomb([0.1, 0.2, NaN], [0.1, 0.1, 0.1], ["A", "B", "C"], ["B", "D", "Placebo"], ["1", "2", "3"], { inactive: "Placebo" })).not.toThrow();
  });
});

describe("the third reading: the SMD of very large groups (M7)", () => {
  it.each([1e4, 1e6, 1e8, 1e9])("n = %s per group", (n) => {
    const fit = metacont([n], [1], [1], [n], [0], [1], { sm: "SMD" });
    // J = 1 - 3 / (8 n) to far within the tolerance, the variance 2 / n + g^2 / (4 n)
    expect(fit.TE[0]).toBeCloseTo(1 - 3 / (8 * n), 7);
    expect(fit.seTE[0]! / Math.sqrt(2 / n + 1 / (4 * n))).toBeCloseTo(1, 3);
  });
});

describe("the third reading: pairwise with a standard deviation of 0 (M11)", () => {
  it("has no standard error, as R's pairwise (experiments/fix1492/J2/m11.txt)", () => {
    const p = pairwise({ treat: ["A", "B", "A", "C"], studlab: ["1", "1", "2", "2"], n: [10, 10, 12, 12], mean: [1, 2, 1.5, 2.5], sd: [0, 1, 1, 1] }, { sm: "MD" });
    expect(p.TE).toEqual([-1, -1]);
    expect(p.seTE[0]).toBeNaN();
    expect(p.seTE[1]).toBeCloseTo(Math.sqrt(1 / 6), 12);
  });
});

describe("the third reading: rmaGlmm CM.EL does not depend on a moderator's origin (M9)", () => {
  let s = 9;
  const u = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const n1: number[] = [], n2: number[] = [], e1: number[] = [], e2: number[] = [], z: number[] = [];
  const count = (n: number, p: number) => Array.from({ length: n }, () => (u() < p ? 1 : 0) as number).reduce((a, b) => a + b, 0);
  for (let i = 0; i < 7; i++) {
    n1.push(40 + Math.floor(100 * u()));
    n2.push(40 + Math.floor(100 * u()));
    const v = u() - 0.5;
    z.push(Math.round(10 * u()) / 10);
    e1.push(count(n1[i]!, 1 / (1 + Math.exp(1 - v - 0.5 * z[i]!))));
    e2.push(count(n2[i]!, 0.18));
  }
  it("gives the same slope for x and 3 x - 1000", () => {
    const tables = { measure: "OR" as const, model: "CM.EL" as const, ai: e1, n1i: n1, ci: e2, n2i: n2 };
    const a = rmaGlmm({ ...tables, mods: z }),
      b = rmaGlmm({ ...tables, mods: z.map((x) => 3 * x - 1000) });
    expect(Math.abs(3 * b.beta[1]! - a.beta[1]!) / a.se[1]!).toBeLessThan(1e-4);
    expect(b.tau2 / a.tau2).toBeCloseTo(1, 4);
  });
});
