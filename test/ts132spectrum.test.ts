// 1.32.0: specTaper, specPgram, spectrum, cpgram, specAr against R (experiments/ts132-spec1.json, ts132-specar.json,
// ts132-cpgram2.json, ts132-log.md 3-5; Decisions 7-9).
import { describe, expect, it } from "vitest";
import { cpgram, specPgram, spectrum, specTaper, type SpecPgramOptions } from "../src/timeseries/spectrum.js";
import { specAr } from "../src/timeseries/forecastUtils.js";
import { ar } from "../src/timeseries/statsTs.js";
import { kernel } from "../src/timeseries/kernel.js";
import { rnorm } from "../src/random/continuous.js";
import { setSeed } from "../src/random/rng.js";
import { experimentR } from "./helpers/experimentFixture.js";

const load = (f: string): any => experimentR(f);
const R1 = load("ts132-spec1"), RA = load("ts132-specar"), RC = load("ts132-cpgram2"), D = load("ts132-data");
const lh: number[] = D.lh, ldeaths: number[] = D.ldeaths, mdeaths: number[] = D.mdeaths, fdeaths: number[] = D.fdeaths;
const rel = (a: number[], b: unknown[], tol: number, what: string): void => {
  expect(a.length, what).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - (b[i] as number)) / Math.max(Math.abs(b[i] as number), 1e-300), `${what}[${i}]: ${v} vs ${b[i]}`).toBeLessThan(tol));
};

