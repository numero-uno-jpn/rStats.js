import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { survfit, type SurvfitOptions, type SurvfitResult } from "../src/entries/tests.js";

// R's values: oracle/survfitCluster.R (survival 3.8-12, survfit(..., cluster = ))
const R = JSON.parse(readFileSync(new URL("./fixtures/survfitCluster.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (k: string): number[] => R.data.map((r: Record<string, number>) => r[k]!);
const months = num("months"), died = num("died"), treat = num("treat"), L = R.long;
const k = R.k as number[], g = { group: treat };
const largest = (a: readonly number[], b: readonly (number | string)[]): number => (a.length !== b.length ? Infinity
  : Math.max(0, ...a.map((v, i) => { const r = Number(b[i]); return Number.isNaN(v) && Number.isNaN(r) ? 0 : Math.abs(v - r) / Math.max(1e-6, Math.abs(r)); })));
/** The curve's columns against R's; `se`: false where R's robust standard error is another one (D0632, D0633) */
const curve = (fit: SurvfitResult, key: string, se = true): number => {
  const v = R[key].value;
  // the limits where S > 0 (at 0 R's robust standard error is 0 or 7e-18 by rounding, and the limits 0 or NA with it)
  const above = <T,>(limit: readonly T[]): T[] => limit.filter((_, i) => fit.surv[i]! > 0);
  return Math.max(...([[fit.time, v.time], [fit.surv, v.surv], [fit.cumhaz, v.cumhaz], [fit.stdChaz, v.seh], ...(se ? [[fit.stdErr, v.se], [above(fit.lower), above(v.lower)], [above(fit.upper), above(v.upper)]] : [])] as [number[], number[]][]).map(([a, b]) => largest(a, b)));
};
const TOLERANCE = 1e-10;

describe("survfit's cluster against survival", () => {
  it("gives R's curves, standard errors and limits", () => {
    const cases: [string, SurvfitResult, boolean?][] = [
      ["one", survfit(months, died, { cluster: k })],
      ["two", survfit(months, died, { ...g, cluster: k })],
      ["name", survfit(months, died, { ...g, cluster: k.map((v) => `c${v}`) })],
      ["tied", survfit(R.m5, died, { ...g, cluster: k })],
      ["weighted", survfit(months, died, { ...g, cluster: k, weights: R.w })],
      ["ctype2", survfit(R.m5, died, { ...g, cluster: k, ctype: 2 }), false],
      ["stype2", survfit(R.m5, died, { ...g, cluster: k, stype: 2 }), false],
      ["stype2ctype2", survfit(R.m5, died, { ...g, cluster: k, stype: 2, ctype: 2 })],
      ["plain", survfit(months, died, { ...g, cluster: k, confType: "plain" })],
      ["pairs", survfit(months, died, { ...g, cluster: R.pair })],
      ["missing", survfit(months, died, { ...g, cluster: k.map((v, i) => (i === 3 || i === 89 ? null : v)) })],
      ["counting", survfit(L.months, L.died, { start: L.tstart, id: L.id, cluster: L.k, group: L.treat })],
      ["countingNoId", survfit(L.months, L.died, { start: L.tstart, cluster: L.k, group: L.treat })],
      ["two", survfit("Surv(months, died) ~ treat", { months, died, treat, k }, { cluster: "k" })],
      ["two", survfit("Surv(months, died) ~ treat", { months, died, treat }, { cluster: k })],
    ];
    for (const [key, fit, se] of cases) expect(curve(fit, key, se), key).toBeLessThan(TOLERANCE);
    // the rows with a missing cluster are reported
    expect(survfit(months, died, { cluster: k.map((v, i) => (i === 3 ? NaN : v)) }).dataUsage!.dropped).toEqual([{ reason: "missingLabel", variable: "cluster", count: 1, rows: [3] }]);
    expect(survfit("Surv(months, died) ~ 1", { months, died, k: k.map((v, i) => (i === 3 ? NaN : v)) }, { cluster: "k" }).dataUsage!.dropped).toEqual([{ reason: "missing", variable: "(cluster)", count: 1, rows: [3] }]);
  });
  it("robust: false leaves the clusters out with R's warning", () => {
    const fit = survfit(months, died, { ...g, cluster: k.map((v, i) => (i === 3 ? NaN : v)), robust: false }), plain = survfit(months, died, g);
    expect(fit.warnings).toEqual([R.robustFALSE.warnings]);
    expect(curve(fit, "robustFALSE")).toBeLessThan(TOLERANCE);
    expect(fit.stdErr).toEqual(plain.stdErr);
  });
  it("pairs with one member in each group and clusters of one leave the robust variance as it is", () => {
    const robust = survfit(months, died, { ...g, robust: true });
    expect(largest(survfit(months, died, { ...g, cluster: R.pair }).stdErr, robust.stdErr)).toBeLessThan(TOLERANCE);
    expect(largest(survfit(months, died, { ...g, cluster: months.map((_, i) => i) }).stdErr, robust.stdErr)).toBeLessThan(TOLERANCE);
  });
  it("the standard errors are the jackknife's over the clusters (numerical derivatives in their weights), se(rmean) too", () => {
    const h = 1e-4;
    for (const o of [{}, { ctype: 2 }, { weights: R.w as number[] }] as SurvfitOptions[]) {
      const base = o.weights ?? months.map(() => 1);
      const fit = survfit(R.m5, died, { ...g, ...o, cluster: k });
      const sum = fit.surv.map(() => 0), area = [0, 0];
      for (let c = 0; c < 50; c++) {
        const [up, down] = [1 + h, 1 - h].map((f) => survfit(R.m5, died, { ...g, ...o, robust: false, weights: base.map((w, i) => (k[i] === c ? w * f : w)) }));
        up!.surv.forEach((v, i) => (sum[i]! += ((v - down!.surv[i]!) / (2 * h)) ** 2));
        up!.rmean.forEach((v, i) => (area[i]! += ((v - down!.rmean[i]!) / (2 * h)) ** 2));
      }
      expect(largest(fit.stdErr, sum.map(Math.sqrt))).toBeLessThan(1e-6);
      expect(largest(fit.seRmean, area.map(Math.sqrt))).toBeLessThan(1e-6);
    }
  });
  it("arguments", () => {
    expect(() => survfit(months, died, { cluster: k.slice(1) })).toThrow(/'cluster' must have the same length/);
    expect(() => survfit("Surv(months, died) ~ 1", { months, died }, { cluster: "nothing" })).toThrow(/object 'nothing' not found/);
  });
});

describe("survfit's cluster on right-censored data", () => {
  // The sums over the clusters are kept up as rows end; with a start of 0 for every row the same curve goes through the
  // loop over the clusters at every time (delayed entry)
  let z = 7;
  const u = () => (z = (z * 48271) % 2147483647) / 2147483647;
  it.each([[1, 1], [1, 2], [2, 1], [2, 2]] as const)("equals the loop over the clusters, stype %d, ctype %d", (stype, ctype) => {
    for (const k of [1, 2, 7, 40]) for (const ties of [false, true]) {
      const time = Array.from({ length: 40 }, () => (ties ? 1 + Math.floor(u() * 8) : 0.1 + u() * 9)), status = time.map(() => +(u() < 0.6));
      const cluster = time.map(() => Math.floor(u() * k)), weights = time.map(() => 1 + Math.floor(u() * 3)), o = { cluster, weights, stype, ctype, rmean: "common" } as const;
      const a = survfit(time, status, o), b = survfit(time, status, { ...o, start: time.map(() => 0) });
      for (const f of ["stdErr", "stdChaz", "seRmean"] as const) a[f].forEach((v, i) => expect(Math.abs(v - b[f][i]!), `${f} ${k}`).toBeLessThan(1e-12));
    }
  });
  it("takes 20,000 rows in 10,000 clusters", () => {
    const time = Array.from({ length: 20000 }, () => u() * 9), t0 = performance.now();
    survfit(time, time.map(() => +(u() < 0.6)), { cluster: time.map((_, i) => i >> 1) });
    expect(performance.now() - t0).toBeLessThan(3000); // (0.1 s; 9 s with the loop)
  });
});
