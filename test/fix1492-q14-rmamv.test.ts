// 1.49.2, Q14 (M1 to M5): correlations that are not in the likelihood, singular estimates given back, UN beside a spatial
// range, and the profiles followed from point to point. metafor's values: experiments/fix1492/Q14/r1.txt, r2.txt
import { describe, expect, it } from "vitest";
import { confintRmaMv, profileRmaMv, rmaMv, type RmaMvOptions, type RmaMvResult } from "../src/index.js";
import { completed, partialCorrelation } from "../src/meta/correlationSpace.js";

const y = [0.1, 0.35, 0.2, 0.6, 0.75, 0.7, -0.2, 0.05, 0.4, 0.3, 0.2, 0.55, 0.5, 0.9, 0.65, -0.1, 0.3, 0.1, 0.4, 0.35, 0.8, 0.15, 0.1, 0.25];
const v = y.map((_, i) => [0.02, 0.03, 0.04][i % 3]!), a = y.map((_, i) => "abc"[i % 3]!), o = y.map((_, i) => `s${Math.floor(i / 3)}`);
const ll = (f: RmaMvResult) => f["fit.stats"][f.method].ll;
const NEVER = (name: string) => `Some combinations of the levels of the inner factor never occurred. Corresponding ${name} value(s) fixed to 0.`;

describe("the estimates of a singular fit given back (M1)", () => {
  const base = { mods: "~ a", random: "~ a | o", struct: "UN", data: { a, o } } as const;
  const f = rmaMv(y, v, base);
  it("as they are: the same likelihood, for metafor too", () => {
    const g = rmaMv(y, v, { ...base, rho: f.rho });
    expect(ll(f)).toBeCloseTo(2.25479172322, 9);
    expect(ll(g)).toBeCloseTo(ll(f), 11);
    g.rho.forEach((r, i) => expect(r).toBeCloseTo(f.rho[i]!, 10));
    expect(g.warnings).toEqual([]);
  });
  it.each([[4, 1e-4, 0], [3, 1e-3, null], [2, 0.01, null]])("rounded to %d decimals: a correlation matrix within the rounding", (digits, within, warnings) => {
    const rho = f.rho.map((r) => +r.toFixed(digits)), g = rmaMv(y, v, { ...base, rho });
    g.rho.forEach((r, i) => expect(Math.abs(r - rho[i]!)).toBeLessThanOrEqual(within));
    const [p, q, r] = g.rho as [number, number, number];
    expect(1 + 2 * p * q * r - p * p - q * q - r * r).toBeGreaterThan(-1e-11);
    expect(Math.abs(ll(g) - ll(f))).toBeLessThan(30 * within);
    if (warnings === 0) expect(g.warnings).toEqual([]);
  });
  it("values moved by more than the rounding of the 4th decimal have a warning, and others are an error", () => {
    // (0.62 is the least value beside 0.9 and 0.9)
    expect(rmaMv(y, v, { ...base, rho: [0.9, 0.9, 0.62] }).rho).toEqual([0.9, 0.9, 0.62]);
    const g = rmaMv(y, v, { ...base, rho: [0.9, 0.9, 0.61] });
    expect(g.warnings).toEqual([expect.stringMatching(/^No correlation matrix has the fixed value\(s\) of rho\. They were multiplied by 0\.99\d\d\.$/)]);
    expect(() => rmaMv(y, v, { ...base, rho: [0.9, 0.9, 0.5] })).toThrow("No correlation matrix has the fixed value(s) of rho (struct UN).");
  });
  it("as the second term, and the profile at an estimate at its limit", () => {
    const e = y.map((_, i) => `e${i}`), two = { mods: "~ a", random: ["~ a | e", "~ a | o"], struct: ["ID", "UN"], tau2: 0, data: { a, o, e } } as RmaMvOptions;
    expect(ll(rmaMv(y, v, { ...two, phi: f.rho }))).toBeCloseTo(ll(f), 10);
    const g = rmaMv(y, v, { ...base, rho: [f.rho[0]!, null, f.rho[2]!] });
    expect(ll(g)).toBeCloseTo(ll(f), 8);
    expect(profileRmaMv(g, { rho: 2, steps: [g.rho[1]!] }).ll[0]).toBeCloseTo(ll(g), 8);
    const h = profileRmaMv(f, { rho: 1, steps: [f.rho[0]!] });
    expect(h.ll[0]).toBeCloseTo(h.llMax, 8);
  });
});