describe("specPgram", () => {
  const cases: [string, number[] | number[][], SpecPgramOptions][] = [
    ["lh_default", lh, {}], ["lh_taper0", lh, { taper: 0 }], ["lh_taper05", lh, { taper: 0.5 }], ["lh_taper025", lh, { taper: 0.25 }],
    ["lh_spans3", lh, { spans: 3 }], ["lh_spans33", lh, { spans: [3, 3] }], ["lh_spans35", lh, { spans: [3, 5] }], ["lh_spans5", lh, { spans: 5 }],
    ["lh_spans2", lh, { spans: 2 }], ["lh_spans_even_vec", lh, { spans: [3, 4] }], ["lh_spans_frac", lh, { spans: 3.5 }],
    ["lh_kernel_dan2", lh, { kernel: kernel("daniell", { m: 2 }) }], ["lh_kernel_mod1", lh, { kernel: kernel("modified.daniell", { m: 1 }) }],
    ["lh_kernel_both", lh, { spans: 3, kernel: kernel("daniell", { m: 2 }) }], ["lh_kernel_dirichlet", lh, { kernel: kernel("dirichlet", { m: 3, r: 2 }) }],
    ["lh_kernel_asym", lh, { kernel: kernel([0.4, 0.3, 0]) }], ["lh_kernel_m0", lh, { kernel: kernel("daniell", { m: 0 }) }],
    ["lh_pad05", lh, { pad: 0.5 }], ["lh_pad1", lh, { pad: 1 }], ["lh_pad03", lh, { pad: 0.3 }], ["lh_pad05_nofast", lh, { pad: 0.5, fast: false }],
    ["lh_pad_neg", lh, { pad: -0.5 }], ["lh_nofast", lh, { fast: false }],
    ["lh47_fast", lh.slice(0, 47), {}], ["lh47_nofast", lh.slice(0, 47), { fast: false }], ["lh47_pad03", lh.slice(0, 47), { pad: 0.3, fast: false }],
    ["lh47_pad03_fast", lh.slice(0, 47), { pad: 0.3 }], ["lh47_pad07_nofast", lh.slice(0, 47), { pad: 0.7, fast: false }],
    ["lh47_pad001_nofast", lh.slice(0, 47), { pad: 0.01, fast: false }], ["lh47_pad0125_nofast", lh.slice(0, 47), { pad: 0.0125, fast: false }],
    ["lh_demean", lh, { demean: true, detrend: false }], ["lh_none", lh, { demean: false, detrend: false }], ["lh_both", lh, { demean: true, detrend: true }],
    ["lh_raw_notaper_none", lh, { taper: 0, demean: false, detrend: false }],
    ["ldeaths_default", ldeaths, { frequency: 12 }], ["ldeaths_spans33", ldeaths, { frequency: 12, spans: [3, 3] }],
    ["ldeaths_spans57", ldeaths, { frequency: 12, spans: [5, 7] }], ["ldeaths_nofast", ldeaths, { frequency: 12, fast: false }],
    ["mf_spans33", [mdeaths, fdeaths], { frequency: 12, spans: [3, 3] }], ["mf_raw", [mdeaths, fdeaths], { frequency: 12 }],
    ["ts_freq4", lh, { frequency: 4 }], ["ts_deltat", lh, { frequency: 10 }], ["ts_freq_frac", lh, { frequency: 0.5 }],
  ];
  it.each(cases)("%s", (key, x, o) => {
    const r = specPgram(x, o), e = R1[key];
    rel(r.freq, e.freq, 1e-14, "freq");
    const spec = Array.isArray(e.spec) ? [e.spec] : Array.from({ length: e.spec.dim[1] }, (_, j) => e.spec.v.slice(j * e.spec.dim[0], (j + 1) * e.spec.dim[0]));
    r.spec.forEach((s, j) => rel(s, spec[j], 1e-12, "spec"));
    if (e.coh && e.coh.v) {
      rel(r.coh[0]!, e.coh.v, 1e-11, "coh");
      r.phase[0]!.forEach((v, i) => expect(Math.abs(v - e.phase.v[i])).toBeLessThan(1e-12));
    }
    expect(Math.abs(r.df - e.df) / e.df).toBeLessThan(1e-13);
    expect(Math.abs(r.bandwidth - e.bandwidth) / e.bandwidth).toBeLessThan(1e-13);
    expect([r.nUsed, r.origN, r.method]).toEqual([e["n.used"], e["orig.n"], e.method]);
    if (typeof e.kernelName === "string") expect([r.kernel!.name, r.kernel!.coef.length]).toEqual([e.kernelName, [e.kernelCoef].flat().length]);
  });
  it("three series: coherency in R's column order", () => {
    setSeed(11);
    const a = rnorm(60), b0 = rnorm(60), c0 = rnorm(60);
    const b = b0.map((v, i) => v + (0.5 * (i + 1)) / 60);
    let s = 0;
    const c = c0.map((v) => (s += v));
    const r = specPgram([a, b, c], { spans: [3, 5], frequency: 4 }), e = R1.three_series;
    const nf = e.coh.dim[0];
    r.coh.forEach((col, j) => rel(col, e.coh.v.slice(j * nf, (j + 1) * nf), 1e-10, `coh${j}`));
    r.phase.forEach((col, j) => col.forEach((v, i) => expect(Math.abs(v - e.phase.v[j * nf + i])).toBeLessThan(1e-11)));
  });
  it("errors; scaling (R overflows at 1e160: Decisions 7); NA policies", () => {
    for (const k of ["lh_taper_over", "lh_spans1", "lh_spans0", "lh_spans_neg", "lh_spans_big"]) expect(typeof R1[k]).toBe("string");
    expect(() => specPgram(lh, { taper: 0.6 })).toThrow("'p' must be between 0 and 0.5");
    expect(() => specPgram(lh, { spans: 1 })).toThrow("coefficients do not add to 1");
    expect(() => specPgram(lh, { spans: 51 })).toThrow("'x' is shorter than kernel 'k'");
    expect(() => specPgram([5])).toThrow("spec.pgram needs at least 2 observations");
    expect(() => specPgram([])).toThrow("'ts' object must have one or more observations");
    // R gives Inf at 1e160 (|fft|^2 before the division); here every value whose result is in range stays finite
    const big = specPgram(lh.map((v) => v * 1e153)).spec[0]!, base = specPgram(lh).spec[0]!;
    big.forEach((v, i) => expect(Math.abs(v / 1e153 / 1e153 / base[i]! - 1)).toBeLessThan(1e-12));
    const withNa = [...lh]; withNa[3] = NaN;
    expect(() => specPgram(withNa)).toThrow("missing values in object");
    expect(() => specPgram(withNa, { naAction: "omit" })).toThrow("time series contains internal NAs");
    expect(specPgram(withNa, { naAction: "contiguous" }).nUsed).toBe(45);
    expect(specPgram(withNa, { naAction: "pass" }).spec[0]!.every(Number.isNaN)).toBe(true);
    const start = [...lh]; start[0] = NaN;
    expect(specPgram(start, { naAction: "omit" }).nUsed).toBe(48);
  });
  it("specTaper and spectrum", () => {
    const t = specTaper(new Array<number>(10).fill(1), 0.2);
    expect(t[0]).toBeCloseTo(0.5 * (1 - Math.cos(Math.PI / 4)), 15);
    expect(spectrum(lh, { spans: 3 })).toEqual(specPgram(lh, { spans: 3 }));
    expect(spectrum(lh, { method: "ar", nFreq: 12, order: 2 }).freq.length).toBe(RA.spectrum_ar_args.n);
    expect(() => spectrum(lh, { method: "x" as "ar" })).toThrow("'method' should be one of");
  });
});

