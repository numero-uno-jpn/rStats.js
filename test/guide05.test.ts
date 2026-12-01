// The examples of the analysis guide's fifth chapter (docs/guide/05-meta-analysis.md and its Japanese version, 1.27.0)
// against R (test/fixtures/guide05.json from oracle/guide05.R): every number the chapter shows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { confintRmaMv, escalc, predictRma, ranktest, regtest, rma, rmaGlmm, rmaMh, rmaMv, rmaPeto, robustRma, vcalc } from "../src/entries/tests.js";
import { emmeans, emmprep, emmSummary } from "../src/entries/emmeans.js";

const r = JSON.parse(readFileSync(new URL("./fixtures/guide05.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : Number(v));
const close = (a: readonly number[], b: readonly unknown[], tol: number): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => {
    const e = num(b[i]);
    expect(Math.abs(v - e) / Math.max(1e-300, Math.abs(e)), `[${i}] ${v} vs ${e}`).toBeLessThan(tol);
  });
};

describe("analysis guide 5: meta-analysis", () => {
  const b = r.bcg;
  const t = { ai: b.tpos, bi: b.tneg, ci: b.cpos, di: b.cneg };
  const e = escalc("RR", t);
  const f = rma(e);
  it("1. effect sizes and the random-effects model", () => {
    close(e.yi, r.re.yi, 1e-12);
    close(e.vi, r.re.vi, 1e-14);
    const beta = f.beta.rows[0]![0]!;
    // (the REML fits agree to 1e-15 with R's (9e-14 at most): 1e-10 leaves room for the last digits of Math.log and
    // Math.exp, which differ between Node versions; 1e-6 and 1e-5 before)
    close([beta, f.se as number, f["ci.lb"] as number, f["ci.ub"] as number], [r.re.beta, r.re.se, ...r.re.ci], 1e-10);
    close([f.tau2, f.I2, f.QE, f.QEp], [r.re.tau2, r.re.I2, r.re.QE, r.re.QEp], 1e-10);
    const p = predictRma(f);
    const ex = (x: number | number[]): number => Math.exp(Array.isArray(x) ? x[0]! : x);
    close([ex(p.pred), ex(p["ci.lb"]), ex(p["ci.ub"]), ex(p["pi.lb"]), ex(p["pi.ub"])], [r.re.pred.pred, r.re.pred["ci.lb"], r.re.pred["ci.ub"], r.re.pred["pi.lb"], r.re.pred["pi.ub"]], 1e-10);
  });
  it("2. Mantel-Haenszel and Peto", () => {
    const mh = rmaMh({ measure: "RR", ...t }), mo = rmaMh({ measure: "OR", ...t }), pe = rmaPeto(t);
    close([mh.beta, mh["ci.lb"], mh["ci.ub"]].map(Math.exp), r.mh.rr, 1e-13);
    close([mo.beta, mo["ci.lb"], mo["ci.ub"]].map(Math.exp), r.mh.or, 1e-13);
    close([mo.MH, mo.MHp, mo.TA], [r.mh.cmh, r.mh.cmhp, r.mh.ta], 1e-11);
    close([pe.beta, pe["ci.lb"], pe["ci.ub"]].map(Math.exp), r.mh.peto, 1e-13);
    close([pe.QE], [r.mh.petoQ], 1e-13);
  });
  it("3. the binomial-normal model", () => {
    const g = rmaGlmm({ measure: "OR", ...t });
    // R's rma.glmm stops its optimiser about 2e-5 from the optimum (1.8e-5 observed), and the conditional likelihood
    // (CM.EL) about 8e-6
    close([g.beta[0]!, g["ci.lb"][0]!, g["ci.ub"][0]!].map(Math.exp), r.glmm.or, 1e-4);
    close([g.tau2, g["QE.LRT"]], [r.glmm.tau2, r.glmm.lrt], 1e-4);
    const c = rmaGlmm({ measure: "OR", ...t, model: "CM.EL" });
    close([c.beta[0]!, c["ci.lb"][0]!, c["ci.ub"][0]!].map(Math.exp), r.glmm.orEL, 1e-5);
    close([c.tau2], [r.glmm.tau2EL], 1e-5);
  });
  it("4. moderators and estimated marginal means", () => {
    const data = { ablat: b.ablat, alloc: b.alloc };
    const fm = rma(e, { mods: "~ ablat", data });
    // (agree to 6e-15 with R's: 1e-5 and 1e-4 before; 1e-10 as above)
    close([...fm.beta.rows.map((x) => x[0]!), ...(fm.se as number[])], [...r.mods.beta, ...r.mods.se], 1e-10);
    close([fm.R2!, fm.tau2, fm.QM, fm.QMp], [r.mods.R2, r.mods.tau2, r.mods.QM, r.mods.QMp], 1e-10);
    const fa = rma(e, { mods: "~ alloc", data });
    const s = emmSummary(emmeans(emmprep(fa), "alloc"), { type: "response" });
    expect(s.data.alloc).toEqual(r.mods.emm.alloc);
    close(s.data.response as number[], r.mods.emm.response, 1e-10);
    close(s.data["asymp.LCL"] as number[], r.mods.emm["asymp.LCL"], 1e-10);
  });
  it("5. a three-level model", () => {
    const k = r.konst;
    const m3 = rmaMv(k.yi, k.vi, { random: "~ 1 | district/school", data: { district: k.district, school: k.school } });
    // rma.mv's REML (nlminb) stops about 3e-8 from the optimum, and R's profile limits of the variance components, found
    // by a root search, are about 5e-4 off
    close([m3.beta[0]!, m3.se[0]!, ...m3.sigma2], [r.ml.beta, r.ml.se, ...r.ml.sigma2], 1e-6);
    close([m3["fit.stats"].REML.ll], [r.ml.ll], 1e-12);
    const ci = confintRmaMv(m3).random;
    close([ci[0]!["ci.lb"], ci[0]!["ci.ub"], ci[1]!["ci.lb"], ci[1]!["ci.ub"]], [r.ml.ci1[1], r.ml.ci1[2], r.ml.ci2[1], r.ml.ci2[2]], 1e-3);
    const rb = robustRma(m3, k.district);
    // (the robust standard error and p value follow the fit: 9e-10 observed, but the fit itself agrees only to 3e-8)
    close([rb.se[0]!, rb.pval[0]!], [r.ml.robSe, r.ml.robP], 1e-6);
  });
  it("6. a multivariate model", () => {
    const B = r.berkey;
    const V = vcalc(B.vi, { cluster: B.trial, obs: B.outcome, rho: 0.4 }).V;
    close(V.flat(), B.V.flat(), 1e-14);
    const mv = rmaMv(B.yi, V, { mods: "~ outcome - 1", random: "~ outcome | trial", struct: "UN", data: { outcome: B.outcome, trial: B.trial } });
    // rma.mv with an unstructured matrix: where nlminb stops, 5e-7 in the coefficients and 1e-6 in the variances and
    // the correlation (1e-4 before)
    close([...mv.beta, ...mv.se], [...B.beta, ...B.se], 1e-5);
    close([...mv.tau2, ...mv.rho], [...B.tau2, B.rho], 1e-5);
  });
  it("7. publication bias", () => {
    const k = ranktest(f);
    close([k.tau, k.pval], [r.bias.rank.tau, r.bias.rank.pval], 1e-12);
    const g = regtest(f);
    // (4e-15 observed; 1e-5 before)
    close([g.zval, g.pval], [r.bias.reg.zval, r.bias.reg.pval], 1e-10);
  });
});
