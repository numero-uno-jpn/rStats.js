// 1.26.0's edge cases (experiments/survival126-log.md and oracle/survival126-behaviour.md): coxme, frailty terms, tt,
// survSplit, tmerge, the survival tables and emmeans on Cox fits under extreme scales of the covariates, the weights
// and the times, common values, no events, separation, the boundary, one-level groupings, large n; and the lazy sums
// of the sparse coefficients against the dense information.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { coxme } from "../src/entries/mixed.js";
import { coxph, survfit, survSplit, tmerge } from "../src/entries/tests.js";
import { survTableData } from "../src/entries/plot.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";
import { dropSparse, evaluatePenalizedCox, type PenalizedCoxData } from "../src/models/penalizedCox.js";
import { expectWithin } from "./helpers/timing.js";

const D = JSON.parse(readFileSync(new URL("./fixtures/survival126.json", import.meta.url), "utf8")).data as Record<string, any>;
const rats = D.rats;
const rel = (a: number, b: number): number => Math.abs(a - b) / Math.max(1e-300, Math.abs(b));

describe("coxme at the edges", () => {
  const base = coxme("Surv(time, status) ~ rx + (1 | litter)", rats, { vfixed: [0.5], sparse: false });
  it.each([1e300, 1e-300, 2 ** 1000, 1e150, 1e-150])("a covariate times %s: the same fit, exact standard errors", (s) => {
    const f = coxme("Surv(time, status) ~ x + (1 | litter)", { ...rats, x: rats.rx.map((v: number) => v * s) }, { vfixed: [0.5], sparse: false });
    expect(rel(f.coefficients[0]! * s, base.coefficients[0]!)).toBeLessThan(1e-12);
    expect(rel(f.se[0]! * s, base.se[0]!)).toBeLessThan(1e-12);
    expect(rel(f.loglik[1], base.loglik[1])).toBeLessThan(1e-13);
    expect(rel(f.df[1], base.df[1])).toBeLessThan(1e-12);
  });
  it.each([1e8, 1e15])("a common value %s", (c) => {
    const f = coxme("Surv(time, status) ~ x + (1 | litter)", { ...rats, x: rats.rx.map((v: number) => v + c) }, { vfixed: [0.5], sparse: false });
    expect(rel(f.coefficients[0]!, base.coefficients[0]!)).toBeLessThan(1e-12);
    expect(rel(f.se[0]!, base.se[0]!)).toBeLessThan(1e-11);
  });
  it("time scales of 1e300 and 1e10: the same fit (1e−300: times within sqrt(eps) merge, as R's aeqSurv)", () => {
    for (const s of [1e300, 1e10]) {
      const f = coxme("Surv(t, status) ~ rx + (1 | litter)", { ...rats, t: rats.time.map((v: number) => v * s) }, { vfixed: [0.5], sparse: false });
      expect(rel(f.loglik[1], base.loglik[1])).toBeLessThan(1e-13);
    }
  });
  it("weights of 1e−300 (the penalty dominates: the coxph fit), and 1e200 (a numerically singular information: an error)", () => {
    const f = coxme("Surv(time, status) ~ rx + (1 | litter)", { ...rats, w: rats.rx.map(() => 1e-300) }, { vfixed: [0.5], sparse: false, weights: "w" });
    expect(rel(f.coefficients[0]!, coxph("Surv(time, status) ~ rx", rats).coefficients[0]!)).toBeLessThan(1e-6);
    expect(() => coxme("Surv(time, status) ~ rx + (1 | litter)", { ...rats, w: rats.rx.map(() => 1e200) }, { vfixed: [0.5], sparse: false, weights: "w" })).toThrow("numerically singular");
  });
  it("no events, a one-level grouping: errors; separation: a warning", () => {
    expect(() => coxme("Surv(time, s0) ~ rx + (1 | litter)", { ...rats, s0: rats.status.map(() => 0) }, { vfixed: [0.5] })).toThrow("there are no events");
    expect(() => coxme("Surv(time, status) ~ rx + (1 | one)", { ...rats, one: rats.rx.map(() => "a") })).toThrow("only one level");
    const sep = rats.status.map((s: number, i: number) => (s === 1 && rats.time[i] < 80 ? 1 : 0));
    const f = coxme("Surv(time, status) ~ sep + (1 | litter)", { ...rats, sep }, { vfixed: [0.5] });
    expect(f.warnings.join()).toMatch(/may be infinite/);
  });
  it("variances 0, 1e−300 and 1e6", () => {
    const c = coxph("Surv(time, status) ~ rx", rats);
    for (const v of [0, 1e-300]) {
      const f = coxme("Surv(time, status) ~ rx + (1 | litter)", rats, { vfixed: [v], sparse: false });
      expect(rel(f.coefficients[0]!, c.coefficients[0]!)).toBeLessThan(1e-10);
      expect(rel(f.loglik[1], c.loglik[1])).toBeLessThan(1e-12);
      expect(f.df[1]).toBeCloseTo(1, 10);
    }
    const big = coxme("Surv(time, status) ~ rx + (1 | litter)", rats, { vfixed: [1e6], sparse: false });
    expect(Number.isFinite(big.loglik[1]) && Number.isFinite(big.se[0]!)).toBe(true);
  });
  it("all events, one row per group", () => {
    const f = coxme("Surv(time, s1) ~ rx + (1 | litter)", { ...rats, s1: rats.status.map(() => 1) });
    expect(Number.isFinite(f.loglik[1])).toBe(true);
    const g = coxme("Surv(time, status) ~ rx + (1 | id)", { ...rats, id: rats.rx.map((_: number, i: number) => i) }, { vfixed: [0.3] });
    expect(Number.isFinite(g.loglik[1])).toBe(true);
  });
  it("n = 20000 with 2000 groups (the sparse sums): a few seconds", () => {
    let seed = 1;
    const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const n = 20000;
    const g = Array.from({ length: n }, (_, i) => i % 2000);
    const x = g.map(() => rnd() - 0.5);
    const be = Array.from({ length: 2000 }, () => rnd() - 0.5);
    const time = x.map((v, i) => -Math.log(rnd()) / Math.exp(0.5 * v + 0.5 * be[g[i]!]!));
    const status = x.map(() => (rnd() < 0.8 ? 1 : 0));
    // (about 1 to 2.5 s depending on the load; the limit is a guard, test/helpers/timing.ts)
    const f = expectWithin(30000, () => coxme("Surv(time, status) ~ x + (1 | g)", { time, status, x, g }, { vfixed: [0.1] }), "coxme");
    expect(Number.isFinite(f.loglik[1])).toBe(true);
  }, 300_000);
});

