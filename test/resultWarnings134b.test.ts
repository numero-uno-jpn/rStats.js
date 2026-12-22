// R's warnings in the results group C left (1.34.0, group C2; briefs/check-2026-12/1-src.ja.md, S2): the warnings R
// gives under the same conditions (experiments/check134-C2-log.md), the fit's warnings kept by the functions given a
// fit, an empty array otherwise, and each passed to setWarningHandler once, under the name of the function called
// (the functions that did not pass them, or passed them under the name of a function they call inside).
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { glm, lm, setWarningHandler, type WarningHandler } from "../src/index.js";
import { balTab, johnsonNeyman, match, mediationMonteCarlo, moderatedMediation, simSlopes, sobelTest, weightit, weightSummary } from "../src/entries/causal.js";
import {
  btAbilities, btm, cvGlmnet, glmnet, mle, mleConfint, mleProfile, mleSummary, modelTables, qvcalc, replications, rq, rqAnova,
  rqSummary,
} from "../src/entries/regression.js";
import { uniroot } from "../src/entries/numerics.js";
import {
  aov, clogit, confintRma, confintRmaMv, cuminc, decompDesign, free1way, free1waySummary, grubbsTest, netmeasures, netmeta, netsplit, powerFree1wayTest,
  predictRma, predictRmaMv, profileRmaMv, rma, rmaMv, seSpPPVNPV, ssizeCT, survfit, survivalROC, timepoints, timeROC, timeROCAucCurve, timeROCAucDiff, timeROCCompare,
  timeROCConfint,
} from "../src/entries/tests.js";
import { coxme, coxmeAnova } from "../src/entries/mixed.js";
import { contrast, emmConfint, emmeans, emmSummary, emmTest, emtrends, jointTests, pairs, refGrid, regrid } from "../src/entries/emmeans.js";
import { anovaLoess, bs, loess } from "../src/entries/smoothing.js";
import { medpolish, qccOverdispersionTest } from "../src/entries/descriptive.js";
import { cmdscale, dist, kmeans, lda } from "../src/entries/multivariate.js";
import { arima, ets, forecast, forecastEts, pacf, predictArima, specAr, spectrum, structTS, tsdiag } from "../src/entries/timeseries.js";

afterEach(() => {
  setWarningHandler(null);
});

/** The handler's calls during f, as "source: message" */
function handled(f: () => unknown): string[] {
  const seen: string[] = [];
  setWarningHandler((message, source) => {
    seen.push(`${source}: ${message}`);
  });
  f();
  setWarningHandler(null);
  return seen;
}

const C2 = (name: string): Record<string, any> =>
  JSON.parse(readFileSync(new URL(`../experiments/check134-C2-${name}.json`, import.meta.url), "utf8")) as Record<string, any>;

describe("match: Match's warnings with replace = FALSE (experiments/check134-C2-causal.json, causal2.json)", () => {
  const r = C2("causal");
  const TREATED = r.match_more_treated.warnings[0] as string, CONTROL_ATE = r.match_ate.warnings[0] as string;
  const CONTROL_ATC = r.match_atc.warnings[0] as string, NONE = r.match_caliper.warnings[0] as string;
  const tr = [1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], x = [0.4, -0.9, 1.2, 1.0, -1.5, 0.1, 0.3, -0.2, 0.8, -0.4, 0.6, 1.9];
  const tr2 = [1, 1, 1, 0, 1, 1, 0, 1], x2 = [0.1, 0.5, 0.9, 0.4, 1.2, 0.3, 0.8, 1.5];
  it("warns when the group to be matched is the larger, with R's texts", () => {
    expect(match(tr, x).warnings).toEqual([]);
    expect(match(tr, x, { estimand: "ATE" }).warnings).toEqual([CONTROL_ATE]);
    expect(match(tr, x, { estimand: "ATC" }).warnings).toEqual([CONTROL_ATC]);
    expect(match(tr2, x2).warnings).toEqual([TREATED]);
    expect(match(tr2, x2, { estimand: "ATE" }).warnings).toEqual([TREATED]);
    expect(match(tr2, x2, { estimand: "ATC" }).warnings).toEqual([]);
    expect(match([1, 0, 1, 0, 1, 0], [0.1, 0.2, 0.5, 0.7, 0.9, 1.4], { estimand: "ATE", M: 2 }).warnings).toEqual([]);
    expect(match(tr2, x2, { caliper: 1e-6 }).warnings).toEqual([TREATED, NONE]);
  });
  it("passes them to the handler (it did not before 1.34.0)", () => {
    expect(handled(() => match(tr, x, { caliper: 1e-6 }))).toEqual([`match: ${NONE}`]);
    expect(handled(() => match(tr2, x2))).toEqual([`match: ${TREATED}`]);
  });
});

