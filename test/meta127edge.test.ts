// 1.27.0's edge cases: scales of the counts, estimates, variances and moderators near the ends of the doubles,
// common values, zero and degenerate tables, one or two studies, boundaries of the components, large k (against R's
// values from experiment 6 where R is right, and the invariances where R breaks: experiments/meta127-log.md).
//
// Tolerances: where R fits, its optimisers (nlminb in rma.mv, rma.glmm's) stop 1e-9 to 3e-5 from the optimum (observed),
// and the comparisons allow 3e-8 to 1e-3, about 5 to 30 times that.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { escalc, ranktest, rma, rmaGlmm, rmaMh, rmaMv, rmaPeto, robustRma, vcalc, confintRmaMv } from "../src/entries/tests.js";
import { labbePlotData } from "../src/entries/plot.js";
import { expectWithin } from "./helpers/timing.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/meta127.json", import.meta.url), "utf8")) as Record<string, any>;
const E = fx.edge1, K = fx.mv1.konst, B = fx.mh1.bcgData;
const kd = { district: K.district, school: K.school, year: K.year };
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : Number(v));
const rel = (a: number, b: number, floor = 1e-300): number => (Number.isNaN(a) && Number.isNaN(b) ? 0 : Math.abs(a - b) / Math.max(floor, Math.abs(b)));
const bd = { ai: B.a as number[], bi: B.b as number[], ci: B.c as number[], di: B.d as number[] };
const scaled = (c: number) => ({ ai: bd.ai.map((x) => x * c), bi: bd.bi.map((x) => x * c), ci: bd.ci.map((x) => x * c), di: bd.di.map((x) => x * c) });

