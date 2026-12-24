// The remaining hypothesis tests on degenerate data against R (1.34.0, X3c; experiments/degenerate134c-htest2.R,
// experiments/check134-X3c-log.md): multiple comparisons on all-equal data, a constant group, groups of one, ties
// within every group and two groups; power and sample size at a zero effect or an extreme proportion; ROC curves of a
// constant predictor, of separated data and of one case and one control; timeROC without events or with a constant
// marker; Boschloo's test, Fleiss' kappa, Kendall's W, the ICC and free1way on tables and ratings without spread.
import { describe, it } from "vitest";
import {
  boschlooTest,
  ciAuc,
  coords,
  covRoc,
  dscfAllPairsTest,
  dunnettTest,
  epiSsequb,
  epiSsequc,
  epiSsninfb,
  epiSssupb,
  epiSssupc,
  free1way,
  frdAllPairsConoverTest,
  frdAllPairsNemenyiTest,
  gamesHowellTest,
  icc,
  kappamFleiss,
  kendallW,
  kwAllPairsConoverTest,
  kwAllPairsDunnTest,
  kwAllPairsNemenyiTest,
  manyOneUTest,
  numDEpi,
  ph2simon,
  powerAnovaTest,
  powerCT,
  powerEpi,
  powerPropTest,
  powerRocTest,
  powerTTest,
  roc,
  rocTest,
  scheffeTest,
  ssizeCT,
  timeROC,
  tukeyTest,
  varRoc,
  williamsTest,
  type PMCMRResult,
  type RocResult,
} from "../src/entries/tests.js";
import { ptukey } from "../src/entries/distributions.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134c-htest2";
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
const vec = (v: number[] | number): Fields => [v].flat() as unknown as Fields;
/** R's matrices of statistics and p-values read by rows (NA above the diagonal) */
const pm = (t: PMCMRResult & { warnings?: string[] }): Fields => ({ statistic: t.statistic, p: t.pValue, warnings: t.warnings ?? [] });

const G3 = ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"];
const D: Record<string, { x: number[]; g: string[] }> = {
  all_equal: { x: new Array<number>(12).fill(5), g: G3 },
  one_const: { x: [5, 5, 5, 5, 1.2, 2.5, 3.1, 4.4, 6.1, 7.3, 5.2, 8.8], g: G3 },
  tied_groups: { x: [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3], g: G3 },
  singletons: { x: [1, 2, 3], g: ["a", "b", "c"] },
  two_groups: { x: [1.2, 2.5, 3.1, 4.4, 6.1, 7.3, 5.2, 8.8], g: ["a", "a", "a", "a", "b", "b", "b", "b"] },
};
const MC: Record<string, (x: number[], g: string[]) => PMCMRResult> = {
  dunnett: (x, g) => dunnettTest(x, g),
  dunn: (x, g) => kwAllPairsDunnTest(x, g),
  conover: (x, g) => kwAllPairsConoverTest(x, g),
  nemenyi: (x, g) => kwAllPairsNemenyiTest(x, g),
  dscf: (x, g) => dscfAllPairsTest(x, g),
  gameshowell: (x, g) => gamesHowellTest(x, g),
  tukey: (x, g) => tukeyTest(x, g),
  manyoneu: (x, g) => manyOneUTest(x, g),
  scheffe: (x, g) => scheffeTest(x, g),
};
// studentized-range and multivariate-t p-values: R's ptukey (D0005) and pmvt (D0885) are accurate to about 8 digits
const MC_TOL = { tol: 1e-7 } as const;
for (const [fn, f] of Object.entries(MC)) for (const [d, { x, g }] of Object.entries(D)) add(`mc.${fn}.${d}`, () => pm(f(x, g)), MC_TOL);
for (const [d, { x, g }] of Object.entries(D)) {
  add(`mc.williams.${d}`, () => {
    const t = williamsTest(x, g);
    return { statistic: t.statistic, crit: t.critValue ?? [], warnings: t.warnings };
  }, { tol: 1e-6 });
}
const Y: Record<string, number[][]> = {
  all_equal: [[3, 3, 3], [3, 3, 3], [3, 3, 3], [3, 3, 3], [3, 3, 3]],
  rows_tied: [[1, 1, 1], [2, 2, 2], [3, 3, 3], [1, 2, 3], [3, 2, 1]],
  two_blocks: [[1, 2, 3], [3, 1, 2]],
};
for (const [d, y] of Object.entries(Y)) {
  add(`frd.nemenyi.${d}`, () => pm(frdAllPairsNemenyiTest(y)), MC_TOL);
  add(`frd.conover.${d}`, () => pm(frdAllPairsConoverTest(y)), MC_TOL);
}

