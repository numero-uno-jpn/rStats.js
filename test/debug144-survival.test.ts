// The bugs of survival analysis found in the debugging stage after 1.44.0 (experiments/debug144-review-survival.md,
// experiments/debug144-log.md S1-S12), each with the input that showed it.
import { describe, expect, it } from "vitest";
import { coxph, survdiff, survfit, survfitCoxph, survreg, survregPredict, survSplit, tmerge } from "../src/entries/tests.js";
import { jackknifeSeRmean } from "./helpers/survfitJackknife.js";
import { noteTime } from "./helpers/timing.js";

const without = <T,>(a: readonly T[], i: number): T[] => a.filter((_, k) => k !== i);
const withValue = <T,>(a: readonly T[], i: number, v: unknown): T[] => a.map((e, k) => (k === i ? (v as T) : e));

describe("S1: survdiff reads a null or undefined time or status as missing", () => {
  const time = [1, 2, 3, 4, 5, 6, 7, 8], st = [1, 1, 0, 1, 1, 1, 1, 1], g = ["a", "b", "a", "b", "a", "b", "a", "b"];
  const ref = survdiff(without(time, 5), without(st, 5), without(g, 5));
  it.each([null, undefined])("a time or status %s is the row dropped (it was time 0 or an arbitrary order)", (v) => {
    for (const r of [survdiff(withValue(time, 5, v), st, g), survdiff(time, withValue(st, 5, v), g)]) {
      expect([r.n, r.obs, r.exp, r.chisq]).toEqual([ref.n, ref.obs, ref.exp, ref.chisq]);
    }
  });
});

describe("S2: coxph and survfitCoxph (vectors) read null and undefined as missing", () => {
  const time = [5, 2, 3, 4, 1, 6, 7, 8, 9, 10], st = [1, 1, 0, 1, 1, 1, 1, 0, 1, 1];
  const x = [[1], [0], [1], [0], [1], [0], [1], [1], [0], [0]];
  const ref = coxph(without(time, 0), without(st, 0), without(x, 0));
  it.each([null, undefined])("a time, status, covariate or weight %s drops the row (it was 0: coefficient 0.305, n 10)", (v) => {
    const fits = [
      coxph(withValue(time, 0, v), st, x),
      coxph(time, withValue(st, 0, v), x),
      coxph(time, st, withValue(x, 0, [v])),
      coxph(time, st, x, { weights: withValue(time.map(() => 1), 0, v) }),
    ];
    for (const f of fits) expect([f.n, f.coefficients]).toEqual([ref.n, ref.coefficients]);
  });
  it("a start null drops the row (it was start 0)", () => {
    const start = time.map((t) => t - 0.5);
    const a = coxph(time, st, x, { start: withValue(start, 0, null) });
    const b = coxph(without(time, 0), without(st, 0), without(x, 0), { start: without(start, 0) });
    expect([a.n, a.coefficients]).toEqual([b.n, b.coefficients]);
  });
  it("survfitCoxph: a time null drops the row (it was a curve point at time null)", () => {
    const a = survfitCoxph(withValue(time, 0, null), st, x);
    const b = survfitCoxph(without(time, 0), without(st, 0), without(x, 0));
    expect([a.records, a.time, a.surv]).toEqual([b.records, b.time, b.surv]);
    const c = survfitCoxph(time, st, withValue(x, 0, [null]));
    expect([c.records, c.time, c.surv]).toEqual([b.records, b.time, b.surv]);
  });
  it("survfitCoxph: a null in newdata is missing (NaN curve), not 0", () => {
    const r = survfitCoxph(time, st, x, { newdata: [[null as unknown as number], [0]] });
    expect(r.surv[0]!.every(Number.isNaN)).toBe(true);
    expect(r.surv[1]).toEqual(survfitCoxph(time, st, x, { newdata: [[0]] }).surv[0]);
  });
});

