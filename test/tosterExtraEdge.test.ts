// logTOST and wilcoxTOST (1.35.0): the edges of the input, by invariance (experiments/feat135-diag2-log.md).
import { describe, expect, it } from "vitest";
import { logTOST, wilcoxTOST } from "../src/index.js";
import { noteTime } from "./helpers/timing.js";

const x = [5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1];
const y = [5.3, 5.0, 5.5, 5.7, 5.9, 5.2, 4.8, 5.6, 5.0];
const rel = (a: number, b: number): number => (a === b ? 0 : Math.abs(a - b) / Math.abs(b));

describe("logTOST and wilcoxTOST: the edges", () => {
  it("logTOST does not depend on the units of the data (×1e±300, ×2^±1000) and is symmetric in x and y", () => {
    const base = logTOST(x, y);
    for (const c of [1e-300, 2 ** -1000, 1e300, 2 ** 1000]) {
      const r = logTOST(x.map((v) => v * c), y.map((v) => v * c));
      expect(rel(r.ratio.estimate, base.ratio.estimate)).toBeLessThan(1e-12);
      expect(rel(r.pValue, base.pValue)).toBeLessThan(1e-9);
      expect(rel(r.log.se, base.log.se)).toBeLessThan(1e-9);
    }
    // y/x: the reciprocal ratio, the same p-value with the reciprocal bounds
    const swap = logTOST(y, x);
    expect(rel(swap.ratio.estimate, 1 / base.ratio.estimate)).toBeLessThan(1e-14);
    expect(rel(swap.pValue, base.pValue)).toBeLessThan(1e-12);
    // the ratio and its interval are exp of the log scale; the tTest row tests log(null)
    const n = logTOST(x, y, { null: 1.1 });
    expect(n.lower).toEqual(base.lower);
    expect(rel(n.tTest.t, (base.log.estimate - Math.log(1.1)) / base.log.se)).toBeLessThan(1e-14);
  });

  it("logTOST: degenerate and invalid input", () => {
    expect(() => logTOST([0, ...x], y)).toThrow(RangeError);
    expect(() => logTOST([-1, ...x], y)).toThrow(RangeError);
    expect(() => logTOST(x, y, { eqb: -1.25 })).toThrow(RangeError);
    expect(() => logTOST(x, y, { eqb: [0.8, 1.25, 1.3] })).toThrow(RangeError);
    expect(() => logTOST(x, y, { alpha: 0.5 })).toThrow(RangeError);
    expect(() => logTOST(x, y, { null: 0 })).toThrow(RangeError);
    expect(() => logTOST(x, undefined as unknown as number[])).toThrow(TypeError);
    expect(() => logTOST([2, 2, 2], [2, 2, 2])).toThrow();
    // eqb 1: an empty interval of equivalence (both bounds 1), as TOSTER
    expect(logTOST(x, y, { eqb: 1 }).bounds.ratio).toEqual([1, 1]);
    // a single value e and 1/e give the same bounds
    expect(logTOST(x, y, { eqb: 0.8 }).bounds.ratio).toEqual(logTOST(x, y, { eqb: 1.25 }).bounds.ratio);
    // NaN dropped
    expect(logTOST([...x, NaN], y).pValue).toBe(logTOST(x, y).pValue);
    // paired with an NaN in one of the pairs
    expect(logTOST([...x, NaN], [...y.slice(0, 8), 5], { paired: true }).pValue).toBe(logTOST(x, y.slice(0, 8), { paired: true }).pValue);
  });

  it("wilcoxTOST: shift and scale, mu, and the exchange of x and y", () => {
    const base = wilcoxTOST(x, y, { eqb: 0.5 });
    // a common shift changes nothing; a common positive scale scales the location and the bounds
    const sh = wilcoxTOST(x.map((v) => v + 1e6), y.map((v) => v + 1e6), { eqb: 0.5 });
    expect(sh.pValue).toBe(base.pValue);
    expect(sh.ses).toEqual(base.ses);
    for (const c of [1e-300, 1e300]) {
      const r = wilcoxTOST(x.map((v) => v * c), y.map((v) => v * c), { eqb: 0.5 * c });
      expect(r.test).toEqual(base.test);
      expect(r.ses).toEqual(base.ses);
      // the Hodges-Lehmann root is found to wilcoxTest's (R's) absolute tolerance 1e-4: meaningful for data of
      // magnitude well above 1e-4 only (documented)
      if (c > 1) expect(rel(r.location.estimate, base.location.estimate * c)).toBeLessThan(1e-3);
    }
    // x and y exchanged: rb negated, the bounds mirrored
    const sw = wilcoxTOST(y, x, { eqb: 0.5 });
    expect(sw.ses.estimate).toBe(-base.ses.estimate);
    expect(rel(sw.pValue, base.pValue)).toBeLessThan(1e-14);
    // mu: as the data shifted
    for (const mu of [0.3, -2]) {
      const m = wilcoxTOST(x, undefined, { eqb: 0.5, mu });
      const s = wilcoxTOST(x.map((v) => v - mu), undefined, { eqb: 0.5 });
      expect([m.lower, m.upper, m.ses]).toEqual([s.lower, s.upper, s.ses]);
      expect(rel(m.location.estimate, s.location.estimate)).toBeLessThan(1e-6);
    }
    // the concordance, odds and log odds are transforms of rb
    const cs = wilcoxTOST(x, y, { eqb: 0.5, ses: "cstat" });
    expect(cs.ses.estimate).toBe((base.ses.estimate + 1) / 2);
  });

  it("wilcoxTOST: separation, all ties, zeros, large n", () => {
    // complete separation: rb = -1 and its interval [-1, -1]
    const sep = wilcoxTOST(x, y.map((v) => v + 10), { eqb: 1 });
    expect(sep.ses.estimate).toBe(-1);
    expect(sep.ses.confInt).toEqual([-1, -1]);
    const odds = wilcoxTOST(x, y.map((v) => v + 10), { eqb: 1, ses: "odds" });
    expect(odds.ses.estimate).toBe(0);
    // one sample of zeros only: the signed ranks are all zero, rb 0
    const z = wilcoxTOST([0, 0, 0, 1, -1], undefined, { eqb: 1 });
    expect(z.ses.estimate).toBe(0);
    // errors
    expect(() => wilcoxTOST(x, y)).toThrow(TypeError);
    expect(() => wilcoxTOST(x, y, { eqb: 0.5, alpha: 0.6 })).toThrow(RangeError);
    expect(() => wilcoxTOST(x, undefined, { eqb: 0.5, paired: true })).toThrow(TypeError);
    expect(() => wilcoxTOST(x, y, { eqb: [1, 2, 3] })).toThrow(RangeError);
    expect(() => wilcoxTOST(x, y, { eqb: 0.5, ses: "d" })).toThrow(RangeError);
    // large samples
    const n = 20000;
    const a = Array.from({ length: n }, (_, i) => Math.sin(i) * 3);
    const b = Array.from({ length: n }, (_, i) => Math.cos(i * 1.3) * 3 + 0.01);
    const t = performance.now();
    const r = wilcoxTOST(a, b, { eqb: 0.2 });
    expect(r.pValue).toBeLessThan(0.05);
    noteTime(performance.now() - t, 10000);
  });
});