const pw = (r: { n: number; delta: number; power: number; sigLevel: number; warnings: string[] }): Fields => ({ n: r.n, delta: r.delta, power: r.power, sig: r.sigLevel, warnings: r.warnings });
// R's uniroot for n, within its tolerance
const ROOT = { tol: 1e-4 } as const;
add("power.t_delta0", () => pw(powerTTest({ n: 10, delta: 0, sd: 1 })));
add("power.t_n_delta0", () => pw(powerTTest({ delta: 0, sd: 1, power: 0.8 })));
add("power.t_n2", () => pw(powerTTest({ n: 2, delta: 1, sd: 1 })));
add("power.t_power_alpha", () => pw(powerTTest({ delta: 1, sd: 1, power: 0.05 })), ROOT);
add("power.t_one_sample_n2", () => pw(powerTTest({ n: 2, delta: 1, type: "one.sample" })));
add("power.prop_equal", () => {
  const r = powerPropTest({ n: 50, p1: 0.3, p2: 0.3 });
  return { power: r.power, warnings: r.warnings };
});
add("power.prop_n_equal", () => ({ n: powerPropTest({ p1: 0.3, p2: 0.3, power: 0.8 }).n, warnings: [] }));
add("power.prop_0_1", () => {
  const r = powerPropTest({ n: 5, p1: 0, p2: 1 });
  return { power: r.power, warnings: r.warnings };
});
add("power.prop_n_0_1", () => {
  const r = powerPropTest({ p1: 0, p2: 1, power: 0.8 });
  return { n: r.n, warnings: r.warnings };
}, ROOT);
add("power.anova_between0", () => {
  const r = powerAnovaTest({ groups: 3, n: 5, betweenVar: 0, withinVar: 1 });
  return { power: r.power, warnings: r.warnings };
});
add("power.anova_n_between0", () => {
  const r = powerAnovaTest({ groups: 3, betweenVar: 0, withinVar: 1, power: 0.8 });
  return { n: r.n, warnings: r.warnings };
});
add("power.anova_groups2_n2", () => {
  const r = powerAnovaTest({ groups: 2, n: 2, betweenVar: 1, withinVar: 1 });
  return { power: r.power, warnings: r.warnings };
});
const ep = (r: { nTotal: number; nTreat: number; nControl: number; power: number; warnings: string[] }): Fields => ({
  n_total: r.nTotal, n_treat: r.nTreat, n_control: r.nControl, power: r.power, warnings: r.warnings,
});
const EPI = { r: 1, nfractional: true, alpha: 0.05 } as const;
add("epi.sssupb_equal", () => ep(epiSssupb(0.5, 0.5, 0, { ...EPI, n: null, power: 0.8, sidedTest: 2 })));
add("epi.sssupb_power_equal", () => ep(epiSssupb(0.5, 0.5, 0, { ...EPI, n: 100, power: null, sidedTest: 2 })));
add("epi.ssequb_equal", () => ep(epiSsequb(0.5, 0.5, null, { ...EPI, n: null, power: 0.8, type: "equality" })));
add("epi.ssninfb_zero", () => ep(epiSsninfb(0, 0, 0.1, { ...EPI, n: null, power: 0.8 })));
add("epi.sssupc_sigma0", () => ep(epiSssupc(5, 4, 0, 0.5, { ...EPI, n: null, power: 0.8, sidedTest: 2 })));
add("epi.ssequc_equal", () => ep(epiSsequc(5, 5, 1, null, { ...EPI, n: null, power: 0.8, type: "equality" })));
add("epi.ssizeCT_RR1", () => {
  const r = ssizeCT(0.8, 1, 0.3, 0.4, 1, { alpha: 0.05 });
  return { ...vec([r.nE, r.nC]), warnings: r.warnings };
}, { warnings: false });
add("epi.powerCT_RR1", () => vec(powerCT(100, 100, 0.3, 0.4, 1, { alpha: 0.05 })), { warnings: false });
add("epi.powerEpi_theta1", () => vec(powerEpi(100, 1, 0.4, 0.5, 0.1, { alpha: 0.05 })), { warnings: false });
add("epi.numDEpi_theta1", () => vec(numDEpi(0.8, 1, 0.4, 0.1, { alpha: 0.05 })), { warnings: false });
const simonRow = (pu: number, pa: number, e1: number, e2: number): Fields => {
  const s = ph2simon(pu, pa, e1, e2, { nmax: 30 });
  const r = s.out[0]!;
  return { ...vec([r.r1, r.n1, r.r, r.n, r.enP0, r.petP0]) };
};
add("epi.ph2simon_equal", () => simonRow(0.3, 0.3, 0.05, 0.1), { warnings: false });
add("epi.ph2simon_pu0", () => simonRow(0, 0.2, 0.05, 0.2), { warnings: false });

