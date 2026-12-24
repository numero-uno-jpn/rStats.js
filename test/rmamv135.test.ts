// 1.35.0 against R's metafor 5.2.1 (R 4.6.2): rma.mv's known correlation matrices R (Rscale), the structures CAR,
// SPEXP, SPGAU, SPLIN, SPRAT, SPSPH (with the distances euclidean, maximum, manhattan or a matrix) and GEN, sparse,
// and profile, confint and predict of these fits (test/fixtures/rmamv135.json from oracle/rmamv135.R; the behaviour
// in experiments/feat135-rmamv-log.md and the 1.35.0 rma.mv section of oracle/meta127-behaviour.md).
//
// Tolerances: at fixed components the objective is a closed form (the log-likelihoods, coefficients and standard
// errors to 1e-12); R's nlminb stops near the optimum (1e-8 to 1e-4 in the components, observed), so the fits are
// compared by the log-likelihood (ours at least R's, and within 1e-8) and the estimates to 1e-4 or so; where the
// likelihood is flat in a spatial range (all correlations 0 below the smallest distance) the range is not compared.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { confintRmaMv, predictRmaMv, profileRmaMv, rmaMv, robustRma } from "../src/entries/tests.js";
import type { RmaMvOptions, RmaMvResult } from "../src/meta/rmaMv.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/rmamv135.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const arr = (v: unknown): number[] => ([] as unknown[]).concat(v as unknown[]).flat(3).map(num);
/** max |a - b| / max(floor, |b|), NaN pairs equal */
function rel(a: number | readonly number[], b: unknown, floor = 1e-300): number {
  const x = ([] as number[]).concat(a as number[]), y = arr(b);
  expect(x.length).toBe(y.length);
  return Math.max(0, ...x.map((v, i) => (Number.isNaN(v) && Number.isNaN(y[i]!) ? 0 : Math.abs(v - y[i]!) / Math.max(floor, Math.abs(y[i]!)))));
}
const rows = (d: Record<string, unknown>[]): Record<string, any> => Object.fromEntries(Object.keys(d[0]!).map((k) => [k, d.map((r) => r[k])]));
const llOf = (f: RmaMvResult): number => f["fit.stats"][f.method].ll;

/** the objective at fixed components: R's values to all digits */
function exact(f: RmaMvResult, r: any, name: string): void {
  expect(r.value?.error, name).toBeUndefined();
  const v = r.value;
  const s = f["fit.stats"].REML, t = f["fit.stats"].ML;
  expect(rel([s.ll, s.dev, s.AIC, s.BIC, s.AICc], v.fitstatsR, 1), `${name} REML`).toBeLessThan(1e-12);
  if (f.method === "ML") expect(rel([t.ll, t.dev, t.AIC, t.BIC, t.AICc], v.fitstats, 1), `${name} ML`).toBeLessThan(1e-12);
  expect(rel(f.beta, v.beta, 1), `${name} beta`).toBeLessThan(1e-12);
  expect(rel(f.se, v.se, 1e-300), `${name} se`).toBeLessThan(1e-12);
  expect(rel(f.QE, v.QE, 1), `${name} QE`).toBeLessThan(1e-12);
  if (v.QM !== null) expect(rel(f.QM, v.QM, 1), `${name} QM`).toBeLessThan(1e-11);
}
/** an estimated fit: the log-likelihood at least R's and close to it, the estimates near R's */
function fitted(f: RmaMvResult, r: any, name: string, opts: { tol?: number; skipRho?: boolean } = {}): void {
  expect(r.value?.error, name).toBeUndefined();
  const v = r.value ?? r, tol = opts.tol ?? 1e-4;
  const ll = llOf(f), rll = arr(f.method === "REML" ? v.fitstatsR : v.fitstats)[0]!;
  expect(ll, name).toBeGreaterThanOrEqual(rll - 1e-12 * Math.abs(rll));
  expect(ll - rll, name).toBeLessThan(1e-8 * Math.max(1, Math.abs(rll)));
  expect(rel(f.beta, v.beta, 1e-2), `${name} beta`).toBeLessThan(tol);
  expect(rel(f.se, v.se, 1e-3), `${name} se`).toBeLessThan(tol * 10);
  for (const g of ["sigma2", "tau2", "rho"] as const) {
    if (f[g].length === 0 || (g === "rho" && opts.skipRho)) continue;
    const rv = arr(v[g]);
    // components at 0 (R: 1e-11): absolute against the largest component
    const scale = Math.max(...rv.map(Math.abs), 1e-300);
    expect(Math.max(...f[g].map((x, i) => Math.abs(x - rv[i]!) / Math.max(1e-3 * scale, Math.abs(rv[i]!)))), `${name} ${g}`).toBeLessThan(tol * 10);
  }
}

