// The findings 1 to 8 of the review of the ROC functions of 2026-12-23 (experiments/review3/htest3.md;
// experiments/fix1492/J4/log.md). The expected values are from identities (another order of the rows, samples written out
// several times), from counts on the data, or from the definitions written out here.
import { describe, expect, it } from "vitest";
import { roc } from "../src/htest/roc.js";
import { rocTest } from "../src/htest/rocTest.js";
import { ciSe, ciSp } from "../src/htest/ciRoc.js";
import { powerRocTest } from "../src/htest/rocVar.js";
import { smoothRoc } from "../src/htest/smoothRoc.js";
import { venkatramanPaired, venkatramanUnpaired } from "../src/htest/rocVenkatraman.js";
import { setSeed } from "../src/random/rng.js";
import { rnorm, runif } from "../src/random/continuous.js";

const rel = (a: number, b: number, tol: number): void => { expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(tol * Math.abs(b) + 1e-13); };
const normals = (n: number): number[] => Array.from(rnorm(n) as ArrayLike<number>);
const grade = (x: readonly number[]): number[] => x.map((v) => Math.max(0, Math.min(3, Math.floor(v + 1.5))));
/** 40 controls and 40 cases: a rating of 4 levels and a continuous marker */
function data(seed: number, n = 40) {
  setSeed(seed);
  const y = [...new Array<number>(n).fill(0), ...new Array<number>(n).fill(1)];
  const x1 = grade(normals(2 * n).map((v, i) => v + y[i]!)), x2 = normals(2 * n).map((v, i) => v + y[i]!);
  return { y, x1, x2 };
}

const PAIRED = { statistic: 42, exceed: 177 }, UNPAIRED = { statistic: 0.07113702179545799, exceed: 121 };