describe("S3: survreg (vectors) reads null and undefined as missing", () => {
  const time = [5, 2, 3, 4, 1, 6, 7, 8, 9, 10], st = [1, 1, 0, 1, 1, 1, 1, 0, 1, 1];
  const x = [[1], [0], [1], [0], [1], [0], [1], [1], [0], [2]];
  const o = { dist: "gaussian" as const };
  const ref = survreg(without(time, 0), without(st, 0), without(x, 0), o);
  it("a status, time, covariate or weight null drops the row (status null was a censoring, time null failed)", () => {
    const fits = [
      survreg(time, withValue(st, 0, null), x, o),
      survreg(withValue(time, 0, null), st, x, o),
      survreg(time, st, withValue(x, 0, [undefined]), o),
      survreg(time, st, x, { ...o, weights: withValue(time.map(() => 1), 0, null) }),
    ];
    for (const f of fits) expect([f.coefficients, f.scale]).toEqual([ref.coefficients, ref.scale]);
    // with the log of the time (the response is rescaled for the location-scale ones: the same rows)
    const w = survreg(withValue(time, 0, null), st, x, { dist: "weibull" });
    expect(w.coefficients).toEqual(survreg(without(time, 0), without(st, 0), without(x, 0), { dist: "weibull" }).coefficients);
  });
  it("a stratum null is missing, not a stratum \"null\" with its own scale", () => {
    const g = time.map((_, i) => (i % 2 ? "a" : "b"));
    const a = survreg(time, st, x, { ...o, strata: withValue(g, 0, null) });
    const b = survreg(without(time, 0), without(st, 0), without(x, 0), { ...o, strata: without(g, 0) });
    expect([a.strataLevels, a.coefficients, a.scale]).toEqual([["a", "b"], b.coefficients, b.scale]);
  });
  it("survregPredict: a null in newX is a missing prediction, not 0", () => {
    const f = survreg(time, st, x, o);
    const p = survregPredict(f, { newX: [[null as unknown as number], [1]] }) as number[];
    expect(Number.isNaN(p[0])).toBe(true);
    expect(p[1]).toBe((survregPredict(f, { newX: [[1]] }) as number[])[0]);
  });
});

describe("S4, S11: survreg's strata (vectors) are those of the rows kept, in the formula form's order", () => {
  const time = [5, 2, 3, 4, 1, 6, 7, 8, 9, 10, 11], st = [1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1];
  const x = [[1], [0], [1], [0], [1], [0], [1], [1], [0], [2], [NaN]];
  const g = ["a", "b", "a", "b", "a", "b", "a", "b", "a", "b", "c"];
  it("S4: a stratum only in a dropped row has no scale (it had one, and the fit did not converge)", () => {
    const a = survreg(time, st, x, { dist: "gaussian", strata: g });
    const b = survreg(time.slice(0, 10), st.slice(0, 10), x.slice(0, 10), { dist: "gaussian", strata: g.slice(0, 10) });
    expect([a.strataLevels, a.coefficients, a.scale, a.warnings]).toEqual([["a", "b"], b.coefficients, b.scale, []]);
  });
  it("S11: numeric strata in the order of their values, the same scales as the formula form (they were 1, 10, 11, 2, ...)", () => {
    const tt = Array.from({ length: 44 }, (_, i) => 1 + ((i * 7) % 13) + i / 10), ss = tt.map((_, i) => (i % 5 ? 1 : 0));
    const xx = tt.map((_, i) => [i % 3]), gg = tt.map((_, i) => (i % 11) + 1);
    const a = survreg(tt, ss, xx, { dist: "gaussian", strata: gg });
    expect(a.strataLevels).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    const f = survreg("Surv(t, s) ~ x + strata(g)", { t: tt, s: ss, x: xx.map((r) => r[0]!), g: gg }, { dist: "gaussian" });
    expect(f.strataLevels).toEqual(gg.slice(0, 11).map((v) => `g=${v}`));
    expect(a.scale.map((v, k) => Math.abs(v - f.scale[k]!) / v).every((d) => d < 1e-9)).toBe(true);
  });
});

