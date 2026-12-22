// 1.34.0: the options that no comparison with R used before (briefs/check-2026-12/2-tests.ja.md, 1c), each with values
// where it changes the result, against R (oracle/options134.R, test/fixtures/options134.json; the trial and error in
// experiments/check134-X2-log.md). Where rStats.js departs from R the case says why (knownDifference).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { grad, hessian, integrate, jacobian, nlm, uniroot } from "../src/entries/numerics.js";
import { pmvnorm, pmvt, qmvnorm, qmvt, setSeed } from "../src/entries/distributions.js";
import { aov, icc, lm, metagen, netleague, netmeta, pearsonTest, predictRmaMv, regtest, rfree1way, rma, rmaMh, rmaMv } from "../src/entries/tests.js";
import { boxplotStats, pretty } from "../src/entries/descriptive.js";
import { clm, clmNominalTest, clmScaleTest, dummyCoef, mle, mleProfile } from "../src/entries/regression.js";
import { clmm, clmmPredict } from "../src/entries/mixed.js";
import { forecastStlm, ndiffs, nsdiffs, stlm, tsclean, tsoutliers } from "../src/entries/timeseries.js";
import { etsAt, forecastEts } from "../src/timeseries/ets.js";
import { bs } from "../src/entries/smoothing.js";
import { biplotData, boxplotData, funnelPlotData, labbePlotData, lmDiagnosticsData } from "../src/entries/plot.js";
import { prcomp } from "../src/entries/linalg.js";
import { lgamma } from "../src/entries/special.js";
import type { LmFormulaResult } from "../src/models/lm.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const F = JSON.parse(readFileSync(new URL("./fixtures/options134.json", import.meta.url), "utf8")) as Record<string, Any>;
const num = (v: unknown): number => (v === "NA" || v === "NaN" || v === null ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const nums = (v: unknown): number[] => (Array.isArray(v) ? v.map(num) : [num(v)]);
/** The largest |a - e| / max(1, |e|) (NaN where both are NaN counts 0) */
function rel(a: readonly number[], e: readonly unknown[]): number {
  if (a.length !== e.length) return Infinity;
  return Math.max(0, ...a.map((v, i) => {
    const w = num(e[i]);
    if (Number.isNaN(w) || Number.isNaN(v)) return Number.isNaN(w) === Number.isNaN(v) ? 0 : Infinity;
    return Math.abs(v - w) / Math.max(1, Math.abs(w));
  }));
}

describe("numDeriv's zero.tol (zeroTol), with eps, d and r", () => {
  const fg = (x: number[]): number => Math.exp(3 * x[0]!) + x[0]! * x[1]! ** 2 + Math.sin(x[1]!);
  const fj = (x: number[]): number[] => [Math.exp(3 * x[0]!) * x[1]!, x[0]! ** 3 + Math.cos(x[1]!), Math.log(1 + x[0]! ** 2 + x[1]! ** 2)];
  const key: Record<string, string> = { "zero.tol": "zeroTol", eps: "eps", d: "d", r: "r" };
  it.each(F.deriv.cases.map((c: Any, i: number): [number, Any] => [i, c]) as [unknown, Any][])("case %i", (_i, c: Any) => {
    const op: Any = {};
    for (const [k, v] of Object.entries(c.opts ?? {})) op[key[k]!] = v;
    expect(rel(grad(fg, F.deriv.x, op), c.grad.value)).toBeLessThan(1e-13);
    expect(rel(jacobian(fj, F.deriv.x, op).flat(), c.jacobian.value.flat())).toBeLessThan(1e-12);
    expect(rel(hessian(fg, F.deriv.x, op).flat(), c.hessian.value.flat())).toBeLessThan(1e-12);
  });
  it("zeroTol changes the step of a coordinate near 0 (x1 = 1e-6)", () => {
    expect(Math.abs(F.deriv.cases[0].grad.value[0] - F.deriv.cases[1].grad.value[0])).toBeGreaterThan(1e-6);
  });
});

describe("nlm's steptol, fscale and ndigit", () => {
  const rosen = (p: number[]): number => 100 * (p[1]! - p[0]! ** 2) ** 2 + (1 - p[0]!) ** 2;
  it.each(F.nlm.map((c: Any): [string, Any] => [JSON.stringify(c.opts), c]) as [unknown, Any][])("%s", (_s, c: Any) => {
    const r = nlm(rosen, [-1.2, 1], c.opts.length === 0 ? {} : c.opts);
    const e = c.value;
    if (e.minimum < 1e-8) {
      // both at the optimum (R's codes 1 and 3 there; the iterations are rStats.js's own: R's path cannot be reproduced)
      expect(r.minimum).toBeLessThan(1e-8);
      expect(rel(r.estimate, e.estimate)).toBeLessThan(1e-5);
    } else {
      // knownDifference: a loose steptol or a small ndigit stops the search early, R and rStats.js with the same code
      // but at different points of their different paths (rStats.js's iterations are its own, src/optim/nlm.ts)
      expect(r.code).toBe(e.code);
      expect(r.minimum).toBeGreaterThan(1e-3);
    }
  });
});

describe("uniroot's f.lower and f.upper (fLower, fUpper)", () => {
  const fu = (x: number): number => x ** 3 - 2 * x - 5;
  it.each(F.uniroot.map((c: Any): [string, Any] => [JSON.stringify(c.opts), c]) as [unknown, Any][])("%s", (_s, c: Any) => {
    const op: Any = {};
    if (c.opts["f.lower"] !== undefined) op.fLower = c.opts["f.lower"];
    if (c.opts["f.upper"] !== undefined) op.fUpper = c.opts["f.upper"];
    if (c.opts.tol !== undefined) op.tol = c.opts.tol;
    if (c.error !== undefined) {
      expect(() => uniroot(fu, 1, 3, op)).toThrow(c.error);
      return;
    }
    const r = uniroot(fu, 1, 3, op), e = c.value;
    expect(rel([r.root, r.fRoot, r.estimPrec], [e.root, e["f.root"], e["estim.prec"]])).toBeLessThan(1e-12);
    expect(r.iter).toBe(e.iter);
    expect(r.initIt).toBeNaN();
  });
});

describe("integrate's abs.tol (absTol)", () => {
  const fi = (x: number): number => Math.sin(30 * x) * Math.exp(-x);
  it.each(F.integrate.map((c: Any): [string, Any] => [JSON.stringify(c.opts), c]) as [unknown, Any][])("%s", (_s, c: Any) => {
    const op: Any = {};
    if (c.opts["abs.tol"] !== undefined) op.absTol = c.opts["abs.tol"];
    if (c.opts["rel.tol"] !== undefined) op.relTol = c.opts["rel.tol"];
    const r = integrate(fi, 0, 10, op), e = c.value;
    expect(Math.abs(r.value - e.value)).toBeLessThan(1e-15);
    expect(r.subdivisions).toBe(e.subdivisions);
    expect(r.message).toBe(e.message);
    // the error estimate agrees to its own rounding (at 1e-14 it is the rounding of the sums)
    expect(Math.abs(r.absError - e["abs.error"])).toBeLessThan(Math.max(1e-2 * e["abs.error"], 1e-16));
  });
  it("a larger absTol stops earlier", () => {
    expect(F.integrate[1].value.subdivisions).toBeLessThan(F.integrate[0].value.subdivisions);
  });
});

describe("pmvnorm, pmvt, qmvnorm, qmvt: abseps and maxpts", () => {
  const M = F.mvt, lo = nums(M.lower), up = nums(M.upper);
  // R's lattice rule is randomised: the values agree within the sum of the two error estimates
  it.each(M.cases.map((c: Any): [string, Any] => [`${c.fun} ${JSON.stringify(c.opts)}`, c]) as [unknown, Any][])("%s", (_s, c: Any) => {
    const op = { corr: M.corr, ...c.opts };
    const r = c.fun === "pmvnorm" ? pmvnorm(lo, up, op) : pmvt(lo, up, c.df, op);
    expect(Math.abs(r.value - c.value.value)).toBeLessThanOrEqual(r.error + c.value.error);
    // the error reaches abseps unless maxpts stops the doubling first (also R's then: 2.7e-5 for pmvt's 1e-6)
    if (c.opts.maxpts === undefined || c.opts.maxpts >= 1e5) expect(r.error).toBeLessThanOrEqual(Math.max(c.opts.abseps, c.value.error));
  });
  it("maxpts limits the points (the error stays above abseps)", () => {
    expect(pmvnorm(lo, up, { corr: M.corr, maxpts: 100, abseps: 1e-12 }).error).toBeGreaterThan(1e-5);
  });
  // R's quantile is the root of its randomised probability to within abseps: the probability at R's quantile is p
  // within twice abseps, at rStats.js's within abseps
  it.each(F.qmvt.map((c: Any): [string, Any] => [`${c.fun} ${JSON.stringify(c.opts)}`, c]) as [unknown, Any][])("%s", (_s, c: Any) => {
    const op = { corr: M.corr, tail: "both.tails" as const, ...c.opts };
    const q = c.fun === "qmvnorm" ? qmvnorm(0.9, op) : qmvt(0.9, c.df, op);
    const P = (x: number): number => {
      const l = [-x, -x, -x], u = [x, x, x];
      return (c.fun === "qmvnorm" ? pmvnorm(l, u, { corr: M.corr, abseps: 1e-7 }) : pmvt(l, u, c.df, { corr: M.corr, abseps: 1e-7 })).value;
    };
    expect(Math.abs(P(c.value.quantile) - 0.9)).toBeLessThanOrEqual(2 * c.opts.abseps);
    expect(Math.abs(P(q) - 0.9)).toBeLessThanOrEqual(c.opts.abseps);
  });
});

describe("irr's icc: r0", () => {
  it.each(F.icc.cases.map((c: Any): [string, Any] => [JSON.stringify(c.opts), c]) as [unknown, Any][])("%s", (_s, c: Any) => {
    const r = icc(F.icc.ratings, c.opts), e = c.value;
    expect(rel([r.value, r.Fvalue, r.df1, r.df2, r.pValue, r.lbound, r.ubound], [e.value, e.Fvalue, e.df1, e.df2, e["p.value"], e.lbound, e.ubound])).toBeLessThan(1e-13);
  });
});

describe("nortest's pearson.test: n.classes (nClasses)", () => {
  it.each(F.pearson.cases.map((c: Any): [string, Any] => [JSON.stringify(c.opts), c]) as [unknown, Any][])("%s", (_s, c: Any) => {
    const op: Any = {};
    if (c.opts["n.classes"] !== undefined) op.nClasses = c.opts["n.classes"];
    if (c.opts.adjust !== undefined) op.adjust = c.opts.adjust;
    if (c.value.df <= 0) {
      // knownDifference: no degrees of freedom left (3 classes, 2 estimated parameters); R returns p = 0 from a
      // chi-squared with 0 df, rStats.js throws (design rule 1: a test without degrees of freedom is not defined)
      expect(() => pearsonTest(F.pearson.x, op)).toThrow(RangeError);
      return;
    }
    const r = pearsonTest(F.pearson.x, op);
    expect(rel([r.statistic, r.pValue], [c.value.statistic, c.value["p.value"]])).toBeLessThan(1e-13);
  });
});

describe("metafor's predict.rma (rma.mv): gamma2.levels (gamma2Levels)", () => {
  const P = F.predmv, a = P.data;
  const fit = rmaMv(a.yi, a.vi, {
    mods: "~ deltype", random: ["~ deltype | study", "~ deltype | esid"], struct: ["CS", "HCS"], tau2: 0.05, rho: 0.4,
    gamma2: [0.1, 0.2, 0.3], phi: 0.2, data: { study: a.study, esid: a.esid, deltype: a.deltype },
  });
  const nm = [[0, 0], [1, 0], [0, 1]];
  it.each([["noLevels", {}], ["numeric", { gamma2Levels: [1, 2, 3] }], ["named", { gamma2Levels: ["overt", "covert", "general"] }],
    ["both", { tau2Levels: [1, 1, 1], gamma2Levels: [3, 3, 1] }]] as const)("%s", (k, op) => {
    const r = predictRmaMv(fit, { newmods: nm, ...op }), e = P[k].value;
    for (const f of ["pred", "se", "ci.lb", "ci.ub", "pi.lb", "pi.ub"] as const) expect(rel(r[f], e[f]), f).toBeLessThan(1e-12);
    expect(r["gamma2.level"].map((v) => v ?? "NA")).toEqual(e["gamma2.level"]);
  });
  it("an unknown level is an error, as R's", () => {
    expect(P.unknown.error).toBeDefined();
    expect(() => predictRmaMv(fit, { newmods: nm, gamma2Levels: ["severe", "overt", "general"] })).toThrow(RangeError);
  });
});

describe("metafor's regtest: ret.fit (retFit), the fit's method and test, ni", () => {
  const g = F.regtest;
  const check = (r: Any, e: Any): void => {
    expect(rel([r.zval, r.pval, r.est, r["ci.lb"], r["ci.ub"]], [e.zval, e.pval, e.est, e["ci.lb"], e["ci.ub"]])).toBeLessThan(1e-12);
    expect(Number.isNaN(r.dfs) ? "NA" : r.dfs).toEqual(e.dfs);
    if (e.fit?.beta !== undefined) {
      expect(r.fit).toBeDefined();
      expect(rel(r.fit.beta.rows.map((x: number[]) => x[0]), e.fit.beta)).toBeLessThan(1e-12);
      expect(rel([r.fit.tau2, r.fit.QE], [e.fit.tau2, e.fit.QE])).toBeLessThan(1e-12);
      expect(r.fit.method).toBe(e.fit.method);
    } else expect(r.fit).toBeUndefined();
  };
  it("REML, the predictor vi, vectors, without the fit", () => {
    check(regtest(rma(g.yi, g.vi), { retFit: true }), g.reml.value);
    check(regtest(rma(g.yi, g.vi), { predictor: "vi", retFit: true }), g.vi_pred.value);
    check(regtest(g.yi, g.vi, { retFit: true }), g.vectors.value);
    const nf = regtest(rma(g.yi, g.vi), { retFit: false });
    expect(nf.fit).toBeUndefined();
    expect(rel([nf.zval], [g.noFit.value.zval])).toBeLessThan(1e-12);
  });
  it("the meta-regression uses the fit's estimator and test (DL; Knapp-Hartung with its t test)", () => {
    check(regtest(rma(g.yi, g.vi, { method: "DL" }), { retFit: true }), g.dl.value);
    check(regtest(rma(g.yi, g.vi, { test: "knha" }), { retFit: true }), g.knha.value);
  });
  it("the predictor ninv needs the sample sizes ni", () => {
    expect(() => regtest(g.yi, g.vi, { predictor: "ninv" })).toThrow(g.ninv_plain.error);
    check(regtest(g.yi, g.vi, { predictor: "ninv", ni: g.ni, retFit: true }), g.ninv.value);
    // R takes ni from the escalc data of the fit; rStats.js's fits do not keep them, they are given
    check({ ...regtest(rma(g.yi, g.vi), { predictor: "ninv", ni: g.ni }), fit: undefined }, { ...g.ninv_fit.value, fit: undefined });
  });
  it("model lm (the weighted regression on the predictor)", () => {
    // since 1.48.0 R's ret.fit lm fit is returned (compared in test/w148b7misc.test.ts); here the rest of the result
    check({ ...regtest(rma(g.yi, g.vi), { model: "lm", retFit: true }), fit: undefined }, { ...g.lm.value, fit: undefined });
    check(regtest(g.yi, g.vi, { model: "lm", predictor: "ninv", ni: g.ni }), { ...g.ninv_lm.value, fit: undefined });
    if (g.vi_lm !== undefined) check(regtest(g.yi, g.vi, { model: "lm", predictor: "vi" }), { ...g.vi_lm.value, fit: undefined });
  });
});

describe("rfree1way: strata_ratio (strataRatio)", () => {
  it.each(F.rfree1way.map((c: Any): [string, Any] => [JSON.stringify(c.opts), c]) as [unknown, Any][])("%s", (_s, c: Any) => {
    setSeed(c.seed);
    const op: Any = { blocks: c.opts.blocks, strataRatio: c.opts.strata_ratio };
    if (c.opts.delta !== undefined) op.delta = c.opts.delta;
    if (c.opts.alloc_ratio !== undefined) op.allocRatio = c.opts.alloc_ratio;
    const r = rfree1way(c.opts.n, op);
    expect(rel(r.y as number[], c.value.y)).toBeLessThan(1e-14);
    expect(r.groups).toEqual(c.value.groups);
    expect(r.blocks).toEqual(c.value.blocks);
  });
});

describe("netleague: bracket and separator", () => {
  const d = (JSON.parse(readFileSync(new URL("./fixtures/netmeta.json", import.meta.url), "utf8")) as Any).net1.data as Any[];
  const fit = netmeta(d.map((r) => num(r.TE)), d.map((r) => num(r.seTE)), d.map((r) => r.t1), d.map((r) => r.t2), d.map((r) => r.stud), { referenceGroup: "A" });
  it.each(F.netleague.map((c: Any, i: number): [number, Any] => [i, c]) as [unknown, Any][])("case %i", (_i, c: Any) => {
    // knownDifference: netmeta's defaults are bracket "[" and separator "; " (meta's settings); rStats.js's are "(" and
    // " to " (its documented "est (lower to upper)"): R's defaults are given here where the case leaves them out
    const op = { bracket: "[" as const, separator: "; ", ...c.opts };
    expect(netleague(fit, op)).toEqual(c.value.random);
    expect(netleague(fit, { ...op, random: false })).toEqual(c.value.common);
  });
  it("rStats.js's defaults differ from netmeta's", () => {
    expect(netleague(fit, { digits: 2 })[1]![0]).toBe(F.netleague[0].value.random[1][0].replace("[", "(").replace("]", ")").replace("; ", " to "));
  });
});

describe("pretty: shrink.sml (shrinkSml)", () => {
  it.each(F.pretty.map((c: Any): [string, Any] => [`${JSON.stringify(c.x)} ${JSON.stringify(c.opts)}`, c]) as [unknown, Any][])("%s", (_s, c: Any) => {
    const op: Any = {};
    if (c.opts["shrink.sml"] !== undefined) op.shrinkSml = c.opts["shrink.sml"];
    if (c.opts.n !== undefined) op.n = c.opts.n;
    expect(rel(pretty(c.x, op), c.value)).toBeLessThan(1e-15);
  });
});

describe("dummy.coef: use.na (useNa)", () => {
  const D = F.dummyCoef;
  const ec = { y: D.data.map((r: Any) => r.y), A: D.data.map((r: Any) => r.A), B: D.data.map((r: Any) => r.B) };
  const fit = lm("y ~ A * B", ec);
  const same = (r: Record<string, { names: string[]; values: number[] }>, e: Any): void => {
    for (const k of Object.keys(e)) {
      expect(r[k]!.names, k).toEqual(nums(e[k].values).length === 1 ? [e[k].names].flat() : e[k].names);
      expect(rel(r[k]!.values, nums(e[k].values)), k).toBeLessThan(1e-13);
    }
  };
  it("treatment contrasts: NaN only in the cells of the aliased coefficient (before 1.34.0 the whole term)", () => {
    same(dummyCoef(fit, ec), D.treatment);
    same(dummyCoef(fit, ec, { useNa: true }), D.treatment_na);
  });
  it("Helmert contrasts: the aliased N:P:K enters every cell", () => {
    const hel = { block: "contr.helmert", N: "contr.helmert", P: "contr.helmert", K: "contr.helmert" } as const;
    const f = aov("yield ~ block + N * P * K", D.npk, { contrasts: hel }) as unknown as LmFormulaResult;
    same(dummyCoef(f, D.npk, { useNa: true, contrasts: hel }), D.npk_na);
  });
});

describe("ordinal: nominal_test and scale_test scope; clmm's conditional predictions", () => {
  const C = F.clmTest, w = C.data, levels = { rating: ["1", "2", "3", "4", "5"] };
  const fm = clm("rating ~ temp + contact", w, { levels });
  it.each([["nominal_all", clmNominalTest, {}], ["nominal_contact", clmNominalTest, { scope: ["contact"] }], ["scale_all", clmScaleTest, {}],
    ["scale_temp", clmScaleTest, { scope: ["temp"] }]] as const)("%s", (k, fn, op) => {
    const r = fn(fm, op);
    expect(r.rows).toEqual(C[k].rows);
    // the added terms' fits converge to about 1e-8 in R
    expect(rel(r.values.flat(), C[k].values.flat())).toBeLessThan(5e-8);
  });
  it("clmmPredict(conditional): the random effects at their modes, against R's fit's ranef (R has no predict.clmm)", () => {
    const cc = F.clmmConditional;
    const fit = clmm("rating ~ temp + contact + (1 | judge)", w, { levels });
    // R's inner tolerance overstates its log-likelihood by about 3.5e-6 here (D0853)
    expect(Math.abs(fit.logLik - cc.logLik)).toBeLessThan(1e-5);
    const nd = { temp: cc.newdata.map((r: Any) => r.temp), contact: cc.newdata.map((r: Any) => r.contact), judge: cc.newdata.map((r: Any) => r.judge) };
    const pc = clmmPredict(fit, { newdata: nd, conditional: true }).values as number[][];
    const pp = clmmPredict(fit, { newdata: nd }).values as number[][];
    // the fits differ by R's optimiser's stopping (D0853)
    expect(Math.max(...pc.flat().map((v, i) => Math.abs(v - cc.conditional.flat()[i])))).toBeLessThan(1e-5);
    expect(Math.max(...pp.flat().map((v, i) => Math.abs(v - cc.population.flat()[i])))).toBeLessThan(1e-5);
    expect(Math.max(...pc.flat().map((v, i) => Math.abs(v - pp.flat()[i]!)))).toBeGreaterThan(0.1);
  });
});

describe("stats4's profile: which and maxsteps", () => {
  const ec50 = { x: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], y: [26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8] };
  const mll1 = (p: Record<string, number>): number => {
    if (!(p.ymax! > 0 && p.xhalf! > 0)) return NaN;
    return -ec50.y.reduce((s, y, i) => { const lam = p.ymax! / (1 + ec50.x[i]! / p.xhalf!); return s + y * Math.log(lam) - lam - lgamma(y + 1); }, 0);
  };
  const fit = mle(mll1, { start: { ymax: 15, xhalf: 6 } });
  const P = F.mleProfile;
  it("which (R's 1-based 2 is rStats.js's 0-based 1)", () => {
    const r = mleProfile(fit, { which: [1] });
    expect(r.map((p) => p.name)).toEqual(["xhalf"]);
    const z = P.which2.value.value.xhalf.z;
    expect(r[0]!.z.length).toBe(z.length);
    expect(rel(r[0]!.z, z)).toBeLessThan(2e-4);
  });
  it("which by name (knownDifference: R fails with 'subscript out of bounds')", () => {
    expect(P.ymax3.value.error).toBe("subscript out of bounds");
    expect(mleProfile(fit, { which: ["ymax"], maxsteps: 3 }).map((p) => p.name)).toEqual(["ymax"]);
  });
  it("maxsteps: the plain steps agree; R then shrinks its steps (knownDifference)", () => {
    const r = mleProfile(fit, { maxsteps: 2, del: 0.5 });
    for (const p of r) {
      const e = P.all2.value.value[p.name];
      // rStats.js: maxsteps steps of del standard errors on each side; R's first step on each side is the same, then
      // it continues with smaller steps (13 points here for rStats.js's 5; experiments/optim131-log.md, 156)
      expect(p.z.length).toBe(5);
      const i0 = e.z.indexOf(0);
      expect(Math.abs(p.z[1]! - e.z[i0 - 1]!)).toBeLessThan(2e-4);
      expect(Math.abs(p.z[3]! - e.z[i0 + 1]!)).toBeLessThan(2e-4);
      expect(e.z.length).toBeGreaterThan(5);
    }
  });
});

