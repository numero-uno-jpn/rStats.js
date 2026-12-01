// The examples of the analysis guide's eighth chapter (docs/guide/08-smoothing.md and its Japanese version, 1.30.0)
// against R (test/fixtures/guide08.json from oracle/guide08.R): every number the chapter shows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  anovaLoess, isoreg, ksmooth, loess, loessSmooth, predictLoess, predictSmoothSpline, runmed, smoothSpline, supsmu,
  tukeySmooth,
} from "../src/entries/smoothing.js";

const r = JSON.parse(readFileSync(new URL("./fixtures/guide08.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : Number(v));
const flatR = (m: unknown): number[] => ([] as unknown[]).concat(m as unknown[]).flat(3).map(num);
/** |a - b| / max(floor, |b|) for every pair (NaN pairs equal) */
const close = (a: readonly number[], b: readonly unknown[], tol: number, floor = 1e-300): void => {
  const e = flatR(b);
  expect(a.length).toBe(e.length);
  a.forEach((v, i) => {
    if (Number.isNaN(v) && Number.isNaN(e[i]!)) return;
    expect(Math.abs(v - e[i]!) / Math.max(floor, Math.abs(e[i]!)), `[${i}] ${v} vs ${e[i]}`).toBeLessThan(tol);
  });
};
const { speed, dist } = r.cars as { speed: number[]; dist: number[] };

describe("analysis guide 8: smoothing", () => {
  it("1. loess (cars)", () => {
    const lo = loess("dist ~ speed", r.cars);
    close([lo.enp, lo.s, lo.oneDelta, lo.twoDelta, lo.traceHat], [r.lo.enp, r.lo.s, r.lo.oneDelta, r.lo.twoDelta, r.lo.traceHat], 1e-10);
    close(lo.fitted, r.lo.fitted, 1e-10);
    // R's default fit has the same surface and trace; its one.delta (so enp and s) is an approximation (D0902)
    close([...lo.fitted, lo.traceHat], [...r.lo0.fitted, r.lo0.traceHat], 1e-10);
    const p = predictLoess(lo, [5, 10, 15, 20, 25, 30], { se: true });
    close(p.fit, r.loPred.fit, 1e-10);
    close(p.se!, r.loPred.se, 1e-10);
    close([p.residualScale!, p.df!], [r.loPred.scale, r.loPred.df], 1e-10);
    const lo1 = loess("dist ~ speed", r.cars, { degree: 1 });
    const a = anovaLoess(lo1, lo);
    close(a.enp, r.loAnova.enp, 1e-10);
    close([a.fValue[1]!, a.pValue[1]!], [r.loAnova.F, r.loAnova.p], 1e-9);
    close(predictLoess(loess("dist ~ speed", r.cars, { surface: "direct" }), [30, 35]).fit, r.loDirect, 1e-10);
    const s = loessSmooth(speed, dist, { evaluation: 5 });
    // three robustness iterations (the symmetric family) carry the rounding of the local fits: 2e-9
    close([...s.x, ...s.y], [...r.loSmooth.x, ...r.loSmooth.y], 1e-8);
  });
  it("2. smoothing splines (cars)", () => {
    const ss = smoothSpline(speed, dist);
    // spar comes from R's golden-section search, which stops at a tolerance of about 1e-4 in spar
    close([ss.df, ss.lambda, ss.spar, ss.cvCrit], [r.ss.df, r.ss.lambda, r.ss.spar, r.ss.cvCrit], 1e-8);
    close([...ss.x, ...ss.y], [...r.ss.x, ...r.ss.y], 1e-8);
    const s10 = smoothSpline(speed, dist, { df: 10 });
    close([s10.df, s10.spar, s10.lambda], [r.ss10.df, r.ss10.spar, r.ss10.lambda], 1e-8);
    close(predictSmoothSpline(ss, [5, 15, 25, 30]), r.ssPred, 1e-8);
    close(predictSmoothSpline(ss, [5, 15, 25], { deriv: 1 }), r.ssDeriv, 1e-8);
  });
  it("3. robust smoothers of a series (Nile)", () => {
    expect(runmed(r.nile, 7).y).toEqual(r.runmed);
    expect(tukeySmooth(r.nile).y).toEqual(r.smooth);
    expect(tukeySmooth(r.nile, { twiceit: true }).y).toEqual(r.smoothTw);
  });
  it("4. kernels, the super smoother and isotonic regression (cars)", () => {
    close(ksmooth(speed, dist, { kernel: "normal", bandwidth: 5, xPoints: [5, 10, 15, 20, 25] }).y, r.ksmooth, 1e-13);
    // a fixed span (with tied x the default span "cv" differs from R's: D0909)
    const su = supsmu(speed, dist, { span: 0.3 });
    expect(su.x).toEqual(r.supsmu.x);
    close(su.y, r.supsmu.y, 1e-12);
    const ir = isoreg(speed, dist);
    close(ir.yf, r.isoreg.yf, 1e-14);
    expect(ir.iKnots).toEqual(r.isoreg.iKnots);
    close(ir.fitted, r.isoreg.fitted, 1e-14);
  });
});