describe("known correlation matrices R (experiment 1)", () => {
  const O = fx.R1;
  const d = rows(O.data);
  const C = { names: O.Cnames as string[], values: O.C as number[][] };
  const base: RmaMvOptions = { random: "~ 1 | species", R: { species: C }, data: d };
  it("Rscale none, cor, cor0, cov0: the objective at fixed sigma2 (REML and ML) and the fits", () => {
    for (const sc of ["cor", "none", "cor0", "cov0"] as const) {
      exact(rmaMv(d.yi, d.vi, { ...base, Rscale: sc, sigma2: 0.05 }), O[`R_${sc}_fixed`], `${sc} fixed`);
      exact(rmaMv(d.yi, d.vi, { ...base, Rscale: sc, sigma2: 0.05, method: "ML" }), O[`R_${sc}_fixedML`], `${sc} fixed ML`);
      fitted(rmaMv(d.yi, d.vi, { ...base, Rscale: sc }), O[`R_${sc}`], sc);
    }
    // R's other spellings: 0 to 3, TRUE and FALSE
    for (const [sc, key] of [[0, "0"], [1, "1"], [2, "2"], [3, "3"], [true, "TRUE"], [false, "FALSE"]] as const)
      expect(rel(rmaMv(d.yi, d.vi, { ...base, Rscale: sc, sigma2: 0.05 })["fit.stats"].REML.ll, O[`Rsc_${key}`].value, 1)).toBeLessThan(1e-12);
    expect(() => rmaMv(d.yi, d.vi, { ...base, Rscale: "foo" as never })).toThrow(O.Rsc_bad.value.error);
    expect(() => rmaMv(d.yi, d.vi, { ...base, Rscale: 4 as never })).toThrow(O.Rsc_bad4.value.error);
  });
  it("the levels matched by the names: another order, extra levels (R's warning), numeric levels, missing levels", () => {
    const perm = [5, 2, 8, 1, 7, 3, 6, 4].map((i) => i - 1);
    const Cp = { names: perm.map((i) => C.names[i]!), values: perm.map((i) => perm.map((j) => C.values[i]![j]!)) };
    exact(rmaMv(d.yi, d.vi, { ...base, R: { species: Cp }, sigma2: 0.05 }), O.R_perm, "perm");
    // an extra level (spX) with covariances 0.1 and variance 2
    const Ce = { names: [...C.names, "spX"], values: [...C.values.map((r) => [...r, 0.1]), [...C.names.map(() => 0.1), 2]] };
    const e = rmaMv(d.yi, d.vi, { ...base, R: { species: Ce }, sigma2: 0.05 });
    exact(e, O.R_extraFixed, "extra");
    expect(e.warnings).toEqual([O.R_extraFixed.warnings].flat());
    exact(rmaMv(d.yi, d.vi, { ...base, R: { species: Ce }, Rscale: "cor0", sigma2: 0.05 }), O.R_extraFixedCor0, "extra cor0");
    fitted(rmaMv(d.yi, d.vi, { ...base, R: { species: Ce } }), O.R_extra, "extra fit");
    const dn = { ...d, sp: d.species.map((s: string) => Number(s.slice(2))) };
    const Cn = { names: C.names.map((s) => Number(s.slice(2))), values: C.values };
    expect(rel(rmaMv(d.yi, d.vi, { random: "~ 1 | sp", R: { sp: Cn }, data: dn, sigma2: 0.05 })["fit.stats"].REML.ll, O.R_numericLevels.value, 1)).toBeLessThan(1e-12);
    const Cm = { names: C.names.filter((_, i) => i !== 2), values: C.values.filter((_, i) => i !== 2).map((r) => r.filter((_, j) => j !== 2)) };
    expect(() => rmaMv(d.yi, d.vi, { ...base, R: { species: Cm } })).toThrow(O.R_missing.value.error);
  });
  it("R's errors and warnings: a name not in random, not symmetric, not a named list; M not positive definite", () => {
    const w = rmaMv(d.yi, d.vi, { ...base, R: { foo: C }, sigma2: 0.05 });
    expect(rel(w["fit.stats"].REML.ll, O.R_wrongName.value, 1)).toBeLessThan(1e-12);
    expect(w.warnings).toEqual([O.R_wrongName.warnings].flat());
    const ns = C.values.map((r) => r.slice()); ns[0]![1]! += 0.5;
    expect(() => rmaMv(d.yi, d.vi, { ...base, R: { species: { names: C.names, values: ns } }, Rscale: "none", sigma2: 0.05 })).toThrow("Elements of 'R' must be symmetric matrices.");
    expect(() => rmaMv(d.yi, d.vi, { ...base, R: C as never })).toThrow("Argument 'R' must be a *named* list.");
    // a correlation of -3 (Rscale none): the marginal covariance is not positive definite (R: an error too)
    const neg = C.values.map((r) => r.slice()); neg[0]![1] = neg[1]![0] = -3 * Math.sqrt(C.values[0]![0]! * C.values[1]![1]!);
    expect(O.R_notpsdFixed.value.error).toMatch(/not positive definite/);
    expect(() => rmaMv(d.yi, d.vi, { ...base, R: { species: { names: C.names, values: neg } }, Rscale: "none", sigma2: 0.01 })).toThrow(/not positive definite/);
    // a singular R (two equal rows and columns) is fitted
    const s = C.values.map((r) => r.slice()); for (let i = 0; i < 8; i++) s[i]![1] = s[i]![0]!; s[1] = s[0]!.slice();
    fitted(rmaMv(d.yi, d.vi, { ...base, R: { species: { names: C.names, values: s } }, Rscale: "none" }), O.R_singular, "singular");
  });
  it("with other terms: the phylogenetic model, moderators, two R matrices, a nested term, NA rows", () => {
    const three: RmaMvOptions = { random: ["~ 1 | species", "~ 1 | species2", "~ 1 | id"], R: { species2: C }, data: d };
    exact(rmaMv(d.yi, d.vi, { ...three, sigma2: [0.02, 0.05, 0.01] }), O.R_twoFixed, "two fixed");
    fitted(rmaMv(d.yi, d.vi, three), O.R_two, "two");
    fitted(rmaMv(d.yi, d.vi, { ...three, method: "ML" }), O.R_twoML, "two ML");
    exact(rmaMv(d.yi, d.vi, { mods: "~ x", random: ["~ 1 | species2", "~ 1 | id"], R: { species2: C }, data: d, sigma2: [0.05, 0.01] }), O.R_modsFixed, "mods fixed");
    fitted(rmaMv(d.yi, d.vi, { mods: "~ x", random: ["~ 1 | species2", "~ 1 | id"], R: { species2: C }, data: d }), O.R_mods, "mods");
    const perm = [5, 2, 8, 1, 7, 3, 6, 4].map((i) => i - 1);
    const Cp = { names: perm.map((i) => C.names[i]!), values: perm.map((i) => perm.map((j) => C.values[i]![j]!)) };
    exact(rmaMv(d.yi, d.vi, { random: ["~ 1 | species", "~ 1 | species2"], R: { species: C, species2: Cp }, Rscale: "cor0", data: d, sigma2: [0.02, 0.05] }), O.R_both, "both");
    exact(rmaMv(d.yi, d.vi, { random: "~ 1 | species/id", R: { species: C }, data: d, sigma2: [0.05, 0.01] }), O.R_nestedOuter, "nested outer");
    // R for the inner variable of a nested formula: not a term's name, R's warning, ignored
    const ni = rmaMv(d.yi, d.vi, { random: "~ 1 | species/id", R: { id: { names: d.id, values: d.id.map((_: number, i: number) => d.id.map((__: number, j: number) => (i === j ? 1 : 0))) } }, data: d, sigma2: [0.05, 0.01] });
    exact(ni, O.R_nestedInner, "nested inner");
    expect(ni.warnings).toEqual([O.R_nestedInner.warnings].flat());
    const yna = d.yi.slice(); yna[3] = NaN;
    const fna = rmaMv(yna, d.vi, { ...base, sigma2: 0.05 });
    exact(fna, O.R_na, "NA");
    expect(fna.k).toBe(23);
  });
  it("profile, confint, predict, robust of an R fit", () => {
    const f = rmaMv(d.yi, d.vi, { random: ["~ 1 | species2", "~ 1 | id"], R: { species2: C }, data: d });
    fitted(f, { value: O.R_fitTwo }, "fitTwo");
    // the profile at R's values of sigma2_1 (R's refits stop near their optimum)
    const xs = arr(O.R_profileX.value);
    const p = profileRmaMv(f, { sigma2: 1, steps: xs });
    expect(rel(p.ll, O.R_profile.value, 1)).toBeLessThan(1e-8);
    // confint: sigma2_1 at the bound 0 (R 5e-12), its upper limit to R's root search (1e-4)
    const ci = confintRmaMv(f, { sigma2: 1 }).random[0]!;
    const rc = arr(O.R_confint.value);
    expect(ci["ci.lb"]).toBe(0);
    expect(rel(ci["ci.ub"], rc[2], 1)).toBeLessThan(1e-4);
    const pr = predictRmaMv(f), rp = O.R_predict.value[0];
    for (const k of ["pred", "se", "ci.lb", "ci.ub", "pi.lb", "pi.ub"] as const) expect(rel(pr[k][0]!, rp[k], 1), k).toBeLessThan(1e-7);
    const rb = robustRma(f, d.species);
    expect(rel(rb.se, O.R_robust.value.se, 1)).toBeLessThan(1e-7);
  });
});

