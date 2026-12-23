// S1 to S3 of experiments/review4/round2/survmixed.md: estimated marginal means of models with a covariate far from 0.
// Expected values: the same model without the aliased column, or the same model with the covariate near 0.
import { describe, expect, it } from "vitest";
import { aov, clm, clmm, contrast, coxme, coxmePredict, coxph, emmSummary, emmeans, glm, glmer, glmerAnova, glmerPredict, jointTests, lm, lmer, manova, polr, setWarningHandler } from "../src/api-reference.js";
import type { DataFrame } from "../src/api-reference.js";

setWarningHandler(() => undefined);

function rng(s: number): { u: () => number; z: () => number } {
  let a = s * 7919 + 13;
  const u = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296 || 0.5;
  };
  return { u, z: () => Math.sqrt(-2 * Math.log(u())) * Math.cos(6.283185307179586 * u()) };
}
const near = (a: readonly number[], b: readonly number[], tol: number): void => {
  const size = Math.max(...b.map(Math.abs));
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - b[i]!) / size).toBeLessThan(tol));
};
type Row = Record<string, number[]>;
const table = (g: Parameters<typeof emmSummary>[0]): Row => emmSummary(g).data as unknown as Row;

function ages(seed: number): Record<string, number[] | string[]> {
  const r = rng(seed);
  const d = { year: [] as number[], birth: [] as number[], age: [] as number[], f: [] as string[], g: [] as string[], y: [] as number[], y2: [] as number[], t: [] as number[], st: [] as number[], o: [] as string[] };
  for (let i = 0; i < 60; i++) {
    const year = 2000 + Math.floor(r.u() * 20), birth = 1930 + Math.floor(r.u() * 40), e = (year - birth - 50) * 0.03;
    d.year.push(year);
    d.birth.push(birth);
    d.age.push(year - birth);
    d.f.push(r.u() < 0.5 ? "a" : "b");
    d.g.push(`g${i % 6}`);
    d.y.push(e + r.z());
    d.y2.push(e / 2 + r.z());
    d.t.push(-Math.log(r.u()) * Math.exp(-e));
    d.st.push(r.u() < 0.8 ? 1 : 0);
    d.o.push("ABC"[Math.min(2, Math.max(0, Math.round(e + 1 + r.z())))]!);
  }
  return d;
}

const FITS: Record<string, (rhs: string, d: DataFrame) => object> = {
  lm: (rhs, d) => lm(`y ~ ${rhs}`, d),
  aov: (rhs, d) => aov(`y ~ ${rhs}`, d),
  glm: (rhs, d) => glm(`t ~ ${rhs}`, d, { family: "Gamma", link: "log" }),
  manova: (rhs, d) => manova(`cbind(y, y2) ~ ${rhs}`, d),
  lmer: (rhs, d) => lmer(`y ~ ${rhs} + (1 | g)`, d),
  glmer: (rhs, d) => glmer(`t ~ ${rhs} + (1 | g)`, d, { family: "Gamma", link: "log" }),
  coxph: (rhs, d) => coxph(`Surv(t, st) ~ ${rhs}`, d),
  clm: (rhs, d) => clm(`o ~ ${rhs}`, d),
  clmm: (rhs, d) => clmm(`o ~ ${rhs} + (1 | g)`, d),
  polr: (rhs, d) => polr(`o ~ ${rhs}`, d),
};