describe("the lazy sums of the sparse coefficients equal the dense information with the elements dropped", () => {
  it.each([[false, true], [false, false], [true, true], [true, false]])("counting %s, Efron %s", (counting, efron) => {
    let seed = 3;
    const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const n = 300, q = 40, p = 2;
    const rows = Array.from({ length: n }, (_, i) => ({ t: Math.ceil(rnd() * 30), s: rnd() < 0.7, g: Math.floor(rnd() * q), x: [rnd() - 0.5, rnd()], st: i % 2, start: counting ? Math.floor(rnd() * 10) - 5 : 0, sl: rnd() }));
    for (const r of rows) if (counting && r.start >= r.t) r.start = r.t - 1;
    rows.sort((a, b) => a.st - b.st || a.t - b.t);
    const data: PenalizedCoxData = {
      time: rows.map((r) => r.t), ...(counting ? { start: rows.map((r) => r.start) } : {}), event: rows.map((r) => r.s),
      weight: rows.map(() => 0.5 + rnd()), stratumEnd: rows.map((r, k) => k === n - 1 || rows[k + 1]!.st !== r.st),
      x: rows.map((r) => r.x), z: rows.map((r) => ({ cols: [r.g, q + r.g], vals: [0.7, 0.3 * r.sl] })), offset: rows.map(() => 0),
      q: 2 * q, p, efron,
    };
    const coef = Float64Array.from({ length: 2 * q + p }, () => rnd() - 0.5);
    const flags = Array.from({ length: 2 * q + p }, (_, j) => j < q);
    const dense = evaluatePenalizedCox(data, coef, true, []);
    const lazy = evaluatePenalizedCox(data, coef, true, flags);
    const dropped = dropSparse(dense.info!, flags);
    const maxDiff = (a: Float64Array, b: Float64Array): number => Math.max(...Array.from(a, (v, i) => Math.abs(v - b[i]!)));
    expect(lazy.loglik).toBe(dense.loglik);
    expect(maxDiff(lazy.grad, dense.grad)).toBeLessThan(1e-12);
    expect(maxDiff(lazy.info!.diag, dropped.diag)).toBeLessThan(1e-12);
    expect(maxDiff(lazy.info!.sd, dropped.sd)).toBeLessThan(1e-12);
    expect(maxDiff(lazy.info!.dd, dropped.dd)).toBe(0);
  });
});

