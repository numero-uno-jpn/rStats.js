// 1.49.2, Q19 (review 4, round 5, meta: F1 to F5): a point of a profile is the fit with that component fixed, also with a
// spatial range; the maximum over the range; fixed correlations of which others are free; estimates at the border given back.
// The expected log-likelihoods are values of the likelihood at given components (nothing searched), which a maximum cannot be below
import { describe, expect, it } from "vitest";
import { confintRmaMv, profileRmaMv, rmaMv, type RmaMvOptions, type RmaMvResult } from "../src/index.js";
import { completed, correlationSpace, innermost } from "../src/meta/correlationSpace.js";

const ll = (f: RmaMvResult): number => f["fit.stats"][f.method].ll;
const CUT = 1.920729410347062;
/** A limit of tau2 and how far the fit with tau2 fixed there is above the cut */
function limit(y: number[], v: number[], o: RmaMvOptions, end: "ci.lb" | "ci.ub"): { at: number; excess: number } {
  const f = rmaMv(y, v, o), at = confintRmaMv(f, { tau2: 1 }).random[0]![end];
  return { at, excess: ll(rmaMv(y, v, { ...o, tau2: at })) - (ll(f) - CUT) };
}

describe("profiles and limits with a spatial range (F1)", () => {
  const lin = {
    y: [1.029, 0.54, -0.037, -0.142, -0.718, -0.149, -0.23, 0.421, 0.539, -0.296, 0.75, 0.654, 0.309, -0.618, 0.854, 0.09, -0.132, -0.85, 0.689, 0.669, 0.404, -0.374, 0.195, 0.57, 0.008, -0.24],
    v: [0.024, 0.105, 0.09, 0.059, 0.082, 0.105, 0.12, 0.1, 0.03, 0.053, 0.112, 0.096, 0.116, 0.112, 0.105, 0.05, 0.027, 0.066, 0.069, 0.114, 0.045, 0.086, 0.058, 0.108, 0.043, 0.059],
    x: [0.6, 9.3, 9.4, 6.3, 9.9, 5.1, 5.5, 0.6, 9.5, 4.1, 6.3, 3.4, 9.5, 4.5, 1.9, 5.1, 4, 4.9, 8.6, 6.5, 2.3, 5.6, 3.4, 9.1, 6.5, 8],
    st: [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4, 5, 6, 6, 6, 7, 8, 8, 8, 9, 9, 9, 10, 10],
  };
  const o: RmaMvOptions = { random: ["~ x | reg", "~ 1 | st"], struct: "SPLIN", data: { x: lin.x, reg: lin.st.map((i) => `r${i % 2}`), st: lin.st.map((i) => `s${i}`) } };
  it("SPLIN beside ~ 1 | st: the fit, its profile and the upper limit of tau2 (it was 0.651)", () => {
    const f = rmaMv(lin.y, lin.v, o);
    // (the likelihood at a range of 3.6 or 17.6 and so on, all components fixed)
    const there = (tau2: number, rho: number, sigma2: number) => ll(rmaMv(lin.y, lin.v, { ...o, tau2, rho, sigma2 }));
    expect(ll(f)).toBeGreaterThanOrEqual(there(0.16732484815, 3.6, 0.0787092798) - 1e-8);
    expect(there(0.16732484815, 3.6, 0.0787092798)).toBeCloseTo(-15.10927425, 6);
    const p = profileRmaMv(f, { tau2: 1, steps: [0.65, 2] });
    expect(p.ll[0]).toBeGreaterThanOrEqual(there(0.65, 17.596590812, 0.0811601857) - 1e-7);
    expect(p.ll[1]).toBeGreaterThanOrEqual(there(2, 56.252512238, 0.0818277483) - 1e-7);
    const { at, excess } = limit(lin.y, lin.v, o, "ci.ub");
    expect(at).toBeCloseTo(2.69436, 3);
    expect(Math.abs(excess)).toBeLessThan(1e-5);
  }, 600_000);
  it("SPSPH, ML: the upper limit of tau2 (it was 0.157)", () => {
    const y = [-0.772, -0.203, 0.218, 0.115, -0.431, -0.798, -0.004, 0.032, 1.038, -0.31, 0.143, -0.6, 0.362, 0.295, 0.746, 0.62, 0.905, -0.364, 0.32, 0.468, 0.704, 0.559, 0.07, -0.26];
    const v = [0.101, 0.057, 0.052, 0.036, 0.06, 0.035, 0.107, 0.044, 0.074, 0.076, 0.112, 0.023, 0.076, 0.101, 0.033, 0.025, 0.044, 0.093, 0.049, 0.038, 0.044, 0.087, 0.048, 0.099];
    const x = [9.9, 2.8, 2, 7.5, 8.2, 8.9, 2.5, 0.1, 1.6, 6.8, 0.8, 4.3, 8.8, 7.3, 5.9, 4.1, 8.9, 5.6, 6.3, 6, 7.3, 6.8, 2.8, 6.4], st = [0, 0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 6, 7, 7, 8, 8, 9, 9, 9];
    const { at, excess } = limit(y, v, { random: ["~ x | reg", "~ 1 | st"], struct: "SPSPH", method: "ML", data: { x, reg: st.map((i) => `r${i % 2}`), st: st.map((i) => `s${i}`) } }, "ci.ub");
    expect(at).toBeCloseTo(0.186889, 5);
    expect(Math.abs(excess)).toBeLessThan(1e-5);
  }, 600_000);
  it("SPLIN beside HCS: the lower limit of tau2 (it was 0.0198)", () => {
    const y = [-0.761, -0.519, -0.752, -1.413, -0.676, 0.1, 0.769, 0.308, -0.669, -0.211, 0.46, 0.856, -0.152, -1.835, 1.365, 1.249, 1.071, -1.348, -0.356, -0.408, 0.699, 0.339];
    const v = [0.092, 0.043, 0.107, 0.073, 0.11, 0.104, 0.066, 0.059, 0.081, 0.032, 0.113, 0.057, 0.115, 0.031, 0.048, 0.078, 0.101, 0.073, 0.042, 0.088, 0.027, 0.102];
    const x = [2.8, 7.6, 6.6, 4.1, 3.5, 5.8, 8.8, 1.6, 7, 5.9, 9.4, 1.3, 7.6, 4.8, 7.2, 2.3, 4.7, 5.3, 0.3, 4, 2, 7.3], st = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6, 7, 7, 7, 8, 8, 9, 9, 9], lv = [0, 1, 2, 0, 2, 0, 2, 1, 2, 2, 0, 2, 0, 1, 0, 1, 2, 0, 2, 0, 1, 2];
    const { at, excess } = limit(y, v, { random: ["~ x | reg", "~ lv | st"], struct: ["SPLIN", "HCS"], data: { x, reg: st.map((i) => `r${i % 2}`), st: st.map((i) => `s${i}`), lv: lv.map((i) => `L${i}`) } }, "ci.lb");
    expect(at).toBeCloseTo(0.004, 3);
    expect(Math.abs(excess)).toBeLessThan(1e-5);
  }, 600_000);
});