describe("the other causal results: the fits' warnings, none of their own (experiments/check134-C2-causal.json)", () => {
  const data = {
    X: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1], C: [1.2, -0.4, 0.3, 0.8, -1.1, 0.5, -0.2, 1.4, -0.7, 0.1],
    M: [1.1, 0.4, 0.9, 1.6, 0.2, 1.9, 1.3, 2.6, 1.0, 1.8], Y: [2.0, 1.1, 1.5, 2.4, 0.8, 3.1, 2.2, 3.9, 1.9, 2.8],
    W: [3.1, 2.2, 4.0, 2.8, 3.5, 2.9, 3.8, 2.4, 3.3, 4.2],
  };
  it("balTab, weightSummary, simSlopes, johnsonNeyman, sobelTest, mediationMonteCarlo, moderatedMediation", () => {
    const tr = [1, 0, 1, 0, 0, 1, 0, 0], age = [52, 40, 61, 58, 33, 47, 50, 45];
    const m = match(tr, [0.4, -0.9, 1.2, 1.0, -1.5, 0.1, 0.3, -0.2]);
    const w = weightit(tr, { age });
    const fit = lm("Y ~ X * W", data), mm = lm("M ~ X", data), my = lm("Y ~ X + M", data);
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    expect(balTab(tr, { age }, { match: m }).warnings).toEqual([]);
    expect(balTab(tr, { age }, { weightit: w }).warnings).toEqual(w.warnings);
    expect(weightSummary(w).warnings).toEqual(w.warnings);
    expect(simSlopes(fit, data, { pred: "X", modx: "W" }).warnings).toEqual([]);
    expect(simSlopes(fit, data, { pred: "X", modx: "W", robust: "HC3" }).warnings).toEqual([]);
    expect(johnsonNeyman(fit, data, { pred: "X", modx: "W" }).warnings).toEqual([]);
    expect(sobelTest(mm, my, { treat: "X", mediator: "M" }).warnings).toEqual([]);
    expect(mediationMonteCarlo(mm, my, { treat: "X", mediator: "M", nmc: 50 }).warnings).toEqual([]);
    const r = moderatedMediation(lm("M ~ X * W", data), lm("Y ~ X * W + M * W", data), data, { treat: "X", mediator: "M", moderator: "W", nmc: 50 });
    expect(r.warnings).toEqual([]);
    expect(handler).not.toHaveBeenCalled();
  });
  it("keep an exact fit's warning without passing it again", () => {
    const exact = { ...data, Y: data.X.map((v, i) => 1 + 2 * v + data.W[i]! + 0.5 * v * data.W[i]!) };
    const fit = lm("Y ~ X * W", exact);
    expect(fit.warnings).toEqual(["essentially perfect fit: summary may be unreliable"]);
    expect(handled(() => {
      expect(simSlopes(fit, exact, { pred: "X", modx: "W" }).warnings).toEqual(fit.warnings);
      expect(johnsonNeyman(fit, exact, { pred: "X", modx: "W" }).warnings).toEqual(fit.warnings);
    })).toEqual([]);
  });
});

