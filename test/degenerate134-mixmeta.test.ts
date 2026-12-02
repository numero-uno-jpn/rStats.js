// Mixed models and meta-analysis on degenerate data against R (1.34.0, X3; experiments/degenerate134-mixmeta.R,
// experiments/check134-X3-log.md): lmer with one group, groups of one, no between-group variance, a constant response,
// two groups; glmer with a group without events, separation, all counts 0; rma (REML, DL, HE, PM) with one and two
// studies, a sampling variance of 0, equal effects, equal variances; metabin without events, metapropGlmm with 0 and all
// events, metaprop (raw) with 0 events, metacor with r = 1 and a study of three.
import { describe, it } from "vitest";
import { glmer, lmer } from "../src/entries/mixed.js";
import { metabin, metacor, metaprop, metapropGlmm, rma } from "../src/entries/tests.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134-mixmeta";
const X = [1, 2, 3, 4, 5, 6, 7, 8];
const Y = [1.2, 1.9, 3.5, 3.8, 5.1, 6.6, 6.8, 8.4];
const G = ["a", "a", "b", "b", "c", "c", "d", "d"];
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
const lv = (f: ReturnType<typeof lmer>): Fields => ({ fixef: f.fixef, theta: f.theta, sigma: f.sigma, logLik: f.logLik, warnings: f.warnings });
add("lmer.one_group", () => lv(lmer("y ~ x + (1 | g)", { y: Y, x: X, g: X.map(() => "a") })));
add("lmer.singletons", () => lv(lmer("y ~ x + (1 | g)", { y: Y, x: X, g: X.map(String) })));
add("lmer.no_between", () => lv(lmer("y ~ x + (1 | g)", { y: X.map((v, i) => v + (i % 2 === 0 ? 0.1 : -0.1)), x: X, g: G })), { tol: 1e-4 });
add("lmer.const_y", () => lv(lmer("y ~ 1 + (1 | g)", { y: X.map(() => 2), g: G })));
add("lmer.two_groups", () => lv(lmer("y ~ x + (1 | g)", { y: Y, x: X, g: X.map((_, i) => (i % 2 === 0 ? "a" : "b")) })), { tol: 1e-5 });
const YB = [0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1];
const GB = YB.map((_, i) => "abcd"[Math.floor(i / 3)]!);
const gv = (f: ReturnType<typeof glmer>): Fields => ({ fixef: f.fixef, theta: f.theta, logLik: f.logLik, warnings: f.warnings });
add("glmer.group_no_events", () => gv(glmer("y ~ 1 + (1 | g)", { y: YB.map((v, i) => (i < 3 ? 0 : v)), g: GB }, { family: "binomial" })), { tol: 1e-4 });
add("glmer.separation", () => gv(glmer("y ~ x + (1 | g)", { y: YB.map((_, i) => (i < 6 ? 0 : 1)), x: YB.map((_, i) => i + 1), g: GB }, { family: "binomial" })), { tol: 1e-4 });
add("glmer.all_zero", () => gv(glmer("y ~ 1 + (1 | g)", { y: YB.map(() => 0), g: GB }, { family: "poisson" })));

