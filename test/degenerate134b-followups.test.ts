// The follow-up functions of models on degenerate data against R (1.34.0, X3b; experiments/degenerate134b-followups.R,
// experiments/check134-X3b-log.md): clmmSummary, clmmVcov and clmmAnova without between-group variance; coxmePredict
// and coxmeAnova; the self-starting models at degenerate parameters and getInitial; mle, mleSummary and mleConfint
// with a parameter the likelihood does not use; modelTables, proj, seContrast, replications, alias and dummyCoef.
import { describe, it } from "vitest";
import { aov } from "../src/entries/tests.js";
import { clm } from "../src/entries/regression.js";
import { clmm, clmmAnova, clmmSummary, clmmVcov, coxme, coxmeAnova, coxmePredict } from "../src/entries/mixed.js";
import { coxph } from "../src/index.js";
import { dnorm } from "../src/entries/distributions.js";
import { getInitial, mle, mleConfint, mleSummary, SSasymp, SSfpl, SSgompertz, SSlogis, SSmicmen, SSweibull } from "../src/entries/regression.js";
import { alias, dummyCoef, modelTables, proj, replications, seContrast } from "../src/entries/regression.js";
import { lm, type LmFormulaResult } from "../src/index.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134b-followups";
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
/** A matrix by columns (R's as.vector). */
const byCols = (m: readonly (readonly number[])[]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));

// clmm
const DCO = {
  y: ["a", "b", "c", "a", "b", "c", "b", "a", "c", "c", "b", "a", "a", "c", "b", "b"],
  x: [1.2, 2.5, 3.1, 0.8, 2.2, 3.6, 1.9, 1.1, 2.8, 3.3, 2.0, 0.9, 1.4, 3.0, 2.4, 1.7],
  g: ["g1", "g1", "g1", "g1", "g2", "g2", "g2", "g2", "g3", "g3", "g3", "g3", "g4", "g4", "g4", "g4"],
};
const fitClmm = () => clmm("y ~ x + (1 | g)", DCO);
add("clmm.no_between", () => {
  const f = fitClmm(), s = clmmSummary(f);
  return { coef: f.coefficients, se: s.values.map((r) => r[1]!), stDev: f.stDev, logLik: f.logLik, warnings: f.warnings };
}, { tol: 1e-3 });
add("clmm.no_between_vcov", () => ({ vcov: byCols(clmmVcov(fitClmm()).values), warnings: [] }), { tol: 1e-3 });
const clmmCases = (nm: string, d: typeof DCO): void => {
  const fit = () => clmm("y ~ x + (1 | g)", d);
  add(`clmm.${nm}`, () => {
    const f = fit(), s = clmmSummary(f);
    return { coef: f.coefficients, se: s.values.map((r) => r[1]!), stDev: f.stDev, logLik: f.logLik, warnings: f.warnings };
  }, { tol: 1e-3 });
  add(`clmm.${nm}_vcov`, () => ({ vcov: byCols(clmmVcov(fit()).values), warnings: [] }), { tol: 1e-3 });
  add(`clmm.${nm}_anova`, () => {
    const a = clmmAnova(clm("y ~ x", d), fit());
    return { logLik: a.values.map((r) => r[2]!), LR: a.values.map((r) => r[3]!), df: a.values.map((r) => r[4]!), p: a.values.map((r) => r[5]!), warnings: a.warnings };
  }, { tol: 1e-4 });
};
clmmCases("mixed", { ...DCO, y: ["a", "c", "b", "b", "a", "c", "c", "b", "a", "b", "c", "a", "b", "a", "c", "b"] });
add("clmm.no_between_anova", () => {
  const a = clmmAnova(clm("y ~ x", DCO), fitClmm());
  return { logLik: a.values.map((r) => r[2]!), LR: a.values.map((r) => r[3]!), df: a.values.map((r) => r[4]!), p: a.values.map((r) => r[5]!), warnings: a.warnings };
}, { tol: 1e-4 });

// coxme
const DCX = {
  time: [5, 8, 3, 9, 12, 4, 7, 10, 6, 11, 2, 13], status: [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0],
  x: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], g: ["c1", "c2", "c3", "c1", "c2", "c3", "c1", "c2", "c3", "c1", "c2", "c3"],
};
const fitCoxme = () => coxme("Surv(time, status) ~ x + (1 | g)", DCX);
add("coxme.predict_lp", () => ({ lp: coxmePredict(fitCoxme(), "lp"), warnings: [] }), { tol: 1e-4 });
add("coxme.predict_risk", () => ({ risk: coxmePredict(fitCoxme(), "risk"), warnings: [] }), { tol: 1e-4 });
const av = (a: ReturnType<typeof coxmeAnova>): Fields => ({ loglik: a.rows.map((r) => r.loglik), chisq: a.rows.map((r) => r.chisq), df: a.rows.map((r) => r.df), p: a.rows.map((r) => r.pValue), warnings: a.warnings });
// (R's p-value column of anova.coxme with one fit is not read by the experiment: null)
add("coxme.anova", () => av(coxmeAnova(fitCoxme())), { tol: 1e-4, skip: ["p"] });
add("coxme.anova_cox", () => av(coxmeAnova(coxph("Surv(time, status) ~ x", DCX) as never, fitCoxme())), { tol: 1e-4 });