describe("levels that never occur together (M2, M3)", () => {
  const rows = y.map((_, i) => i).filter((i) => (Math.floor(i / 3) % 2 ? i % 3 !== 0 : i % 3 !== 2));
  const at = <T>(z: readonly T[]) => rows.map((i) => z[i]!);
  const base = { mods: "~ a", random: "~ a | o", struct: "UN", data: { a: at(a), o: at(o) } } as const;
  const f = rmaMv(at(y), at(v), base);
  it("the fit, metafor's values and warning", () => {
    expect(ll(f)).toBeCloseTo(-0.172565097262, 9);
    expect(f.rho).toEqual([1, 0, 1]);
    expect(f.fixed.rho).toEqual([false, true, false]);
    expect(f.warnings).toEqual([NEVER("rho")]);
    [0.1742791, 0.2007209, 0.24665392].forEach((b, i) => expect(f.beta[i]).toBeCloseTo(b, 6));
    [0.12538152, 0.10647681, 0.15425093].forEach((b, i) => expect(f.se[i]).toBeCloseTo(b, 6));
  });
  it("the others fixed at values that 0 does not go with", () => {
    for (const rho of [[0.9, null, 0.9], [0.9, 0.8, 0.9], [0.9, 0, 0.9]]) {
      const g = rmaMv(at(y), at(v), { ...base, rho });
      expect(ll(g)).toBeCloseTo(-0.374657836636, 10);
      expect(g.rho).toEqual(rho.map((r) => r ?? 0));
      expect(g.warnings).toEqual(rho[1] === null ? [NEVER("rho")] : []);
    }
    expect(ll(rmaMv(at(y), at(v), { ...base, rho: f.rho }))).toBeCloseTo(ll(f), 10);
  });
  it("the profile and the interval, also from a copy of the fit", () => {
    const copy = JSON.parse(JSON.stringify(f)) as RmaMvResult;
    for (const g of [f, copy]) {
      const p = profileRmaMv(g, { rho: 1, steps: [-0.425, 0.05, 0.525, 1] });
      [-3.1243695, -1.8515222, -0.9617532, -0.1725651].forEach((z, i) => expect(p.ll[i]).toBeCloseTo(z, 6));
      const { "ci.lb": lb, "ci.ub": ub } = confintRmaMv(g, { rho: 1 }).random[0]!;
      expect(lb).toBeCloseTo(-0.0601, 3);
      expect(ub).toBe(1);
    }
  });
  it("groups of levels, no pair at all, the second term", () => {
    const b = a.map((z, i) => (i < 12 ? z : { a: "d", b: "e", c: "f" }[z]!)), two = y.map((_, i) => i).filter((i) => "abde".includes(b[i]!));
    const g = rmaMv(two.map((i) => y[i]!), two.map((i) => v[i]!), { mods: "~ b", random: "~ b | o", struct: "UN", data: { b: two.map((i) => b[i]!), o: two.map((i) => o[i]!) } });
    expect(ll(g)).toBeCloseTo(-0.283245816013, 8);
    expect(g.rho.slice(1, 5)).toEqual([0, 0, 0, 0]);
    expect(g.rho[5]).toBeCloseTo(0.90349069, 4);
    const one = y.map((_, i) => i).filter((i) => i % 3 === Math.floor(i / 3) % 3);
    const h = rmaMv(one.map((i) => y[i]!), one.map((i) => v[i]!), { random: "~ a | o", struct: "UN", data: { a: one.map((i) => a[i]!), o: one.map((i) => o[i]!) } });
    expect(ll(h)).toBeCloseTo(0.0706739231062, 7);
    const s = rmaMv(at(y), at(v), { random: ["~ a | e", "~ a | o"], struct: ["ID", "UN"], tau2: 0.01, data: { a: at(a), o: at(o), e: rows } });
    expect(ll(s)).toBeCloseTo(-0.718396030767, 9);
    expect(s.phi).toEqual([1, 0, 1]);
    expect(s.warnings).toEqual([NEVER("phi")]);
  });
  it("GEN: two columns never used together", () => {
    const first = (i: number) => i < 12, t = y.map((_, i) => (first(i) ? i % 3 : 0)), z = y.map((_, i) => (first(i) ? 0 : [0.3, 1.2, 2][i % 3]!));
    const g = rmaMv(y, v, { random: "~ t + z | o", struct: "GEN", data: { t, z, o } });
    expect(ll(g)).toBeCloseTo(0.600473076474, 8);
    // (the value reported for the pair t, z makes a correlation matrix)
    const [p, q, r] = g.rho as [number, number, number];
    expect(1 + 2 * p * q * r - p * p - q * q - r * r).toBeGreaterThan(-1e-9);
    const w = rmaMv(y, v, { random: "~ t + z | o", struct: "GEN", rho: [-0.9, 0.9, 0.9], data: { t, z, o } });
    expect(ll(w)).toBeLessThan(ll(g));
  });
  it("whether some correlations are those of a matrix: a ring of 4, and its values", () => {
    const ring = (i: number, j: number) => Math.abs(i - j) !== 2, { test } = partialCorrelation(4, ring);
    // three pairs at the angle t and the fourth at s: s is at most 3 t, and at least 3 t - 2 pi
    for (const [t, s, ok] of [[0.3, 0.89, true], [0.3, 0.91, false], [0.7, 2.09, true], [0.7, 2.11, false], [2.2, 0.32, true], [2.2, 0.31, false], [3, 2.72, true], [3, 2.71, false]] as const) {
      const R = [[1, Math.cos(t), 0, Math.cos(s)], [Math.cos(t), 1, Math.cos(t), 0], [0, Math.cos(t), 1, Math.cos(t)], [Math.cos(s), 0, Math.cos(t), 1]];
      expect([t, s, test(R)]).toEqual([t, s, ok]);
      const C = completed(4, (i, j) => (ring(i, j) ? R[i]![j]! : undefined));
      if (ok) expect(C![0]![3]).toBe(Math.cos(s));
    }
  });
});