const rc = (r: RocResult): Fields => ({
  auc: r.auc, direction: r.direction, thresholds: r.thresholds, sens: r.sensitivities, spec: r.specificities, warnings: r.warnings,
});
const RESP6 = [0, 0, 0, 1, 1, 1];
const R: Record<string, { resp: number[]; pred: number[] }> = {
  const: { resp: RESP6, pred: [2, 2, 2, 2, 2, 2] },
  separated: { resp: RESP6, pred: [1, 2, 3, 4, 5, 6] },
  reversed: { resp: RESP6, pred: [6, 5, 4, 3, 2, 1] },
  one_each: { resp: [0, 1], pred: [1, 2] },
  tied_across: { resp: RESP6, pred: [1, 2, 3, 3, 4, 5] },
};
for (const [d, { resp, pred }] of Object.entries(R)) {
  const lt = (): RocResult => roc(resp, pred, { direction: "<" });
  add(`roc.${d}.roc`, () => rc(roc(resp, pred)));
  add(`roc.${d}.roc_lt`, () => rc(lt()));
  add(`roc.${d}.ci_delong`, () => {
    const c = ciAuc(lt(), { method: "delong" });
    return { ci: [c.confInt[0], c.estimate, c.confInt[1]], warnings: c.warnings };
  });
  add(`roc.${d}.var`, () => {
    const v = varRoc(lt());
    return { ...vec(v.value), warnings: v.warnings };
  });
  add(`roc.${d}.coords_best`, () => {
    const c = coords(lt(), "best");
    return { threshold: c.threshold, sens: c.sensitivity, spec: c.specificity, warnings: c.warnings };
  });
  add(`roc.${d}.test_self`, () => {
    const t = rocTest(lt(), lt(), { method: "delong", paired: true });
    return { statistic: t.statistic, p: t.pValue, warnings: t.warnings };
  });
  add(`roc.${d}.cov_self`, () => {
    const v = covRoc(lt(), lt(), { method: "delong" });
    return { ...vec(v.value), warnings: v.warnings };
  });
}
add("roc_extra.test_const_vs_sep", () => {
  const t = rocTest(roc(RESP6, [2, 2, 2, 2, 2, 2], { direction: "<" }), roc(RESP6, [1, 2, 3, 4, 5, 6], { direction: "<" }), { method: "delong", paired: true });
  return { statistic: t.statistic, p: t.pValue, warnings: t.warnings };
});
add("roc_extra.cov_one_perfect", () => {
  const v = covRoc(roc(RESP6, [1, 2, 3, 4, 5, 6], { direction: "<" }), roc(RESP6, [1, 2, 3, 3, 4, 5], { direction: "<" }), { method: "delong" });
  return { ...vec(v.value), warnings: v.warnings };
});
add("roc_extra.test_one_perfect", () => {
  const t = rocTest(roc(RESP6, [1, 2, 3, 4, 5, 6], { direction: "<" }), roc(RESP6, [1, 2, 3, 3, 4, 5], { direction: "<" }), { method: "delong", paired: true });
  return { statistic: t.statistic, p: t.pValue, warnings: t.warnings };
});
// R's p-value of mc.gameshowell.one_const's first pair is its ptukey with df 3 (R's ptukey: D0849)
add("roc_extra.gameshowell_ptukey", () => vec(ptukey(4.6815575540705963, 3, 3, { lowerTail: false })), { warnings: false, tol: 1e-12 });
add("roc_extra.power_auc_half", () => vec(powerRocTest({ auc: 0.5, ncases: 20, ncontrols: 20 }).power), { warnings: false });
add("roc_extra.power_auc_one", () => vec(powerRocTest({ auc: 1, ncases: 20, ncontrols: 20 }).power), { warnings: false });
add("roc_extra.power_n_auc_half", () => vec(powerRocTest({ auc: 0.5, power: 0.8 }).ncases), { warnings: false });
add("roc_extra.power_roc_separated", () => vec(powerRocTest(roc(RESP6, [1, 2, 3, 4, 5, 6], { direction: "<" }), { power: 0.8 }).ncases), { warnings: false });
const TT = [1, 2, 3, 4, 5, 6, 7, 8];
const troc = (delta: number[], marker: number[], t: number): Fields => vec((timeROC(TT, delta, marker, { times: [t], cause: 1, iid: false }) as { auc: number[] }).auc);
add("timeroc.no_events", () => troc([0, 0, 0, 0, 0, 0, 0, 0], [3, 1, 4, 1, 5, 9, 2, 6], 4), { warnings: false });
add("timeroc.const_marker", () => troc([1, 0, 1, 1, 0, 1, 1, 0], [2, 2, 2, 2, 2, 2, 2, 2], 4), { warnings: false });
add("timeroc.all_events_before", () => troc([1, 1, 1, 1, 1, 1, 1, 1], [3, 1, 4, 1, 5, 9, 2, 6], 8.5), { warnings: false });
add("timeroc.separated", () => troc([1, 1, 1, 1, 1, 1, 1, 1], [8, 7, 6, 5, 4, 3, 2, 1], 4.5), { warnings: false });