describe("S5: survregPredict pads for naAction exclude with or without seFit", () => {
  const d = { t: [5, 2, 3, 4, 1, 6, 7, 8, 9, 10], s: [1, 1, 0, 1, 1, 1, 1, 0, 1, 1], x: [1, 0, NaN, 0, 1, 0, 1, 1, 0, 2] };
  it("10 values with NaN at the dropped row (it gave 9 without seFit)", () => {
    const f = survreg("Surv(t, s) ~ x", d, { naAction: "exclude" });
    const p = survregPredict(f) as number[];
    const q = survregPredict(f, { seFit: true }) as { fit: number[] };
    expect(p).toHaveLength(10);
    expect(Number.isNaN(p[2])).toBe(true);
    expect(p).toEqual(q.fit);
    expect(survregPredict(f, { type: "quantile", p: 0.5 })).toHaveLength(10);
  });
});

describe("S6: survfitCoxph (vectors) merges tied times over the rows the fit used", () => {
  const time = [5, 2, 3, 4, 1, 6, 7, 8, 9, 10], st = [1, 1, 0, 1, 1, 1, 1, 0, 1, 1];
  const x = [[1], [0], [1], [0], [1], [0], [1], [1], [0], [2]];
  it("a dropped row with a large time leaves the curve unchanged (it merged all times into one)", () => {
    const a = survfitCoxph([...time, 1e9], [...st, 1], [...x, [NaN]]);
    const b = survfitCoxph(time, st, x);
    expect([a.time, a.surv, a.stdErr]).toEqual([b.time, b.surv, b.stdErr]);
  });
});

describe("S7: survfit with a formula records the rows dropped for a missing weight", () => {
  const d = { t: [1, 2, 3, 4, 5, 6, 7, 8], s: [1, 1, 0, 1, 1, 0, 1, 1] };
  it("exclude records the row; fail stops (neither happened)", () => {
    const r = survfit("Surv(t, s) ~ 1", { ...d, w: [1, NaN, 1, 1, 1, 1, 1, 1] }, { weights: "w", naAction: "exclude" });
    expect(r.n).toEqual([7]);
    expect((r as { naAction?: unknown }).naAction).toEqual({ type: "exclude", omitted: [1], nInput: 8 });
    expect(() => survfit("Surv(t, s) ~ 1", { ...d, w: [1, null, 1, 1, 1, 1, 1, 1] }, { weights: "w", naAction: "fail" })).toThrow(/missing values in object/);
  });
});

describe("S8: survfit with a time censored at Infinity", () => {
  it("the default restricted mean is NaN with a warning (it failed on 'rmean', an option not given)", () => {
    const r = survfit([1, 2, Infinity], [1, 0, 0]);
    expect(Number.isNaN(r.rmean[0])).toBe(true);
    expect(Number.isNaN(r.seRmean[0])).toBe(true);
    expect(r.warnings).toEqual(["the restricted mean is NaN: the largest time is infinite (give a finite 'rmean')"]);
    const none = survfit([1, 2, Infinity], [1, 0, 0], { rmean: "none" });
    expect([r.time, r.surv, r.median]).toEqual([none.time, none.surv, none.median]);
    expect(survfit([1, 2, Infinity], [1, 0, 0], { rmean: 5 }).rmean[0]).toBeCloseTo(11 / 3, 14);
  });
  it("individual: NaN only for the group with the infinite time", () => {
    const r = survfit([1, 2, Infinity, 1, 3], [1, 0, 0, 1, 1], { group: ["a", "a", "a", "b", "b"], rmean: "individual" });
    expect(Number.isNaN(r.rmean[0])).toBe(true);
    expect(r.rmean[1]).toBe(2);
  });
});