describe("rma.mh and rma.peto at the ends", () => {
  it("counts x 1e6 (R), x 2^1000 and x 2^-1000 (the invariances: beta, se / sqrt(c), Q x c)", () => {
    const m = rmaMh({ measure: "OR", ...scaled(1e6) });
    expect(rel(m.beta, E.mhBig.beta)).toBeLessThan(1e-13);
    expect(rel(m.se, E.mhBig.se)).toBeLessThan(1e-13);
    expect(rel(m.QE, E.mhBig.QE)).toBeLessThan(1e-12);
    expect(rel(m.MH, E.mhBig.MH)).toBeLessThan(1e-12);
    expect(rel(m.TA, E.mhBig.TA)).toBeLessThan(1e-8);
    const rd = rmaMh({ measure: "RD", ...scaled(1e6) });
    expect(rel(rd.se, E.mhBigRD.se)).toBeLessThan(1e-13);
    const p = rmaPeto(scaled(1e6));
    expect(rel(p.beta, E.petoBig.beta)).toBeLessThan(1e-12);
    for (const c of [2 ** 1000, 2 ** -1000, 1e300, 1e-300]) {
      for (const meas of ["OR", "RR", "RD"] as const) {
        const a = rmaMh({ measure: meas, ...bd }), b = rmaMh({ measure: meas, ...scaled(c) });
        expect(rel(b.beta, a.beta), `${meas} ${c}`).toBeLessThan(1e-12);
        expect(rel(b.se * Math.sqrt(c), a.se), `${meas} ${c}`).toBeLessThan(1e-12);
        expect(rel(b.QE / c, a.QE), `${meas} ${c}`).toBeLessThan(1e-11);
        // (the CMH variance has N - 1: counts below 1 are outside its range)
        if (meas === "OR") { expect(rel(b.BD / c, a.BD), `${c}`).toBeLessThan(1e-9); if (c > 1) expect(rel(b.MH / c, m.MH / 1e6), `${c}`).toBeLessThan(1e-5); }
      }
      // Peto's V has N - 1: not exactly invariant (and counts below 1 make N - 1 negative); at huge counts the limit
      if (c < 1) continue;
      const b = rmaPeto(scaled(c)), lim = rmaPeto(scaled(1e6));
      expect(rel(b.beta, lim.beta), `peto ${c}`).toBeLessThan(c > 1 ? 1e-5 : 1);
      expect(Number.isFinite(b.beta) && Number.isFinite(b.se) && Number.isFinite(b.QE)).toBe(true);
    }
  });
  it("person-time: rates nearly equal and times at 1e+-300", () => {
    const H = { x1i: [9, 8, 3, 6], t1i: [413, 263, 487, 237], x2i: [19, 19, 13, 9], t2i: [398, 245, 435, 241] };
    const a = rmaMh({ measure: "IRR", ...H }), d = rmaMh({ measure: "IRD", ...H });
    for (const c of [1e300, 1e-300]) {
      const b = rmaMh({ measure: "IRR", ...H, t1i: H.t1i.map((t) => t * c), t2i: H.t2i.map((t) => t * c) });
      expect(rel(b.beta, a.beta)).toBeLessThan(1e-13);
      expect(rel(b.se, a.se)).toBeLessThan(1e-13);
      const e = rmaMh({ measure: "IRD", ...H, t1i: H.t1i.map((t) => t * c), t2i: H.t2i.map((t) => t * c) });
      expect(rel(e.beta * c, d.beta)).toBeLessThan(1e-13);
      expect(rel(e.se * c, d.se)).toBeLessThan(1e-13);
    }
    // escalc: x2 t1 - x1 t2 cancels for nearly equal rates (exact in double-double)
    const n = escalc("IRR", { x1i: [1e15 + 1], t1i: [1e15], x2i: [1e15], t2i: [1e15] });
    expect(rel(n.yi[0]!, 1e-15)).toBeLessThan(1e-6);
    const r = escalc("IRD", { x1i: [3e8 + 1], t1i: [1e8], x2i: [3e8], t2i: [1e8] });
    expect(rel(r.yi[0]!, 1e-8)).toBeLessThan(1e-7);
  });
  it("one table, double zeros, no information, Peto without events (R)", () => {
    const one = rmaMh({ measure: "OR", ai: [4], bi: [119], ci: [11], di: [128] });
    expect(rel(one.beta, E.mhOne.beta)).toBeLessThan(1e-14);
    expect(one.QE).toBe(0);
    expect(rel(one.MH, E.mhOne.MH)).toBeLessThan(1e-13);
    expect(Math.abs(one.TA)).toBeLessThan(1e-12);
    const z = rmaMh({ measure: "OR", ai: [0, 0], bi: [10, 12], ci: [0, 0], di: [9, 11] });
    expect(z.beta).toBeNaN();
    expect(z["k.yi"]).toBe(0);
    const s = rmaMh({ measure: "OR", ai: [3, 2], bi: [17, 10], ci: [0, 0], di: [15, 9] });
    expect(s.beta).toBeNaN();
    expect(rel(s.MH, E.mhNoS.MH)).toBeLessThan(1e-13);
    const ea = rmaMh({ measure: "OR", ai: [0, 3, 2], bi: [0, 17, 10], ci: [2, 5, 4], di: [18, 15, 9] });
    expect(rel(ea.beta, E.mhZeroArm.beta)).toBeLessThan(1e-13);
    expect(rel(ea.TA, E.mhZeroArm.TA)).toBeLessThan(1e-9);
    const iz = rmaMh({ measure: "IRR", x1i: [0, 3, 4], t1i: [100, 120, 90], x2i: [0, 5, 2], t2i: [110, 100, 95] });
    expect(rel(iz.beta, E.mhIRRzero.beta)).toBeLessThan(1e-13);
    expect(rel(iz.MH, E.mhIRRzero.MH)).toBeLessThan(1e-12);
    expect(() => rmaPeto({ ai: [0, 0], bi: [10, 12], ci: [0, 0], di: [9, 11] })).toThrow("One of the two outcomes never occurred in any of the tables");
    expect(() => rmaMh({ measure: "OR", ai: [1, -1], bi: [2, 2], ci: [3, 3], di: [4, 4] })).toThrow(RangeError);
    expect(() => rmaMh({ measure: "OR", ai: [1, 2], bi: [2], ci: [3, 3], di: [4, 4] })).toThrow(RangeError);
  });
  it("labbe with zero cells (the fit's correction)", () => {
    const f = rmaMh({ measure: "OR", ai: [0, 3, 5], bi: [20, 17, 15], ci: [2, 5, 0], di: [18, 15, 20] });
    const l = labbePlotData(f);
    expect(l.layers.studies).toHaveLength(3);
    expect(l.layers.studies.every((s) => Number.isFinite(s.x) && Number.isFinite(s.y))).toBe(true);
  });
});

