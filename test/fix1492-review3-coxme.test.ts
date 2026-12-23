// The faults of experiments/review3/coxmeglmnet.md (coxme): the units and the origin of a random slope's covariate, the
// levels of nested groupings, collinear fixed effects and the order of the fits of coxmeAnova. The expected values are
// those of an equivalent model: x -> (x - m) c leaves the model as it is, with variances divided by c^2.
import { describe, expect, it } from "vitest";
import { coxme, coxmeAnova } from "../src/models/coxme.js";

/** The reviewer's generator (experiments/review3/coxmeglmnet.md, c7.mjs) */
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const norm = (r: () => number): number => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
function survivalData(seed: number, n = 120, G = 10, slope = 0.25): { time: number[]; status: number[]; x: number[]; z: number[]; g: string[] } {
  const r = rng(seed);
  const b0: number[] = [];
  const b1: number[] = [];
  for (let i = 0; i < G; i++) {
    b0.push(0.5 * norm(r));
    b1.push(slope * norm(r));
  }
  const d = { time: [] as number[], status: [] as number[], x: [] as number[], z: [] as number[], g: [] as string[] };
  for (let i = 0; i < n; i++) {
    const k = i % G;
    const x = norm(r);
    const z = norm(r);
    const t = -Math.log(1 - r()) / Math.exp(0.5 * x - 0.4 * z + b0[k]! + b1[k]! * x);
    const c = 2 * r() + 0.5;
    d.time.push(Math.ceil(50 * Math.min(t, c)));
    d.status.push(t <= c ? 1 : 0);
    d.x.push(x);
    d.z.push(z);
    d.g.push(`g${String(k).padStart(2, "0")}`);
  }
  return d;
}
const near = (a: number, b: number, tolerance: number): void => expect(Math.abs(a / b - 1)).toBeLessThan(tolerance);

describe("coxme: a random slope does not depend on the unit or the origin of its covariate", () => {
  it("CG1: (x | g) with x times 1e4: the variance is not set to 0", () => {
    const d = survivalData(115);
    const formula = "Surv(time, status) ~ x + z + (x | g)";
    const a = coxme(formula, d);
    expect(a.varCorr[0]!.variance[0]).toBeGreaterThan(0.07);
    for (const c of [1e-6, 1e-3, 3000, 1e4, 1e5, 1e9]) {
      const b = coxme(formula, { ...d, x: d.x.map((v) => c * v) });
      expect(b.converged).toBe(true);
      expect(Math.abs(b.loglik[1] - a.loglik[1])).toBeLessThan(1e-7);
      near(b.varCorr[0]!.variance[0]! * c * c, a.varCorr[0]!.variance[0]!, 1e-4);
      near(b.coefficients[0]! * c, a.coefficients[0]!, 1e-5);
      near(b.pValue[0]!, a.pValue[0]!, 1e-4);
      near(b.ranef[0]!.values[3]![0]! * c, a.ranef[0]!.values[3]![0]!, 1e-4);
      b.linearPredictors.forEach((v, i) => expect(Math.abs(v - a.linearPredictors[i]!)).toBeLessThan(1e-4));
      // the variance of the random effects
      near(b.variance[3]![3]! * c * c, a.variance[3]![3]!, 1e-3);
    }
  });

  it("CG1, CG2: 30 data sets, (x | g), (1 + x | g) and (1 | g) + (x | g), x times 1e4 and in years", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const d = survivalData(seed);
      for (const bars of ["(x | g)", "(1 + x | g)", "(1 | g) + (x | g)"]) {
        const f = `Surv(time, status) ~ x + z + ${bars}`;
        const a = coxme(f, d);
        const big = coxme(f, { ...d, x: d.x.map((v) => 1e4 * v) });
        expect(big.converged).toBe(true);
        expect(big.loglik[1]).toBeGreaterThan(a.loglik[1] - 1e-4);
      }
    }
  }, 120_000);

  it("CG2: (1 + x | g) with x a calendar year: the model of x - 2010", () => {
    const d = survivalData(6);
    const x = d.x.map((v) => Math.round(5 * v));
    const f = "Surv(time, status) ~ x + (1 + x | g)";
    const a = coxme(f, { ...d, x });
    const b = coxme(f, { ...d, x: x.map((v) => 2010 + v) });
    expect(b.converged).toBe(true);
    expect(Math.abs(b.loglik[1] - a.loglik[1])).toBeLessThan(1e-6);
    const [va, vb] = [a.varCorr[0]!, b.varCorr[0]!];
    near(vb.variance[1]!, va.variance[1]!, 1e-3);
    // Var(b0 - 2010 b1)
    const cov = va.correlation[0]![1]! * va.stdDev[0]! * va.stdDev[1]!;
    near(vb.variance[0]!, va.variance[0]! - 2 * 2010 * cov + 2010 ** 2 * va.variance[1]!, 1e-3);
    near(b.coefficients[0]!, a.coefficients[0]!, 1e-4);
    b.linearPredictors.forEach((v, i) => expect(Math.abs(v - b.linearPredictors[0]! - (a.linearPredictors[i]! - a.linearPredictors[0]!))).toBeLessThan(1e-3));
    // vfixed and vinit are in the units of the data
    const at = [[vb.variance[0]!, vb.correlation[0]![1]!, vb.variance[1]!]];
    expect(Math.abs(coxme(f, { ...d, x: x.map((v) => 2010 + v) }, { vfixed: at }).loglik[1] - b.loglik[1])).toBeLessThan(1e-6);
    expect(Math.abs(coxme(f, { ...d, x: x.map((v) => 2010 + v) }, { vinit: at }).loglik[1] - b.loglik[1])).toBeLessThan(1e-6);
  });

  it("shrinkage (x + z | 1): one unit for all of its columns", () => {
    const d = survivalData(8, 120, 10, 0.25);
    const f = "Surv(time, status) ~ (x + z | 1)";
    const a = coxme(f, d);
    const b = coxme(f, { ...d, x: d.x.map((v) => 1e4 * v), z: d.z.map((v) => 1e4 * v) });
    expect(a.varCorr[0]!.variance[0]).toBeGreaterThan(0.01);
    near(b.varCorr[0]!.variance[0]! * 1e8, a.varCorr[0]!.variance[0]!, 1e-4);
    near(b.ranef[0]!.values[1]![0]! * 1e4, a.ranef[0]!.values[1]![0]!, 1e-4);
  });

  it("50 groups or more (the sparse approximation, defined on the coefficients of the data's columns)", () => {
    const d = survivalData(4, 300, 60, 0.5);
    for (const bars of ["(1 + x | g)", "(1 | g) + (x | g)"]) {
      const f = `Surv(time, status) ~ x + ${bars}`;
      const a = coxme(f, d);
      const b = coxme(f, { ...d, x: d.x.map((v) => 1e4 * v) });
      expect(Math.abs(b.loglik[1] - a.loglik[1])).toBeLessThan(1e-5);
    }
  }, 60_000);
});

