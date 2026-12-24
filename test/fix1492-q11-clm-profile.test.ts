import { describe, expect, it } from "vitest";
import { clm, clmConfint, type ClmOptions } from "../src/entries/regression.js";
import { noteTime } from "./helpers/timing.js";

// Review 4, round 3, robustord R1, R2, R4, R5. The model y ~ x with the same two-level h in scale and nominal: each group has
// thresholds and a scale of its own, so as x's coefficient b goes to 0 from above the scale of a group can go to 0 with it
// and keep that group's slope. The likelihood at b = 0+ is therefore the best of the likelihoods of the two groups fitted
// apart, one of them without x; at b = 0 and below it is that of both without x (for a group with a positive slope).
const QCHISQ = 3.841458820694124;
const random = (seed: number) => {
  let s = (seed * 7919) % 2147483647;
  const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) u();
  return {
    u, int: (a: number, b: number) => a + Math.floor(u() * (b - a + 1)), pick: <T>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!,
    z: () => Math.sqrt(-2 * Math.log(u())) * Math.cos(6.283185307179586 * u()),
  };
};
interface Data { y: string[]; x: number[]; z: number[]; h: number[] }
const sample = (seed: number, n: number, levels: number, slope = 0.8): Data => {
  const r = random(seed);
  const x = Array.from({ length: n }, () => r.z()), z = x.map(() => r.u() * 4), h = x.map(() => r.pick([0, 1]));
  const cuts = [-1.2, 0, 1.2, 2.2].slice(0, levels - 1);
  const y = x.map((v, i) => { const u = r.u(), e = v * slope + 0.3 * z[i]! + 0.5 * h[i]! + (h[i] ? 1 : 0.7) * Math.log(u / (1 - u)); return `L${1 + cuts.filter((c) => e > c).length}`; });
  return { y, x, z, h };
};
const fitted = (f: string, d: Record<string, unknown>, o: ClmOptions) => clm(f, d as never, o);
const only = (d: Data, h: number): Data => {
  const at = d.h.flatMap((v, i) => (v === h ? [i] : []));
  return { y: at.map((i) => d.y[i]!), x: at.map((i) => d.x[i]!), z: at.map((i) => d.z[i]!), h: at.map(() => h) };
};
const links = ["logit", "probit", "cloglog", "loglog", "cauchit"] as const;
const cases = Array.from({ length: 30 }, (_, i) => [i + 1, links[i % 5]!, 40 + ((i * 17) % 60)] as const);

describe("clmConfint, the same factor in scale and nominal (R1, R4, R5)", () => {
  it("each limit has the likelihood ratio of the level, or a warning; quickly", () => {
    let jumps = 0, levels = 0, plain = 0;
    const started = performance.now();
    let own = 0;
    for (const [seed, link, n] of cases) {
      const d = sample(seed, n, 3, 0.45), o: ClmOptions = { link, scale: "~ h", nominal: "~ h" };
      const fit = fitted("y ~ x", { ...d }, o);
      if (fit.convergence.code !== 0) continue;
      const t = performance.now(), ci = clmConfint(fit);
      own = Math.max(own, performance.now() - t);
      const apart = [0, 1].map((h) => ({ free: fitted("y ~ x", { ...only(d, h) }, { link }), held: fitted("y ~ 1", { ...only(d, h) }, { link }) }));
      // the two groups apart have the likelihood of the model with x's slopes b / exp(zeta h), so long as they agree in sign
      const ratio = (ll: number): number => 2 * (fit.logLik - ll);
      ci.values[0]!.forEach((b, side) => {
        const name = side === 0 ? "lower" : "upper";
        if (ci.warnings.includes(`the profile of x jumps at the ${name} limit`)) {
          jumps++;
          expect(b).toBe(0);
          const sign = side === 0 ? 1 : -1;
          const beside = Math.max(...[0, 1].flatMap((h) => (apart[h]!.free.beta.x! * sign > 0 ? [apart[h]!.free.logLik + apart[1 - h]!.held.logLik] : [])));
          expect(ratio(beside)).toBeLessThan(QCHISQ);
          expect(ratio(apart[0]!.held.logLik + apart[1]!.held.logLik)).toBeGreaterThan(QCHISQ);
        } else if (Number.isFinite(b)) {
          plain++;
          expect(Math.abs(ratio(fitted("y ~ offset(o)", { ...d, o: d.x.map((v) => b * v) }, o).logLik) - QCHISQ), `seed ${seed} ${name}`).toBeLessThan(1e-4);
        } else expect(ci.warnings.join()).toContain(`${name} limit`);
      });
      // the scale coefficient at +-infinity: one of the groups without a slope
      ci.values[1]!.forEach((b, side) => {
        const flat = apart[side]!.held.logLik + (apart[1 - side]!.free.logLik);
        const open = ratio(flat) < QCHISQ;
        expect(Number.isFinite(b), `seed ${seed} sca.h ${side}`).toBe(!open);
        if (open) { levels++; expect(ci.warnings).toContain(`the profile of sca.h does not reach the ${side === 0 ? "lower" : "upper"} limit`); }
      });
    }
    expect(jumps).toBeGreaterThan(2);
    expect(levels).toBeGreaterThan(4);
    expect(plain).toBeGreaterThan(20);
    noteTime(own, 5000);
    void started;
  }, 60000);
});

describe("clmConfint, a scale covariate far from 0 (R2)", () => {
  // the coefficient of x at the years' 0 is exp(kappa) times that at their middle: its log has a finite standard error, and
  // its limits are the points where the likelihood ratio of the model with that slope held is that of the level
  it("the scale's limits are those of the years from their middle, the others are followed over their orders of magnitude", () => {
    const d = sample(4, 90, 4), year = d.x.map((v) => Math.round(v * 5)), o = { scale: "~ t" };
    const near = clmConfint(fitted("y ~ x", { ...d, t: year }, o));
    const t = performance.now();
    const far = clmConfint(fitted("y ~ x", { ...d, t: year.map((v) => v + 1990) }, o));
    noteTime(performance.now() - t, 5000);
    far.values[1]!.forEach((v, i) => expect(Math.abs(v / near.values[1]![i]! - 1)).toBeLessThan(1e-6));
    // each limit of x lies beyond that with the scale's coefficient at its own limits: exp(1990 zeta) apart
    const [lo, hi] = far.values[0]!;
    expect(lo).toBeGreaterThan(0);
    expect(hi! / lo!).toBeGreaterThan(Math.exp(1990 * 0.9 * (near.values[1]![1]! - near.values[1]![0]!)));
    expect(far.warnings).toEqual([]);
  }, 60000);
  it("a coefficient whose value underflows (the scale at the covariate's 0 is e^-838) has limits of NaN and a warning, not [0, 0]", () => {
    const n = 90, x = Array.from({ length: n }, (_, i) => 1990 + ((i * 7) % 31) / 10), g = x.map((_, i) => "ab"[(i >> 1) % 2]!);
    const y = x.map((v, i) => { const u = ((i * 37) % 97) / 97 + 0.004, e = 0.9 * (v - 1990) + (g[i] === "b" ? 0.5 : 0) + Math.exp(-0.6 * (v - 1990)) * Math.log(u / (1 - u)); return `L${1 + [0.5, 1.6].filter((c) => e > c).length}`; });
    const fit = clm("y ~ g", { x, g, y }, { scale: "~ x" }), ci = clmConfint(fit, { parm: ["gb"] });
    expect(Object.values(fit.coefficients)[2]).toBe(0);
    expect(ci.values[0]).toEqual([NaN, NaN]);
    expect(ci.warnings).toHaveLength(2);
  });
});