describe("the two ends of a range, and a variance of 0", () => {
  it("SPLIN beside DIAG: the largest range (equal effects), with the variances of the other term started away from 0", () => {
    const y = [2.003, -0.662, 0.861, -1.016, -0.658, 0.072, 0.278, -0.867, -0.208, -0.324, 1.084], v = [0.101, 0.048, 0.099, 0.081, 0.064, 0.083, 0.104, 0.081, 0.115, 0.055, 0.117];
    const x = [7.7, 5, 1, 5.4, 9.8, 9.2, 9.7, 4.8, 2.9, 9.9, 7.3], st = [0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4], lv = [0, 1, 0, 1, 2, 0, 2, 0, 1, 0, 1];
    const o: RmaMvOptions = { random: ["~ x | reg", "~ lv | st"], struct: ["SPLIN", "DIAG"], tau2: 4.902666, data: { x, reg: st.map((i) => `r${i % 2}`), st: st.map((i) => `s${i}`), lv: lv.map((i) => `L${i}`) } };
    const there = ll(rmaMv(y, v, { ...o, rho: 1e9, gamma2: [1.0576389, 0.4536665, 0] }));
    // (it was -12.90817)
    expect(there).toBeCloseTo(-12.879784, 5);
    expect(ll(rmaMv(y, v, o))).toBeGreaterThan(there - 1e-6);
  }, 600_000);
  it("SPLIN beside HCS: a kink at 4.1 with the correlation at its least value (the fit was 0.228 below)", () => {
    const y = [0.092, -0.738, 0.258, -0.469, -0.864, 0.154, 0.911, 0.029, 0.213, 0.154, 1.256, 0.92, 0.425, -0.928, -0.08, -0.044, 0.656, -0.579, -0.555], v = [0.049, 0.045, 0.084, 0.051, 0.064, 0.037, 0.079, 0.109, 0.033, 0.037, 0.106, 0.022, 0.079, 0.085, 0.114, 0.048, 0.053, 0.04, 0.068];
    const x = [3.3, 4.5, 7.7, 7.5, 6.4, 5.8, 7, 4.1, 6.1, 8.2, 6.4, 8.3, 6.7, 4.1, 8.1, 1.2, 7.5, 4.3, 4.6], st = [0, 0, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 7, 8, 8, 8], lv = [0, 2, 0, 1, 0, 1, 2, 0, 1, 2, 0, 1, 0, 2, 0, 2, 0, 1, 2];
    const o: RmaMvOptions = { random: ["~ x | reg", "~ lv | st"], struct: ["SPLIN", "HCS"], data: { x, reg: st.map((i) => `r${i % 2}`), st: st.map((i) => `s${i}`), lv: lv.map((i) => `L${i}`) } };
    const there = ll(rmaMv(y, v, { ...o, tau2: 0.27296, rho: 4.1, gamma2: [0.3985, 0, 0.0788], phi: -0.5 }));
    expect(there).toBeCloseTo(-15.57909, 4);
    expect(ll(rmaMv(y, v, o))).toBeGreaterThan(there - 1e-6);
  }, 600_000);
  it("SPEXP: a profile above the cut at infinity has the upper limit Infinity (not a number near 1e300)", () => {
    const y = [0.704, 0.757, 0.045, -0.361, 0.181, 0.232, -0.483, -0.121, -0.833, -0.642], v = [0.03, 0.054, 0.07, 0.088, 0.058, 0.079, 0.027, 0.027, 0.058, 0.032];
    const x = [7.9, 3.1, 9.6, 9.5, 2.9, 8.4, 5, 0.3, 4.7, 6.2], st = [0, 0, 1, 1, 1, 2, 2, 3, 3, 4];
    const o: RmaMvOptions = { random: ["~ x | reg", "~ 1 | st"], struct: "SPEXP", data: { x, reg: st.map((i) => `r${i % 2}`), st: st.map((i) => `s${i}`) } };
    expect(confintRmaMv(rmaMv(y, v, o), { rho: 1 }).random[0]!["ci.ub"]).toBe(Infinity);
  }, 600_000);
});