describe("1: Venkatraman's tests with ties", () => {
  const orders = (n: number): number[][] => {
    const id = Array.from({ length: n }, (_, i) => i);
    const u = Array.from(runif(n) as ArrayLike<number>);
    return [id, id.slice().reverse(), id.map((i) => (i % 2 === 0 ? i / 2 : n / 2 + (i - 1) / 2)), id.slice().sort((a, b) => u[a]! - u[b]!)];
  };
  it("the statistic does not depend on the order of the rows, nor on the direction of the markers", () => {
    for (const seed of [1, 2, 3]) {
      const { y, x1, x2 } = data(seed), g = x2.map((_, i) => x1[(i * 7) % 40 + (i < 40 ? 0 : 40)]!);
      for (const z of [x2, g]) for (const paired of [true, false]) {
        const stat = orders(80).map((o) => {
          const at = (v: readonly number[]): number[] => o.map((i) => v[i]!);
          setSeed(1);
          return rocTest(roc(at(y), at(x1), { direction: "<" }), roc(at(y), at(z), { direction: "<" }), { method: "venkatraman", bootN: 1, paired }).statistic as number;
        });
        for (const v of stat) rel(v, stat[0]!, 1e-12);
      }
      const e = (s: number): number => venkatramanPaired(x1.map((v) => s * v), x2.map((v) => s * v), y.map((v) => v === 1), 0).statistic;
      rel(e(-1), e(1), 1e-12);
    }
  });
  it("is the mean over the orders of the tied values for the curve of one marker", () => {
    // marker 2 separates the classes: its errors are never above those of marker 1, whatever the order of the ties, so that
    // |difference| is the difference and E is the mean of the E of the orders
    const isCase = [false, true, false, true, true], x1 = [1, 1, 1, 2, 2], x2 = [1, 3, 2, 4, 5];
    const errors = (order: readonly number[]): number[] => {
      let e = 2; // the controls above the cut
      return order.map((i) => (e += isCase[i] ? 1 : -1));
    };
    const b = errors([0, 2, 1, 3, 4]);
    const block = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    const mean = block.reduce((s, o) => s + errors([...o, 3, 4]).reduce((t, v, k) => t + Math.abs(v - b[k]!), 0), 0) / 6;
    rel(venkatramanPaired(x1, x2, isCase, 0).statistic, mean, 1e-14);
  });
  it("without ties gives the values it gave (the random stream included)", () => {
    // (1.49.1; pROC's: test/fixtures)
    setSeed(11);
    const a = normals(30), b = normals(30), isCase = a.map((_, i) => i % 3 === 0), c = normals(24), k = c.map((_, i) => i % 2 === 0);
    setSeed(3);
    expect(venkatramanPaired(a, b, isCase, 200)).toEqual(PAIRED);
    setSeed(3);
    const u = venkatramanUnpaired(a, isCase, c, k, 200, 22 / 54);
    expect(u.exceed).toBe(UNPAIRED.exceed);
    rel(u.statistic, UNPAIRED.statistic, 1e-14);
  });
  it("rejects at about its level under the null hypothesis", { timeout: 60000 }, () => {
    // 200 samples, the controls first (rejected 46 % of the time before): the bound is 5 % and 3.2 standard errors
    for (const paired of [true, false]) {
      let rejected = 0;
      for (let b = 0; b < 200; b++) {
        const { y, x1, x2 } = data(1000 + b, 30);
        if ((rocTest(roc(y, x1, { direction: "<" }), roc(y, x2, { direction: "<" }), { method: "venkatraman", bootN: 99, paired }).pValue as number) <= 0.05) rejected++;
      }
      expect(rejected).toBeLessThanOrEqual(20);
      expect(rejected).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("2: the default grid of ciSe and ciSp", () => {
  const controls = Array.from({ length: 10 }, (_, i) => i + 1), cases = [3.5, 3.6, 3.7, 3.8, 6.5, 6.6, 6.7, 7.5, 7.6, 7.7, 9.5, 11];
  it("is 0, 0.1, ..., 1", () => {
    const grid = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
    const r = roc({ controls, cases }), s = roc({ controls: cases, cases: controls }, { direction: ">" });
    setSeed(1); const a = ciSe(r, undefined, { bootN: 200 });
    setSeed(1); const b = ciSe(r, grid, { bootN: 200 });
    expect(a.at).toEqual(grid);
    expect(a.ci).toEqual(b.ci);
    // at the specificity 0.3 the threshold 3.5: every case is at or above it
    expect(a.ci[3]![1]).toBe(1);
    setSeed(1); const c = ciSp(s, undefined, { bootN: 200 });
    setSeed(1); const d = ciSp(s, grid, { bootN: 200 });
    expect(c.ci).toEqual(d.ci);
  });
});

describe("3 to 6: powerRocTest", () => {
  setSeed(7);
  const mk = (n0: number, n1: number, d: number) => ({ controls: normals(n0), cases: normals(n1).map((v) => v + d) });
  const u = mk(200, 100, 0.6), v = mk(200, 100, 1.1);
  const times = (d: { controls: number[]; cases: number[] }, k: number) => ({ controls: Array.from({ length: k }, () => d.controls).flat(), cases: d.cases });
  it("3: kappa enters the number of cases for two unpaired curves", () => {
    const at = (kappa?: number): number => powerRocTest(roc(u), roc(v), { power: 0.8, ...(kappa === undefined ? {} : { kappa }) }).ncases;
    // every control three times: the ratio 6 with the same placements (n - 1 of the variances apart)
    const three = powerRocTest(roc(times(u, 3)), roc(times(v, 3)), { power: 0.8 }).ncases;
    rel(at(6), three, 0.002);
    expect(at(6)).toBeLessThan(0.9 * at());
    rel(at(2 * (1 + 1e-9)), at(), 1e-7);
    // samples of other sizes: continuous at the curves' ratio
    const w = roc(mk(150, 60, 1.1)), f = (kappa: number): number => powerRocTest(roc(u), w, { power: 0.8, kappa }).ncases;
    rel(f(2 * (1 + 1e-9)), powerRocTest(roc(u), w, { power: 0.8 }).ncases, 1e-7);
  });
  it("4: an undefined kappa is the curve's ratio", () => {
    const r = roc(mk(60, 20, 0.7)), a = powerRocTest(r, { power: 0.9 });
    expect(powerRocTest(r, { power: 0.9, kappa: undefined } as never)).toEqual(a);
    rel(a.ncontrols / a.ncases, 3, 1e-12);
  });
  it("5: a partial AUC with one curve is reported as ignored", () => {
    const r = roc(u), p = powerRocTest(r, { partialAuc: [1, 0.9] });
    expect(p.power).toBe(powerRocTest(r).power);
    expect(p.warnings.join()).toMatch(/'partialAuc' is ignored with one curve/);
    expect(powerRocTest(r).warnings).toEqual([]);
  });
  it("6: two curves check power, sigLevel and kappa", () => {
    const a = roc(u), b = roc(v);
    expect(() => powerRocTest(a, b, { power: 90 })).toThrow("'power' must be in (0, 1)");
    expect(() => powerRocTest(a, b, { sigLevel: 5 })).toThrow("'sigLevel' must be in (0, 1)");
    for (const kappa of [-1, 0, Infinity]) expect(() => powerRocTest(a, b, { power: 0.8, kappa })).toThrow("'kappa' must be positive");
    const p = { A1: 2.6, B1: 1, A2: 1.9, B2: 1, rn: 0.6, ra: 0.6, delta: 0.037 };
    expect(() => powerRocTest(p, { power: 90 })).toThrow("'power' must be in (0, 1)");
    expect(() => powerRocTest(p, { sigLevel: 5, ncases: 50 })).toThrow("'sigLevel' must be in (0, 1)");
    expect(powerRocTest(a, b, { power: 0.8, sigLevel: null }).sigLevel).toBeGreaterThan(0);
  });
});

describe("7, 8: smoothRoc", () => {
  it("7: points at one sensitivity or one specificity give no binormal line", () => {
    expect(() => smoothRoc(roc({ controls: [1, 5], cases: [2, 3, 4, 6, 7] }, { direction: "<" }))).toThrow(/not smoothable/);
    expect(() => smoothRoc(roc({ controls: [1, 3, 5, 7], cases: [4, 8] }, { direction: "<" }))).toThrow(/not smoothable/);
    expect(smoothRoc(roc({ controls: [1, 2, 3, 5], cases: [2.5, 4, 6, 7] }, { direction: "<" })).auc).toBeGreaterThan(0.5);
  });
  it("8: a density that is infinite at a value of the data is an error", () => {
    const r = roc({ controls: [0.01, 0.02, 3, 5, 0.3, 0.1], cases: [0, 4, 5, 6, 7, 3] }, { direction: "<" });
    for (const f of ["gamma", "weibull"]) {
      expect(() => smoothRoc(r, { method: "fitdistr", densityControls: f, densityCases: "normal" })).toThrow(`the ${f} density fitted to the controls is infinite at 0`);
    }
    expect(Number.isFinite(smoothRoc(r, { method: "fitdistr", densityControls: "exponential", densityCases: "normal" }).auc)).toBe(true);
  });
});
