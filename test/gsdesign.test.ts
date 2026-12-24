// clinfun's group sequential designs (gsdesign.normal, .binomial, .survival; 1.35.0) against R (oracle/gsdesign.R,
// fixture gsdesign), and the crossing probabilities against rStats.js's own pmvnorm at a tight tolerance and against
// the published Pocock and O'Brien-Fleming constants (Jennison and Turnbull 2000, Tables 2.1 and 2.3).
// clinfun's values are as accurate as its randomised pmvnorm (tolerance 1e-5) and its uniroot (default tolerance):
// about 2e-6 relative for two looks, 1e-3 for three or more (they change between runs).
import { describe, expect, it } from "vitest";
import { gsdesignBinomial, gsdesignNormal, gsdesignSurvival, pmvnorm, pnorm, type GsdesignResult } from "../src/index.js";
import { num } from "./helpers/fixture.js";
import { arg, loadHTestFixture } from "./helpers/htest.js";
import { noteTime } from "./helpers/timing.js";

const fixture = loadHTestFixture("gsdesign");
const rel = (a: number, b: number): number => (a === b ? 0 : Math.abs(a - b) / Math.abs(b));

function run(a: Record<string, unknown>): GsdesignResult {
  const o: Record<string, unknown> = {};
  for (const k of ["r", "sigLevel", "power", "deltaEb", "deltaFb", "sd"]) if (a[k] !== undefined) o[k] = arg.num(a[k] as string);
  for (const k of ["pooledVariance", "CPS"]) if (a[k] !== undefined) o[k] = arg.bool(a[k] as string);
  if (a.alternative !== undefined) o.alternative = arg.str(a.alternative as string);
  const ifrac = arg.vec(a.ifrac as string[])!;
  if (a.fn === "normal") return gsdesignNormal(ifrac, arg.num(a.delta as string)!, o);
  if (a.fn === "binomial") return gsdesignBinomial(ifrac, arg.num(a.pC as string)!, arg.num(a.pE as string)!, o);
  return gsdesignSurvival(ifrac, arg.num(a.hazRatio as string)!, o);
}

/** The correlation of the statistics at the looks: sqrt(t_j/t_k) */
const corrOf = (t: readonly number[]): number[][] => t.map((a) => t.map((b) => Math.sqrt(Math.min(a, b) / Math.max(a, b))));