describe("glmnet and cvGlmnet (experiments/check134-C2-glmnet.json)", () => {
  const r = C2("glmnet");
  const FEW = r.binomial_7.warnings[0] as string, AUC = r.cv_auc_folds8.warnings[0] as string;
  const GROUPED = r.cv_gaussian_small_folds.warnings[0] as string;
  const n = 20;
  const X = Array.from({ length: n }, (_, i) => [Math.sin(i + 1), Math.cos((i + 1) * 1.7), ((i + 1) % 5) / 5]);
  const y7 = Array.from({ length: n }, (_, i) => (i < 7 ? 1 : 0)), y8 = Array.from({ length: n }, (_, i) => (i < 8 ? 1 : 0));
  it("glmnet: a binomial or multinomial class of fewer than 8 observations (counts, not weights)", () => {
    expect(glmnet(X, y7, { family: "binomial" }).warnings).toEqual([FEW]);
    expect(glmnet(X, y7.map((v) => 1 - v), { family: "binomial" }).warnings).toEqual([FEW]);
    expect(glmnet(X, y7, { family: "binomial", weights: new Array<number>(n).fill(2) }).warnings).toEqual([FEW]);
    expect(glmnet(X, y8, { family: "binomial" }).warnings).toEqual([]);
    expect(glmnet(X, y8, { family: "binomial", weights: new Array<number>(n).fill(0.5) }).warnings).toEqual([]);
    const ym = [...new Array<string>(7).fill("a"), ...new Array<string>(6).fill("b"), ...new Array<string>(7).fill("c")];
    expect(glmnet(X, ym, { family: "multinomial" }).warnings).toEqual([FEW]);
    expect(glmnet(X, X.map((row) => row[0]! + row[1]!)).warnings).toEqual([]);
    expect(handled(() => glmnet(X, y7, { family: "binomial" }))).toEqual([`glmnet: ${FEW}`]);
  });
  it("cvGlmnet: R's text for AUC with fewer than 10 observations per fold on average, grouped below 3, the folds' fits", () => {
    const N = 60;
    const XX = Array.from({ length: N }, (_, i) => [Math.sin(i + 1), Math.cos((i + 1) * 1.7), ((i + 1) % 7) / 7]);
    const yy = XX.map((_, i) => ((i + 1) % 3 === 0 || Math.sin(i + 1) > 0.6 ? 1 : 0));
    const auc8 = cvGlmnet(XX.slice(0, 40), yy.slice(0, 40), { family: "binomial", typeMeasure: "auc", foldid: Array.from({ length: 40 }, (_, i) => (i % 5) + 1) });
    expect(auc8.warnings).toEqual([AUC]);
    expect(auc8.name).toBe("deviance");
    const auc12 = cvGlmnet(XX, yy, { family: "binomial", typeMeasure: "auc", foldid: Array.from({ length: N }, (_, i) => (i % 5) + 1) });
    expect(auc12.warnings).toEqual([]);
    expect(auc12.name).toBe("auc");
    const small = cvGlmnet(XX.slice(0, 10), XX.slice(0, 10).map((row, i) => row[0]! + Math.sin(i + 1)), { foldid: [1, 2, 3, 4, 5, 1, 2, 3, 4, 5] });
    expect(small.warnings).toEqual([GROUPED]);
    const folds = cvGlmnet(X, y8, { family: "binomial", foldid: Array.from({ length: n }, (_, i) => (i % 4) + 1) });
    expect(folds.warnings).toEqual([FEW]);
    expect(handled(() => cvGlmnet(X, y8, { family: "binomial", foldid: Array.from({ length: n }, (_, i) => (i % 4) + 1) }))).toEqual([`cvGlmnet: ${FEW}`]);
  });
});

describe("uniroot: R's warning when Brent's iterations run out (experiments/check134-C2-misc2.json, misc3.json)", () => {
  const r2 = C2("misc2"), r3 = C2("misc3");
  const sq = (x: number): number => x * x - 2;
  it("gives R's root, count and text", () => {
    for (const m of [1, 2, 3, 4, 5, 6, 7]) {
      const u = uniroot(sq, 0, 2, { maxiter: m });
      const ref = r2[`uniroot_maxiter_${m}`];
      expect(u.warnings).toEqual(ref.warnings);
      expect(u.iter).toBe(ref.value.iter);
      expect(u.root).toBeCloseTo(ref.value.root, 12);
    }
    // the iterations extending the interval are not counted in the text
    const e = uniroot((x) => x ** 3 - 10, 0, 2, { extendInt: "yes", maxiter: 4, tol: 1e-300 });
    expect(e.warnings).toEqual(r3.yes_tiny_4.warnings);
    expect([e.iter, e.initIt]).toEqual([r3.yes_tiny_4.value.iter, r3.yes_tiny_4.value["init.it"]]);
    expect(handled(() => uniroot(sq, 0, 2, { maxiter: 3 }))).toEqual(["uniroot: _NOT_ converged in 3 iterations"]);
    expect(handled(() => uniroot(sq, 0, 2))).toEqual([]);
  });
});