describe("S9: survfit without the cubic and quadratic costs", () => {
  const lcg = (seed: number) => {
    let s = seed;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };
  const data = (n: number, seed: number) => {
    const r = lcg(seed);
    const time = Array.from({ length: n }, () => Math.round(r() * 5000) / 100 + 0.5);
    const status = time.map(() => (r() < 0.7 ? 1 : 0));
    const weights = time.map(() => Math.round((0.5 + r() * 2) * 100) / 100);
    const start = time.map((t) => Math.round(t * r() * 90) / 100);
    return { time, status, weights, start };
  };
  it("n = 8000: the default (with the variance of rmean), counting-process and robust fits in well under a second", () => {
    const r = lcg(1);
    const time = Array.from({ length: 8000 }, () => Math.round(r() * 1e6) / 100 + 1), st = time.map(() => (r() < 0.7 ? 1 : 0));
    for (const o of [{}, { start: time.map((t) => t / 2) }, { weights: time.map(() => 1.5) }]) {
      const t0 = performance.now();
      survfit(time, st, o);
      noteTime(performance.now() - t0, 1000);
    }
  });
  // the values of 1.44.0's loops (before S9), computed from this data
  it("above 300 subjects (kept up per subject) the robust standard errors agree with the former loop to 1e-13", () => {
    const d = data(400, 7);
    const near = (a: readonly number[], b: readonly number[]): void => a.forEach((v, k) => expect(Math.abs(v - b[k]!) / b[k]!).toBeLessThan(1e-13));
    const rc = survfit(d.time, d.status, { weights: d.weights });
    near(rc.stdErr.slice(1, 4), [0.0015972474939545392, 0.003446516114452658, 0.005058742450268787]);
    // (seRmean of a robust curve is the jackknife since 1.49.2, not Greenwood's sum as R's: test/helpers/survfitJackknife.ts)
    const seOf = (o: object): number => jackknifeSeRmean((weights) => survfit(d.time, d.status, { ...o, weights, robust: true }).rmean, d.weights)[0]!;
    expect(rc.seRmean[0]! / seOf({})).toBeCloseTo(1, 6);
    const cp = survfit(d.time, d.status, { weights: d.weights, start: d.start });
    near(cp.stdErr.slice(1, 4), [0.030646739911287333, 0.06379652956596973, 0.07644441335799293]);
    expect(cp.seRmean[0]! / seOf({ start: d.start })).toBeCloseTo(1, 6);
    expect(cp.nRisk[5]).toBe(41.35000000000001);
  });
  it("beyond 2000 rows the counting-process risk set with non-integer weights agrees with the former scan to 1e-13", () => {
    const e = data(2500, 11);
    const r = survfit(e.time, e.status, { weights: e.weights, start: e.start, robust: false });
    expect(Math.abs(r.nRisk[5]! - 208.57999999999996) / 208.58).toBeLessThan(1e-13);
    [0.0083711212911741, 0.011089256142164957, 0.012597791996082323].forEach((v, k) =>
      expect(Math.abs(r.stdErr[k + 1]! - v) / v).toBeLessThan(1e-13));
    expect(Math.abs(r.seRmean[0]! - 0.5341585698233688) / 0.5341585698233688).toBeLessThan(1e-13);
  });
  it("2500 rows without weights: the variance of rmean is that of the former loop to the bit", () => {
    const e = data(2500, 11);
    const r = survfit(e.time, e.status);
    expect(r.stdErr.slice(1, 4)).toEqual([0.0005655722765301345, 0.0006925892333511343, 0.0007996797435897333]);
    expect(r.seRmean).toEqual([0.3158848871249047]);
    expect(r.nRisk[5]).toBe(2492);
  });
});

describe("S10: survfitCoxph's times with a missing value", () => {
  it("is an error (it gave a row at time NaN)", () => {
    const f = () => survfitCoxph([1, 2, 3, 4], [1, 1, 0, 1], [[1], [0], [1], [0]], { times: [NaN, 2] });
    expect(f).toThrow(/missing values are not allowed in times/);
  });
});