describe("gsdesignNormal, gsdesignBinomial, gsdesignSurvival (clinfun)", () => {
  it(`match clinfun to its accuracy (${fixture.r_version})`, () => {
    const failures: string[] = [];
    fixture.cases.forEach((c, index) => {
      const r = run(c.args as Record<string, unknown>);
      const e = c.expected as Record<string, string | string[]>;
      const ref = c.reference as Record<string, string | string[]>;
      const K = r.ifrac.length;
      // clinfun's uniroot (tolerance about 1.2e-4) and, from three looks, its randomised pmvnorm
      const tol = K <= 2 ? 5e-4 : 3e-3;
      const near = (what: string, got: number, w: string, wr: string | undefined): void => {
        const d = Math.min(rel(got, num(w)), wr === undefined ? Infinity : rel(got, num(wr)));
        if (!(d <= tol)) failures.push(`#${index} ${what}: R ${w} (Miwa ${wr}) / TS ${got} (${d.toExponential(2)})`);
      };
      (e.effbdry as string[]).forEach((w, i) => near(`effbdry ${i}`, r.efficacyBoundary[i]!, w, (ref.effbdry as string[])[i]));
      if (e.futbdry !== undefined) (e.futbdry as string[]).forEach((w, i) => near(`futbdry ${i}`, r.futilityBoundary![i]!, w, (ref.futbdry as string[])[i]));
      else expect(r.futilityBoundary).toBeUndefined();
      if (e["sample.size"] !== undefined) near("sample.size", r.sampleSize!, e["sample.size"] as string, ref["sample.size"] as string);
      if (e["num.events"] !== undefined) near("num.events", r.numEvents!, e["num.events"] as string, ref["num.events"] as string);
    });
    expect(failures, failures.join("\n")).toHaveLength(0);
  });

  it("has the type I error and the power it was designed for (two looks: a 1D integral; more: pmvnorm)", () => {
    // two looks: P(|Z1| < b1, |Z2| < b2) = ∫ φ(z) [Φ((b2 - ρz)/s) - Φ((-b2 - ρz)/s)] dz by Simpson's rule on 2e5 panels
    const two = gsdesignNormal([0.5, 1], 0.5);
    const [b1, b2] = two.efficacyBoundary as [number, number];
    const rho = Math.sqrt(0.5);
    const s = Math.sqrt(0.5);
    const P = (q: number): number => pnorm(q) as number;
    let sum = 0;
    const N = 200000;
    const h = (2 * b1) / N;
    for (let i = 0; i <= N; i++) {
      const z = -b1 + i * h;
      const w = i === 0 || i === N ? 1 : i % 2 === 1 ? 4 : 2;
      sum += w * (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) * (P((b2 - rho * z) / s) - P((-b2 - rho * z) / s));
    }
    expect(Math.abs(1 - (sum * h) / 3 - 0.05)).toBeLessThan(1e-12);
    const designs = [
      gsdesignNormal([0.5, 1], 0.5),
      gsdesignNormal([1 / 3, 2 / 3, 1], 0.5, { deltaEb: 0 }),
      gsdesignNormal([0.3, 0.6, 1], 0.5, { deltaEb: 0.25, alternative: "one.sided" }),
      gsdesignNormal([0.25, 0.5, 0.75, 1], 0.5, { sigLevel: 0.01, power: 0.9 }),
    ];
    for (const d of designs) {
      const t = d.ifrac;
      const corr = corrOf(t);
      const two = d.alternative === "two.sided";
      const b = d.efficacyBoundary;
      // P_0(no crossing) = 1 - alpha: |Z_k| < b_k (two-sided) or Z_k < b_k (one-sided) at every look
      const stay = pmvnorm(two ? b.map((v) => -v) : b.map(() => -Infinity), b, { corr, abseps: 1e-11 }).value;
      // (rStats.js's pmvnorm is 3e-8 to 2e-7 accurate here: its lattice rule; the two-look design is exact above)
      expect(Math.abs(1 - stay - d.sigLevel), JSON.stringify(d.efficacyBoundary)).toBeLessThan(1e-6);
      // the power: P_θ(cross above), the lower boundary ending the path; with the drift the means are θ sqrt(t_k).
      // As 1 - P(no upper crossing) - P(a lower crossing first), the latter negligible here (below 1e-9)
      const mean = t.map((v) => d.drift * Math.sqrt(v));
      const below = pmvnorm(mean.map(() => -Infinity), b.map((v, k) => v - mean[k]!), { corr, abseps: 1e-11 }).value;
      expect(Math.abs(1 - below - d.power)).toBeLessThan(1e-6);
    }
  });

  it("gives the published Pocock and O'Brien-Fleming constants (two-sided 5%)", () => {
    const pocock = [2.178, 2.289, 2.361, 2.413];
    const obf = [1.977, 2.004, 2.024, 2.04];
    for (let K = 2; K <= 5; K++) {
      const t = Array.from({ length: K }, (_, i) => (i + 1) / K);
      expect(gsdesignNormal(t, 1, { deltaEb: 0 }).efficacyBoundary[0]).toBeCloseTo(pocock[K - 2]!, 3);
      expect(gsdesignNormal(t, 1).efficacyBoundary[K - 1]).toBeCloseTo(obf[K - 2]!, 3);
    }
    // a fixed design: the normal quantiles, the textbook sample sizes
    const f = gsdesignNormal([1], 0.5);
    const z = 1.959963984540054 + 0.8416212335729143;
    expect(rel(f.drift, z)).toBeLessThan(1e-12);
    expect(rel(f.sampleSize!, (4 * z * z) / 0.25)).toBeLessThan(1e-12);
    expect(pnorm(f.efficacyBoundary[0]!, { lowerTail: false })).toBeCloseTo(0.025, 13);
  });

  it("the edges: futility does not move the efficacy boundary; symmetry; errors; many looks", () => {
    const a = gsdesignNormal([0.5, 0.75, 1], 0.5, { deltaFb: 0.5, alternative: "one.sided" });
    const b = gsdesignNormal([0.5, 0.75, 1], 0.5, { deltaFb: 0, alternative: "one.sided" });
    expect(a.efficacyBoundary).toEqual(b.efficacyBoundary);
    expect(a.futilityBoundary![2]).toBe(a.efficacyBoundary[2]);
    // the sign of delta, of pE - pC and of log HR does not matter
    expect(gsdesignNormal([0.5, 1], -0.5).sampleSize).toBe(gsdesignNormal([0.5, 1], 0.5).sampleSize);
    expect(rel(gsdesignSurvival([0.5, 1], 1 / 1.5).numEvents!, gsdesignSurvival([0.5, 1], 1.5).numEvents!)).toBeLessThan(1e-14);
    // the sample size scales with sd²/delta²
    expect(rel(gsdesignNormal([0.5, 1], 1e-100, { sd: 1e-100 }).sampleSize!, gsdesignNormal([0.5, 1], 1).sampleSize!)).toBeLessThan(1e-14);
    expect(() => gsdesignNormal([], 0.5)).toThrow(TypeError);
    for (const bad of [[0.5], [0.5, 0.4, 1], [0, 1], [0.5, 1.2]]) expect(() => gsdesignNormal(bad, 0.5)).toThrow(RangeError);
    expect(() => gsdesignNormal([1], 0)).toThrow(RangeError);
    expect(() => gsdesignBinomial([1], 0.3, 0.3)).toThrow(RangeError);
    expect(() => gsdesignBinomial([1], 0, 0.3)).toThrow(RangeError);
    expect(() => gsdesignSurvival([1], 1)).toThrow(RangeError);
    expect(() => gsdesignNormal([1], 0.5, { sigLevel: 1 })).toThrow(RangeError);
    expect(() => gsdesignNormal([1], 0.5, { alternative: "x" })).toThrow(RangeError);
    // 10 looks with futility, in reasonable time
    const t0 = performance.now();
    const d = gsdesignNormal(Array.from({ length: 10 }, (_, i) => (i + 1) / 10), 0.3, { deltaFb: 0.5, deltaEb: 0.25 });
    expect(d.efficacyBoundary).toHaveLength(10);
    noteTime(performance.now() - t0, 10000);
  });
});