// R's matrix(c(a, b, c, d), 2) is the table of rows (a, c) and (b, d)
const bo = (t: number[][]): Fields => {
  const r = boschlooTest(t);
  return { p: r.pValue, warnings: r.warnings };
};
add("boschloo.zero_col", () => bo([[0, 5], [0, 5]]));
add("boschloo.all_success", () => bo([[5, 0], [5, 0]]));
add("boschloo.extreme", () => bo([[5, 0], [0, 5]]), { tol: 1e-9 });
add("boschloo.one_each", () => bo([[1, 0], [0, 1]]));
const AGREE = [[1, 1, 1], [2, 2, 2], [3, 3, 3], [1, 1, 1]];
const ONE_CAT = [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]];
const CONST_RATER = [[1, 1], [2, 1], [3, 1], [2, 1]];
const kp = (k: { value: number; statistic?: number; pValue?: number; warnings: string[] }): Fields => ({
  value: k.value, ...(k.statistic === undefined ? {} : { statistic: k.statistic, p: k.pValue }), warnings: k.warnings,
});
add("agreement.fleiss_agree", () => kp(kappamFleiss(AGREE)));
add("agreement.fleiss_one_cat", () => kp(kappamFleiss(ONE_CAT)));
// R's exact kappa has no test (statistic and p.value empty)
add("agreement.fleiss_exact_agree", () => {
  const k = kappamFleiss(AGREE, { exact: true });
  return { value: k.value, warnings: k.warnings };
}, { skip: ["statistic", "p"] });
// irr's kendall reports ties in its field `error`; rStats.js has the message in `warnings`
const kw = (k: ReturnType<typeof kendallW>): Fields => ({ value: k.value, statistic: k.statistic, p: k.pValue, error: k.warnings[0] ?? "" });
const KW = { warnings: false } as const;
add("agreement.kendall_tied", () => kw(kendallW(ONE_CAT)), KW);
add("agreement.kendall_tied_correct", () => kw(kendallW(ONE_CAT, { correct: true })), KW);
add("agreement.kendall_perfect", () => kw(kendallW([[1, 1, 1], [2, 2, 2], [3, 3, 3], [4, 4, 4]])), KW);
add("agreement.kendall_one_tie", () => kw(kendallW([[1, 1, 2], [1, 2, 2], [3, 3, 3], [4, 4, 4]])), KW);
add("agreement.kendall_one_rater_tied", () => kw(kendallW([[1, 1, 1], [2, 2, 1], [3, 3, 1], [4, 4, 1]])), KW);
const ic = (i: ReturnType<typeof icc>): Fields => ({ value: i.value, F: i.Fvalue, p: i.pValue, lbound: i.lbound, ubound: i.ubound, warnings: i.warnings });
add("agreement.icc_const", () => ic(icc(ONE_CAT)));
add("agreement.icc_agree", () => ic(icc(AGREE)));
add("agreement.icc_const_rater", () => ic(icc(CONST_RATER, { model: "twoway", type: "agreement" })));
const fw = (y: number[], g: string[]): Fields => {
  const f = free1way(y, g);
  return { coef: f.coefficients, logLik: f.logLik, warnings: f.warnings };
};
add("free1way.tied_all", () => fw([3, 3, 3, 3, 3, 3, 3, 3], ["a", "a", "a", "a", "b", "b", "b", "b"]));
add("free1way.group_of_one", () => fw([1.2, 2.5, 3.1, 4.4, 6.1], ["a", "a", "a", "a", "b"]));
add("free1way.separated", () => fw([1, 2, 3, 4, 5, 6, 7, 8], ["a", "a", "a", "a", "b", "b", "b", "b"]));
add("free1way.two_obs", () => fw([1, 2], ["a", "b"]));