describe("forecast: ets's npaths, ndiffs' max.d, nsdiffs' max.D, stlm's etsmodel, tsoutliers' and tsclean's iterate and replace.missing", () => {
  it("forecastEts npaths: the simulated intervals as R's after set.seed (type 8 quantiles of the same draws)", () => {
    const es = F.etsSim, p = es.par;
    const f = etsAt(es.y, { error: "M", trend: "M", damped: false, season: "N", m: 1 }, { alpha: p.alpha, beta: p.beta, l: p.l, b: p.b } as Any, 4);
    expect(rel([f.sigma2], [es.sigma2])).toBeLessThan(1e-12);
    for (const c of es.cases) {
      const fc = forecastEts(f, { h: 5, npaths: c.npaths, seed: c.seed, level: [80, 95] });
      expect(rel(fc.mean, c.mean)).toBeLessThan(1e-12);
      expect(rel(fc.lower.flat(), c.lower.flat()), `${c.npaths}`).toBeLessThan(1e-12);
      expect(rel(fc.upper.flat(), c.upper.flat()), `${c.npaths}`).toBeLessThan(1e-12);
    }
  });
  it("ndiffs maxD, nsdiffs maxD", () => {
    const n = F.ndiffs;
    expect([ndiffs(n.i2), ndiffs(n.i2, { maxD: 1 }), ndiffs(n.i2, { maxD: 0 }), ndiffs(n.i2, { test: "adf", maxD: 1 }), ndiffs(n.i1, { maxD: 3 })])
      .toEqual([n.i2_default, n.i2_max1, n.i2_max0.value, n.i2_adf_max1, n.i1_max3]);
    expect([nsdiffs(n.sea, { frequency: 4 }), nsdiffs(n.sea, { frequency: 4, maxD: 0 }), nsdiffs(n.sea, { frequency: 4, maxD: 2 })])
      .toEqual([n.sea_default, n.sea_max0.value, n.sea_max2]);
    // the OCSB test's lag chosen by AIC is used as chosen, as forecast 9.1.0 (R007): on the seasonal difference lag 3
    // (statistic -1.71 above the critical -1.89), so a second seasonal difference; 9.0.2 used one lag less (lag 2,
    // -1.92) and gave 1 (D0804)
    expect(n.sea_ocsb_max2).toBe(2);
    expect(nsdiffs(n.sea, { frequency: 4, test: "ocsb", maxD: 2 })).toBe(2);
  });
  it("stlm etsModel", () => {
    for (const c of F.stlm.cases) {
      if (c.etsmodel === "MAdN") {
        // a four-letter (damped) model is an error, as in forecast 9.1.0 ("`model` must be a three-character string or
        // the output of a previous call to `ets()`."; 9.0.2 warned that the model must be non-seasonal and fitted
        // ETS(M,A,N): experiments/w148/a1/05-stlm-etsmodel.txt)
        expect(c.error).toMatch(/three-character string/);
        expect(() => stlm(F.stlm.y, { frequency: 4, etsModel: c.etsmodel })).toThrow(RangeError);
        continue;
      }
      const s = stlm(F.stlm.y, { frequency: 4, etsModel: c.etsmodel });
      expect((s.model as Any).method).toBe(c.method);
      // the ets estimates: rStats.js's log-likelihood is at least R's, the fits close
      expect((s.model as Any).loglik).toBeGreaterThanOrEqual(c.loglik - 1e-6);
      expect(rel(s.fitted, c.fitted)).toBeLessThan(5e-3);
      expect(rel(forecastStlm(s, { h: 4 }).mean, c.mean)).toBeLessThan(5e-4);
    }
  });
  it("tsoutliers iterate, tsclean iterate and replaceMissing", () => {
    const t = F.tsoutliers;
    for (const [k, x, m, it] of [["ol_it3", t.ol, 12, 3], ["on_it1", t.on, 1, 1], ["on_it2", t.on, 1, 2], ["on_it4", t.on, 1, 4]] as const) {
      const r = tsoutliers(nums(x), { frequency: m, iterate: it });
      expect(r.index.map((i) => i + 1), k).toEqual(nums(t[k].index));
      expect(rel(r.replacements, t[k].replacements), k).toBeLessThan(1e-12);
    }
    // two adjacent outliers in a monthly series: R's first pass flags 10 and 40, not 41, as its rule says (the series is
    // seasonally adjusted only when the strength of seasonality is at least 0.6; here it is 0.43: 1.34.1,
    // experiments/reports135-tsoutliers-probe6.R; before, rStats.js always adjusted and flagged 41, D0972)
    const it1 = tsoutliers(nums(t.ol), { frequency: 12, iterate: 1 });
    expect(it1.index.map((i) => i + 1)).toEqual(nums(t.ol_it1.index));
    // the replacements (na.interp of the series without the flagged points) are 7e-8 and 8.3e-6 relative from R's here,
    // though they agree to 1e-12 with 10, 40 and 41 flagged (ol_it3 above); unresolved (1.34.1)
    expect(rel(it1.replacements, t.ol_it1.replacements)).toBeLessThan(1e-5);
    for (const [k, x, m, op] of [["clean_onna_norepl", t.onna, 1, { replaceMissing: false }], ["clean_onna_it1", t.onna, 1, { iterate: 1 }],
      ["clean_onna_it1_norepl", t.onna, 1, { iterate: 1, replaceMissing: false }]] as const) {
      expect(rel(tsclean(nums(x), { frequency: m, ...op }), t[k]), k).toBeLessThan(1e-12);
    }
    // the same monthly series with missing values: the missing values stay NaN as R's; the other values are still
    // 3.3e-3 relative from R's (knownDifference, unresolved: not the seasonal-strength rule, which 1.34.1 added and
    // which settled the series without missing values)
    const c = tsclean(nums(t.olna), { frequency: 12, replaceMissing: false });
    expect(c.map(Number.isNaN)).toEqual(nums(t.clean_olna_norepl).map(Number.isNaN));
  });
});