describe("mle methods: the square root of a negative variance (experiments/check134-C2-misc.json)", () => {
  const r = C2("misc");
  it("mleSummary and mleConfint warn as R's summary and profile; the fit's warnings are kept", () => {
    expect(r.mle_negvar_summary.warnings).toEqual(["NaNs produced"]);
    const fneg = mle((p) => -((p.p! - 2) ** 2), { start: { p: 0.5 }, method: "L-BFGS-B", lower: { p: 0 }, upper: { p: 1 } });
    expect(fneg.vcov[0]![0]!).toBeLessThan(0);
    expect(mleSummary(fneg).warnings).toEqual(["NaNs produced"]);
    expect(mleConfint(fneg).warnings).toEqual(["NaNs produced"]);
    expect(handled(() => mleProfile(fneg))).toEqual(["mleProfile: NaNs produced"]);
    expect(handled(() => mleConfint(fneg))).toEqual(["mleConfint: NaNs produced"]);
    const y = [26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8];
    const f = mle((p) => -y.reduce((s, v) => s + v * Math.log(p.lambda!) - p.lambda!, 0), { start: { lambda: 5 } });
    expect(handled(() => {
      expect(mleSummary(f).warnings).toEqual(f.warnings);
      expect(mleConfint(f).warnings).toEqual(f.warnings);
    })).toEqual([]);
  });
});