describe("UN beside a spatial term (M4)", () => {
  it("the fit is not below a point of its own model", () => {
    // seeds 3 and 9 of experiments/review4/round4/meta/g2.mjs
    const rng = (seed: number) => {
      let s = seed >>> 0;
      const u = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      return { u, n: () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()), i: (p: number, q: number) => p + Math.floor(u() * (q - p + 1)) };
    };
    for (const [seed, at] of [[3, { tau2: 0.196, rho: 2.229, gamma2: [0, 0.121, 0], phi: [0, 0, 0] }], [9, { tau2: null, rho: null, gamma2: [0.064, 0.173, 0.206], phi: null }]] as const) {
      const R = rng(seed + 900), yy: number[] = [], vv: number[] = [], b: string[] = [], s: string[] = [], g: string[] = [], x: number[] = [];
      for (let q = 0; q < 8; q++) {
        const u = R.n() * 0.3;
        for (let j = 0; j < 3; j++) { const w = 0.02 + 0.05 * R.u(); yy.push(u + 0.3 * R.n() + Math.sqrt(w) * R.n()); vv.push(w); b.push("pqr"[R.i(0, 2)]!); s.push(`s${q}`); g.push(`g${R.i(1, 5)}`); x.push(j); }
      }
      const base: RmaMvOptions = { random: ["~ x | o", "~ b | g"], struct: ["SPGAU", "UN"], data: { x, o: s, b, g } };
      const free = rmaMv(yy, vv, base), there = rmaMv(yy, vv, { ...base, gamma2: at.gamma2, ...(at.tau2 === null ? {} : { tau2: at.tau2, rho: at.rho, phi: at.phi }) } as RmaMvOptions);
      expect(ll(free)).toBeGreaterThanOrEqual(ll(there) - 1e-8);
    }
  }, 60000);
});

describe("profiles followed from point to point (M5)", () => {
  const base = { mods: "~ a", random: "~ a | o", struct: "UN", data: { a, o } } as const, f = rmaMv(y, v, base);
  it("the limits are where the profile, searched there alone, is 1.9207 below the maximum", () => {
    for (const c of [{ tau2: 1 }, { rho: 3 }]) {
      const { "ci.lb": lb, "ci.ub": ub } = confintRmaMv(f, c).random[0]!;
      const p = profileRmaMv(f, { ...c, steps: [lb, ub] });
      p.ll.forEach((z, i) => { if (!("rho" in c && Math.abs(p.x[i]!) === 1)) expect(p.llMax - z).toBeCloseTo(1.920729410347062, 5); });
    }
  }, 60000);
  it("20 steps: the values found one at a time", () => {
    const p = profileRmaMv(f, { rho: 1 }), some = [1, 6, 10, 16], q = profileRmaMv(f, { rho: 1, steps: some.map((i) => p.x[i]!) });
    some.forEach((i, z) => expect(p.ll[i]).toBeCloseTo(q.ll[z]!, 7));
    p.ll.forEach((z) => expect(z).toBeLessThanOrEqual(p.llMax + 1e-7));
  }, 60000);
});