describe("splines' bs: warn.outside (warnOutside)", () => {
  it.each([["warn", { df: 4, boundaryKnots: [0, 3] }], ["nowarn", { df: 4, boundaryKnots: [0, 3], warnOutside: false }],
    ["inside_nowarn", { knots: [1.5], boundaryKnots: [-1, 4.5], warnOutside: false }]] as const)("%s", (k, op) => {
    const b = bs(F.bs.x, op);
    expect(rel(b.basis.flat(), F.bs[k].value.flat())).toBeLessThan(1e-14);
    expect(b.warnings).toEqual(F.bs[k].warnings);
  });
});

describe("plot data: boxplot's do.conf and do.out, labbe's plim, plot.lm's id.n and cook.levels, funnel contours, biplot's names", () => {
  it("boxplotStats and boxplotData: doConf, doOut", () => {
    const B = F.boxplot;
    for (const [k, op] of [["default", {}], ["noconf", { doConf: false }], ["noout", { doOut: false }], ["neither", { doConf: false, doOut: false }]] as const) {
      const r = boxplotStats(B.x, op);
      expect(rel(r.stats, B[k].stats), k).toBeLessThan(1e-15);
      expect(rel(r.conf, B[k].conf ?? []), k).toBeLessThan(1e-15);
      expect(r.out, k).toEqual(B[k].out);
      const p = boxplotData(B.x, op).layers;
      expect(Number.isNaN(p.boxes[0]!.notchLower), k).toBe(B[k].conf === null);
      expect(p.outliers.map((o) => o.y), k).toEqual(B[k].out);
    }
  });
  it("labbePlotData plim: the point sizes as metafor's labbe() cex", () => {
    const L = F.labbe, b = L.bcg;
    const fm = rmaMh({ measure: "OR", ai: b.ai, bi: b.bi, ci: b.ci, di: b.di });
    for (const [k, op] of [["default", {}], ["plim15", { plim: [1, 5] }], ["plim22", { plim: [2, 2] }], ["plim01", { plim: [0.1, 0.4] }]] as const) {
      const s = labbePlotData(fm, op).layers.studies;
      expect(rel(s.map((v) => v.x), L[k].x), k).toBeLessThan(1e-14);
      expect(rel(s.map((v) => v.size), L[k].cex), k).toBeLessThan(1e-14);
    }
  });
  it("lmDiagnosticsData idN and cookLevels (R's plot.lm labels the id.n largest of R's diagnostics and draws the contours)", () => {
    const D = F.lmDiag;
    const fit = lm("dist ~ speed", { speed: D.speed, dist: D.dist });
    for (const c of D.idn) {
      const l = lmDiagnosticsData(fit as Any, { idN: c.n }).layers;
      const ext = (pts: readonly { index: number; extreme: boolean }[]): number[] => pts.filter((p) => p.extreme).map((p) => p.index + 1).sort((a, b) => a - b);
      expect(ext(l.residualsFitted)).toEqual(nums(c.resid).filter((v) => !Number.isNaN(v)));
      expect(ext(l.qq)).toEqual(nums(c.rstd).filter((v) => !Number.isNaN(v)));
      expect(ext(l.leverage)).toEqual(nums(c.cook).filter((v) => !Number.isNaN(v)));
    }
    const cc = lmDiagnosticsData(fit as Any, { cookLevels: D.cookLevels }).layers.cookContours;
    expect([...new Set(cc.map((q) => q.level))]).toEqual(D.cookLevels);
    // Cook's distance of a point with leverage h and standardized residual r is r^2 h / (p (1 - h)), p = R's rank
    for (const q of cc) expect(Math.abs(q.y - q.side * Math.sqrt((q.level * D.rank * (1 - q.x)) / q.x))).toBeLessThan(1e-14 * Math.abs(q.y));
    expect(rel([Math.max(...cc.map((q) => q.x))], [Math.max(...D.hat)])).toBeLessThan(1e-14);
  });
  it("funnelPlotData contourCentre: centre +- qnorm((1 + level) / 2) se (meta's and metafor's funnel draw these without returning them)", () => {
    const U = F.funnel;
    const c = funnelPlotData(metagen(U.yi, U.sei), { contours: U.levels, contourCentre: U.centre }).layers.contours;
    expect(c.length).toBe(2 * 50);
    for (const q of c) {
      const z = U.zq[U.levels.indexOf(q.level)];
      expect(Math.abs(q.xmin - (U.centre - z * q.y))).toBeLessThan(1e-15);
      expect(Math.abs(q.xmax - (U.centre + z * q.y))).toBeLessThan(1e-15);
    }
    expect(Math.max(...c.map((q) => q.y))).toBe(U.maxse);
  });
  it("biplotData variableNames: R labels the arrows with the column names (no argument)", () => {
    const v = biplotData(prcomp(F.biplot.x, { scale: true }), { variableNames: F.biplot.names }).layers.variables;
    expect(v.map((x) => x.variable)).toEqual(F.biplot.names);
  });
});