describe("rma.mv at the ends", () => {
  const base = rmaMv(K.yi, K.vi, { random: "~ 1 | district/school", data: kd });
  it("estimates x 1e-150 and variances x 1e-300: the invariance (R breaks: sigma2 0); x 1e150 (R)", () => {
    for (const c of [1e-150, 1e150, 2 ** -500]) {
      const f = rmaMv(K.yi.map((y: number) => y * c), K.vi.map((v: number) => v * c * c), { random: "~ 1 | district/school", data: kd });
      expect(rel(f.beta[0]!, base.beta[0]! * c)).toBeLessThan(1e-7);
      expect(rel(f.se[0]!, base.se[0]! * c)).toBeLessThan(1e-7);
      f.sigma2.forEach((s, i) => expect(rel(s, base.sigma2[i]! * c * c)).toBeLessThan(1e-7));
      expect(rel(f.QE, base.QE)).toBeLessThan(1e-12);
      expect(rel(f["fit.stats"].REML.ll, base["fit.stats"].REML.ll - (K.yi.length - 1) * Math.log(c))).toBeLessThan(1e-10);
    }
    const h = rmaMv(K.yi.map((y: number) => y * 1e150), K.vi.map((v: number) => v * 1e300), { random: "~ 1 | district/school", data: kd });
    expect(rel(h.sigma2[0]!, E.mvHuge.sigma2[0])).toBeLessThan(1e-5);
    expect(E.mvTiny.sigma2[0]).toBe(0); // R's
  });
  it("a common value 1e8 (R), moderators at 1e+-200 and with 1e15 added", () => {
    // the same fit as without the common value (R's loses digits: its sigma2 to 1e-7, Q to 3e-9)
    const f = rmaMv(K.yi.map((y: number) => y + 1e8), K.vi, { random: "~ 1 | district/school", data: kd });
    expect(Math.abs(f.beta[0]! - 1e8 - base.beta[0]!)).toBeLessThan(3e-8);
    expect(rel(f.se[0]!, base.se[0]!)).toBeLessThan(1e-7);
    f.sigma2.forEach((s, i) => expect(rel(s, base.sigma2[i]!)).toBeLessThan(1e-7));
    // (the data themselves are rounded to 1.5e-8 at 1e8)
    expect(rel(f.QE, base.QE)).toBeLessThan(1e-7);
    expect(rel(f.beta[0]!, E.mvCommon.beta)).toBeLessThan(1e-15);
    const m0 = rmaMv(K.yi, K.vi, { mods: K.year, random: "~ 1 | district/school", data: kd });
    for (const [tf, back] of [[(x: number) => x * 1e-200, 1e200], [(x: number) => x * 1e200, 1e-200], [(x: number) => x + 1e15, 1]] as const) {
      const m = rmaMv(K.yi, K.vi, { mods: K.year.map(tf), random: "~ 1 | district/school", data: kd });
      expect(rel(m.beta[1]! / back, m0.beta[1]!)).toBeLessThan(1e-6);
      expect(rel(m.se[1]! / back, m0.se[1]!)).toBeLessThan(1e-6);
      expect(rel(m.QM, m0.QM)).toBeLessThan(1e-6);
      m.sigma2.forEach((s, i) => expect(rel(s, m0.sigma2[i]!)).toBeLessThan(1e-6));
    }
  });
  it("variances 0, a single-level factor, k = 2, fixed boundary correlations (R)", () => {
    const vz = K.vi.slice(); vz[0] = vz[1] = vz[2] = 0;
    const z = rmaMv(K.yi, vz, { random: "~ 1 | district/school", data: kd });
    expect(z.warnings).toContain("There are outcomes with non-positive sampling variances.");
    expect(z.QE).toBeNaN();
    expect(z["fit.stats"].REML.ll).toBeGreaterThanOrEqual(num(E.mvV0.ll) - 1e-9);
    const one = rmaMv(K.yi, K.vi, { random: ["~ 1 | one", "~ 1 | school"], data: { ...kd, one: K.yi.map(() => 1) } });
    expect(one.sigma2[0]).toBe(0);
    expect(one.fixed.sigma2[0]).toBe(true);
    expect(one.warnings).toContain("Single-level factor(s) found in 'random' argument. Corresponding 'sigma2' value(s) fixed to 0.");
    expect(rel(one.sigma2[1]!, E.mvSingle.sigma2[1])).toBeLessThan(1e-5);
    const two = rmaMv([0.1, 0.5], [0.01, 0.02], { random: "~ 1 | id", data: { id: [1, 2] } });
    expect(rel(two.sigma2[0]!, E.mvTwo.sigma2)).toBeLessThan(1e-7);
    const Bk = fx.mv1.berkey, bdd = { outcome: Bk.outcome, trial: Bk.trial };
    const r1 = rmaMv(Bk.yi, Bk.V, { mods: "~ outcome - 1", random: "~ outcome | trial", struct: "CS", rho: 1, data: bdd });
    expect(rel(r1.tau2[0]!, E.mvRho1.tau2)).toBeLessThan(1e-5);
    expect(r1["fit.stats"].REML.ll).toBeGreaterThanOrEqual(num(E.mvRho1.ll) - 1e-9);
    const rm = rmaMv(Bk.yi, Bk.V, { mods: "~ outcome - 1", random: "~ outcome | trial", struct: "UN", rho: -0.99, data: bdd });
    expect(rm["fit.stats"].REML.ll).toBeGreaterThanOrEqual(num(E.mvRhoM.ll) - 1e-9);
    expect(rm.tau2[1]!).toBeLessThan(1e-12); // at the boundary 0 (R: 5.6e-22)
    // confint of a component at its boundary 0
    const ci = confintRmaMv(rm, { tau2: 2 });
    expect(ci.random[0]!["ci.lb"]).toBe(0);
  });
  it("missing values: the rows dropped with R's warning", () => {
    const y = K.yi.slice(); y[3] = NaN;
    const f = rmaMv(y, K.vi, { random: "~ 1 | district/school", data: kd });
    expect(f.k).toBe(K.yi.length - 1);
    expect(f.warnings).toContain("1 row with NAs omitted from model fitting.");
    expect(() => rmaMh({ measure: "OR", ai: [1, NaN], bi: [2, 3], ci: [3, 4], di: [5, 6] })).toThrow("missing");
  });
  it("deep nesting and a large k in reasonable time", () => {
    const n = 400, d = { a: [] as number[], b: [] as number[], c: [] as number[] }, y: number[] = [], v: number[] = [];
    let s = 1;
    const rnd = (): number => { s = (s * 69069 + 1) % 4294967296; return s / 4294967296; };
    for (let i = 0; i < n; i++) { d.a.push(Math.floor(i / 40)); d.b.push(Math.floor(i / 8)); d.c.push(Math.floor(i / 2)); y.push(rnd() - 0.5 + (Math.floor(i / 40) % 3) * 0.2); v.push(0.01 + 0.05 * rnd()); }
    // (about 0.4 s; the limit is a guard against an optimiser that does not stop, test/helpers/timing.ts)
    const f = expectWithin(10000, () => rmaMv(y, v, { random: "~ 1 | a/b/c", data: d }), "rmaMv");
    expect(f.sigma2).toHaveLength(3);
    expect(f.sigma2.every((x) => x >= 0)).toBe(true);
    expect(Number.isFinite(f["fit.stats"].REML.ll)).toBe(true);
  }, 120000);
  it("robust and vcalc at the ends", () => {
    const fm = rmaMv(K.yi, K.vi, { mods: K.year, random: "~ 1 | district/school", data: kd });
    const r0 = robustRma(fm, K.district);
    const c = 1e-150;
    const f2 = rmaMv(K.yi.map((x: number) => x * c), K.vi.map((x: number) => x * c * c), { mods: K.year, random: "~ 1 | district/school", data: kd });
    const r2 = robustRma(f2, K.district);
    expect(rel(r2.se[1]!, r0.se[1]! * c)).toBeLessThan(1e-7);
    expect(rel(r2.QM, r0.QM)).toBeLessThan(1e-7);
    const V = vcalc([1e-300, 4e-300, 1e300], { cluster: [1, 1, 2], obs: [1, 2, 1], rho: 0.5 }).V;
    expect(rel(V[0]![1]!, 0.5 * 2e-300)).toBeLessThan(1e-14);
    expect(V[2]![2]).toBe(1e300);
    expect(() => vcalc([0.1, 0.2], { cluster: [1, 1], obs: [1, 2] })).toThrow("Must specify 'rho'");
  });
});

