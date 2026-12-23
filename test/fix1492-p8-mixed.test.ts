// Random slopes of a covariate far from 0, or in another unit: the model is that of the covariate at the origin, and so
// are the results (experiments/fix1492/P8, findings M1 to M7 of review4).
import { describe, expect, it } from "vitest";
import { lmerAnova, confintLmer, coxme, glmer, lmer, simulateLmer } from "../src/entries/mixed.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";

const random = (s: number) => {
  let a = s >>> 0;
  const u = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { u, i: (k: number): number => Math.floor(u() * k), n: (): number => Math.sqrt(-2 * Math.log(u() + 1e-300)) * Math.cos(2 * Math.PI * u()) };
};
const near = (a: number, b: number, tol: number): void => expect(Math.abs(a - b)).toBeLessThan(tol * Math.max(1, Math.abs(b)));

describe("coxme with a random slope and 50 groups (M1)", () => {
  const r = random(7);
  const d = { t: [] as number[], e: [] as number[], x: [] as number[], g: [] as string[] };
  for (let k = 0; k < 50; k++) {
    const a = r.n() * 0.5, b = r.n() * 0.3;
    for (let j = 0; j < 4; j++) {
      const v = Math.round(r.n() * 8) / 8;
      d.x.push(v);
      d.g.push(`g${k}`);
      d.t.push(Math.ceil((-Math.log(1 - r.u()) / Math.exp(a + 0.3 * v + b * v)) * 500) / 10);
      d.e.push(r.u() < 0.75 ? 1 : 0);
    }
  }
  it("is the same fit at every origin, the sparse approximation included", () => {
    const fit = (c: number) => coxme("Surv(t, e) ~ x + (1 + x | g)", { ...d, x: d.x.map((v) => v + c) });
    const at0 = fit(0);
    for (const c of [3, 60, 2000]) {
      const f = fit(c);
      near(f.coefficients[0]!, at0.coefficients[0]!, 1e-5);
      near(f.se[0]!, at0.se[0]!, 1e-5);
      near(f.varCorr[0]!.stdDev[1]!, at0.varCorr[0]!.stdDev[1]!, 1e-4);
      f.loglik.forEach((v, i) => near(v, at0.loglik[i]!, 1e-7));
    }
  }, 60000);
});

const slopes = (seed: number) => {
  const r = random(seed * 13);
  const d = { y: [] as number[], x: [] as number[], g: [] as string[] };
  const G = 8 + r.i(4);
  for (let k = 0; k < G; k++) {
    const a = r.n(), b = r.n() * 0.5;
    for (let j = 0; j < 5; j++) {
      const x = r.i(5);
      d.x.push(x);
      d.g.push(`g${k}`);
      d.y.push(a + 0.5 * x + b * x + r.n() * 0.6);
    }
  }
  return d;
};

describe("lmer (x | g) away from the origin (M3)", () => {
  const gen = (seed: number) => {
    const r = random(seed);
    const G = 4 + r.i(8), m = 3 + r.i(6);
    const s0 = r.u() * 3, s1 = r.u() * 1.5;
    const d = { y: [] as number[], x: [] as number[], z: [] as number[], g: [] as string[] };
    for (let k = 0; k < G; k++) {
      const a = r.n() * s0, b = r.n() * s1;
      for (let j = Math.max(2, m - r.i(3)); j > 0; j--) {
        const x = Math.round(r.n() * 32) / 16;
        d.x.push(x);
        d.g.push(`g${k}`);
        d.z.push(r.n());
        d.y.push(1 + 0.5 * x + a + b * x + r.n());
      }
    }
    return d;
  };
  it("reaches the optimum of the centred covariate", () => {
    let compared = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const d = gen(seed);
      const fit = (c: number) => {
        try {
          return lmer("y ~ x + (x | g)", { ...d, x: d.x.map((v) => v + c) }, { REML: false });
        } catch {
          return undefined;
        }
      };
      const at0 = fit(0);
      if (at0 === undefined || at0.sigma < 1e-3) continue;
      for (const c of [20, 100, 900]) {
        const f = fit(c)!;
        compared++;
        expect(f.deviance! - at0.deviance!, `seed ${seed}, x + ${c}`).toBeLessThan(1e-4);
      }
    }
    expect(compared).toBeGreaterThan(80);
  }, 60000);
});

