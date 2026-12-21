// 1.32.0's edge cases (session 52, experiments/ts132-log.md section "Edge cases"): scales, shifts, long series and wrong
// input for the Fourier transform, convolution, kernels, spectra, the ARMA tools, the Kalman functions and structTS.
// Against R where R is right (experiments/ts132-edge.json), and the invariances where R breaks.
import { describe, expect, it } from "vitest";
import * as T from "../src/entries/timeseries.js";
import { setSeed } from "../src/random/rng.js";
import { rnorm } from "../src/random/continuous.js";
import { expectWithin } from "./helpers/timing.js";
import { experimentR } from "./helpers/experimentFixture.js";

const R = experimentR("ts132-edge");
/** the largest |a - b| relative to the largest |b| (loops: no spread of long arrays) */
const relMax = (a: readonly number[], b: readonly number[]): number => {
  let s = 0, d = 0;
  for (let i = 0; i < b.length; i++) { s = Math.max(s, Math.abs(b[i]!)); d = Math.max(d, Math.abs(a[i]! - b[i]!)); }
  return d / s;
};
setSeed(1);
const e = rnorm(120);
const y = e.map((v, i) => v + 0.6 * (i > 0 ? e[i - 1]! : 0) + Math.sin(i / 3));

describe("fft, nextn, convolve", () => {
  it("fft is linear in the scale of x up to 1e+-300", () => {
    const f0 = T.fft(y);
    for (const c of [1e300, 1e-300, 2 ** 1000]) {
      const f = T.fft(y.map((v) => v * c));
      expect(relMax(f.re.map((v) => v / c), f0.re), `${c}`).toBeLessThan(1e-15);
      expect(relMax(f.im.map((v) => v / c), f0.im), `${c}`).toBeLessThan(1e-15);
    }
  });
  it("2^20 and a prime length 100003: the inverse recovers x (R: fft of 2^20 values in 0.75 s)", () => {
    for (const n of [2 ** 20, 100003]) {
      setSeed(2);
      const z = rnorm(n);
      // (about 1 to 4 s for 2^20 depending on the load, against hours for a quadratic transform: the limit is a guard,
      // test/helpers/timing.ts)
      const b = expectWithin(60000, () => T.fft(T.fft(z), { inverse: true }), `fft ${n}`);
      expect(relMax(b.re.map((v) => v / n), z), `${n}`).toBeLessThan(1e-14);
    }
  });
  it("nextn near 1e9 and 2^31 (a memo of every candidate overflowed a Map before 1.32.0), as R", () => {
    expect(T.nextn(1e9 + 7)).toBe(1006632960);
    expect(T.nextn(2 ** 31 - 1)).toBe(2147483648);
    expect(R.nextn).toEqual([1006632960, 2147483648]);
    expect(T.nextn(91, [2, 6])).toBe(96);
    expect(() => T.nextn(-5)).toThrow(/non-negative/);
    expect(() => T.nextn(10, [1])).toThrow(/invalid factors/);
  });
  it("convolve: scaled inputs, lengths of 1, empty input an error (R: \"invalid 'times' value\")", () => {
    for (const type of ["open", "filter"] as const) {
      const a = T.convolve([1, 2, 3, 4], [0.5, 1], { type }), b = T.convolve([1e300, 2e300, 3e300, 4e300], [0.5, 1], { type });
      expect(relMax(b.map((v) => v / 1e300), a)).toBe(0);
      expect(T.convolve([3], [2], { type })).toEqual([6]);
      expect(() => T.convolve([], [2], { type })).toThrow(/must not be empty/);
    }
    expect(R.convolveEmpty.error).toBe("invalid 'times' value");
    expect(() => T.convolve([1, 2], [1], { type: "circular" })).toThrow(/length mismatch/);
  });
});

describe("kernels and spectra", () => {
  it("kernels: m = 0, a very wide one, wrong input", () => {
    expect(T.kernelCoefficients(T.kernel("daniell", { m: 0 }))).toEqual([1]);
    expect(T.dfKernel(T.kernel("daniell", { m: 100000 }))).toBeCloseTo(400002, 3);
    expect(() => T.kernel("daniell", { m: -1 })).toThrow();
    expect(() => T.kernapply([1, 2, 3], T.kernel("daniell", { m: 2 }))).toThrow(/shorter than kernel/);
  });
  it("specPgram: the spectrum scales by c^2 (1e+-150), a shift and a trend are removed, 1e6 values", () => {
    const s0 = T.specPgram(y, { spans: [3, 5] });
    const col = (s: ReturnType<typeof T.specPgram>): number[] => s.spec[0]!;
    for (const c of [1e150, 1e-150]) {
      const s = T.specPgram(y.map((v) => v * c), { spans: [3, 5] });
      expect(relMax(col(s).map((v) => v / c / c), col(s0))).toBeLessThan(1e-14);
      expect(s.df).toBe(s0.df);
    }
    // the shifted data themselves carry the rounding of x + 1e8 (ulp 1.5e-8)
    expect(relMax(col(T.specPgram(y.map((v) => v + 1e8), { spans: [3, 5] })), col(s0))).toBeLessThan(1e-7);
    expect(relMax(col(T.specPgram(y.map((v, i) => v + 1e8 * i), { spans: [3, 5] })), col(s0))).toBeLessThan(1e-5);
    setSeed(3);
    const z = rnorm(1000000);
    const s = T.specPgram(z, { spans: [11, 11] });
    expect(s.freq.length).toBe(500000);
    expect(() => T.specPgram([1])).toThrow(/at least 2/);
    expect(() => T.specPgram([1, 2, NaN, 4])).toThrow(/missing values/);
  });
  it("spectrum by an AR fit and cpgram: invariant to the scale", () => {
    const a = T.spectrum(y, { method: "ar" }) as T.SpecArResult, b = T.spectrum(y.map((v) => v * 1e100), { method: "ar" }) as T.SpecArResult;
    const sa = a.spec.map((v) => (Array.isArray(v) ? v[0]! : v) as number), sb = b.spec.map((v) => (Array.isArray(v) ? v[0]! : v) as number);
    expect(relMax(sb.map((v) => v / 1e200), sa)).toBeLessThan(1e-13);
    expect(relMax(T.cpgram(y.map((v) => v * 1e300)).cum, T.cpgram(y).cum)).toBeLessThan(1e-14);
  });
});