describe("CAR, the spatial structures and GEN (experiment 2)", () => {
  const O = fx.S1;
  const il = O.ishak;
  it("CAR: the objective at fixed tau2 and rho, the fit (rho at its bound 1), R's errors", () => {
    const car: RmaMvOptions = { mods: "~ factor(time) - 1", random: "~ months | study", struct: "CAR", data: il };
    const f = rmaMv(il.yi, il.vi, { ...car, tau2: 30, rho: 0.9 });
    exact(f, O.carFixed, "car fixed");
    expect(f["g.nlevels"]).toEqual(arr(O.carFixed.value["g.nlevels"]));
    expect(f["g.names"]).toEqual(O.carFixed.value["g.names"]);
    exact(rmaMv(il.yi, il.vi, { ...car, tau2: 30, rho: 0.9, method: "ML" }), O.carFixedML, "car fixed ML");
    for (const r of [0, 1]) exact(rmaMv(il.yi, il.vi, { ...car, tau2: 30, rho: r }), O[`carRho${r}`], `car rho ${r}`);
    fitted(rmaMv(il.yi, il.vi, car), O.carDefault, "car", { tol: 1e-4 });
    fitted(rmaMv(il.yi, il.vi, { ...car, random: "~ time | study" }), O.carTime, "car time", { tol: 1e-4 });
    exact(rmaMv(il.yi, il.vi, { ...car, random: "~ mf | study", data: { ...il, mf: il.months.map((m: number) => m / 12) }, tau2: 30, rho: 0.9 }), O.carFrac, "car fractional times");
    expect(() => rmaMv(il.yi, il.vi, { ...car, tau2: 30, rho: -0.5 })).toThrow(O.carRhoNeg.value.error.replace(/^.*: /, ""));
    expect(() => rmaMv(il.yi, il.vi, { ...car, random: "~ mc | study", data: { ...il, mc: il.months.map(String) }, tau2: 30, rho: 0.9 })).toThrow("Inner variable in '~ inner | outer' term must be numeric for 'struct=\"CAR\"'.");
    const pr = predictRmaMv(rmaMv(il.yi, il.vi, { random: "~ months | study", struct: "CAR", data: il, tau2: 30, rho: 0.9 })), rp = O.carPredict.value[0];
    for (const k of ["pred", "se", "ci.lb", "ci.ub", "pi.lb", "pi.ub"] as const) expect(rel(pr[k][0]!, rp[k], 1), k).toBeLessThan(1e-12);
  });
  it("the spatial structures: the objective at fixed tau2 and rho (one outer level and three), the fits, the distances", () => {
    const sd = rows(O.spData);
    for (const st of ["SPEXP", "SPGAU", "SPLIN", "SPRAT", "SPSPH"] as const) {
      const f = rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: st, data: sd, tau2: 0.1, rho: 3 });
      exact(f, O[`${st}Fixed`], `${st} fixed`);
      expect(f["g.nlevels"]).toEqual(arr(O[`${st}Fixed`].value["g.nlevels"]));
      expect(f["g.names"]).toEqual(O[`${st}Fixed`].value["g.names"]);
      exact(rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: st, data: sd, tau2: 0.1, rho: 3, method: "ML" }), O[`${st}FixedML`], `${st} fixed ML`);
      exact(rmaMv(sd.yi, sd.vi, { random: "~ x + y | region", struct: st, data: sd, tau2: 0.1, rho: 3 }), O[`${st}Region`], `${st} region`);
      // SPGAU, SPLIN, SPSPH: the maximum is at a range below the smallest distance, where the likelihood is flat in it
      fitted(rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: st, data: sd }), O[`${st}FitDefault`], `${st} fit`, { skipRho: st === "SPGAU" || st === "SPLIN" || st === "SPSPH" });
    }
    for (const dm of ["euclidean", "maximum", "manhattan"] as const) exact(rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: "SPEXP", data: sd, tau2: 0.1, rho: 3, dist: dm }), O[`dist_${dm}`], dm);
    exact(rmaMv(sd.yi, sd.vi, { random: "~ x | const", struct: "SPEXP", data: sd, tau2: 0.1, rho: 3 }), O.sp1, "one coordinate");
    // two estimates at one place (29 locations)
    const dup = { ...sd, x: sd.x.map((v: number, i: number) => (i === 1 ? sd.x[0] : v)), y: sd.y.map((v: number, i: number) => (i === 1 ? sd.y[0] : v)) };
    const fd = rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: "SPEXP", data: dup, tau2: 0.1, rho: 3 });
    exact(fd, O.spDup, "duplicate");
    expect(fd["g.nlevels"]).toEqual([29, 1]);
    expect(() => rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: "SPEXP", data: sd, dist: "foo" as never })).toThrow("Argument 'dist' must be one of");
    expect(() => rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: "SPEXP", data: sd, dist: "gcd" as never })).not.toThrow(); // (1.48.0: great-circle distances are offered; test/w148b6.test.ts)
  });
  it("a distance matrix (dat.maire2019): the objective, the fit from R's start and ours (R's default stops at a lower local maximum)", () => {
    const m = O.maire, md = { ...m, const: m.s1.map(() => 1) };
    const D = { names: m.dnames, values: m.dmat };
    const opts: RmaMvOptions = { random: "~ site_station | const", struct: "SPGAU", data: md, dist: D };
    exact(rmaMv(m.s1, m.vars1, { ...opts, tau2: 0.5, rho: 20 }), O.maireFixed, "maire fixed");
    fitted(rmaMv(m.s1, m.vars1, { ...opts, control: { rhoInit: [10] } }), O.maireFit, "maire rho.init 10");
    const f = rmaMv(m.s1, m.vars1, opts);
    fitted(f, O.maireFit, "maire");
    expect(llOf(f)).toBeGreaterThan(arr(O.maireFitDefault.value.fitstatsR)[0]! + 4);
    const pr = predictRmaMv(rmaMv(m.s1, m.vars1, { ...opts, tau2: 0.5, rho: 20 })), rp = O.mairePredict.value[0];
    for (const k of ["pred", "se", "ci.lb", "ci.ub", "pi.lb", "pi.ub"] as const) expect(rel(pr[k][0]!, rp[k], 1), k).toBeLessThan(1e-12);
    // the profile at R's values where R's refits converged
    const fr = rmaMv(m.s1, m.vars1, { ...opts, control: { rhoInit: [10] } });
    const xs = arr(O.maireProfile.value.x), rl = arr(O.maireProfile.value.ll);
    const p = profileRmaMv(fr, { rho: 1, steps: xs });
    p.ll.forEach((v, i) => { if (!Number.isNaN(rl[i]!)) expect(v).toBeGreaterThanOrEqual(rl[i]! - 1e-8 * Math.abs(rl[i]!)); });
    expect(Math.abs(p.ll[0]! - rl[0]!) / Math.abs(rl[0]!)).toBeLessThan(1e-8);
  });
  it("GEN: the objective at fixed components (one, two slopes, without the intercept, a factor), the fit, predict", () => {
    const ob = O.obrien;
    const gen: RmaMvOptions = { mods: "~ bmicent", random: "~ bmicent | study", struct: "GEN", data: ob };
    const f = rmaMv(ob.yi, ob.vi, { ...gen, tau2: [10, 0.2], rho: 0.3 });
    exact(f, O.genFixed, "gen fixed");
    expect(f["g.nlevels"]).toEqual(arr(O.genFixed.value["g.nlevels"]));
    expect(f["g.names"]).toEqual(O.genFixed.value["g.names"]);
    exact(rmaMv(ob.yi, ob.vi, { ...gen, tau2: [10, 0.2], rho: 0.3, method: "ML" }), O.genFixedML, "gen fixed ML");
    fitted(rmaMv(ob.yi, ob.vi, gen), O.genDefault, "gen", { tol: 2e-4 });
    // one slope without the intercept: R counts one more parameter in AIC, BIC and AICc (3 with p = 2 and tau2 fixed:
    // no component is estimated; rStats.js counts 2), the rest as R
    const f0 = rmaMv(ob.yi, ob.vi, { ...gen, random: "~ 0 + bmicent | study", tau2: 0.2 });
    const r0 = O.gen0Fixed.value, s0 = f0["fit.stats"].REML, k0 = f0.k - f0.p;
    expect(rel([s0.ll, s0.dev], arr(r0.fitstatsR).slice(0, 2), 1)).toBeLessThan(1e-12);
    expect(rel([s0.AIC + 2, s0.BIC + Math.log(k0)], arr(r0.fitstatsR).slice(2, 4), 1)).toBeLessThan(1e-12);
    expect(rel(f0.beta, r0.beta, 1)).toBeLessThan(1e-12);
    expect(rel(f0.se, r0.se)).toBeLessThan(1e-12);
    expect(f0.rho).toEqual([]);
    expect(rel(rmaMv(ob.yi, ob.vi, { ...gen, random: "~ bmicent - 1 | study", tau2: 0.2 })["fit.stats"].REML.ll, O.genM1.value, 1)).toBeLessThan(1e-12);
    exact(rmaMv(ob.yi, ob.vi, { ...gen, random: "~ bmicent + bmi | study", tau2: [10, 0.2, 0.01], rho: [0.3, -0.2, 0.1] }), O.gen2Fixed, "gen two slopes");
    const ff = rmaMv(ob.yi, ob.vi, { ...gen, random: "~ factor(grp > 2) | study", tau2: [10, 0.2], rho: 0.3 });
    exact(ff, O.genFactor, "gen factor");
    expect(ff["g.names"]).toEqual(O.genFactor.value["g.names"]);
    // predict: no prediction interval (R gives none for GEN)
    const pr = predictRmaMv(f, { newmods: [-2, 0, 3] }), rp = rows(O.genPredict.value);
    for (const k of ["pred", "se", "ci.lb", "ci.ub"] as const) expect(rel(pr[k], rp[k], 1), k).toBeLessThan(1e-12);
    expect(pr["pi.lb"].every(Number.isNaN)).toBe(true);
  });
  it("R's handling of the levels of R: the minimum of cor0 and cov0 over the levels with data, NA rows", () => {
    const pd = rows(O.probe);
    const C2 = { names: ["A", "B", "C", "D"], values: O.probeC2 };
    for (const sc of ["cor0", "cov0"] as const) {
      const f = rmaMv(pd.yi, pd.vi, { random: "~ 1 | g", R: { g: C2 }, Rscale: sc, data: pd, sigma2: 0.05 });
      exact(f, O[`probeMin_${sc}`], `min ${sc}`);
      expect(f.warnings).toEqual([O[`probeMin_${sc}`].warnings].flat());
      const yna = pd.yi.map((v: number, i: number) => (pd.g[i] === "C" ? NaN : v));
      const g = rmaMv(yna, pd.vi, { random: "~ 1 | g", R: { g: C2 }, Rscale: sc, data: pd, sigma2: 0.05 });
      exact(g, O[`probeNA_${sc}`], `NA ${sc}`);
      // R's warnings (the second "3 rows with NAs omitted ...": rStats.js's from 1.35.1)
      expect(g.warnings).toEqual([O[`probeNA_${sc}`].warnings].flat());
    }
  });
});