// the self-starting models
// (R's self-start functions called with numbers have no gradient attribute: only the values are compared)
const ssv = (v: { value: number[]; gradient: number[][] }): Fields => ({ value: v.value, warnings: [] });
const NOGRAD = { skip: ["gradient"] };
add("ss.logis_scal0", () => ssv(SSlogis([-1, 0, 1], 1, 0, 0)), NOGRAD);
add("ss.micmen_k0", () => ssv(SSmicmen([0, 1, 2], 2, 0)), NOGRAD);
add("ss.asymp_x_big", () => ssv(SSasymp([0, 1e3], 1, 0, 1)), NOGRAD);
add("ss.weibull_x0", () => ssv(SSweibull([0, 1], 2, 1, 0.5, 2)), NOGRAD);
add("ss.gompertz_b3_0", () => ssv(SSgompertz([0, 1, 2], 3, 1, 0)), NOGRAD);
add("ss.fpl_scal0", () => ssv(SSfpl([-1, 0, 1], 0, 1, 0, 0)), NOGRAD);
const XS = [1, 2, 3, 4, 5, 6, 7, 8];
const gi = (formula: string, d: Record<string, number[]>): Fields => ({ ...getInitial(formula, d), warnings: [] });
add("getInitial.logis_const", () => gi("y ~ SSlogis(x, Asym, xmid, scal)", { x: XS, y: XS.map(() => 2) }));
add("getInitial.micmen_two", () => gi("y ~ SSmicmen(x, Vm, K)", { x: [1, 2], y: [1, 1.5] }));
add("getInitial.micmen_line", () => gi("y ~ SSmicmen(x, Vm, K)", { x: XS, y: XS.map((v) => 0.5 * v) }));
add("getInitial.asymp_line", () => gi("y ~ SSasymp(x, Asym, R0, lrc)", { x: XS, y: XS.map((v) => 1 + 0.5 * v) }));
add("getInitial.logis_three", () => gi("y ~ SSlogis(x, Asym, xmid, scal)", { x: [1, 2, 3], y: [1, 2, 2.5] }));

// mle
const nd = (v: number, m: number, s: number): number => dnorm(v, { mean: m, sd: s, log: true }) as number;
const nllFlat = (p: Record<string, number>): number => -[1.2, 2.0, 1.7].reduce((a, v) => a + nd(v, p.m!, 1), 0);
const nllNorm = (p: Record<string, number>): number => -[1.2, 2.0].reduce((a, v) => a + nd(v, p.m!, Math.exp(p.lsd!)), 0);
add("mle.flat", () => {
  const f = mle(nllFlat, { start: { m: 1, b: 0 } });
  return { coef: [f.coef.m!, f.coef.b!], se: mleSummary(f).stdError, warnings: f.warnings };
}, { tol: 1e-5 });
add("mle.flat_summary", () => {
  const s = mleSummary(mle(nllFlat, { start: { m: 1, b: 0 } }));
  return { est: s.estimate, se: s.stdError, m2logL: (s as { m2logL?: number }).m2logL, warnings: s.warnings };
}, { tol: 1e-5 });
add("mle.two", () => {
  const s = mleSummary(mle(nllNorm, { start: { m: 1, lsd: 0 } }));
  return { est: s.estimate, se: s.stdError, m2logL: (s as { m2logL?: number }).m2logL, warnings: s.warnings };
}, { tol: 1e-4 });
add("mle.two_confint", () => {
  const c = mleConfint(mle(nllNorm, { start: { m: 1, lsd: 0 } }), { method: "spline" });
  return { lower: c.lower, upper: c.upper, warnings: c.warnings ?? [] };
}, { tol: 1e-3 });