describe("rqAnova: its covariance's warnings, as summary.rq's (experiments/check134-C2-misc2.json, check134-final-rq.json)", () => {
  const r = C2("misc2");
  const f = JSON.parse(readFileSync(new URL("../experiments/check134-final-rq.json", import.meta.url), "utf8")) as Record<string, any>;
  const YR = [1.2, 1.9, 3.2, 3.8, 5.1, 6.3, 6.8, 8.4, 9.1, 9.7];
  const dat = (n: number) => {
    const x = Array.from({ length: n }, (_, i) => i + 1);
    return { y: YR.slice(0, n), x, z: x.map((v) => (v * 7) % 5) };
  };
  it("keeps the fits' warnings, adds its own and passes them once under its name", () => {
    const h = rq("y ~ x", dat(6), { tau: [0.2, 0.5] });
    expect(h.warnings).toEqual(f.n6_t20_50.fit.warnings);
    const own = rqSummary(h, { se: "nid" }).warnings.filter((w) => w.endsWith("non-positive fis"));
    expect(own).toEqual(f.n6_t20_50.summary.warnings);
    expect(rqAnova(h).warnings).toEqual([...h.warnings, ...f.n6_t20_50.anova.warnings]);
    expect((rqAnova(h) as { statistic: number }).statistic).toBeCloseTo(f.n6_t20_50.anova.value[2], 10);
    expect(handled(() => rqAnova(h))).toEqual(own.map((w) => `rqAnova: ${w}`));
    expect(handled(() => rqAnova(h, false))).toEqual(f.n6_t20_50.anova_sep.warnings.map((w: string) => `rqAnova: ${w}`));
    // nested: the fits' "Solution may be nonunique", then the covariance's count (the F of n = 6 is at another vertex
    // of the nonunique refit, so only the warnings are compared there)
    for (const [nm, n] of [["n7_t50", 7], ["n6_t50", 6], ["n10_t30", 10]] as const) {
      const d = dat(n), tau = nm === "n10_t30" ? 0.3 : 0.5;
      const big = rq("y ~ x + z", d, { tau }), small = rq("y ~ x", d, { tau });
      expect([big.warnings, small.warnings]).toEqual([f[`nested_${nm}`].fit_warnings.big, f[`nested_${nm}`].fit_warnings.small]);
      const a = rqAnova(big, small) as { statistic: number; warnings: string[] };
      expect(a.warnings).toEqual(f[`nested_${nm}`].anova.warnings);
      if (nm !== "n6_t50") expect(a.statistic).toBeCloseTo(f[`nested_${nm}`].anova.value[2], 10);
    }
    const dq = { x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], z: [2, 1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11],
      y: [1.2, 2.1, 2.9, 4.3, 5.1, 5.8, 7.4, 8.0, 8.8, 10.4, 11.1, 11.8] };
    const [dqBig, dqSmall] = [rq("y ~ x + z", dq), rq("y ~ x", dq)];
    expect([dqBig.warnings, dqSmall.warnings]).toEqual([f.dq_fits.big.warnings, f.dq_fits.small.warnings]);
    expect(rqAnova(dqBig, dqSmall).warnings).toEqual([...f.dq_fits.big.warnings, ...r.anova_nested.warnings]);
    expect(handled(() => rqAnova(dqBig, dqSmall))).toEqual([]);
  });
  it("stops where R's covariance is singular (R: \"singular matrix in 'backsolve'\" after its warning)", () => {
    expect(r.anova_n20.error).toMatch(/singular matrix/);
    expect(r.summary_n20.error).toMatch(/singular matrix/);
    const dn = { x: Array.from({ length: 20 }, (_, i) => i + 1), y: [1, 3, 2, 5, 4, 6, 8, 7, 9, 12, 10, 11, 14, 13, 15, 17, 16, 18, 20, 19] };
    const h = rq("y ~ x", dn, { tau: [0.1, 0.5, 0.9] });
    expect(() => rqSummary(h, { se: "nid" })).toThrow(/singular covariance matrix/);
    expect(() => rqAnova(h)).toThrow(/singular covariance matrix/);
    expect(() => rqAnova(h, false)).toThrow(/singular covariance matrix/);
    expect(r.summary_ties_taus.error).toMatch(/singular matrix/);
    const gq = rq("y ~ x", { x: [1, 1, 2, 2, 3, 3, 4, 4], y: [1, 2, 2, 3, 3, 4, 4, 5] }, { tau: [0.25, 0.5] });
    expect(() => rqSummary(gq, { se: "nid" })).toThrow(/singular covariance matrix/);
    expect(() => rqAnova(gq)).toThrow(/singular covariance matrix/);
  });
});

