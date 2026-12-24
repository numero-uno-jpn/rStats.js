// bootTTOST's edge cases (1.35.0): scale and location invariance, degenerate resamples, small and large samples, the
// options' checks. R's boot_t_TOST is compared in test/bootTTOST.test.ts; where R fails (a resample with constant
// data stops its t test, R below 4) the checks here are by invariance and by the definitions.
import { describe, expect, it } from "vitest";
import { bootTTOST, runif, setSeed, tTOST, type BootTTOSTOptions } from "../src/index.js";
import "./helpers/ignoreDataUsage.js";
import { noteTime } from "./helpers/timing.js";

const x8 = [5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1];
const y9 = [5.3, 5.0, 5.5, 5.7, 5.9, 5.2, 4.8, 5.6, 5.0];
const run = (x: number[], y: number[] | undefined, o: BootTTOSTOptions, seed = 1) => {
  setSeed(seed);
  return bootTTOST(x, y, o);
};
const ps = (r: ReturnType<typeof bootTTOST>) => [r.tTest.pValue, r.lower.pValue, r.upper.pValue];
const rel = (a: number, b: number) => (a === b ? 0 : Math.abs(a - b) / Math.abs(b));

describe("bootTTOST edge cases", () => {
  it("is invariant to the scale (2^±498 ≈ 1e±150, 2^±996 ≈ 1e±300) in every design", () => {
    // powers of 2, so that the data are scaled exactly: a factor such as 1e150 rounds the paired differences (0.1
    // three times here) differently, and a resample of near-equal differences then has a near-zero SE whose pivot is
    // huge or infinite (left out), which moves the studentized interval
    for (const [y, paired, eqb] of [[y9, false, 0.5], [y9.slice(0, 8), true, 0.5], [undefined, false, [5, 6]]] as const) {
      const o = { eqb: eqb as number | number[], paired, R: 199 };
      const r0 = run(x8, y as number[] | undefined, o);
      for (const s of [2 ** 498, 2 ** -498, 2 ** 996, 2 ** -996]) {
        const sc = (v: number[]) => v.map((u) => u * s);
        const e = typeof eqb === "number" ? eqb * s : eqb.map((u) => u * s);
        const r = run(sc(x8), y === undefined ? undefined : sc(y as number[]), { ...o, eqb: e });
        expect(ps(r), `${s}`).toEqual(ps(r0));
        expect(r.smd.estimate).toBeCloseTo(r0.smd.estimate, 12);
        expect(rel(r.raw.estimate, r0.raw.estimate * s)).toBeLessThan(1e-13);
        expect(rel(r.raw.se, r0.raw.se * s)).toBeLessThan(1e-12);
        for (const i of [0, 1]) expect(rel(r.raw.confInt[i]!, r0.raw.confInt[i]! * s)).toBeLessThan(1e-12);
        for (const i of [0, 1]) expect(rel(r.smd.confInt[i]!, r0.smd.confInt[i]!)).toBeLessThan(1e-12);
        r.boot.raw.forEach((v, i) => expect(Math.abs(v - r0.boot.raw[i]! * s)).toBeLessThan(1e-13 * s));
      }
    }
  });

  it("is invariant to a common shift (two samples) and to a shift of the data and bounds (one sample, pairs)", () => {
    const r0 = run(x8, y9, { eqb: 0.5, R: 199 });
    for (const c of [1e3, 1e8, -1e6]) {
      const r = run(x8.map((v) => v + c), y9.map((v) => v + c), { eqb: 0.5, R: 199 });
      expect(ps(r)).toEqual(ps(r0));
      expect(Math.abs(r.raw.confInt[0] - r0.raw.confInt[0])).toBeLessThan(1e-15 * Math.abs(c) * 100);
    }
    const p0 = run(x8, y9.slice(0, 8), { eqb: [-0.2, 0.6], paired: true, R: 199 });
    const p1 = run(x8.map((v) => v + 100), y9.slice(0, 8), { eqb: [99.8, 100.6], paired: true, R: 199 });
    expect([p1.lower.pValue, p1.upper.pValue]).toEqual([p0.lower.pValue, p0.upper.pValue]);
  });

  it("equals the definitions: proportions of R, max for EQU, min for MET, 1 − 2 alpha", () => {
    for (const hypothesis of ["EQU", "MET"] as const) {
      const r = run(x8, y9, { eqb: 0.3, R: 101, hypothesis, alpha: 0.1 });
      for (const p of ps(r)) expect(Number.isInteger(Math.round(p * 101)) && Math.abs(p * 101 - Math.round(p * 101)) < 1e-9).toBe(true);
      expect(r.pValue).toBe((hypothesis === "EQU" ? Math.max : Math.min)(r.lower.pValue, r.upper.pValue));
      expect(r.confLevel).toBeCloseTo(0.8, 15);
      expect(r.boot.raw).toHaveLength(101);
      // the t tests are tTOST's
      const t = tTOST(x8, y9, { eqb: 0.3, hypothesis, alpha: 0.1, smdCi: "z" });
      expect([r.tTest.t, r.lower.t, r.upper.t, r.tTest.se, r.tTest.df]).toEqual([t.tTest.t, t.lower.t, t.upper.t, t.tTest.se, t.tTest.df]);
      expect(r.smd.estimate).toBe(t.smd.estimate);
      expect(r.raw.se).toBeCloseTo(Math.sqrt(r.boot.raw.reduce((s, v, _, a) => s + (v - a.reduce((u, w) => u + w, 0) / a.length) ** 2, 0) / 100), 14);
    }
  });

  it("leaves the generator where R leaves it (experiments/feat135-diag2-toster3.txt)", () => {
    // R: after set.seed(3) and boot_t_TOST with R = 12, the next runif() is the 288th uniform of the stream (two
    // samples: 96 draws for n = 8, the rest by rejection for n = 9) or the 97th (one sample of 8)
    const position = (y: number[] | undefined): number => {
      setSeed(3);
      bootTTOST(x8, y, { eqb: y === undefined ? [5, 6] : 0.5, R: 12 });
      const next = runif(1)[0]!;
      setSeed(3);
      return runif(2000).indexOf(next) + 1;
    };
    expect(position(y9)).toBe(288);
    expect(position(undefined)).toBe(97);
  });

  it("handles degenerate resamples: ties and tiny samples (R fails on them)", () => {
    // n = 3 with two equal values: about 1 in 9 resamples is constant
    const r = run([1, 1, 2], [0.5, 1.5, 3], { eqb: 1, R: 199 }, 7);
    for (const p of ps(r)) expect(p >= 0 && p <= 1).toBe(true);
    expect(r.raw.confInt.every(Number.isFinite)).toBe(true);
    // two samples whose constant resamples (1 and 0) give the observed difference 1 with no spread (0/0): left out of
    // the p-values with a warning
    const o = run([1, 1, 3], [0, 0, 2], { eqb: 2, R: 400 }, 2);
    expect(o.warnings.some((w) => w.includes("replicates have no statistic"))).toBe(true);
    for (const p of ps(o)) expect(p >= 0 && p <= 1).toBe(true);
    // n = 2 per group
    const t = run([1, 2], [1.5, 3], { eqb: 1, R: 50 }, 3);
    expect(t.boot.raw).toHaveLength(50);
  });

  it("R = 2 gives the extreme order statistics with boot's warning", () => {
    const r = run(x8, y9, { eqb: 0.5, R: 2 });
    expect(r.warnings).toContain("extreme order statistics used as endpoints");
    expect(r.raw.confInt.every(Number.isFinite)).toBe(true);
  });

  it("drops NaN values (pairs with a NaN)", () => {
    const a = run([...x8, NaN], y9, { eqb: 0.5, R: 99 });
    const b = run(x8, y9, { eqb: 0.5, R: 99 });
    expect(a).toEqual(b);
    const c = run([...x8, NaN], [...y9.slice(0, 8), 1], { eqb: 0.5, paired: true, R: 99 });
    const d = run(x8, y9.slice(0, 8), { eqb: 0.5, paired: true, R: 99 });
    expect(c).toEqual(d);
  });

  it("is fast for large samples", () => {
    setSeed(1);
    // 4000 + 4000 observations, 1999 replicates: 16 million draws (about 1.4 s on the Mac mini; most of it the draws)
    const big = Array.from({ length: 4000 }, (_, i) => Math.sin(i) * 3 + 10);
    const big2 = Array.from({ length: 4000 }, (_, i) => Math.cos(i) * 3 + 10.1);
    const t0 = performance.now();
    const r = bootTTOST(big, big2, { eqb: 0.5 });
    noteTime(performance.now() - t0, 15000);
    expect(r.boot.raw).toHaveLength(1999);
  });

  it("checks its options", () => {
    expect(() => bootTTOST(x8, y9, { eqb: 0.5, R: 1 })).toThrow(RangeError);
    expect(() => bootTTOST(x8, y9, { eqb: 0.5, R: 10.5 })).toThrow(RangeError);
    expect(() => bootTTOST(x8, y9, { eqb: 0.5, R: 2 ** 24 + 1 })).toThrow(RangeError);
    expect(() => bootTTOST(x8, y9, { eqb: 0.5, bootCi: "bca" })).toThrow(RangeError);
    expect(() => bootTTOST(x8, y9, { eqb: 0.5, smdCi: "z" } as BootTTOSTOptions)).toThrow();
    expect(() => bootTTOST(x8, y9, {})).toThrow(TypeError);
    expect(() => bootTTOST([1, 1, 1], [2, 2, 2], { eqb: 1 })).toThrow();
    // abbreviations of the choices, as tTOST
    expect(run(x8, y9, { eqb: 0.5, R: 20, bootCi: "pe" }).bootCi).toBe("perc");
  });
});
