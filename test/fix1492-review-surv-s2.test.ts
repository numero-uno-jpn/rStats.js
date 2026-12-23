// 1.49.2, third reading: S2, seRmean of a robust curve (experiments/fix1492/J2).
import { describe, expect, it } from "vitest";
import { survfit, type SurvfitOptions } from "../src/models/survival.js";

/** A small multiplicative generator: the data of a case is the same in every run. */
const uniform = (seed: number): (() => number) => {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
};

describe("S2: seRmean of a robust curve", () => {
  const time = [1, 2, 3, 4, 5, 6, 7, 8],
    status = [1, 0, 1, 1, 0, 1, 1, 0],
    w = [1.5, 0.7, 2.2, 1.1, 0.9, 1.3, 2.5, 0.8];

  it("does not depend on a common factor of the weights", () => {
    const at = (k: number) => survfit(time, status, { weights: w.map((v) => v * k), robust: true }).seRmean[0]!;
    expect(at(10) / at(1)).toBeCloseTo(1, 12);
    expect(at(100) / at(1)).toBeCloseTo(1, 12);
  });

  // the infinitesimal jackknife by numerical derivatives: the sum over the subjects of (d rmean / d their factor)^2,
  // their factor multiplying the weights of all their rows
  const jackknife = (options: SurvfitOptions, t: number[], s: number[], weights: number[], id: number[]) => {
    const h = 1e-6;
    let v = 0;
    for (const who of new Set(id)) {
      const at = (f: number) =>
        survfit(t, s, { ...options, weights: weights.map((x, i) => (id[i] === who ? x * f : x)) }).rmean[0]!;
      v += ((at(1 + h) - at(1 - h)) / (2 * h)) ** 2;
    }
    return Math.sqrt(v);
  };
  const u = uniform(3),
    n = 24,
    t = Array.from({ length: n }, () => 1 + Math.floor(8 * u())),
    s = t.map(() => (u() < 0.7 ? 1 : 0)),
    weights = t.map(() => 0.5 + 2 * u()),
    each = t.map((_, i) => i);

  it.each([
    [1, 1, "common" as const],
    [1, 1, 5.5],
    [2, 1, "common" as const],
  ])("is the jackknife (ctype %i, stype %i, rmean %s)", (ctype, stype, rmean) => {
    const options = { robust: true, ctype: ctype as 1 | 2, stype: stype as 1 | 2, rmean };
    const fit = survfit(t, s, { ...options, weights });
    expect(fit.seRmean[0]! / jackknife(options, t, s, weights, each)).toBeCloseTo(1, 6);
  });

  it("is the jackknife with stype 2 and integer weights", () => {
    for (const ctype of [1, 2] as const) {
      const w2 = t.map((_, i) => 1 + (i % 3)),
        fit = survfit(t, s, { robust: true, ctype, stype: 2, weights: w2 });
      // the same subjects with their integer weights, the derivative taken without the option that refuses fractions
      const at = (x: number[]) => {
        let area = 0, last = 0, S = 1;
        const times = [...new Set(t)].sort((a, b) => a - b);
        for (const tk of times) {
          area += S * (tk - last);
          last = tk;
          const nRisk = x.reduce((a, v, i) => a + (t[i]! >= tk ? v : 0), 0),
            d = x.reduce((a, v, i) => a + (t[i]! === tk && s[i] ? v : 0), 0),
            e = t.filter((v, i) => v === tk && s[i]).length;
          let inc = 0;
          if (d > 0) {
            if (ctype === 1) inc = d / nRisk;
            else for (let k = 0; k < e; k++) inc += d / e / (nRisk - (k * d) / e);
          }
          S *= Math.exp(-inc);
        }
        return area;
      };
      expect(at(w2) / fit.rmean[0]!).toBeCloseTo(1, 10);
      let v = 0;
      w2.forEach((x, i) => {
        const h = 1e-6, plus = w2.slice(), minus = w2.slice();
        plus[i] = x * (1 + h);
        minus[i] = x * (1 - h);
        v += ((at(plus) - at(minus)) / (2 * h)) ** 2;
      });
      expect(fit.seRmean[0]! / Math.sqrt(v)).toBeCloseTo(1, 6);
    }
  });

  it("is the jackknife over ids with several rows and weights that change", () => {
    const id: number[] = [], start: number[] = [], stop: number[] = [], event: number[] = [], wt: number[] = [];
    const g = uniform(9);
    for (let i = 0; i < 15; i++) {
      const cut = 1 + Math.floor(4 * g()), end = cut + 1 + Math.floor(5 * g());
      id.push(i, i);
      start.push(0, cut);
      stop.push(cut, end);
      event.push(0, g() < 0.7 ? 1 : 0);
      wt.push(0.5 + g(), 0.5 + g());
    }
    const options = { robust: true, start, id };
    const fit = survfit(stop, event, { ...options, weights: wt });
    expect(fit.seRmean[0]! / jackknife(options, stop, event, wt, id)).toBeCloseTo(1, 6);
  });
});