describe("the maximum over a range beside another term (F5)", () => {
  const y = [-0.286, 0.284, -0.672, 0.465, 0.438, 0.815, 0.757, 0.492, 0.677, 0.066, -0.089, 0.68, 0.53, -0.389, 0.455, -0.419, 0.849, -0.865, 0.652, -0.042, 0.155, 0.669, 0.064, -0.035];
  const v = [0.034, 0.063, 0.033, 0.025, 0.073, 0.119, 0.083, 0.025, 0.063, 0.05, 0.04, 0.088, 0.114, 0.047, 0.087, 0.035, 0.056, 0.116, 0.11, 0.098, 0.06, 0.063, 0.061, 0.053];
  const x = [3.6, 3, 4.9, 8.8, 6.7, 2.4, 0.7, 0.6, 7.6, 3.2, 5.8, 7.7, 7.9, 9.8, 1.9, 3.6, 1.2, 5.1, 7, 2.4, 9.2, 7.7, 0.1, 5.6];
  const reg = [0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0], g2 = [0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 0, 0, 0];
  const o = { random: ["~ x | reg", "~ 1 | g2"], struct: "SPLIN", data: { x, reg: reg.map((i) => `r${i}`), g2: g2.map((i) => `g${i}`) } } as const;
  it("SPLIN: a kink of the likelihood at the distance 2.7 (the fit stopped at 2.5, 0.012 below)", () => {
    const f = rmaMv(y, v, o);
    expect(ll(f)).toBeGreaterThan(-9.3470876 - 1e-5);
    expect(ll(rmaMv(y, v, { ...o, tau2: 0.17546, rho: 2.70001, sigma2: 0 }))).toBeCloseTo(-9.3470877, 5);
    expect(f.rho[0]).toBeCloseTo(2.7, 4);
  });
  it("and with tau2 fixed (0.018 below)", () => {
    expect(ll(rmaMv(y, v, { ...o, tau2: 0.5655 }))).toBeGreaterThan(ll(rmaMv(y, v, { ...o, tau2: 0.5655, rho: 3.7, sigma2: 0 })) - 1e-6);
  });
});