describe("glmer (x | g) (M4, M5)", () => {
  it("a Gamma fit with the inverse link does not depend on the unit of x", () => {
    const r = random(51 * 311);
    const d = { y: [] as number[], x: [] as number[], g: [] as string[], w: [] as number[] };
    const G = 5 + r.i(6);
    for (let k = 0; k < G; k++) {
      const a = r.n() * 0.35;
      for (let j = 0; j < 4 + r.i(4); j++) {
        const x = r.u();
        d.x.push(x);
        d.g.push(`g${k}`);
        d.w.push([0, 1, 2][r.i(3)]!);
        const m = 1 / Math.max(0.15, 1 + a + 0.5 * x);
        let y = 0;
        for (let q = 0; q < 4; q++) y -= Math.log(r.u());
        d.y.push((m * y) / 4);
      }
    }
    const at = [1, 2, 12, 30, 365, 1000].map((u) => glmer("y ~ x + (x | g)", { ...d, x: d.x.map((v) => v * u) }, { family: "Gamma", weights: "w" }).logLik);
    at.forEach((v) => near(v, Math.max(...at), 1e-5));
  });
  it("the standard errors are those of the covariate at the origin", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const r = random(seed * 53);
      const d = { y: [] as number[], x: [] as number[], g: [] as string[] };
      const G = 8 + r.i(8), sl = 0.3 + r.u() * 0.8;
      for (let k = 0; k < G; k++) {
        const a = r.n(), b = r.n() * sl;
        for (let j = 0; j < 8; j++) {
          const x = Math.round(r.n() * 64) / 64;
          d.x.push(x);
          d.g.push(`g${k}`);
          d.y.push(r.u() < 1 / (1 + Math.exp(-(a + 0.4 * x + b * x))) ? 1 : 0);
        }
      }
      const se = (c: number): number => glmer("y ~ x + (x | g)", { ...d, x: d.x.map((v) => v + c) }, { family: "binomial" }).coefTable.stdError[1]!;
      const at0 = se(0);
      for (const c of [200, 480]) expect(Math.abs(se(c) / at0 - 1), `seed ${seed}, x + ${c}`).toBeLessThan(1e-4);
    }
  }, 60000);
});

describe("rows of weight 0 and new rows of a weighted fit (M2, M6)", () => {
  const r = random(5);
  const d = { y: [] as number[], x: [] as number[], g: [] as string[], f: [] as string[], w: [] as number[] };
  for (let k = 0; k < 8; k++) {
    const a = r.n();
    for (let j = 0; j < 6; j++) {
      const x = r.n();
      d.x.push(x);
      d.g.push(`g${k}`);
      d.f.push("abc"[j % 3]!);
      d.w.push(1);
      d.y.push(Math.exp(0.3 * (a + 0.4 * x + r.n())));
    }
  }
  d.w[4] = 0;
  d.f[4] = "zz";
  it("a level found only in rows of weight 0 is not estimated, the others are", () => {
    for (const fit of [lmer("y ~ x + f + (1 | g)", d, { weights: "w" }), glmer("y ~ x + f + (1 | g)", d, { weights: "w", family: "Gamma", link: "log" })]) {
      const s = emmSummary(emmeans(fit, "f")).data as unknown as { emmean: number[] };
      expect(s.emmean.slice(0, 3).every(Number.isFinite)).toBe(true);
      expect(Number.isFinite(s.emmean[3]!)).toBe(false);
    }
  });
  it("simulateLmer needs the weights of the new rows", () => {
    const fit = lmer("y ~ x + (1 | g)", d, { weights: "w" });
    expect(() => simulateLmer(fit, { seed: 1, newdata: { x: d.x, g: d.g } })).toThrow("newdata must have the column 'w'");
  });
});

describe("lmerAnova, type III, with a covariate constant in a level of a factor (M7)", () => {
  // data and values of lmerTest in experiments/fix1492/P8/02-lmertest-type3-unit.R and .txt
  const r = random(21 * 17);
  const d = { y: [] as number[], x: [] as number[], g: [] as string[], f: [] as string[], h: [] as string[] };
  for (let k = 0; k < 8; k++) {
    const a = r.n();
    for (let j = 0; j < 7; j++) {
      const f = "abc"[r.i(3)]!;
      const x = f === "b" ? 1.5 : Math.round((r.n() + 3) * 1e4) / 1e4;
      d.f.push(f);
      d.h.push("pq"[r.i(2)]!);
      d.x.push(x);
      d.g.push(`g${k}`);
      d.y.push(Math.round((a + 0.5 * x + r.n()) * 1e4) / 1e4);
    }
  }
  it("does not depend on the unit of the covariate, and is lmerTest's for a small unit", () => {
    const F = (u: number): number[] => lmerAnova(lmer("y ~ x * f * h + (1 | g)", { ...d, x: d.x.map((v) => v * u) })).F;
    const at1 = F(1);
    [7.39876, 0.582942, 0.0994452, 1.71984].forEach((v, i) => near(at1[i]!, v, 1e-3));
    for (const u of [0.001, 0.1, 8, 1000]) F(u).forEach((v, i) => near(v, at1[i]!, 1e-5));
  });
});

describe("confintLmer, profile, away from the origin", () => {
  it("ends, with the intervals of the covariate at the origin", () => {
    const d = slopes(1);
    const ci = (c: number, parm: string[]) => confintLmer(lmer("y ~ x + (x | g)", { ...d, x: d.x.map((v) => v + c) }), { parm });
    const at0 = ci(0, [".sig02", ".sigma"]);
    const at300 = ci(300, [".sig02", ".sigma"]);
    at0.lower.forEach((v, i) => near(at300.lower[i]!, v, 1e-6));
    at0.upper.forEach((v, i) => near(at300.upper[i]!, v, 1e-6));
  }, 60000);
  it("the correlation's limit is a root of the profile, not of a local minimum", () => {
    // -0.99807012: the deviance minimised from 16 starts is the cutoff there (experiments/fix1492/P8/confint-check.mjs); -0.99756293 before
    const d = slopes(3);
    const r = confintLmer(lmer("y ~ x + (x | g)", { ...d, x: d.x.map((v) => v + 15) }), { parm: ".sig03" });
    near(r.lower[0]!, -0.99807012, 1e-7);
    near(r.upper[0]!, -0.94138304, 1e-7);
  }, 60000);
});