describe("ARMA tools", () => {
  it("near the unit root, long lags, wrong models", () => {
    const a = T.armaAcf([0.999], [], { lagMax: 2000 });
    expect(Math.abs(a[2000]! - 0.999 ** 2000) / 0.999 ** 2000).toBeLessThan(1e-12);
    expect(() => T.armaAcf([1], [], { lagMax: 3 })).toThrow(/not stationary/);
    expect(() => T.armaAcf([], [], { lagMax: 2 })).toThrow(/empty model/);
    expect(T.armaToMa([0.5, 0.2], [0.3], 100000).length).toBe(100000);
    expect(() => T.acf2Ar([1, 0.99, 0.2, 0.9])).toThrow(/positive definite/);
    expect(T.acf2Ar([2, 1, 0.5])).toEqual(R.acf2AR);
    expect(() => T.arimaSim({ ar: [1.2] }, 5)).toThrow(/not stationary/);
    setSeed(4);
    expect(T.arimaSim({ ar: [0.5], ma: [0.3] }, 1000000).length).toBe(1000000);
  });
});

describe("structTS on scaled and shifted series (1.32.0: the fit on the normalised series)", () => {
  const lv = R.lv as number[];
  it("the variances scale by c^2 and the log-likelihood by -n log c, for c = 1e+-8 and 1e+-100 (R: an error at 1e100, wrong at 1e-100)", () => {
    const a = T.structTS(lv, { type: "level" });
    expect(relMax(Object.values(a.coef), R.level.coef)).toBeLessThan(1e-5);
    for (const c of [1e8, 1e-8, 1e100, 1e-100]) {
      const b = T.structTS(lv.map((v) => v * c), { type: "level" });
      expect(relMax(Object.values(b.coef).map((v) => v / c / c), Object.values(a.coef)), `${c}`).toBeLessThan(1e-8);
      expect(Math.abs(b.loglik + 100 * Math.log(c) - a.loglik), `${c}`).toBeLessThan(1e-8);
      expect(relMax(b.fitted.level!.map((v) => v / c), a.fitted.level!), `${c}`).toBeLessThan(1e-8);
      expect(relMax(T.tsSmooth(b).level!.map((v) => v / c), T.tsSmooth(a).level!), `${c}`).toBeLessThan(1e-8);
    }
    expect(R.scaled["1e+100"].error).toBe("L-BFGS-B needs finite values of 'fn'");
    expect(Math.abs(R.scaled["1e-100"].coef[0] / R.level.coef[0] - 1)).toBeGreaterThan(0.5);
  });
  it("a shift of 1e8 leaves the variances (R's fit moves at 1e12: 7 %)", () => {
    const a = T.structTS(lv, { type: "level" }), b = T.structTS(lv.map((v) => v + 1e8), { type: "level" });
    expect(relMax(Object.values(b.coef), Object.values(a.coef))).toBeLessThan(1e-6);
    expect(relMax(b.fitted.level!.map((v) => v - 1e8), a.fitted.level!)).toBeLessThan(1e-6);
    expect(Math.abs(R.shift["1e+12"].coef[0] / R.level.coef[0] - 1)).toBeGreaterThan(0.05);
  });
  it("a constant series is an error; a long series is quick", () => {
    expect(() => T.structTS(new Array<number>(30).fill(5), { type: "level" })).toThrow(/constant/);
    setSeed(8);
    const z = rnorm(2000).map((v, i) => v + 0.01 * i);
    // (about 0.2 s; the limit is a guard against an optimiser that does not stop, test/helpers/timing.ts)
    expectWithin(10000, () => T.structTS(z, { type: "trend" }), "structTS");
  });
  it("kalmanLike on a scaled series: s2 scales by c^2", () => {
    const a = T.kalmanLike(y, T.makeArima([0.5], [0.3], [])), b = T.kalmanLike(y.map((v) => v * 1e100), T.makeArima([0.5], [0.3], []));
    expect(Math.abs(b.s2 / 1e200 / a.s2 - 1)).toBeLessThan(1e-14);
    expect(() => T.makeArima([1.5], [], [])).toThrow(/non-stationary/);
  });
});
