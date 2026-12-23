// coxmeAnova's rows are the models with one more term each, all on the rows and strata of the fit: the expected values
// are those of coxme itself fitted to those rows.
import { describe, expect, it } from "vitest";
import { coxph } from "../src/index.js";
import { coxme, coxmeAnova } from "../src/entries/mixed.js";

let q = 9;
const u = (): number => {
  q = (Math.imul(q, 1664525) + 1013904223) >>> 0;
  return (q + 0.5) / 2 ** 32;
};
const d = { time: [] as number[], status: [] as number[], x: [] as number[], x2: [] as (number | null)[], x3: [] as number[], s: [] as string[], g: [] as string[] };
for (let i = 0; i < 60; i++) {
  d.x.push(u() * 2);
  d.x3.push(u());
  d.s.push(i % 2 ? "a" : "b");
  d.g.push("g" + (i % 6));
  d.x2.push(u());
  d.time.push(-Math.log(u()) * Math.exp(-0.8 * d.x[i]!));
  d.status.push(u() < 0.8 ? 1 : 0);
}
const o = { vfixed: [0.3] };
const withMissing = { ...d, x2: d.x2.map((v, i) => (i % 4 === 0 ? null : v)) };
const keep = <T,>(v: T[]): T[] => v.filter((_, i) => i % 4 !== 0);
const complete = Object.fromEntries(Object.entries(withMissing).map(([k, v]) => [k, keep(v as unknown[])])) as typeof d;

describe("coxmeAnova with one fit", () => {
  for (const strata of ["", " + strata(s)"]) {
    it(`refits on the rows of the fit${strata}`, () => {
      const a = coxmeAnova(coxme(`Surv(time,status) ~ x + x3 + x2${strata} + (1|g)`, withMissing, o));
      const direct = (f: string) => coxme(`Surv(time,status) ~ ${f}${strata} + (1|g)`, complete, o).loglik[1];
      expect(a.rows[1]!.loglik).toBeCloseTo(direct("x"), 8);
      expect(a.rows[2]!.loglik).toBeCloseTo(direct("x + x3"), 8);
      expect(a.rows[3]!.loglik).toBeCloseTo(direct("x + x3 + x2"), 8);
    });
  }
  it("keeps the weights of the rows used", () => {
    const w = d.x.map((_, i) => 1 + (i % 3));
    const a = coxmeAnova(coxme("Surv(time,status) ~ x + x2 + (1|g)", withMissing, { ...o, weights: w }));
    expect(a.rows[1]!.loglik).toBeCloseTo(coxme("Surv(time,status) ~ x + (1|g)", complete, { ...o, weights: keep(w) }).loglik[1], 8);
  });
});

describe("coxmeAnova with several fits", () => {
  const all = coxme("Surv(time,status) ~ x + (1|g)", withMissing, o);
  it("refuses fits of different numbers of rows", () => {
    expect(() => coxmeAnova(all, coxme("Surv(time,status) ~ x + x2 + (1|g)", withMissing, o))).toThrow("same rows");
    expect(() => coxmeAnova(coxph("Surv(time,status) ~ x", withMissing), coxme("Surv(time,status) ~ x + x2 + (1|g)", withMissing, o))).toThrow("same rows");
  });
  it("refuses other rows of the same data in the same number", () => {
    const other = { ...withMissing, x3: withMissing.x3.map((v, i) => (i % 4 === 1 ? NaN : v)) };
    const a = coxme("Surv(time,status) ~ x + x2 + (1|g)", other, o);
    const b = coxme("Surv(time,status) ~ x + x3 + (1|g)", other, o);
    expect(a.n).toBe(b.n);
    expect(() => coxmeAnova(a, b)).toThrow("same rows");
  });
  it("takes fits of the same rows from differently prepared data", () => {
    expect(() => coxmeAnova(coxme("Surv(time,status) ~ x + (1|g)", complete, o), coxme("Surv(time,status) ~ x + x2 + (1|g)", withMissing, o))).not.toThrow();
  });
});