const PV0 = "a pooled within-group variance of 0 (or no residual df) leaves the test undefined: an error (design rule 1, D0401; R: statistic Inf and p 0, or NaN)";
const known: Record<string, string> = {
  "agreement.icc_agree": "1.49.2 (review htest5 H5-11): raters who agree everywhere: the coefficient is 1 and F Infinity; irr's bounds are NaN (Inf / Inf), rStats.js gives their limit 1",
  "epi.sssupb_power_equal": "D1599 (1.49.2): superiority power on the margin: epiR adds the rejection in the direction of inferiority (0.05 for 0.025)",
  "mc.dunnett.tied_groups": PV0,
  "mc.dunnett.one_const": "1.49.2 (review r3 F1): PMCMRplus gives min(1, 2 P(max T >= |t|)) for the two-sided p-value; rStats.js P(max |T| >= |t|), as multcomp",
  "mc.dunnett.two_groups": "two groups (one comparison): R fails (subscript out of bounds); rStats.js gives the single comparison (proposed difference)",
  "mc.williams.two_groups": "as mc.dunnett.two_groups: R fails with two groups (proposed difference)",
  "mc.gameshowell.one_const": "R's ptukey with df 3 (the Welch df of a pair with a constant group) is 1e-5 off: roc_extra.gameshowell_ptukey (D0849)",
  "mc.tukey.all_equal": PV0,
  "mc.tukey.tied_groups": PV0,
  "mc.tukey.singletons": PV0,
  "mc.scheffe.all_equal": PV0,
  "mc.scheffe.tied_groups": PV0,
  "mc.scheffe.singletons": PV0,
  "mc.williams.all_equal": PV0,
  "mc.williams.tied_groups": PV0,
  "mc.williams.singletons": PV0,
  "mc.manyoneu.all_equal": "all values tied: the U statistics are NaN, as for the other rank tests here; R's pmvnorm fails on the NaN limits (proposed difference)",
  "epi.sssupc_sigma0": "sigma = 0 is an error (design rule 1, D0401); epiR gives n 0",
  "roc.one_each.ci_delong": "DeLong's variance needs at least 2 controls and 2 cases: an error (design rule 1); pROC NA",
  "roc.one_each.var": "as roc.one_each.ci_delong",
  "roc.one_each.cov_self": "as roc.one_each.ci_delong",
  "roc_extra.power_auc_one": "AUC 1: the variance under the alternative is 0, the power a step in n; pROC 0 / 0 = NaN, rStats.js throws (design rule 1, the owner's decision of 2026-12-02; proposed difference)",
  "roc_extra.power_roc_separated": "as roc_extra.power_auc_one (a separated curve, AUC 1; the sample size is not defined)",
  "roc_extra.gameshowell_ptukey": "R's ptukey at df 3 (D0849): 0.0894803 against 0.0894794",
  "free1way.group_of_one": "separated groups: the estimate is infinite and both stop at an arbitrary large value (R 47.6 with 'NA/NaN function evaluation', rStats.js 50.1 with its own warning; proposed difference)",
  "free1way.separated": "as free1way.group_of_one",
  "free1way.two_obs": "as free1way.group_of_one; R's Hessian is singular and it fails",
};

describe("the remaining hypothesis tests on degenerate data against R (degenerate134c-htest2)", () => {
  it("agrees with R or differs only where listed", () => {
    checkDegenerate(EXP, cases, known);
  });
});