describe("S1: estimability with an aliased column and a calendar year", () => {
  for (const [name, fit] of Object.entries(FITS)) {
    it(name, () => {
      for (const seed of [1, 2]) {
        const d = ages(seed);
        const means = (rhs: string, specs: string | string[], at: Record<string, number[]> = {}): Row[] => {
          const g = emmeans(fit(rhs, d) as Parameters<typeof emmeans>[0], specs, { at });
          return [table(g), table(contrast(g, "pairwise"))];
        };
        // birth = year - age; (year - 3)^2 = year^2 - 6 year + 9
        for (const [full, part, specs, at] of [
          ["f + year + I(year^2) + age + birth", "f + year + I(year^2) + age", "f", {}],
          ["f * (year + I(year^2)) + I((year - 3)^2)", "f * (year + I(year^2))", ["f", "year"], { year: [2004, 2009.5] }],
        ] as [string, string, string | string[], Record<string, number[]>][]) {
          const [a, ac] = means(full, specs, at), [b, bc] = means(part, specs, at);
          near(a!.emmean ?? a!["mean.class"]!, b!.emmean ?? b!["mean.class"]!, 1e-6);
          near(a!.SE!, b!.SE!, 1e-6);
          near(ac!.estimate!, bc!.estimate!, 1e-6);
          near(ac!.SE!, bc!.SE!, 1e-6);
        }
        // a grid that breaks the relation of the columns
        const [broken] = means("f + year + I(year^2) + age + birth", "f", { birth: [1950] });
        (broken!.emmean ?? broken!["mean.class"]!).forEach((v) => expect(v).toBeNaN());
      }
    });
  }

  it("a covariate and its distance from a date, at any origin", () => {
    const r = rng(5), n = 40;
    const u = Array.from({ length: n }, () => Math.round((r.u() - 0.5) * 96) / 16);
    const f = u.map(() => (r.u() < 0.5 ? "a" : "b")), y = u.map((v) => v / 3 + r.z());
    const own = table(emmeans(lm("y ~ f + x", { y, f, x: u }), "f"));
    for (const origin of [0, 2000, 45000, 2.46e6, 1.7e9]) {
      const d = { y, f, x: u.map((v) => v + origin), x2: u };
      for (const rhs of ["f + x + x2", "f + x2 + x"]) {
        for (const fit of [lm(`y ~ ${rhs}`, d), coxph(`Surv(t, st) ~ ${rhs}`, { ...d, t: y.map(Math.exp), st: y.map(() => 1) })]) {
          const given = table(emmeans(fit, "f"));
          if ("sigma" in fit && origin < 1e7) near(given.emmean!, own.emmean!, 1e-6);
          given.emmean!.forEach((v) => expect(v).not.toBeNaN());
          table(emmeans(fit, "f", { at: { x2: [1.7] } })).emmean!.forEach((v) => expect(v).toBeNaN());
        }
      }
    }
  });

  it("an empty cell beside a date and its square", () => {
    const r = rng(8), n = 48;
    const f = Array.from({ length: n }, (_, i) => "ab"[i % 2]!), h = f.map((v, i) => (v === "a" && i % 3 === 0 ? "q" : "p"));
    const u = f.map(() => Math.round(r.u() * 96) / 16 - 3), y = u.map((v) => v / 3 + r.z());
    const at = (origin: number): object => lm("y ~ f * h + x + I((x - 45000)^2)", { y, f, h, x: u.map((v) => v + origin) });
    const g = table(emmeans(at(45000) as Parameters<typeof emmeans>[0], ["f", "h"]));
    expect(g.emmean!.map(Number.isNaN)).toEqual([false, false, false, true]);
    // the joint test of f:h has no estimable contrast beside the empty cell; those of f and h do not depend on the origin
    const joint = (origin: number): number[] =>
      (jointTests(lm("y ~ f * h + x + I(x^2)", { y, f, h, x: u.map((v) => v + origin) })).data["F.ratio"] as number[]).slice(0, 2);
    joint(0).forEach((v) => expect(v).toBeGreaterThan(0));
    near(joint(2000), joint(0), 1e-6);
  });
});