describe("CS and HCS with a correlation at its least value, rounded (F3)", () => {
  // 7 levels whose sum is nearly 0 in each group: the estimate is -1 / 6
  const e = [0.42, -1.1, 0.3, 1.25, -0.6, 0.15, -0.42], y: number[] = [], lv: string[] = [], st: string[] = [];
  for (let i = 0; i < 6; i++) for (let l = 0; l < 7; l++) { y.push(+(e[(l * (i + 1) + i) % 7]! * (1 + i / 9) + 0.02 * ((l * i) % 3 - 1)).toFixed(3)); lv.push(`L${l}`); st.push(`s${i}`); }
  const v = y.map(() => 0.02);
  it.each(["CS", "HCS"] as const)("%s: the estimate to 4 decimals and to 2 is accepted, a value further away is not", (struct) => {
    const o: RmaMvOptions = { random: "~ lv | st", struct, data: { lv, st } }, f = rmaMv(y, v, o);
    expect(f.rho[0]).toBeCloseTo(-1 / 6, 12);
    const g = rmaMv(y, v, { ...o, rho: -0.1667 });
    expect(g.rho[0]).toBeCloseTo(-1 / 6, 12);
    expect(ll(g)).toBeCloseTo(ll(f), 8);
    expect(g.warnings).toEqual([]);
    expect(rmaMv(y, v, { ...o, rho: -0.17 }).warnings).toEqual(["No correlation matrix has the fixed value(s) of rho. They were multiplied by 0.9804."]);
    expect(() => rmaMv(y, v, { ...o, rho: -0.2 })).toThrow(`No correlation matrix has the fixed value(s) of rho (struct ${struct}).`);
  });
  it("as the second term, and a profile has no value there", () => {
    const o: RmaMvOptions = { random: ["~ 1 | st", "~ lv | st"], struct: "CS", data: { lv, st } };
    expect(rmaMv(y, v, { ...o, rho: -0.1667 }).rho[0]).toBeCloseTo(-1 / 6, 12);
    expect(profileRmaMv(rmaMv(y, v, o), { rho: 1, steps: [-0.1668] }).ll[0]).toBeNaN();
  });
});

