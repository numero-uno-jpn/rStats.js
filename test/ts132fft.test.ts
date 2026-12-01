// 1.32.0: fft, mvfft, nextn, convolve against R (experiments/ts132-fft.json, ts132-log.md 1; Decisions 1-4 of
// oracle/ts132-behaviour.md) and against a direct DFT with exactly reduced angles (lengths with large prime factors).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { convolve, fft, mvfft, nextn } from "../src/timeseries/fft.js";
import { rnorm } from "../src/random/continuous.js";
import { setSeed } from "../src/random/rng.js";

const R = JSON.parse(readFileSync(new URL("../experiments/ts132-fft.json", import.meta.url), "utf8"));
const num = (v: unknown): number => (v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v === "NA" || v === "NaN" ? NaN : (v as number));
const close = (a: number[], b0: unknown, tol = 1e-13): void => {
  const b = Array.isArray(b0) ? b0 : [b0];
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - num(b[i])), `${i}: ${v} vs ${String(b[i])}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(num(b[i])))));
};
function dft(re: number[], im: number[]): [number[], number[]] {
  const n = re.length;
  const or: number[] = [], oi: number[] = [];
  for (let h = 0; h < n; h++) {
    let a = 0, b = 0;
    for (let k = 0; k < n; k++) {
      const t = ((k * h) % n) / n;
      const c = Math.cos(2 * Math.PI * t), s = -Math.sin(2 * Math.PI * t);
      a += re[k]! * c - im[k]! * s;
      b += re[k]! * s + im[k]! * c;
    }
    or.push(a); oi.push(b);
  }
  return [or, oi];
}

describe("fft", () => {
  it("small cases, the inverse, complex input, lengths 0 and 1, NaN", () => {
    const f = fft([1, 2, 3, 4]);
    close(f.re, R.fft_1to4.re); close(f.im, R.fft_1to4.im);
    expect(fft([])).toEqual({ re: [], im: [] });
    expect(fft([5])).toEqual({ re: [5], im: [0] });
    close(fft([1, 2, 4]).re, R.fft_len3.re); close(fft([1, 2, 4]).im, R.fft_len3.im);
    const c5 = { re: [1, 2, 3, 4, 5], im: [0.5, -1, 2, 0, 3] };
    close(fft(c5).re, R.fft_cplx.re); close(fft(c5).im, R.fft_cplx.im);
    close(fft(c5, { inverse: true }).re, R.fft_cplx_inv.re); close(fft(c5, { inverse: true }).im, R.fft_cplx_inv.im);
    close(fft([1, 2, 3, 4, 5, 6, 7]).im, R.fft_int_input.im);
    expect(fft([1, NaN, 3]).re.every(Number.isNaN)).toBe(true);
    // R's Inf pattern (exact quarter turns)
    const inf = fft([1, Infinity, 3, 4]);
    expect(inf.re).toEqual([Infinity, -2, -Infinity, -2]);
    expect(inf.im).toEqual([0, -Infinity, 0, Infinity]);
    const rt = fft(fft([1, 2, 3, 4, 5, 6, 7]), { inverse: true });
    close(rt.re.map((v) => v / 7), [1, 2, 3, 4, 5, 6, 7]);
  });
  it("mvfft by columns", () => {
    const m = mvfft([[1, 4, 2], [8, 5, 7], [3, 9, 6], [1, 2, 5]]);
    m.forEach((c, j) => { close(c.re, R.mvfft_matrix.re.map((r: number[]) => r[j])); close(c.im, R.mvfft_matrix.im.map((r: number[]) => r[j])); });
    expect(() => mvfft([[1, 2], [1]])).toThrow("the columns must have the same length");
  });
  it("any length to 1e-14 relative of a direct DFT (primes, composites with large prime factors)", () => {
    setSeed(1);
    for (const n of [6, 12, 30, 37, 49, 97, 101, 210, 509, 1009, 2003, 2 * 1009, 101 * 103, 3 * 7 * 37]) {
      const re = rnorm(n), im = rnorm(n);
      const f = fft({ re, im });
      const [dr, di] = dft(re, im);
      const norm = Math.sqrt(re.reduce((s, v, i) => s + v * v + im[i]! * im[i]!, 0));
      const err = Math.max(...f.re.map((v, i) => Math.hypot(v - dr[i]!, f.im[i]! - di[i]!)));
      // the reference's own summation error is about 1e-14 at 1e4 terms (R's error: up to 3e-13)
      expect(err / norm, `n = ${n}`).toBeLessThan(5e-14);
    }
  });
  it("the impulse at a prime length (R: exact; Bluestein's: within 1e-15)", () => {
    const z = new Array<number>(10007).fill(0); z[0] = 1;
    const f = fft(z);
    expect(f.re.every((v) => Math.abs(v - 1) < 1e-14) && f.im.every((v) => Math.abs(v) < 1e-14)).toBe(true);
  });
});

describe("nextn", () => {
  it("R's values; the true smallest product; errors", () => {
    expect(Array.from({ length: 200 }, (_, i) => nextn(i + 1))).toEqual(R.nextn_1_200);
    expect(nextn(0)).toBe(1);
    expect([1, 2, 3, 100, 1000, 1025].map((n) => nextn(n, [2]))).toEqual(R.nextn_f2);
    expect(nextn(91, [2, 3])).toBe(R.nextn_f23);
    expect(nextn(91, [2, 6])).toBe(96); // R: 128 (Decisions 2)
    expect(() => nextn(-5)).toThrow("'n' must be a non-negative integer");
    expect(() => nextn(10.5)).toThrow("'n' must be a non-negative integer");
    expect(() => nextn(7, [1])).toThrow("invalid factors");
    expect(() => nextn(7, [])).toThrow("no factors");
  });
});

describe("convolve", () => {
  it("circular, open and filter as R", () => {
    const x = [0, 0, 0, 100, 0, 0, 0], y = [0, 0, 1, 2, 1, 0, 0].map((v) => v / 4);
    close(convolve(x, y), R.conv_circ, 1e-12);
    const x5 = [1, 2, 3, 4, 5], y3 = [1, 0, -1];
    close(convolve(x5, y3, { type: "open" }), R.conv_open_x5y3);
    close(convolve(x5, [...y3].reverse(), { type: "open" }), R.conv_open_x5y3_rev);
    close(convolve(x5, y3, { type: "filter" }), R.conv_filter_x5y3);
    close(convolve([1, 2, 3, 4, 5, 6], [1, 1], { type: "filter" }), R.conv_filter_x6y2);
    close(convolve([1, 2, 3, 4, 5, 6], [1, 2, 3, 4], { type: "filter" }), R.conv_filter_x6y4);
    close(convolve([1, 2, 3, 4, 5, 6, 7], [1, 2, 3, 4], { type: "filter" }), R.conv_filter_evenlen_y);
    close(convolve(x5, [1, 2, 0, 0, 3]), R.conv_circ_5);
    close(convolve(x5, [1, 2, 0, 0, 3], { conj: false }), R.conv_circ_conjF);
    close(convolve(x5, y3, { conj: false, type: "open" }), R.conv_open_conjF);
    close(convolve(x5, y3, { conj: false, type: "filter" }), R.conv_filter_conjF);
    close(convolve([1, 2, 3, 4], [5, 6, 7, 8], { type: "open" }), R.conv_open_n_equals_m);
    close(convolve([1, 2], [3, 4], { type: "filter" }), R.conv_filter_n2_m2);
    close(convolve([1, 2, 3, 4], [2], { type: "open" }), R.conv_open_y1);
    expect(convolve([2], [3])).toEqual([6]);
    expect(convolve([], [])).toEqual([]);
  });
  it("the filter corners (R drops values: Decisions 3), errors, NaN, the fft path", () => {
    expect(R.conv_filter_y1).toEqual([4, 6]);
    expect(convolve([1, 2, 3, 4], [2], { type: "filter" })).toEqual([2, 4, 6, 8]);
    expect(convolve([2], [3], { type: "filter" })).toEqual([6]);
    expect(() => convolve([1, 2, 3], [1, 2, 3, 4, 5], { type: "filter" })).toThrow("'y' must not be longer than 'x'");
    expect(() => convolve([1, 2, 3, 4, 5], [1, 2, 3])).toThrow("length mismatch in convolution");
    expect(convolve([1, NaN, 3], [1, 2, 3]).every(Number.isNaN)).toBe(true);
    setSeed(5);
    const a = rnorm(3000), b = rnorm(40);
    const big = convolve(a, b, { type: "open" });
    const k = 1234;
    let s = 0;
    for (let i = 0; i < 40; i++) { const j = k - 39 + i; if (j >= 0 && j < 3000) s += a[j]! * b[i]!; }
    expect(Math.abs(big[k]! - s)).toBeLessThan(1e-12);
  });
});