describe("rma's formula moderators (Choice 11)", () => {
  it("the formula decides the intercept, as metafor", () => {
    const C = fx.misc1.bcg, data = { ablat: C.ablat };
    const f = rma(C.yi, C.vi, { mods: "~ ablat - 1", data });
    expect(f.p).toBe(1);
    expect(f.beta.rowNames).toBe("ablat");
    expect(rma(C.yi, C.vi, { mods: "~ ablat", data }).p).toBe(2);
  });
});

describe("rma.glmm, ranktest at the ends", () => {
  it("counts x 100, k = 2, PLO with zeros (R)", () => {
    const big = rmaGlmm({ measure: "OR", ai: B.a.map((x: number) => x * 100), bi: B.b.map((x: number) => x * 100), ci: B.c.map((x: number) => x * 100), di: B.d.map((x: number) => x * 100) });
    // (rma.glmm's optimiser stops early: 3e-5, 0 and 1.5e-6 observed in the three fits)
    expect(rel(big.beta[0]!, E.glmmBig.beta)).toBeLessThan(1e-4);
    expect(rel(big["QE.LRT"], E.glmmBig.QL)).toBeLessThan(1e-11);
    const two = rmaGlmm({ measure: "OR", ai: [4, 6], bi: [119, 300], ci: [11, 29], di: [128, 274] });
    expect(rel(two.beta[0]!, E.glmmTwo.beta)).toBeLessThan(1e-5);
    expect(two.tau2).toBeLessThan(1e-6);
    const plo = rmaGlmm({ measure: "PLO", xi: [0, 3, 5, 0], ni: [20, 30, 25, 18] });
    expect(rel(plo.beta[0]!, E.glmmPLO0.beta)).toBeLessThan(2e-5);
    expect(() => rmaGlmm({ measure: "OR", ai: [0, 0, 0], bi: [20, 30, 25], ci: [2, 5, 3], di: [18, 25, 22], model: "CM.EL" })).toThrow("Cannot fit");
  });
  it("CM.EL with large tables (the noncentral hypergeometric sums) and EE at the scale of the counts", () => {
    const f = rmaGlmm({ measure: "OR", ai: [400, 600, 300], bi: [11900, 30000, 22800], ci: [1100, 2900, 1100], di: [12800, 27400, 20900], model: "CM.EL", method: "EE" });
    const u = rmaGlmm({ measure: "OR", ai: [400, 600, 300], bi: [11900, 30000, 22800], ci: [1100, 2900, 1100], di: [12800, 27400, 20900], method: "EE" });
    expect(Math.abs(f.beta[0]! - u.beta[0]!)).toBeLessThan(1e-3); // conditional and unconditional nearly agree for large tables
    expect(Number.isFinite(f["fit.stats"].ll)).toBe(true);
  });
  it("moderators at 1e+-200 and with 1e8 added (the fits standardise them)", () => {
    const G = fx.glmm1.bcg, gd = { ai: G.ai, bi: G.bi, ci: G.ci, di: G.di };
    for (const model of ["UM.FS", "UM.RS", "CM.AL", "CM.EL"] as const) {
      const h = rmaGlmm({ measure: "OR", ...gd, mods: G.ablat, model });
      for (const [tf, back] of [[(x: number) => x * 1e-200, 1e-200], [(x: number) => x * 1e200, 1e200], [(x: number) => x + 1e8, 1]] as const) {
        const g = rmaGlmm({ measure: "OR", ...gd, mods: G.ablat.map(tf), model });
        expect(rel(g.beta[1]! * back, h.beta[1]!), model).toBeLessThan(model === "CM.EL" ? 1e-5 : 1e-9);
        expect(rel(g.se[1]! * back, h.se[1]!), model).toBeLessThan(model === "CM.EL" ? 1e-4 : 1e-9);
        expect(rel(g.QM, h.QM), model).toBeLessThan(model === "CM.EL" ? 1e-4 : 1e-9);
      }
    }
  }, 60000);
  it("ranktest: estimates and variances at 1e+-300", () => {
    const C = fx.misc1.bcg, r0 = ranktest(C.yi, { vi: C.vi });
    for (const c of [1e-150, 1e150]) {
      const r = ranktest(C.yi.map((y: number) => y * c), { vi: C.vi.map((v: number) => v * c * c) });
      expect(r.tau).toBe(r0.tau);
      expect(rel(r.pval, r0.pval)).toBeLessThan(1e-14);
    }
    const rr = rma(C.yi, C.vi);
    expect(ranktest(rr).tau).toBe(r0.tau);
  });
});