describe("functions that did not pass their warnings to the handler", () => {
  it("medpolish, grubbsTest, cmdscale, lda, kmeans, dist, bs, modelTables, replications, rqSummary", () => {
    expect(handled(() => medpolish([[1, 2, 30], [4, 50, 6], [70, 8, 9]], { maxiter: 1 }))).toEqual(["medpolish: medpolish() did not converge in 1 iteration"]);
    expect(handled(() => grubbsTest([1, 5]))).toEqual(["grubbsTest: NaNs produced"]);
    expect(handled(() => cmdscale(dist([[0, 0], [1, 0], [0, 1], [1, 1]]), { k: 3 }))).toEqual(["cmdscale: only 2 of the first 3 eigenvalues are > 0"]);
    expect(handled(() => lda([[1, 2], [2, 4], [3, 6], [4, 8], [1.5, 3], [2.5, 5]], ["a", "a", "a", "b", "b", "b"]))).toEqual(["lda: variables are collinear"]);
    const cv = lda([[1, 2], [2, 4], [3, 6], [4, 8], [1.5, 3], [2.5, 5]], ["a", "a", "a", "b", "b", "b"], { CV: true });
    expect(cv.warnings).toEqual(["variables are collinear"]);
    const km = kmeans([[1, 1], [1.2, 0.8], [5, 5], [5.2, 4.9], [9, 9], [9.1, 8.8]], 2, { iterMax: 1, algorithm: "Lloyd" });
    expect(handled(() => kmeans([[1, 1], [1.2, 0.8], [5, 5], [5.2, 4.9], [9, 9], [9.1, 8.8]], 2, { iterMax: 1, algorithm: "Lloyd" })))
      .toEqual(km.warnings.map((w) => `kmeans: ${w}`));
    expect(handled(() => dist([[1, Infinity], [0, 1]], { method: "binary" }))).toEqual(["dist: treating non-finite values as NA"]);
    expect(handled(() => bs([1, 2, 3, 4, 5], { knots: [1, 1] }))).toEqual(bs([1, 2, 3, 4, 5], { knots: [1, 1] }).warnings.map((w) => `bs: ${w}`));
    const d = { y: [5.1, 4.8, 5.5, 6.2, 6.8, 6.1, 4.1, 3.9], g: ["a", "a", "a", "b", "b", "b", "c", "c"] };
    expect(handled(() => modelTables(aov("y ~ g", d) as never, d, { se: true }))).toEqual(["modelTables: Design is unbalanced - use se.contrast() for se's"]);
    expect(handled(() => replications("y ~ a + x", { y: [1, 2, 3, 4], a: ["p", "p", "q", "q"], x: [1, 2, 3, 4] })))
      .toEqual(["replications: non-factors ignored: x"]);
    const h = rq("y ~ x", { x: [1, 2, 3, 4, 5, 6], y: [1.2, 1.9, 3.2, 3.8, 5.1, 6.3] }, { tau: [0.2, 0.5] });
    const s = rqSummary(h, { se: "nid" });
    expect(s.warnings).toEqual(["2 non-positive fis"]);
    expect(handled(() => rqSummary(h, { se: "nid" }))).toEqual(s.warnings.map((w) => `rqSummary: ${w}`));
  });
  it("clogit, survfit and pacf pass their own warnings under their names, not those of the functions they call", () => {
    // separated matched sets: coxph's warning on an infinite coefficient, now passed as clogit's
    const y = [1, 0, 1, 0, 1, 0], x = [[1], [0], [1], [0], [1], [0]];
    const fit = clogit(y, x, [1, 1, 2, 2, 3, 3], { method: "approximate" });
    expect(fit.warnings.length).toBeGreaterThan(0);
    expect(handled(() => clogit(y, x, [1, 1, 2, 2, 3, 3], { method: "approximate" }))).toEqual(fit.warnings.map((w) => `clogit: ${w}`));
    // Surv's warning of the formula's frame, passed with survfit's (it was left out before)
    const d = { time: [5, 8, 2, 9, 4, 7, 3, 6], status: [1, 1, 1, 0, 1, 3, 1, 0], g: ["a", "a", "a", "a", "b", "b", "b", "b"] };
    expect(survfit("Surv(time, status) ~ g", d).warnings).toEqual(["Invalid status value, converted to NA"]);
    expect(handled(() => survfit("Surv(time, status) ~ g", d))).toEqual(["survfit: Invalid status value, converted to NA"]);
    expect(handled(() => pacf([1, 3, 2, 5, 4, 6, 8, 7, 9, 12]))).toEqual([]);
  });
});