const YI = [0.3, 0.5, 0.1, 0.4, 0.25];
const VI = [0.01, 0.02, 0.015, 0.012, 0.03];
const rv = (f: ReturnType<typeof rma>): Fields => ({
  beta: f.beta.rows.map((r) => r[0]!), se: f.se, tau2: f.tau2, QE: f.QE, ci: [f["ci.lb"], f["ci.ub"]].flat(), k: f.k, warnings: f.warnings,
});
for (const method of ["REML", "DL", "HE", "PM"] as const) {
  const o = { method };
  add(`rma.one ${method}`, () => rv(rma([0.3], [0.01], o)));
  add(`rma.two ${method}`, () => rv(rma(YI.slice(0, 2), VI.slice(0, 2), o)), { tol: 1e-5 });
  add(`rma.vi0 ${method}`, () => rv(rma(YI, VI.map((v, i) => (i === 1 ? 0 : v)), o)), { tol: 1e-5 });
  add(`rma.equal_yi ${method}`, () => rv(rma(YI.map(() => 0.3), VI, o)));
  add(`rma.equal_vi ${method}`, () => rv(rma(YI, VI.map(() => 0.02), o)), { tol: 1e-5 });
}
const mv = (m: { "TE.common": number; "seTE.common": number; "TE.random": number; tau2: number; k: number; warnings: string[] }): Fields => ({
  "TE.common": m["TE.common"], "seTE.common": m["seTE.common"], "TE.random": m["TE.random"], tau2: m.tau2, k: m.k, warnings: m.warnings,
});
add("meta.metabin_no_events", () => mv(metabin([0, 0, 0], [10, 12, 9], [0, 0, 0], [11, 10, 10])));
add("meta.metabin_no_events_mh_rd", () => mv(metabin([0, 0, 0], [10, 12, 9], [0, 0, 0], [11, 10, 10], { sm: "RD" })));
add("meta.metaprop_zero", () => mv(metapropGlmm([0, 0, 0], [10, 12, 9]) as never), { tol: 1e-3 });
add("meta.metaprop_all", () => mv(metapropGlmm([10, 12, 9], [10, 12, 9]) as never), { tol: 1e-3 });
add("meta.metaprop_zero_raw", () => mv(metaprop([0, 0, 0], [10, 12, 9], { sm: "PRAW" })));
add("meta.metacor_one", () => mv(metacor([1, 0.5, 0.3], [20, 25, 30])));
add("meta.metacor_n3", () => mv(metacor([0.4, 0.5, 0.3], [3, 25, 30])));

const KNOWN: Record<string, string> = {
  "lmer.no_between":
    "each group's two points lie on lines of the same slope, so the random intercepts fit exactly and the REML criterion is unbounded: R moves towards sigma 0 and warns, rStats.js returns the fit at theta 0 without a warning (reported, X3)",
  "lmer.const_y": "a response fitted exactly by the fixed effects: an error (D0548)",
  "glmer.group_no_events": "a group without events: a flat likelihood, the optimisers stop 0.5 % apart in the estimates (the log-likelihood agrees to 1e-4)",
  "glmer.separation": "separation: no maximum; R returns with warnings, rStats.js's PIRLS fails (\"pwrssUpdate did not converge\")",
  "rma.vi0 REML": "a sampling variance of 0: metafor fits REML and HE with a warning (QE NA), rStats.js throws for every random-effects estimator (proposed entry, X3)",
  "rma.vi0 HE": "a sampling variance of 0: metafor fits REML and HE with a warning (QE NA), rStats.js throws for every random-effects estimator (proposed entry, X3)",
  "rma.two PM": "PM: R's uniroot stops at eps^0.25, rStats.js solves Q(tau2) = k - p exactly (0.005 here, in closed form) (D0666)",
  "rma.equal_vi PM": "PM: R's uniroot stops at eps^0.25, rStats.js solves Q(tau2) = k - p exactly (0.003 here, in closed form) (D0666)",
  "meta.metaprop_zero": "the GLMM with no events: no finite estimate; R returns -26 (separation), rStats.js's glmer throws \"Response is constant\"",
  "meta.metaprop_all": "the GLMM with only events: no finite estimate; R returns 26, rStats.js throws",
  "meta.metacor_one": "a correlation of 1 (ZCOR): R pools to Inf, rStats.js throws (it had left the study out silently; X3)",
  "meta.metacor_n3": "n = 3 with ZCOR: the variance 1 / (n - 3) is infinite, R gives the study no weight, rStats.js throws (n must exceed 3)",
};

describe("mixed models and meta-analysis on degenerate data against R (experiments/degenerate134-mixmeta.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