describe("S2: coxme with (year + year^2) by a factor", () => {
  const r = rng(12), n = 120;
  const u = Array.from({ length: n }, () => Math.floor(r.u() * 5) - 6), f = u.map(() => "abc"[Math.floor(r.u() * 3)]!), z = u.map(() => r.z());
  const g = u.map((_, i) => `g${i % 12}`), b = Array.from({ length: 12 }, () => r.z() * 0.5);
  const t = u.map((v, i) => -Math.log(r.u()) * Math.exp(-(0.1 * v + 0.03 * v * v + 0.3 * z[i]! + b[i % 12]!))), st = u.map(() => (r.u() < 0.8 ? 1 : 0));
  const at = (origin: number, rhs: string): { fit: ReturnType<typeof coxme>; means: Row; contrast: Row; lp: number[] } => {
    const fit = coxme(`Surv(t, st) ~ ${rhs}`, { t, st, f, g, z, year: u.map((v) => v + origin) });
    const e = emmeans(fit, "year", { at: { year: [origin - 6, origin - 4, origin - 2] } });
    return { fit, means: table(e), contrast: table(contrast(e, "pairwise")), lp: coxmePredict(fit) };
  };
  for (const rhs of ["(year + I(year^2)) * f + z + (1 | g)", "year + I(year^2) + (1 + z | g)"]) {
    it(rhs, () => {
      const a = at(0, rhs);
      for (const origin of [2010, 45000]) {
        const c = at(origin, rhs);
        expect(c.fit.converged).toBe(true);
        near(c.fit.loglik, a.fit.loglik, 1e-8);
        const names = a.fit.coefNames;
        const j = names.indexOf("I(year^2)"), k = names.indexOf("year"), last = names.length - 1;
        near([c.fit.coefficients[j]!, c.fit.se[j]!], [a.fit.coefficients[j]!, a.fit.se[j]!], 1e-5);
        near([c.fit.coefficients[last]!, c.fit.se[last]!, c.fit.vcov[last]![last]!], [a.fit.coefficients[last]!, a.fit.se[last]!, a.fit.vcov[last]![last]!], 1e-5);
        // the slope at the origin of the other fit: b1 + 2 c b2, and its variance
        const { vcov, coefficients } = c.fit;
        near([coefficients[k]! + 2 * origin * coefficients[j]!], [a.fit.coefficients[k]!], 1e-5);
        near([vcov[k]![k]! + 4 * origin * vcov[k]![j]! + 4 * origin ** 2 * vcov[j]![j]!], [a.fit.vcov[k]![k]!], origin > 1e4 ? 1e-2 : 1e-4);
        near(c.contrast.estimate!, a.contrast.estimate!, 1e-5);
        near(c.contrast.SE!, a.contrast.SE!, 1e-5);
        near(c.means.SE!, a.means.SE!, 1e-5);
        const d = c.lp.map((v, i) => v - c.lp[0]! - (a.lp[i]! - a.lp[0]!));
        expect(Math.max(...d.map(Math.abs))).toBeLessThan(1e-4);
        near(c.fit.varCorr[0]!.stdDev, a.fit.varCorr[0]!.stdDev, 1e-4);
      }
    }, 60000);
  }
  it("an exact alias is an error at every origin, an ordinary fit is not changed", () => {
    for (const origin of [0, 2010, 45000]) expect(() => at(origin, "f * (year + I(year^2)) + I((year - 3)^2) + (1 | g)")).toThrow("linear combination of the others");
  });
});

describe("S3: glmer with x + I(x^2) far from 0", () => {
  const r = rng(77), n = 120;
  const u = Array.from({ length: n }, () => 5 * (Math.floor(r.u() * 7) - 3)), g = u.map((_, i) => `g${i % 12}`);
  const b = Array.from({ length: 12 }, () => [r.z() * 0.4, r.z() * 0.02]);
  const y = u.map((v, i) => Math.exp(0.3 + 0.03 * v + 0.002 * v * v + b[i % 12]![0]! + b[i % 12]![1]! * v) * -Math.log(r.u()));
  for (const random of ["(x | g)", "(1 | g)"]) {
    it(random, () => {
      const at = (origin: number): { means: Row; F: number[]; se: number[]; cond: number[] } => {
        const fit = glmer(`y ~ x + I(x^2) + ${random}`, { y, g, x: u.map((v) => v + origin) }, { family: "Gamma", link: "log" });
        expect(fit.fixef.length).toBe(3);
        const x = [origin - 15, origin, origin + 15];
        return {
          means: table(emmeans(fit, "x", { at: { x } })),
          F: glmerAnova(fit).F,
          se: glmerPredict(fit, { newdata: { x }, reForm: false, seFit: true }).seFit!,
          cond: glmerPredict(fit, { newdata: { x, g: ["g1", "g2", "g3"] }, seFit: true }).seFit!,
        };
      };
      const a = at(0), c = at(20000);
      near(c.means.emmean!, a.means.emmean!, 1e-5);
      near(c.means.SE!, a.means.SE!, 1e-5);
      near(c.F, a.F, 1e-5);
      near(c.se, a.se, 1e-5);
      near(c.cond, a.cond, 1e-4);
    }, 60000);
  }
});