describe("the same null pattern elsewhere: tmerge's tstart and tstop", () => {
  it("a null start is missing (an error for the interval), not 0", () => {
    const d1 = { id: [1, 2], s: [null, 1], e: [5, 6] } as unknown as Record<string, number[]>;
    expect(() => tmerge(d1, d1, { id: "id", tstart: "s", tstop: "e" })).toThrow(/not positive \(start NaN/);
  });
});

describe("S12: survSplit writes the event as Surv reads the status (R 4.6.2, experiments/debug144-s12e13-probe.txt)", () => {
  const d = { time: [5, 12, 20, 3, 9, 6], status: [2, 1, 2, 2, 1, NaN], x: [1, 2, 3, 4, 5, 6] };
  const R = {
    time: [4, 5, 4, 7, 12, 4, 7, 20, 3, 4, 7, 9, 4, 6],
    status: [0, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, NaN],
    x: [1, 1, 2, 2, 2, 3, 3, 3, 4, 5, 5, 5, 6, 6],
    tstart: [0, 4, 0, 4, 7, 0, 4, 7, 0, 0, 4, 7, 0, 4],
  };
  it("a 1/2 status as 0/1; a missing status alone is split, NaN on its last piece", () => {
    expect(survSplit("Surv(time, status) ~ .", d, { cut: [4, 7] })).toEqual(R);
    // the same output from 0/1 data
    expect(survSplit("Surv(time, status) ~ .", { ...d, status: d.status.map((v) => v - 1) }, { cut: [4, 7] })).toEqual(R);
    // null is missing as NaN
    expect(survSplit("Surv(time, status) ~ .", { ...d, status: [2, 1, 2, 2, 1, null] } as never, { cut: [4, 7] })).toEqual(R);
  });
  it("every status 1: a 0/1 coding (events)", () => {
    const s = survSplit("Surv(time, status) ~ .", { ...d, status: [1, 1, 1, 1, 1, NaN] }, { cut: [4, 7] });
    expect(s.status).toEqual([0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, NaN]);
  });
  it("TRUE/FALSE as the numbers 1/0", () => {
    const s = survSplit("Surv(time, status) ~ .", { ...d, status: [true, false, true, true, false, null] } as never, { cut: [4, 7] });
    expect(s.status).toEqual(R.status);
    // with another event name: the status column kept as it is, the event 0/1
    const e = survSplit("Surv(time, status) ~ .", { time: [5, 12], status: [true, false] }, { cut: [4, 7], event: "ev" });
    expect(e.status).toEqual([true, true, false, false, false]);
    expect(e.ev).toEqual([0, 1, 0, 0, 0]);
  });
  it("counting process and an event name with a 1/2 status", () => {
    const c = survSplit("Surv(t0, time, status) ~ .", { t0: [0, 1, 2], time: [5, 12, 20], status: [2, 1, 2] }, { cut: [4, 7] });
    expect(c.status).toEqual([0, 1, 0, 0, 0, 0, 0, 1]);
    const e = survSplit("Surv(time, status) ~ .", d, { cut: [4, 7], event: "ev" });
    expect(e.status).toEqual([2, 2, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, NaN, NaN]);
    expect(e.ev).toEqual([0, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, NaN]);
  });
  it("a missing status with episode and id (experiments/debug144-s12-probe2.txt)", () => {
    const s = survSplit("Surv(time, status) ~ .", { time: [5, NaN, 9, 6], status: [2, 2, 1, NaN], x: [1, 2, 3, 4] }, { cut: [4, 7], episode: "ep", id: "id" });
    expect(s.status).toEqual([0, 1, 1, 0, 0, 0, 0, NaN]); // (the row with a missing time: R's status is not stable)
    expect(s.ep).toEqual([1, 2, NaN, 1, 2, 3, 1, 2]);
    expect(s.tstart).toEqual([0, 4, 0, 0, 4, 7, 0, 4]);
  });
});

describe("S9: survfit's robust variance in one computation for every size, whatever the weights' scale", () => {
  it("400 subjects with weights scaled by 1e200 and 1e-200: the same standard errors (were Infinity or NaN)", () => {
    const n = 400;
    const time = Array.from({ length: n }, (_, i) => 1 + ((i * 37) % 101) + (i % 3) * 0.5);
    const status = Array.from({ length: n }, (_, i) => (i % 4 === 0 ? 0 : 1));
    const w = Array.from({ length: n }, (_, i) => 0.5 + ((i * 13) % 7) / 4);
    const a = survfit(time, status, { weights: w, robust: true });
    expect(a.stdErr.some((e) => Number.isFinite(e) && e > 0)).toBe(true);
    for (const sc of [1e200, 1e-200]) {
      const b = survfit(time, status, { weights: w.map((v) => v * sc), robust: true });
      a.stdErr.forEach((e, j) => {
        if (Number.isFinite(e) && e > 0) expect(Math.abs(b.stdErr[j]! / e - 1)).toBeLessThan(1e-12);
      });
    }
  });
});