describe("coxme: names, errors and anova", () => {
  it("CG7: the levels of a/b may contain a slash", () => {
    const d = survivalData(5);
    const A = ["1", "1/2", "3"];
    const B = ["2/5", "5", "6", "7"];
    const a = d.time.map((_, i) => A[i % 3]!);
    const b = d.time.map((_, i) => B[(i * 7) % 4]!);
    const f = "Surv(time, status) ~ x + (1 | a/b)";
    const o = { vfixed: [0.3, 0.2] };
    const slash = coxme(f, { ...d, a, b }, o);
    const other = coxme(f, { ...d, a: a.map((v) => v.replace("/", "_")), b: b.map((v) => v.replace("/", "_")) }, o);
    expect(slash.ranef[0]!.levels.length).toBe(12);
    expect(slash.loglik[1]).toBe(other.loglik[1]);
  });

  it("CG11: a constant or a collinear fixed covariate is named", () => {
    const d = { ...survivalData(5), one: new Array<number>(120).fill(1) };
    expect(() => coxme("Surv(time, status) ~ x + one + (1 | g)", d)).toThrow(/constant.*'one'/);
    expect(() => coxme("Surv(time, status) ~ x + x2 + (1 | g)", { ...d, x2: d.x.map((v) => 2 * v + 1) })).toThrow(/'x2'.*linear combination/);
  });

  it("CG11: the baseline hazard is the intercept of x + f - 1, as in R (04-order-names.txt)", () => {
    const d = { ...survivalData(5), f: Array.from({ length: 120 }, (_, i) => "uvw"[i % 3]!) };
    const without = coxme("Surv(time, status) ~ x + f - 1 + (1 | g)", d);
    const fit = coxme("Surv(time, status) ~ x + f + (1 | g)", d);
    expect(without.coefNames).toEqual(["x", "fv", "fw"]);
    expect(without.coefficients).toEqual(fit.coefficients);
    expect(coxmeAnova(without).rows).toEqual(coxmeAnova(fit).rows);
  });

  it("CG12: the order of the fits does not change the test, as in R (experiments/fix1492/J10/02-coxme-glmnet.txt)", () => {
    const d = survivalData(5);
    const small = coxme("Surv(time, status) ~ x + (1 | g)", d);
    const large = coxme("Surv(time, status) ~ x + z + (1 | g)", d);
    const [, up] = coxmeAnova(small, large).rows;
    const [, down] = coxmeAnova(large, small).rows;
    expect([down!.chisq, down!.df, down!.pValue]).toEqual([up!.chisq, up!.df, up!.pValue]);
    expect(down!.df).toBe(1);
  });
});