describe("profile, confint, predict, sparse and the boundaries (experiment 3)", () => {
  const O = fx.P1;
  const cd = rows(O.carData);
  const car: RmaMvOptions = { random: "~ t | study", struct: "CAR", data: cd };
  it("CAR: the fit, the profile's default ranges, the interval of rho, predict, sparse", () => {
    const f = rmaMv(cd.yi, cd.vi, car);
    fitted(f, { value: O.carFit }, "car", { tol: 1e-5 });
    const pr = profileRmaMv(f, { rho: 1 }), rp = O.carProfRho.value;
    // R's default range: max(0, est - 0.5) to min(0.99999, est + 0.5)
    expect(rel(pr.x, rp.x, 1)).toBeLessThan(1e-6);
    expect(rel(profileRmaMv(f, { rho: 1, steps: arr(rp.x) }).ll, rp.ll, 1)).toBeLessThan(1e-8);
    const pt = profileRmaMv(f, { tau2: 1 }), rt = O.carProfTau.value;
    expect(rel(pt.x, rt.x, 1)).toBeLessThan(1e-5);
    expect(rel(profileRmaMv(f, { tau2: 1, steps: arr(rt.x) }).ll, rt.ll, 1)).toBeLessThan(1e-8);
    const ci = confintRmaMv(f, { rho: 1 }).random[0]!, rc = arr(O.carCIrho.value);
    expect(rel([ci.estimate, ci["ci.lb"], ci["ci.ub"]], rc, 1)).toBeLessThan(1e-4);
    const p = predictRmaMv(f), q = O.carPredict.value[0];
    for (const k of ["pred", "se", "ci.lb", "ci.ub", "pi.lb", "pi.ub"] as const) expect(rel(p[k][0]!, q[k], 1), k).toBeLessThan(1e-6);
    // sparse: the same fit (R's sparse fit stops at another point near the optimum)
    const s = rmaMv(cd.yi, cd.vi, { ...car, sparse: true });
    expect(s.beta).toEqual(f.beta);
    fitted(s, O.carSparse, "car sparse", { tol: 1e-5 });
  });
  it("SPEXP: the profile's default range (est / 2 to 2 est), the interval of rho (R's ends at est / 10 and 10 est), sparse", () => {
    const sd = rows(fx.S1.spData);
    const f = rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: "SPEXP", data: sd });
    fitted(f, { value: O.spFit }, "sp");
    const pr = profileRmaMv(f, { rho: 1 }), rp = O.spProfRho.value;
    expect(rel(pr.x, rp.x, 1)).toBeLessThan(1e-5);
    expect(rel(profileRmaMv(f, { rho: 1, steps: arr(rp.x) }).ll, rp.ll, 1)).toBeLessThan(1e-8);
    // metafor's profile of tau2 is not the maximum at two of its 20 points: the range 0 (no correlation) has a higher
    // likelihood there, by the formula of the restricted likelihood of independent estimates
    const st = arr(O.spProfTau.value.x), mine = profileRmaMv(f, { tau2: 1, steps: st }).ll, theirs = arr(O.spProfTau.value.ll);
    expect(new Set(arr(sd.x).map((x, i) => `${x} ${sd.y[i]}`)).size).toBe(sd.yi.length);
    const independent = (t: number): number => {
      const y = arr(sd.yi), w = arr(sd.vi).map((v) => 1 / (v + t)), sw = w.reduce((q, v) => q + v, 0), mu = w.reduce((q, v, i) => q + v * y[i]!, 0) / sw, k = w.length;
      return -0.5 * ((k - 1) * Math.log(2 * Math.PI) - Math.log(k) - w.reduce((q, v) => q + Math.log(v), 0) + Math.log(sw) + w.reduce((q, v, i) => q + v * (y[i]! - mu) ** 2, 0));
    };
    const higher = mine.map((v, i) => i).filter((i) => Math.abs(mine[i]! - theirs[i]!) > 1e-7);
    expect(higher.length).toBe(2);
    mine.forEach((v, i) => {
      if (!higher.includes(i)) return expect(Math.abs(v - theirs[i]!)).toBeLessThan(1e-8 * Math.abs(theirs[i]!));
      expect(v).toBeGreaterThan(theirs[i]! + 0.02);
      expect(Math.abs(v - independent(st[i]!))).toBeLessThan(1e-8);
    });
    // R's interval [est / 10, 10 est] is the end of its search: the profile is above the cut there; rStats.js goes on
    // to the bound 0 and to the root above
    const rc = arr(O.spCIrho.value);
    expect(rel(rc[1]!, rc[0]! / 10, 1)).toBeLessThan(1e-12);
    const ci = confintRmaMv(f, { rho: 1 }).random[0]!;
    const cut = llOf(f) - 3.841458820694124 / 2;
    expect(profileRmaMv(f, { rho: 1, steps: [rc[1]!, rc[2]!] }).ll.every((v) => v > cut)).toBe(true);
    expect(ci["ci.lb"]).toBe(0);
    expect(ci["ci.ub"]).toBeGreaterThan(rc[2]!);
    expect(Math.abs(profileRmaMv(f, { rho: 1, steps: [ci["ci.ub"]] }).ll[0]! - cut)).toBeLessThan(1e-7);
    const s = rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: "SPEXP", data: sd, sparse: true });
    expect(s.beta).toEqual(f.beta);
    fitted(s, O.spSparse, "sp sparse");
  });
  it("the boundaries: rho 0 and below, one location, one time, a constant GEN column, two inner | outer terms", () => {
    const sd = rows(fx.S1.spData);
    // rho = 0: R's NaN; rStats.js the limit (all correlations 0), the fit without the spatial correlation
    expect(O.spRho0.value.beta).toBeNull();
    const z = rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: "SPEXP", data: sd, tau2: 0.1, rho: 0 });
    const id = rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: "SPEXP", data: sd, tau2: 0.1, rho: 1e-300 });
    expect(rel(z.beta, id.beta, 1)).toBeLessThan(1e-15);
    expect(() => rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: "SPEXP", data: sd, tau2: 0.1, rho: -1 })).toThrow("Specified value(s) of rho must be >= 0.");
    const one = { ...sd, x: sd.x.map(() => 1), y: sd.y.map(() => 2) };
    expect(() => rmaMv(sd.yi, sd.vi, { random: "~ x + y | const", struct: "SPEXP", data: one })).toThrow("Cannot fit model since inner term only has a single level.");
    const ct = { ...cd, t: cd.t.map(() => 2) };
    const c1 = rmaMv(cd.yi, cd.vi, { ...car, data: ct });
    fitted(c1, O.carOneTime, "one time", { tol: 1e-5 });
    expect(c1.warnings).toEqual([O.carOneTime.warnings].flat().slice(0, 1));
    exact(rmaMv(cd.yi, cd.vi, { ...car, data: ct, tau2: 0.1, rho: 0.5 }), O.carOneTimeFixed, "one time fixed");
    const ob = fx.S1.obrien;
    expect(() => rmaMv(ob.yi, ob.vi, { mods: "~ bmicent", random: "~ one | study", struct: "GEN", data: { ...ob, one: ob.yi.map(() => 1) }, tau2: [10, 0.2], rho: 0.3 })).toThrow("Cannot fit model since inner term only has a single level.");
    const two = rmaMv(sd.yi, sd.vi, { random: ["~ region | const", "~ x + y | const"], struct: ["CS", "SPGAU"], data: sd, tau2: 0.05, rho: 0.3, gamma2: 0.1, phi: 2 });
    exact(two, O.two, "CS and SPGAU");
    expect(two["h.names"]).toEqual(O.two.value["h.names"]);
    exact(rmaMv(sd.yi, sd.vi, { random: ["~ x + y | region", "~ x | const"], struct: ["SPEXP", "SPRAT"], data: sd, tau2: 0.05, rho: 2, gamma2: 0.1, phi: 4 }), O.twoSp, "SPEXP and SPRAT");
    exact(rmaMv(sd.yi, sd.vi, { random: ["~ x + y | region", "~ x | const"], struct: "SPEXP", data: sd, tau2: 0.05, rho: 2, gamma2: 0.1, phi: 4 }), O.twoSpStruct1, "one struct for both");
  });
  it("GEN: profile, sparse; the dist matrix's errors; R with sparse", () => {
    const ob = fx.S1.obrien;
    const f = rmaMv(ob.yi, ob.vi, { mods: "~ bmicent", random: "~ bmicent | study", struct: "GEN", data: ob });
    const pr = profileRmaMv(f, { rho: 1 }), rp = O.genProfRho.value;
    // a correlation: est - 0.5 to 0.99999
    expect(rel(pr.x, rp.x, 1)).toBeLessThan(1e-4);
    expect(rel(profileRmaMv(f, { rho: 1, steps: arr(rp.x) }).ll, rp.ll, 1)).toBeLessThan(1e-8);
    expect(rel(profileRmaMv(f, { tau2: 2, steps: arr(O.genProfTau2.value.x) }).ll, O.genProfTau2.value.ll, 1)).toBeLessThan(1e-8);
    fitted(rmaMv(ob.yi, ob.vi, { mods: "~ bmicent", random: "~ bmicent | study", struct: "GEN", data: ob, sparse: true }), O.genSparse, "gen sparse", { tol: 2e-4 });
    const m = fx.S1.maire, md = { ...m, const: m.s1.map(() => 1) };
    const drop = { names: m.dnames.slice(1), values: m.dmat.slice(1).map((r: number[]) => r.slice(1)) };
    expect(() => rmaMv(m.s1, m.vars1, { random: "~ site_station | const", struct: "SPGAU", data: md, dist: drop, tau2: 0.5, rho: 20 })).toThrow(O.distMissing.value.error.replace(/^.*?: (?=There)/, ""));
    const asym = m.dmat.map((r: number[]) => r.slice()); asym[0][1] += 50;
    expect(() => rmaMv(m.s1, m.vars1, { random: "~ site_station | const", struct: "SPGAU", data: md, dist: { names: m.dnames, values: asym }, tau2: 0.5, rho: 20 })).toThrow(O.distAsym.value.error.replace(/^.*?: (?=Distance)/, ""));
    const r1 = fx.R1, d = rows(r1.data);
    const g = rmaMv(d.yi, d.vi, { random: ["~ 1 | species", "~ 1 | id"], R: { species: { names: r1.Cnames, values: r1.C } }, data: d, sparse: true });
    fitted(g, O.Rsparse, "R sparse", { tol: 1e-5 });
    fitted(g, O.Rnosparse, "R not sparse", { tol: 1e-5 });
  });
});