describe("results with R's warnings of the fit only (R gives none of its own: experiments/check134-C2-misc.json, rma.json, roc.json)", () => {
  it("ssizeCT, qccOverdispersionTest, powerFree1wayTest, survivalROC: none", () => {
    expect(ssizeCT(0.8, 1, 0.3, 0.4, 0.6).warnings).toEqual([]);
    expect(qccOverdispersionTest([12, 15, 8, 10, 4, 7, 16, 9, 14, 10], { size: new Array<number>(10).fill(50), type: "binomial" }).warnings).toEqual([]);
    expect(powerFree1wayTest(20, { delta: 0.5 }).warnings).toEqual([]);
    expect(survivalROC([1, 2, 3, 4, 5, 6, 7, 8], [1, 0, 1, 1, 0, 1, 0, 1], [0.5, 0.1, 0.9, 0.7, 0.2, 0.8, 0.3, 0.6], { predictTime: 5 }).warnings).toEqual([]);
  });
  it("the timeROC family; seSpPPVNPV with iid at a time without cases (R's iid warnings)", () => {
    const r = C2("roc");
    const d = r.d as { T: number[]; delta: number[]; marker: number[]; other: number[] };
    const x = timeROC(d.T, d.delta, d.marker, { times: [5, 10, 15], iid: true });
    const y = timeROC(d.T, d.delta, d.other, { times: [5, 10, 15], iid: true });
    for (const v of [x, timeROCConfint(x, { nSim: 50 }), timeROCCompare(x, y), timeROCAucCurve(x, { nSim: 50 }), timeROCAucDiff(x, y)]) expect(v.warnings).toEqual([]);
    const IID = r.sesp_mid_iid.warnings as string[];
    expect(seSpPPVNPV(0, d.T, d.delta, d.marker, { times: [5], iid: true }).warnings).toEqual(IID);
    expect(seSpPPVNPV(0, d.T, d.delta, d.marker, { times: [0.5, 5], iid: true }).warnings).toEqual(IID);
    expect(seSpPPVNPV(0, d.T, d.delta, d.marker, { times: [5, 10], iid: true }).warnings).toEqual(C2("roc2").sesp_5_10.warnings);
    expect(seSpPPVNPV(0, d.T, d.delta, d.marker, { times: [5] }).warnings).toEqual(r.sesp_above.warnings);
    expect(handled(() => seSpPPVNPV(0, d.T, d.delta, d.marker, { times: [5], iid: true }))).toEqual(IID.map((w) => `seSpPPVNPV: ${w}`));
  });
  it("meta-analysis: confint, predict, the rma.mv companions and the netmeta summaries keep the fit's", () => {
    const f = rma([0.1, 0.4, -0.2, 0.5, 0.3, 0.25], [0.01, 0.04, 0.0225, 0.09, 0.0484, 0.0144]);
    expect(confintRma(f).warnings).toEqual(f.warnings);
    expect(predictRma(f).warnings).toEqual(f.warnings);
    const mv = rmaMv([0.1, 0.4, -0.2, 0.5, 0.3, 0.25, 0.15, 0.2], [0.01, 0.04, 0.0225, 0.09, 0.0484, 0.0144, 0.02, 0.03],
      { random: "~ 1 | g", data: { g: ["a", "a", "b", "b", "c", "c", "d", "d"] } });
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    expect(predictRmaMv(mv).warnings).toEqual(mv.warnings);
    expect(profileRmaMv(mv, { sigma2: 1, steps: 3 }).warnings).toEqual(mv.warnings);
    expect(confintRmaMv(mv).warnings).toEqual(mv.warnings);
    const te = [-0.3, -0.5, -0.15, -0.2, 0.25, 0.1], se = [0.1, 0.12, 0.15, 0.11, 0.14, 0.13];
    const nm = netmeta(te, se, ["A", "A", "B", "A", "C", "B"], ["B", "C", "C", "D", "D", "D"], ["s1", "s2", "s3", "s4", "s5", "s6"], { referenceGroup: "A" });
    for (const v of [netsplit(nm), decompDesign(nm), netmeasures(nm)]) expect(v.warnings).toEqual(nm.warnings);
    expect(handler).not.toHaveBeenCalled();
  });
  it("emmeans: the grid and its summaries keep the fit's warnings and pass none", () => {
    const d = { y: [1, 2, 3, 2, 5, 8], g: ["a", "a", "a", "b", "b", "b"], x: [1, 2, 3, 1, 2, 3] };
    const exact = lm("y ~ g * x", { ...d, y: d.x.map((v, i) => (d.g[i] === "a" ? v : 3 * v - 1)) });
    const fit = lm("y ~ g * x", d);
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    for (const f of [fit, exact]) {
      const g = emmeans(f, "g");
      const w = f.warnings;
      for (const v of [refGrid(f), g, contrast(g), pairs(g), regrid(g), emtrends(f, "g", { var: "x" })]) expect(v.warnings).toEqual(w);
      for (const v of [emmSummary(g), emmConfint(g), emmTest(g), emmTest(g, { joint: true }), jointTests(f)]) expect(v.warnings).toEqual(w);
    }
    expect(exact.warnings).toEqual(["essentially perfect fit: summary may be unreliable"]);
    expect(handler).not.toHaveBeenCalled();
    const gl = glm("y ~ x", { y: [0, 0, 1, 0, 1, 1], x: [1, 2, 3, 4, 5, 6] }, { family: "binomial" });
    expect(emmeans(gl, "x").warnings).toEqual(gl.warnings);
  });
  it("timepoints, coxmeAnova, btAbilities, qvcalc, anovaLoess, free1waySummary", () => {
    const ci = cuminc([1.2, 2.3, 3.1, 4.0, 4.4, 5.6, 6.1, 7.3, 8.8, 9.0, 2.2, 3.8], [1, 2, 1, 0, 1, 2, 1, 0, 2, 1, 1, 0]);
    expect(timepoints(ci, [2, 5]).warnings).toEqual(ci.warnings);
    const cd = { time: [5, 8, 2, 9, 4, 7, 3, 6, 10, 1, 12, 11], status: [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1], x: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
      g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"] };
    const cm = coxme("Surv(time, status) ~ x + (1 | g)", cd, { vfixed: [0.5] });
    expect(coxmeAnova(cm).warnings).toEqual(cm.warnings);
    const contests = { player1: ["a", "a", "b", "a", "b", "c"], player2: ["b", "c", "c", "d", "d", "d"], win1: [3, 2, 1, 4, 2, 1], win2: [1, 1, 2, 1, 1, 2] };
    const bt = btm(contests, { outcome: ["win1", "win2"], player1: "player1", player2: "player2" });
    const ab = btAbilities(bt);
    expect(ab.warnings).toEqual(bt.warnings);
    expect(qvcalc(ab).warnings).toEqual(bt.warnings);
    const xs = Array.from({ length: 30 }, (_, i) => i + 1), ys = xs.map((v) => Math.sin(v / 4) + (v % 3) / 10);
    const l1 = loess(xs, ys, { span: 0.9 }), l2 = loess(xs, ys, { span: 0.5 });
    expect(anovaLoess(l1, l2).warnings).toEqual([...new Set([...l1.warnings, ...l2.warnings])]);
    const v = [1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1, 2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5];
    const fw = free1way(v, [..."aaaaaaaabbbbbbb"]);
    expect(free1waySummary(fw, { test: "Wald" }).warnings).toEqual(fw.warnings);
  });
  it("time series: tsdiag, specAr, spectrum and the forecasts keep the fit's", () => {
    const lh = [2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2.0, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9, 1.8, 2.7, 3.0,
      2.3, 2.0, 2.0, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1, 3.4, 3.0, 2.9];
    const fixedAr = arima(lh, { order: [1, 0, 1], fixed: [0.5, NaN, NaN] });
    expect(fixedAr.warnings).toEqual(["some AR parameters were fixed: setting transform.pars = FALSE"]);
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    expect(tsdiag(fixedAr, { gofLag: 3 }).warnings).toEqual(fixedAr.warnings);
    expect(tsdiag(structTS(lh, { type: "level" }), { gofLag: 3 }).warnings).toEqual([]);
    expect(predictArima(fixedAr, 3).warnings).toEqual(fixedAr.warnings);
    expect(forecast(fixedAr, { h: 3 }).warnings).toEqual(fixedAr.warnings);
    expect(specAr(lh).warnings).toEqual([]);
    expect(spectrum(lh).warnings).toEqual([]);
    expect(spectrum(lh, { method: "ar" }).warnings).toEqual([]);
    expect(handler).not.toHaveBeenCalled();
    const freq = "Seasonal models are not supported for data with frequency greater than 24, fitting a non-seasonal model. Try `stlf()` for seasonal forecasts.";
    const y = Array.from({ length: 70 }, (_, i) => 10 + Math.sin(i / 3) + (i % 7) / 10);
    const e = ets(y, { frequency: 52 });
    expect(forecastEts(e, { h: 2 }).warnings).toEqual([freq]);
    handler.mockClear();
    // (a series of frequency above 12 longer than two periods goes to stlm, whose ets has no seasonal letter)
    expect(forecast(y, { frequency: 52, h: 2 }).warnings).toEqual([freq]);
    expect(handler.mock.calls).toEqual([[freq, "forecast"]]);
  });
});