describe("specAr", () => {
  it("orders, methods, frequencies, fits", () => {
    for (const [key, o] of [["lh", {}], ["lh_nfreq10", { nFreq: 10 }], ["lh_order1", { order: 1 }], ["lh_order5", { order: 5 }], ["lh_burg", { method: "burg" }],
      ["lh_ols", { method: "ols" }], ["lh_order_frac", { order: 2.5 }], ["lh_nfreq_frac", { nFreq: 5.7 }]] as const) {
      const r = specAr(lh, o), e = RA[key];
      expect([r.freq.length, r.method], key).toEqual([e.n, e.method]);
      rel(r.spec, e.specAll, 1e-12, key);
    }
    const ld = specAr(ldeaths, { frequency: 12 });
    rel(ld.spec, RA.ldeaths.specAll, 1e-12, "ldeaths");
    expect(ld.freq[499]).toBe(6);
    const f = specAr(ar(lh), { nFreq: 20 });
    expect([f.freq.length, f.spec[0]]).toEqual([RA.ar_object_nfreq.n, expect.closeTo(RA.ar_object_nfreq.spec1, 12)]);
    expect(specAr(lh, { nFreq: 1 }).freq).toEqual([0]);
    expect(() => specAr(lh, { order: 0 })).toThrow("'order.max' must be >= 1");
    expect(() => specAr(lh, { order: 48 })).toThrow("'order.max' must be < 'n.obs'");
  });
});

describe("cpgram", () => {
  it("R's plotted numbers for 21 lengths, tapers, a frequency", () => {
    setSeed(7);
    for (const n of [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 20, 46, 47, 48, 49, 50, 51, 100, 101].length ? [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 20, 46, 47, 48, 49, 50, 51, 100, 101] : []) {
      const x = rnorm(n);
      if (n < 4) { expect(() => cpgram(x)).toThrow("cpgram needs at least 4 values"); continue; }
      const r = cpgram(x), e = RC[`n${n}`];
      // (1.44.4, the user's decision of 2026-12-14: the Nyquist ordinate is left out for an even n, every Fourier
      // frequency kept for an odd n. R drops the last ordinate when their number is even; the two rules agree for
      // n = 1, 2 (mod 4). For n = 0, 3 (mod 4): the kept ordinates, the curve ending at 1 and the band of m = kept - 1)
      if (n % 4 === 0 || n % 4 === 3) {
        const k = Math.floor(n / 2) + 1 - (n % 2 === 0 ? 1 : 0), m = k - 1;
        expect(r.freq.length, `n${n}`).toBe(k);
        expect(r.freq[k - 1], `n${n}`).toBeCloseTo((k - 1) / n, 15);
        expect(r.cum[k - 1], `n${n}`).toBeCloseTo(1, 14);
        expect(r.crit, `n${n}`).toBeCloseTo(1.358 / (Math.sqrt(m) + 0.12 + 0.11 / Math.sqrt(m)), 14);
        expect(e.npts, `n${n}: R's count`).toBe(k + (n % 2 === 0 ? 1 : -1));
        continue;
      }
      expect(r.freq.length, `n${n}`).toBe(e.npts);
      rel(r.freq.slice(-3).filter((v) => v > 0), e.x_tail.filter((v: number) => v > 0), 1e-14, `x${n}`);
      r.cum.slice(-3).forEach((v, i) => expect(Math.abs(v - e.cum_tail[i])).toBeLessThan(1e-14));
      const [b1, b2] = r.band;
      expect(Math.abs(b1![1] - e.band1[0][1]) + Math.abs(b1![2] - e.band1[0][1] + e.band1[0][1] - e.band1[0][1]) < 1).toBe(true);
      rel([b1![0], b1![2], b1![1], b1![3]].filter((v) => v !== 0), [...e.band1[0], ...e.band1[1]].filter((v: number) => v !== 0), 1e-13, `band1 ${n}`);
      rel([b2![0], b2![2], b2![1], b2![3]].filter((v) => v !== 0), [...e.band2[0], ...e.band2[1]].filter((v: number) => v !== 0), 1e-13, `band2 ${n}`);
    }
    // (lh, n = 48: the Nyquist 2 left out, so 24 ordinates, m = 23; R keeps 25. The band's ends at x = 2 (1 - crit))
    const q = cpgram(lh, { frequency: 4 });
    rel(q.freq.slice(-2), RC.freq4.x_tail.map((v: number) => v - 4 / 48), 1e-14, "freq4");
    const crit23 = 1.358 / (Math.sqrt(23) + 0.12 + 0.11 / Math.sqrt(23));
    rel([q.band[0]![1], q.band[0]![2]], [crit23, 2 * (1 - crit23)], 1e-13, "freq4 band");
    expect(cpgram([3, 3, 3, 3, 3, 3]).cum.every(Number.isNaN)).toBe(true);
  });
});