describe("the edges (experiment 4)", () => {
  const O = fx.E1;
  const r1 = fx.R1, d = rows(r1.data), C = { names: r1.Cnames as string[], values: r1.C as number[][] };
  const sd = rows(fx.S1.spData), cd = rows(fx.P1.carData), ob = fx.S1.obrien;
  const phylo: RmaMvOptions = { random: ["~ 1 | species", "~ 1 | id"], R: { species: C }, data: d };
  const car: RmaMvOptions = { random: "~ t | study", struct: "CAR", data: cd };
  const sp: RmaMvOptions = { random: "~ x + y | const", struct: "SPEXP", data: sd };
  const gen: RmaMvOptions = { mods: "~ bmicent", random: "~ bmicent | study", struct: "GEN", data: ob };
  /** the fit of the data scaled by s (variances by s^2): the same fit scaled */
  function equivariant(f: RmaMvResult, g: RmaMvResult, s: number, name: string): void {
    expect(rel(g.beta.map((b) => b / s), f.beta, 1e-300), `${name} beta`).toBeLessThan(1e-7);
    expect(rel(g.se.map((b) => b / s), f.se), `${name} se`).toBeLessThan(1e-6);
    for (const k of ["sigma2", "tau2"] as const) if (f[k].length > 0) expect(Math.max(...g[k].map((v, i) => Math.abs(v / s / s - f[k][i]!) / Math.max(1e-6 * Math.max(...f[k]), Math.abs(f[k][i]!)))), `${name} ${k}`).toBeLessThan(1e-6);
    if (f.rho.length > 0) expect(rel(g.rho, f.rho, 1e-3), `${name} rho`).toBeLessThan(1e-6);
    expect(rel(g.QE, f.QE, 1), `${name} QE`).toBeLessThan(1e-12);
  }
  it("estimates x 1e+-150 and variances x 1e+-300: R's fits at 1e150, rStats.js's the same fit scaled (R fails at 1e-150)", () => {
    for (const e of [150, -150]) {
      const s = 10 ** e;
      const sc = (y: number[]): number[] => y.map((v) => v * s), sc2 = (v: number[]): number[] => v.map((x) => x * s * s);
      const fR = rmaMv(sc(d.yi), sc2(d.vi), phylo), fC = rmaMv(sc(cd.yi), sc2(cd.vi), car), fS = rmaMv(sc(sd.yi), sc2(sd.vi), sp), fG = rmaMv(sc(ob.yi), sc2(ob.vi), gen);
      equivariant(rmaMv(d.yi, d.vi, phylo), fR, s, `R ${e}`);
      equivariant(rmaMv(cd.yi, cd.vi, car), fC, s, `CAR ${e}`);
      equivariant(rmaMv(sd.yi, sd.vi, sp), fS, s, `SPEXP ${e}`);
      equivariant(rmaMv(ob.yi, ob.vi, gen), fG, s, `GEN ${e}`);
      if (e > 0) {
        // (R's sigma2 of species 1e-8 of the other: 0 at unit scale)
        fitted(fR, O.Rscale150, "R 1e150", { tol: 1e-4 });
        fitted(fC, O.CARscale150, "CAR 1e150", { tol: 1e-5 });
        fitted(fS, O.SPscale150, "SPEXP 1e150", { tol: 1e-5 });
        // R's GEN at 1e150 stays at its start (tau2 equal, rho 0.5)
        expect(arr(O.GENscale150.value.rho)[0]).toBe(0.5);
      } else {
        // R at 1e-150: wrong components (SPEXP tau2 0, CAR tau2 0), GEN an error
        expect(arr(O["SPscale-150"].value.tau2)[0]).toBe(0);
        expect(O["GENscale-150"].value.error).toMatch(/not positive definite/);
      }
    }
  });
  it("coordinates and GEN's column x 1e+-100: the range and the slope's variance follow (R fails for GEN)", () => {
    const f = rmaMv(sd.yi, sd.vi, sp), g = rmaMv(ob.yi, ob.vi, gen);
    for (const e of [100, -100]) {
      const s = 10 ** e;
      const sd2 = { ...sd, x: sd.x.map((v: number) => v * s), y: sd.y.map((v: number) => v * s) };
      const fs = rmaMv(sd.yi, sd.vi, { ...sp, data: sd2 });
      expect(rel(fs.rho[0]! / s, f.rho[0]!, 1)).toBeLessThan(1e-7);
      expect(rel(fs.beta, f.beta, 1)).toBeLessThan(1e-9);
      fitted(fs, O[`SPcoord${e}`], `coords ${e}`);
      exact(rmaMv(sd.yi, sd.vi, { ...sp, data: sd2, tau2: 0.1, rho: 3 * s }), O[`SPcoordFixed${e}`], `coords fixed ${e}`);
      const ob2 = { ...ob, bmicent: ob.bmicent.map((v: number) => v * s) };
      const gs = rmaMv(ob.yi, ob.vi, { ...gen, data: ob2 });
      expect(rel(gs.tau2[1]! * s * s, g.tau2[1]!, 1e-300)).toBeLessThan(1e-6);
      expect(rel(gs.tau2[0]!, g.tau2[0]!, 1e-300)).toBeLessThan(1e-6);
      expect(rel(gs.rho, g.rho, 1)).toBeLessThan(1e-6);
      expect(rel(gs.beta[1]! * s, g.beta[1]!, 1)).toBeLessThan(1e-7);
      expect(O[`GENcol${e}`].value.error).toBeDefined();
    }
  });
  it("a common value + 1e8 of the estimates and the coordinates, of the times", () => {
    const sh = { ...sd, x: sd.x.map((v: number) => v + 1e8), y: sd.y.map((v: number) => v + 1e8) };
    const f = rmaMv(sd.yi.map((v: number) => v + 1e8), sd.vi, { ...sp, data: sh }), g = rmaMv(sd.yi, sd.vi, sp);
    // the coordinates + 1e8 are exact to 1e-8: the distances to 1e-9 relative
    expect(Math.abs(f.beta[0]! - 1e8 - g.beta[0]!)).toBeLessThan(1e-7);
    expect(rel(f.tau2, g.tau2, 1)).toBeLessThan(1e-7);
    expect(rel(f.rho, g.rho, 1)).toBeLessThan(1e-7);
    // R's fit lost digits (its log-likelihood 4e-11 apart, its QM 8e17)
    expect(rel(llOf(f), arr(O.SPshift.value.fitstatsR)[0]!, 1)).toBeLessThan(1e-8);
    const c = rmaMv(cd.yi, cd.vi, { ...car, data: { ...cd, t: cd.t.map((v: number) => v + 1e8) }, tau2: 0.1, rho: 0.5 });
    exact(c, O.CARshiftFixed, "times + 1e8");
  });
  it("missing values in the random terms' variables: R's errors", () => {
    const dna = { ...d, species: d.species.map((v: string, i: number) => (i === 2 ? null : v)) };
    expect(() => rmaMv(d.yi, d.vi, { random: "~ 1 | species", R: { species: C }, data: dna, sigma2: 0.05 })).toThrow(O.Rna.value.error.replace(/^.*: (?=No NAs)/, ""));
    expect(() => rmaMv(sd.yi, sd.vi, { ...sp, data: { ...sd, x: sd.x.map((v: number, i: number) => (i === 1 ? NaN : v)) }, tau2: 0.1, rho: 3 })).toThrow(O.SPna.value.error.replace(/^.*: (?=No NAs)/, ""));
    expect(() => rmaMv(cd.yi, cd.vi, { ...car, data: { ...cd, t: cd.t.map((v: number, i: number) => (i === 1 ? null : v)) }, tau2: 0.1, rho: 0.5 })).toThrow(O.CARna.value.error.replace(/^.*: (?=No NAs)/, ""));
    expect(() => rmaMv(ob.yi, ob.vi, { ...gen, mods: "~ bmi", data: { ...ob, bmicent: ob.bmicent.map((v: number, i: number) => (i === 1 ? NaN : v)) }, tau2: [10, 0.2], rho: 0.3 })).toThrow(O.GENna.value.error.replace(/^.*: (?=No NAs)/, ""));
  });
  it("ties, an R of ones, an identity R, equal estimates", () => {
    const tie = { ...cd, t: cd.t.map((v: number, i: number) => (i === 1 ? cd.t[0] : v)) };
    exact(rmaMv(cd.yi, cd.vi, { ...car, data: tie, tau2: 0.1, rho: 0.5 }), O.CARtie, "CAR tie");
    fitted(rmaMv(cd.yi, cd.vi, { ...car, data: tie }), O.CARtieFit, "CAR tie fit", { tol: 1e-5 });
    const ones = { names: C.names, values: C.names.map(() => C.names.map(() => 1)) };
    exact(rmaMv(d.yi, d.vi, { random: "~ 1 | species", R: { species: ones }, data: d, sigma2: 0.05 }), O.Rones, "R ones");
    // cor0 of ones: 0/0 (R's fit is NaN); rStats.js's error
    expect(O.RonesCor0.value.beta).toBeNull();
    expect(() => rmaMv(d.yi, d.vi, { random: "~ 1 | species", R: { species: ones }, Rscale: "cor0", data: d, sigma2: 0.05 })).toThrow("all its correlations are 1");
    const ident = { names: C.names, values: C.names.map((_, i) => C.names.map((__, j) => (i === j ? 1 : 0))) };
    exact(rmaMv(d.yi, d.vi, { random: "~ 1 | species", R: { species: ident }, data: d, sigma2: 0.05 }), O.Rident, "R identity");
    exact(rmaMv(d.yi, d.vi, { random: "~ 1 | species", data: d, sigma2: 0.05 }), O.Rplain, "no R");
    const eq = rmaMv(d.yi.map(() => 0.3), d.vi, { random: "~ 1 | species", R: { species: C }, data: d });
    expect(eq.sigma2[0]).toBe(0);
    expect(rel(llOf(eq), arr(O.Requal.value.fitstatsR)[0]!, 1)).toBeLessThan(1e-9);
  });
  it("larger fits: 400 levels of a known R, 300 points of SPEXP (R 12 s and 41 s under emulation)", () => {
    const d4 = rows(O.big400.d), n = 400;
    const C4 = { names: d4.species, values: Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Math.exp(-Math.abs(i - j) / 50))) };
    fitted(rmaMv(d4.yi, d4.vi, { random: "~ 1 | species", R: { species: C4 }, data: d4 }), O.big400.fit, "400", { tol: 1e-5 });
    const d5 = rows(O.big300.d);
    fitted(rmaMv(d5.yi, d5.vi, { random: "~ x + y | const", struct: "SPEXP", data: d5 }), O.big300.fit, "300", { tol: 1e-5 });
  }, 600_000);
});
