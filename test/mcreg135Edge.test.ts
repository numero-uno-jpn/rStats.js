// mcreg's methods of 1.35.0 (LinReg, WLinReg, PaBaLarge, PBequi, TS): the edges of the input, checked by invariance
// where mcr has no answer or the same answer for every input of the kind (experiments/feat135-diag2-log.md).
import { describe, expect, it } from "vitest";
import { mcreg, type McregOptions, type McregResult } from "../src/index.js";
import { noteTime } from "./helpers/timing.js";

const x = [1.2, 2.3, 3.1, 4.8, 5.0, 6.7, 7.1, 8.4, 9.9, 10.5, 12.2];
const y = [1.0, 2.6, 3.0, 5.1, 4.7, 7.2, 6.9, 8.9, 10.1, 11.3, 12.0];
const rel = (a: number, b: number): number =>
  a === b || (Number.isNaN(a) && Number.isNaN(b)) ? 0 : Math.abs(a - b) / Math.max(Math.abs(b), 1e-300);
const parts = (r: McregResult): number[] => [r.intercept.estimate, r.intercept.se, ...r.intercept.confInt, r.slope.estimate, r.slope.se, ...r.slope.confInt];

const METHODS: McregOptions[] = [
  { methodReg: "LinReg" },
  { methodReg: "WLinReg" },
  { methodReg: "PaBaLarge" },
  { methodReg: "PaBaLarge", slopeMeasure: "tangent", nBins: 1000 },
  { methodReg: "PBequi" },
  { methodReg: "TS" },
  { methodReg: "PBequi", slopeMeasure: "tangent", methodCi: "bootstrap", methodBootstrapCi: "BCa", nsamples: 50, rngSeed: 3 },
  { methodReg: "LinReg", methodCi: "bootstrap", methodBootstrapCi: "tBoot", nsamples: 50, rngSeed: 3 },
  { methodReg: "TS", methodCi: "nestedbootstrap", nsamples: 10, nnested: 5, rngSeed: 3 },
];