describe("frailty terms at the edges", () => {
  const base = coxph("Surv(time, status) ~ rx + frailty(litter, theta = 1)", rats);
  it.each([1e300, 1e-300])("a covariate times %s", (s) => {
    const f = coxph("Surv(time, status) ~ x + frailty(litter, theta = 1)", { ...rats, x: rats.rx.map((v: number) => v * s) });
    expect(rel(f.coefficients[0]! * s, base.coefficients[0]!)).toBeLessThan(1e-12);
    expect(rel(f.se[0]! * s, base.se[0]!)).toBeLessThan(1e-12);
    expect(rel(f.frailty!.chisq, base.frailty!.chisq)).toBeLessThan(1e-12);
  });
  it("θ = 0 is the coxph fit; θ = 1e6 finite; no events an error; the t frailty an error; df beyond the levels an error", () => {
    const c = coxph("Surv(time, status) ~ rx", rats);
    const z = coxph("Surv(time, status) ~ rx + frailty(litter, theta = 0)", rats);
    expect(rel(z.coefficients[0]!, c.coefficients[0]!)).toBeLessThan(1e-9);
    expect(z.frailty!.df).toBe(0);
    expect(Number.isFinite(coxph("Surv(time, status) ~ rx + frailty(litter, theta = 1e6)", rats).frailty!.df)).toBe(true);
    expect(() => coxph("Surv(time, s0) ~ rx + frailty(litter)", { ...rats, s0: rats.status.map(() => 0) })).toThrow("needs events");
    expect(() => coxph('Surv(time, status) ~ rx + frailty(litter, distribution = "t")', rats)).toThrow("t frailty");
    expect(() => coxph("Surv(time, status) ~ rx + frailty(litter, df = 200)", rats)).toThrow("not below the number of levels");
  });
  it("no group effect: em at the boundary 0", () => {
    const f = coxph("Surv(time, status) ~ rx + frailty(z)", { ...rats, z: rats.rx.map((_: number, i: number) => i % 7) });
    expect(f.frailty!.theta).toBeLessThan(1e-6);
  });
});

describe("tt, survSplit, tmerge, the tables and emmeans at the edges", () => {
  const v = D.veteran;
  const lt = (x: readonly number[], t: readonly number[]): number[] => x.map((a, i) => a * Math.log(t[i]! + 20));
  const base = coxph("Surv(time, status) ~ k + tt(k)", { ...v, k: v.karno }, { tt: lt });
  it.each([1e300, 1e-300, 1e150])("tt with a covariate times %s", (s) => {
    const f = coxph("Surv(time, status) ~ k + tt(k)", { ...v, k: v.karno.map((a: number) => a * s) }, { tt: lt });
    expect(rel(f.coefficients[1]! * s, base.coefficients[1]!)).toBeLessThan(1e-12);
    expect(rel(f.se[1]! * s, base.se[1]!)).toBeLessThan(1e-12);
  });
  it("tt returning NaN or Infinity is an error", () => {
    expect(() => coxph("Surv(time, status) ~ karno + tt(karno)", v, { tt: (x) => x.map(() => NaN) })).toThrow("missing or infinite");
  });
  it("survSplit and tmerge with times of 1e±300", () => {
    expect(survSplit("Surv(t, status) ~ .", { t: [5e300, 1.2e301], status: [1, 0] }, { cut: [4e300, 1e301] }).tstart).toEqual([0, 4e300, 0, 4e300, 1e301]);
    expect(survSplit("Surv(t, status) ~ .", { t: [5e-300, 1.2e-299], status: [1, 0] }, { cut: [4e-300, 1e-299] }).t).toEqual([4e-300, 5e-300, 4e-300, 1e-299, 1.2e-299]);
    const b = { id: [1], fu: [1e301], st: [1] };
    const t1 = tmerge(b, b, { id: "id", ops: { d: { type: "event", time: "fu", value: "st" } } });
    const t2 = tmerge(t1, { id: [1], day: [5e300], v: [2] }, { id: "id", ops: { v: { type: "tdc", time: "day", value: "v" } } });
    expect(t2.tstart).toEqual([0, 5e300]);
    expect(t2.d).toEqual([0, 1]);
  });
  it("survTableData beyond the times; NaN times an error", () => {
    const rows = survTableData(survfit([1, 2, 3], [1, 0, 1]), { times: [-1, 0, 10, 1e300] }).layers.rows;
    expect(rows.map((r) => r.nRisk)).toEqual([3, 3, 0, 0]);
    expect(rows.map((r) => r.cumEvent)).toEqual([0, 0, 2, 2]);
    expect(() => survTableData(survfit([1, 2, 3], [1, 0, 1]), { times: [NaN] })).toThrow("finite");
  });
  it("emmeans on coxph and coxme fits with a covariate times 1e±300: the same means and standard errors", () => {
    const l = D.lung2;
    for (const fit of [(d: any) => coxph("Surv(time, status) ~ ecog + a", d), (d: any) => coxme("Surv(time, status) ~ ecog + a + (1 | inst)", d, { vfixed: [0.05] })]) {
      const at = (s: number) => emmSummary(emmeans(fit({ ...l, ecog: l["ph.ecog"].map(String), a: l.age.map((x: number) => x * s) }), "~ ecog")).data;
      const b = at(1);
      for (const s of [1e300, 1e-300]) {
        const e = at(s);
        (e.emmean as number[]).forEach((m, i) => expect(rel(m, (b.emmean as number[])[i]!)).toBeLessThan(1e-12));
        (e.SE as number[]).forEach((m, i) => expect(rel(m, (b.SE as number[])[i]!)).toBeLessThan(1e-12));
      }
    }
  });
});