// aov helpers
const G1 = ["a", "a", "a", "b", "b", "b", "c"];
const Y1 = [5.1, 4.8, 5.5, 6.2, 6.8, 6.1, 4.1];
const D1 = { y: Y1, g: G1 };
const DSAT = { y: [1, 2, 4], g: ["a", "b", "c"] };
const DCON = { y: [3, 3, 3, 3, 3, 3], g: ["a", "a", "b", "b", "c", "c"] };
const fa = (d: Record<string, unknown[]>): LmFormulaResult => aov("y ~ g", d as never) as LmFormulaResult;
const mt = (d: Record<string, unknown[]>, type: "means" | "effects"): Fields => {
  const m = modelTables(fa(d), d as never, { type });
  return { g: m.tables.g!.values, warnings: m.warnings };
};
const mse = (d: Record<string, unknown[]>): Fields => {
  const m = modelTables(fa(d), d as never, { se: true });
  return { se: Object.values(m.se ?? {}), warnings: m.warnings };
};
add("aov.mt_one_means", () => mt(D1, "means"));
add("aov.mt_one_effects", () => mt(D1, "effects"));
add("aov.mt_sat_means", () => mt(DSAT, "means"));
add("aov.mt_sat_se", () => mse(DSAT));
add("aov.mt_const", () => mt(DCON, "effects"));
add("aov.mt_const_se", () => mse(DCON));
add("aov.proj_sat", () => ({ proj: byCols(proj(fa(DSAT)).values), warnings: [] }));
add("aov.proj_const", () => ({ proj: byCols(proj(fa(DCON)).values), warnings: [] }));
const sec = (d: { y: number[]; g: string[] }): Fields => ({ se: seContrast(fa(d), [d.g.map((v) => v === "a"), d.g.map((v) => v === "b")]) as number, warnings: [] });
add("aov.sec_sat", () => sec(DSAT));
add("aov.sec_const", () => sec(DCON));
add("aov.rep_unbal", () => { const r = replications("~ g", { g: G1 }); return { g: r.replications?.g ?? r.tables.g!.values, warnings: r.warnings }; });
add("aov.rep_one_level", () => { const r = replications("~ g + h", { g: ["a", "a", "a", "a"], h: ["u", "v", "u", "v"] }); return { ...(r.replications ?? {}), warnings: r.warnings }; });
add("aov.alias_dup", () => ({ complete: byCols(alias(lm("y ~ x + z", { y: Y1, x: [1, 2, 3, 4, 5, 6, 7], z: [2, 4, 6, 8, 10, 12, 14] }) as LmFormulaResult).complete!.values), warnings: [] }));
add("aov.alias_none", () => ({ complete: alias(lm("y ~ x", { y: Y1, x: [1, 2, 3, 4, 5, 6, 7] }) as LmFormulaResult).complete === undefined ? "none" : "some", warnings: [] }));
add("aov.dummy_alias", () => {
  const d = { y: Y1, g: G1, h: G1 };
  const dc = dummyCoef(lm("y ~ g + h", d) as LmFormulaResult, d);
  return { g: dc.g!.values, h: dc.h!.values, warnings: [] };
});
add("aov.dummy_sat", () => {
  const dc = dummyCoef(lm("y ~ g", DSAT) as LmFormulaResult, DSAT);
  return { intercept: dc["(Intercept)"]!.values, g: dc.g!.values, warnings: [] };
});

const SEP_CLMM =
  "the data are separated in x (a below 1.5, c from 2.8; named for what was meant): no maximum; R stops with clm's warning (Hessian singular, relative criterion not met) and no vcov, rStats.js's clmm returns where its iterations stop without a warning (reported, X3b)";
const COXME_BOUNDARY =
  "the between-group variance at its boundary: rStats.js's maximum is at variance 0 (the coxph fit, log-likelihood -15.46991), R's coxme stops at a small positive variance with a lower one (-15.47098); the random effects and the LR statistics differ by that";
const KNOWN: Record<string, string> = {
  "clmm.no_between": SEP_CLMM,
  "clmm.no_between_vcov": SEP_CLMM,
  "clmm.no_between_anova": SEP_CLMM,
  "coxme.predict_lp": COXME_BOUNDARY,
  "coxme.predict_risk": COXME_BOUNDARY,
  "coxme.anova": COXME_BOUNDARY,
  "coxme.anova_cox": COXME_BOUNDARY,
  "clmm.mixed":
    "the between-group variance at its bound 0: R's summary has no standard errors (its Hessian is not positive definite there), rStats.js gives those of the fixed part with the variance left out, with its warning (D0861)",
  "clmm.mixed_vcov": "the variance at its bound 0: R cannot compute vcov, rStats.js leaves the variance parameter out with a warning (D0861)",
  "aov.rep_one_level":
    "a factor of one level: R counts its replications (4), rStats.js's replications builds the design and refuses it (\"contrasts can be applied only to factors with 2 or more levels\") (reported, X3b)",
};

describe("follow-up functions on degenerate data against R (experiments/degenerate134b-followups.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