describe("fixed correlations with two disjoint pairs free (F2)", () => {
  const y = [0.3, -0.5, 0.8, 0.1, -0.2, 1.1, 0.4, -0.7, 0.2, 0.6, -0.9, 0.5, 0.3, -0.1, 0.7, -0.4, 0.9, -0.3, 0.2, 0.1];
  const v = y.map(() => 0.05), o = { random: "~ lv | st", struct: "UN", method: "ML", tau2: [0.5, 0.5, 0.5, 0.5, 0.5], data: { lv: y.map((_, i) => `L${i % 5}`), st: y.map((_, i) => `s${Math.floor(i / 5)}`) } } as const;
  const rho = [null, 0.525, 0.2404, -0.7396, -0.2603, -0.8004, -0.1964, 0.5384, null, -0.4301];
  it("possible values are not changed, and the fit is not below that at values of the free pairs", () => {
    const f = rmaMv(y, v, { ...o, rho });
    expect(f.warnings).toEqual([]);
    rho.forEach((r, i) => { if (r !== null) expect(f.rho[i]).toBe(r); });
    const g = rmaMv(y, v, { ...o, rho: rho.map((r, i) => r ?? (i === 0 ? 0.23 : -0.4885)) });
    expect(g.rho[0]).toBe(0.23);
    expect(ll(f)).toBeGreaterThan(ll(g));
  });
  it("values rounded to 6 decimals that leave one matrix (they were refused)", () => {
    const tight = [-0.181405, -0.591459, -0.128101, 0.883223, 0.250018, null, -0.611416, 0.214677, null, 0.34692];
    const f = rmaMv(y, v, { ...o, rho: tight });
    expect(f.warnings).toEqual([]);
    tight.forEach((r, i) => { if (r !== null) expect(Math.abs(f.rho[i]! - r)).toBeLessThan(1e-7); });
    expect(ll(f)).toBeCloseTo(ll(rmaMv(y, v, { ...o, rho: tight.map((r, i) => r ?? (i === 5 ? -0.891 : -0.512)) })), 1);
  });
  it("impossible ones are refused", () => {
    expect(() => rmaMv(y, v, { ...o, rho: [null, 0.9, 0.9, 0.9, -0.9, 0.9, 0.9, 0.9, null, 0.9] })).toThrow("No correlation matrix has the fixed value(s) of rho (struct UN).");
  });
  it("innermost: the largest least eigenvalue", () => {
    // a ring of 4 levels with 1, 1, 1, -1: by symmetry (1 + s) I + C x with the ring's matrix, least eigenvalue 1 - sqrt(2)
    const ring = (i: number, j: number): number | undefined => (Math.abs(i - j) === 2 ? undefined : i + j === 3 && i * j === 0 ? -1 : 1);
    expect(innermost(4, ring).least).toBeCloseTo(1 - Math.SQRT2, 7);
    expect(innermost(3, (i, j) => [[1, 0.5, undefined], [0.5, 1, 0.5], [undefined, 0.5, 1]][i]![j])).toMatchObject({ least: expect.closeTo(0.5, 6) });
    expect(completed(4, ring)).toBeUndefined();
    expect(correlationSpace(4, ring)).toBeUndefined();
  });
});

describe("GEN with 3 columns on 16 estimates: a maximum at a singular matrix (F4)", () => {
  it("the fit is not below the likelihood at given components (it was 0.219 below)", () => {
    const y = [-0.249, 0.509, 0.61, 4.37, 2.713, -0.521, 0.406, -1.719, 3.123, 0.105, -0.15, -1.025, -0.013, 0.166, -0.489, 0.173];
    const v = [0.119, 0.042, 0.072, 0.119, 0.063, 0.048, 0.106, 0.092, 0.073, 0.024, 0.118, 0.031, 0.07, 0.065, 0.084, 0.089];
    const data = { a: [-1.16, 1.27, -0.86, -1.9, 0.41, 0.35, 0, 0.23, -0.02, -1.67, -0.16, -1.15, -0.68, -3.18, -2.64, -2.34], b: [-0.11, -0.15, -0.15, 1.07, 0.83, -0.25, -0.06, -1.64, 1.27, -1.36, 0.38, -0.05, 0.86, -0.6, 1.29, -0.12], c: [-0.79, -1.86, -2.23, 1.35, 1.42, 0.21, -0.59, 0.76, 1.38, -0.56, 0.4, 0.66, 0.15, -0.32, -0.06, 0.32], st: [0, 0, 1, 2, 2, 3, 3, 3, 4, 5, 5, 6, 7, 7, 8, 8].map((i) => `s${i}`) };
    const o = { random: "~ 0 + a + b + c | st", struct: "GEN", method: "ML", data } as const;
    const there = ll(rmaMv(y, v, { ...o, tau2: [0.181600888, 0.1019031478, 2.171545305], rho: [0.905551532, -0.9997149182, -0.9154226097] }));
    expect(there).toBeCloseTo(-17.3046638, 5);
    expect(ll(rmaMv(y, v, o))).toBeGreaterThan(there - 1e-6);
  }, 600_000);
});
