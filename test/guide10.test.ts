// The examples of the analysis guide's tenth chapter (docs/guide/10-spectra-state-space.md and its Japanese version,
// 1.32.0) against R (test/fixtures/guide10.json from oracle/guide10.R): every number the chapter shows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  acf2Ar, armaAcf, armaToMa, arimaSim, boxTest, cpgram, fft, kalmanForecast, specPgram, spectrum, structTS, tsSmooth,
  type SpecArResult,
} from "../src/entries/timeseries.js";
import { setSeed } from "../src/entries/distributions.js";

const r = JSON.parse(readFileSync(new URL("./fixtures/guide10.json", import.meta.url), "utf8")) as Record<string, any>;
const flat = (m: unknown): number[] => ([] as unknown[]).concat(m as unknown[]).flat(3).map(Number);
const close = (a: readonly number[], b: unknown, tol: number, floor = 1e-300): void => {
  const e = flat(b);
  expect(a.length).toBe(e.length);
  a.forEach((v, i) => expect(Math.abs(v - e[i]!) / Math.max(floor, Math.abs(e[i]!)), `[${i}] ${v} vs ${e[i]}`).toBeLessThan(tol));
};

describe("analysis guide 10: spectra and state-space models", () => {
  const ld = r.ldeaths as number[];
  it("1. the periodogram and smoothed spectra (ldeaths)", () => {
    const s = specPgram(ld, { spans: [3, 3], frequency: 12 });
    close(s.freq, r.pgram.freq, 1e-14);
    close(s.spec[0]!, r.pgram.spec, 1e-12);
    close([s.df, s.bandwidth], [r.pgram.df, r.pgram.bandwidth], 1e-12);
    let k = 0;
    s.spec[0]!.forEach((v, i) => { if (v > s.spec[0]![k]!) k = i; });
    expect(s.freq[k]).toBeCloseTo(r.pgram.peak, 12);
    const a = spectrum(ld, { method: "ar", frequency: 12 }) as SpecArResult;
    expect(`AR (${a.order}) spectrum `).toBe(r.ar.order);
    close(a.freq.slice(0, 5), r.ar.freq1, 1e-12, 1e-12);
    close(a.spec.slice(0, 5), r.ar.spec1, 1e-8);
    let ka = 0;
    a.spec.forEach((v, i) => { if (v > a.spec[ka]!) ka = i; });
    expect(a.freq[ka]).toBeCloseTo(r.ar.peak, 10);
    const raw = specPgram(ld, { taper: 0, detrend: false, frequency: 12 });
    const m = ld.reduce((x, y) => x + y, 0) / ld.length;
    const f = fft(ld.map((v) => v - m));
    close([raw.spec[0]![5]!, (f.re[6]! ** 2 + f.im[6]! ** 2) / ld.length / 12], [r.fftCheck.raw6, r.fftCheck.fft6], 1e-12);
  });
  it("2. the cumulative periodogram (lh)", () => {
    const c = cpgram(r.lh);
    close(c.cum, r.cpgram.cum, 1e-13);
    close([c.crit], [r.cpgram.crit], 1e-14);
    const m = c.cum.length - 1;
    close([Math.max(...c.cum.map((v, j) => Math.abs(v - j / m)))], [r.cpgram.dev], 1e-13);
  });
  it("3. ARMA tools", () => {
    close(armaAcf([1.5, -0.75], [], { lagMax: 8 }), r.armaAcf, 1e-13);
    close(armaAcf([1.5, -0.75], [], { lagMax: 4, pacf: true }).slice(0, 2), r.armaPacf.slice(0, 2), 1e-13);
    close(armaToMa([1.5, -0.75], [0.4], 6), r.armaToMa, 1e-14);
    close(acf2Ar(armaAcf([1.5, -0.75], [], { lagMax: 3 }))[1]!, r.acf2AR, 1e-12, 1);
    setSeed(123);
    close(arimaSim({ ar: [1.5, -0.75] }, 6), r.arimaSim, 1e-12);
  });
  it("4. a local level model (Nile)", () => {
    const fit = structTS(r.nile, { type: "level" });
    // (to the optimiser's tolerance, as test/ts132structts.test.ts)
    close(Object.values(fit.coef), r.struct.coef, 1e-4);
    close([fit.loglik], [r.struct.loglik], 1e-8);
    close([0, 27, 28, 99].map((i) => fit.fitted.level![i]!), r.struct.level, 1e-6);
    const sm = tsSmooth(fit).level!;
    close([0, 27, 28, 99].map((i) => sm[i]!), r.smooth, 1e-6);
    const fc = kalmanForecast(3, fit.model);
    close(fc.pred, r.forecast.pred, 1e-6);
    close(fc.var, r.forecast.var, 1e-5);
    const b = boxTest(fit.residuals, { lag: 10, type: "Ljung-Box" });
    close([b.statistic, b.pValue], r.box, 1e-5);
  });
});