describe("mcreg 1.35.0: the edges", () => {
  it("scales with the units of the data (powers of 2 up to 2^±1000)", () => {
    for (const o of METHODS) {
      const base = mcreg(x, y, o);
      for (const e of [-1000, -540, -150, 150, 540, 1000]) {
        const f = (v: number): number => v * 2 ** (e / 2) * 2 ** (e / 2);
        const r = mcreg(x.map(f), y.map(f), o);
        const what = `${JSON.stringify(o)} at 2^${e}`;
        expect(r.slope, what).toEqual(base.slope);
        const ic = base.intercept;
        expect(r.intercept, what).toEqual({ estimate: f(ic.estimate), se: f(ic.se), confInt: ic.confInt.map(f) });
        expect(r.warnings, what).toEqual(base.warnings);
      }
    }
  });

  it("least squares: x and y in very different units (scaled separately), weights 1/x² relative", () => {
    for (const methodReg of ["LinReg", "WLinReg"] as const) {
      const base = mcreg(x, y, { methodReg });
      for (const e of [-900, -400, 400, 900]) {
        const c = 2 ** e;
        const r = mcreg(x, y.map((v) => v * c), { methodReg });
        expect(rel(r.slope.estimate, base.slope.estimate * c)).toBeLessThan(1e-15);
        expect(rel(r.slope.se, base.slope.se * c)).toBeLessThan(1e-15);
        expect(rel(r.intercept.estimate, base.intercept.estimate * c)).toBeLessThan(1e-15);
        const rx = mcreg(x.map((v) => v * c), y, { methodReg });
        expect(rel(rx.slope.estimate, base.slope.estimate / c)).toBeLessThan(1e-15);
        expect(rel(rx.intercept.se, base.intercept.se)).toBeLessThan(1e-15);
        expect(rel(rx.xmean, base.xmean * c)).toBeLessThan(1e-15);
      }
      // a point near 0 among large ones: the relative weights (min|x|/x)² stay in range (1/x² overflows at 1e-160)
      const xs = [1e-160, ...x.slice(1)];
      const ys = [1e-160, ...y.slice(1)];
      const r = mcreg(xs, ys, { methodReg });
      expect(parts(r).every((v) => !Number.isNaN(v))).toBe(true);
    }
  });

  it("does not depend on the order of the pairs", () => {
    const order = [5, 2, 9, 0, 7, 10, 1, 4, 8, 3, 6];
    for (const o of METHODS.slice(0, 6)) {
      const a = mcreg(x, y, o);
      const b = mcreg(order.map((i) => x[i]!), order.map((i) => y[i]!), o);
      parts(a).forEach((v, i) => expect(rel(parts(b)[i]!, v), `${JSON.stringify(o)} ${i}`).toBeLessThan(1e-13));
    }
  });

  it("equivariant Passing-Bablok: y times c gives c b, x and y swapped give 1/b (an odd number of slopes)", () => {
    const b = mcreg(x, y, { methodReg: "PBequi" }).slope.estimate;
    for (const c of [1e-100, 0.001, 7, 1e100]) {
      expect(rel(mcreg(x, y.map((v) => v * c), { methodReg: "PBequi" }).slope.estimate, b * c)).toBeLessThan(1e-15);
      // Theil-Sen is equivariant in y as well
      const t = mcreg(x, y, { methodReg: "TS" }).slope.estimate;
      expect(rel(mcreg(x, y.map((v) => v * c), { methodReg: "TS" }).slope.estimate, t * c)).toBeLessThan(1e-15);
    }
    // 55 slopes (odd): the median of |dx/dy| is the reciprocal of that of |dy/dx|
    expect(rel(mcreg(y, x, { methodReg: "PBequi" }).slope.estimate, 1 / b)).toBeLessThan(1e-15);
    // a negative relation: the sign of Kendall's correlation
    const yn = y.map((v) => 20 - v);
    expect(mcreg(x, yn, { methodReg: "PBequi" }).slope.estimate).toBeLessThan(0);
  });

  it("PBequi and TS analytical intervals (Dufey 2020): invariances where mcr has no other answer", () => {
    for (const methodReg of ["PBequi", "TS"] as const) {
      const base = mcreg(x, y, { methodReg });
      expect(base.methodCi).toBe("analytical");
      // the SEs do not depend on the level (mcr: a fixed 0.05 inside); the limits are estimate ± qt(1 - α/2, n - 2) SE
      for (const confLevel of [0.5, 0.9, 0.99]) {
        const r = mcreg(x, y, { methodReg, confLevel });
        expect(r.slope.se).toBe(base.slope.se);
        expect(r.intercept.se).toBe(base.intercept.se);
        expect(r.xmean).toBe(base.xmean);
      }
      // y times c: the slope's and the intercept's SEs times c, the point of least variance unchanged
      for (const c of [1e-200, 0.001, 1000, 1e200]) {
        const r = mcreg(x, y.map((v) => v * c), { methodReg });
        expect(rel(r.slope.se, base.slope.se * c), `${methodReg} ${c}`).toBeLessThan(1e-13);
        expect(rel(r.intercept.se, base.intercept.se * c), `${methodReg} ${c}`).toBeLessThan(1e-13);
        expect(rel(r.xmean, base.xmean), `${methodReg} ${c}`).toBeLessThan(1e-13);
      }
      // x shifted: the slope's SE kept, x_w shifted, SE(b)² = A + σ_m² (x_w + c)² (to the rounding of the decimal x + c)
      const A = base.intercept.se ** 2 - (base.slope.se * base.xmean) ** 2;
      for (const c of [-8, 4, 64]) {
        const r = mcreg(x.map((v) => v + c), y, { methodReg });
        expect(rel(r.slope.se, base.slope.se)).toBeLessThan(1e-13);
        expect(Math.abs(r.xmean - (base.xmean + c))).toBeLessThan(1e-12);
        expect(rel(r.intercept.se, Math.sqrt(A + (base.slope.se * (base.xmean + c)) ** 2))).toBeLessThan(1e-12);
      }
    }
    // PBequi with y negated: the same SEs and x_w (mcr works on -x for a negative slope)
    const pb = mcreg(x, y, { methodReg: "PBequi" });
    const ng = mcreg(x, y.map((v) => -v), { methodReg: "PBequi" });
    expect(rel(ng.slope.se, pb.slope.se)).toBeLessThan(1e-15);
    expect(rel(ng.intercept.se, pb.intercept.se)).toBeLessThan(1e-13);
    expect(rel(ng.xmean, pb.xmean)).toBeLessThan(1e-13);
  });

  it("PBequi and TS analytical intervals: too few points or slopes", () => {
    // 5 points on few slopes: both ends of the slope's interval at one slope (mcr: SE 0 and an interval of width 0)
    const r = mcreg([1, 2, 3, 4, 5], [1.1, 2.3, 2.9, 4.2, 4.8], { methodReg: "PBequi" });
    expect(r.slope.se).toBeNaN();
    expect(r.slope.confInt).toEqual([-Infinity, Infinity]);
    expect(r.intercept.confInt).toEqual([-Infinity, Infinity]);
    expect(r.warnings).toEqual([
      "the analytical interval of the intercept is not defined for these data (too few distinct points or slopes): its limits are -Inf and Inf",
      "the analytical interval of the slope is not defined for these data (too few distinct points or slopes): its limits are -Inf and Inf",
    ]);
    // 3 points: Var τ is infinite, the ends are the first and the last slope (as mcr)
    const r3 = mcreg([1, 2, 3], [1.1, 2.3, 2.9], { methodReg: "TS" });
    expect(r3.slope.confInt.every(Number.isFinite)).toBe(true);
    // the bootstrap-t interval needs nested resamples
    expect(() => mcreg(x, y, { methodReg: "TS", methodCi: "bootstrap", methodBootstrapCi: "tBoot" })).toThrow(RangeError);
  });

  it("the binned Passing-Bablok tends to the exact one as the classes get finer", () => {
    const exact = mcreg(x, y, { methodReg: "PaBa" });
    let last = Infinity;
    for (const nBins of [100, 1e4, 1e6, 1e8]) {
      const r = mcreg(x, y, { methodReg: "PaBaLarge", nBins });
      const err = Math.abs(Math.atan(r.slope.estimate) - Math.atan(exact.slope.estimate));
      // at most half a class in angle
      expect(err).toBeLessThanOrEqual(Math.PI / nBins / 2 + 1e-15);
      expect(err).toBeLessThanOrEqual(last + 1e-15);
      last = err;
    }
    // one class: every angle in class 0 or 1 (-π/2 or π/2)
    const one = () => mcreg(x, y, { methodReg: "PaBaLarge", nBins: 1 });
    expect(one).toThrow(RangeError);
  });

  it("degenerate data", () => {
    // ties in x everywhere but two values: Theil-Sen leaves the vertical pairs out, PBequi counts them as infinite
    const xt = [1, 1, 1, 2, 2, 2];
    const yt = [1, 1.2, 0.9, 2.1, 1.9, 2.3];
    expect(Number.isFinite(mcreg(xt, yt, { methodReg: "TS" }).slope.estimate)).toBe(true);
    // 9 finite and 6 vertical (|dy/dx| infinite) of 15: the median is finite
    expect(Number.isFinite(mcreg(xt, yt, { methodReg: "PBequi" }).slope.estimate)).toBe(true);
    // more vertical than finite slopes: PBequi's median is vertical, tan(π/2) as PaBa (mcr's tan of its angle)
    expect(mcreg([1, 1, 1, 1, 2], [1, 2, 3, 4, 5], { methodReg: "PBequi" }).slope.estimate).toBe(Math.tan(Math.PI / 2));
    // an exact line: least squares with standard errors 0 (to rounding)
    const ex = mcreg([1, 2, 3, 4, 5], [2, 4, 6, 8, 10], { methodReg: "LinReg" });
    expect(ex.slope.estimate).toBe(2);
    expect(ex.slope.se).toBeLessThan(1e-15);
    // a large common offset: least squares in double-double keeps the slope
    const off = mcreg(x.map((v) => v + 1e8), y.map((v) => v + 1e8), { methodReg: "LinReg" });
    expect(rel(off.slope.estimate, mcreg(x, y, { methodReg: "LinReg" }).slope.estimate)).toBeLessThan(1e-9);
    // negative values: least squares, PBequi and TS accept them, PaBaLarge does not
    const xn = x.map((v) => v - 5.5);
    for (const methodReg of ["LinReg", "WLinReg", "PBequi", "TS"]) expect(() => mcreg(xn, y, { methodReg })).not.toThrow();
    expect(() => mcreg(xn, y, { methodReg: "PaBaLarge" })).toThrow(RangeError);
    // missing values
    expect(mcreg([...x, NaN], [...y, 3], { methodReg: "TS", naRm: true }).n).toBe(11);
    expect(() => mcreg([...x, NaN], [...y, 3], { methodReg: "TS" })).toThrow(RangeError);
  });

  it("is fast for large data", () => {
    // (wide limits: about 1 to 2 s here, up to 7 s on a slow CI runner; they catch a change of order only)
    const n = 3000;
    const xl = Array.from({ length: n }, (_, i) => 1 + ((i * 7919) % n) / 10);
    const yl = xl.map((v, i) => v * 1.02 + ((i * 104729) % 97) / 100);
    let t = performance.now();
    const r = mcreg(xl, yl, { methodReg: "PaBaLarge" });
    expect(r.slope.estimate).toBeGreaterThan(0.9);
    noteTime(performance.now() - t, 10000);
    t = performance.now();
    mcreg(xl, yl, { methodReg: "TS", methodCi: "bootstrap", nsamples: 2, rngSeed: 1 });
    noteTime(performance.now() - t, 10000);
    // PaBaLarge without storing the slopes beyond PaBa's limit of 5793 points
    const m = 6000;
    const xm = Array.from({ length: m }, (_, i) => 1 + i / 10);
    const ym = xm.map((v, i) => v + (i % 7) / 10);
    expect(() => mcreg(xm, ym, { methodReg: "PaBa" })).toThrow(RangeError);
    t = performance.now();
    expect(mcreg(xm, ym, { methodReg: "PaBaLarge", nBins: 1e5 }).n).toBe(m);
    noteTime(performance.now() - t, 15000);
  });
});
