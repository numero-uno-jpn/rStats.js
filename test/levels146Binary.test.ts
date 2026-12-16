// 1.46.0 (a): the `levels` option of the binary inputs (briefs/levels/design-a-levels.ja.md section 3, "2 値"): each
// function with its event / case / treatment given by labels against R with the same coding (the "照合する R"). The R
// values are from experiments/levels146/*.txt (R 4.6.2 in the oracle image).
import { describe, expect, it } from "vitest";
import {
  clogit, cochranQTest, coxph, glm, powerCT, powerEpi, rmst2, ssizeCT, ssizeEpi, numDEpi, survdiff, survfit, survfitCoxph,
  survivalROC, survreg, survSplit, svyglm,
} from "../src/index.js";
import { coxme } from "../src/entries/mixed.js";
import { cvGlmnet, geeglm, glmnet, glmNb } from "../src/entries/regression.js";
import { balTab, match, trimWeights, weightit } from "../src/entries/causal.js";
import { btm } from "../src/models/bradleyterry.js";
import { LevelsError } from "../src/internal/levels.js";

function close(actual: ArrayLike<number>, expected: readonly number[], tolerance = 1e-12): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    const e = expected[i]!;
    expect(Math.abs(actual[i]! - e), `[${i}] ${actual[i]} vs ${e}`).toBeLessThanOrEqual(tolerance * Math.max(1, Math.abs(e)));
  }
}

function levelsError(f: () => unknown, id: string): LevelsError {
  try {
    f();
  } catch (e) {
    expect(e).toBeInstanceOf(LevelsError);
    expect((e as LevelsError).messageId).toBe(id);
    return e as LevelsError;
  }
  throw new Error("no error");
}

// experiments/levels146/01-survival.R
const time = [5, 8, 12, 12, 15, 20, 22, 25, 30, 31, 35, 40, 42, 45, 50, 60, 7, 18, 27, 33];
const st = ["dead", "alive", "dead", "dead", "alive", "dead", "dead", "alive", "dead", "alive",
  "dead", "dead", "alive", "dead", "alive", "alive", "dead", "alive", "dead", "dead"];
const x = [0.5, 1.2, -0.3, 0.8, 1.5, -1, 0.2, 0.9, -0.5, 1.1, 0.3, -0.8, 1.4, 0, -0.2, 0.6, 0.7, -0.4, 1, 0.1];
const g = Array.from({ length: 20 }, (_, i) => ["b", "a", "c", "a", "b"][i % 5]!);
const id = Array.from({ length: 20 }, (_, i) => ["p", "q", "r", "s", "t"][Math.floor(i / 4)]!);
const xm = x.map((v) => [v]);
const s01 = st.map((s) => (s === "dead" ? 1 : 0));
const L = { status: ["alive", "dead"], group: ["c", "a", "b"] };
const R_SURV = [0.75, 0.75, 0.75, 0.75, 0.875, 0.875, 0.729166666666667, 0.583333333333333, 0.4375, 0.291666666666667,
  0.145833333333333, 0, 0.875, 0.875, 0.729166666666667, 0.729166666666667, 0.546875, 0.364583333333333, 0.364583333333333,
  0.364583333333333];

describe("survival arrays: status [censored, event] and the order of the groups", () => {
  it("survfit and survdiff as R's Surv(time, status == \"dead\") ~ factor(g, levels = c(\"c\", \"a\", \"b\"))", () => {
    const f = survfit(time, st, { group: g, levels: L });
    close(f.surv, R_SURV, 1e-14);
    expect(f.table.rowNames).toEqual(["group=c", "group=a", "group=b"]);
    const d = survdiff(time, st, g, { levels: L });
    close([d.chisq], [2.48681981857479]);
    close(d.obs, [1, 7, 4]);
    close(d.exp, [1.92226229223133, 4.41393132151646, 5.66380638625221]);
    expect(d.groups).toEqual(["group=c", "group=a", "group=b"]);
  });
  it("coxph, survfitCoxph and survreg (the event column of strings), the reversed coding too", () => {
    const c = coxph(time, st, xm, { levels: { status: ["alive", "dead"] } });
    close(c.coefficients, [-0.388715895810342]);
    close(c.loglik, [-27.5413588159818, -27.1352861415151]);
    close(coxph(time, st, xm, { levels: { status: ["dead", "alive"] } }).coefficients, [1.21723608599267], 1e-10);
    expect(survfitCoxph(time, st, xm, { levels: { status: ["alive", "dead"] } }).surv).toEqual(survfitCoxph(time, s01, xm).surv);
    const r = survreg(time, st, xm, { levels: { event: ["alive", "dead"] } });
    close([...r.coefficients, r.scale[0]!, ...r.loglik], [3.64371063641452, 0.26716854045092, 0.603315639288628, -55.8025568510608, -55.2769556223951], 1e-9);
  });
  it("numbers and booleans as the labels: the same as the 0/1 coding", () => {
    const num = st.map((s) => (s === "dead" ? 7 : 3));
    expect(survfit(time, num, { group: g, levels: { status: [3, 7], group: ["c", "a", "b"] } }).surv).toEqual(survfit(time, st, { group: g, levels: L }).surv);
    const lgl = st.map((s) => s === "alive");
    expect(coxph(time, lgl, xm, { levels: { status: [true, false] } }).coefficients).toEqual(coxph(time, s01, xm).coefficients);
    // "TRUE" and true are one value
    expect(coxph(time, lgl, xm, { levels: { status: ["TRUE", "FALSE"] } }).coefficients).toEqual(coxph(time, s01, xm).coefficients);
  });
  it("errors: a value not listed, a list not of two, an unknown key, mixed kinds", () => {
    const st2 = st.slice();
    st2[2] = "lost";
    st2[8] = "lost";
    const e = levelsError(() => survfit(time, st2, { group: g, levels: L }), "levels.unlisted");
    expect(e.message).toContain("\"lost\" (2 rows)");
    expect(e.message).toContain("see cuminc or crr");
    levelsError(() => survdiff(time, st, g, { levels: { status: ["alive", "dead", "lost"] } }), "levels.binaryCount");
    levelsError(() => coxph(time, st, xm, { levels: { stauts: ["alive", "dead"] } }), "levels.unknownKey");
    levelsError(() => survreg(time, [...st.slice(0, 19), 1], xm, { levels: { event: ["alive", "dead"] } }), "levels.mixedTypes");
    levelsError(() => survfit(time, st, { group: g, levels: { status: ["alive", "dead"], group: ["c", "a"] } }), "levels.unlisted");
    // the empty string is missing: its row is dropped as a null
    const st3 = st.slice();
    st3[0] = "";
    const st4 = st.slice() as (string | null)[];
    st4[0] = null;
    expect(survfit(time, st3, { levels: L }).surv).toEqual(survfit(time, st4, { levels: L }).surv);
    // without levels, strings are an error as before (Surv()'s codings)
    expect(() => survfit(time, st)).toThrow(TypeError);
  });
});

describe("survival formulas: the event column of Surv() and factors in the given order", () => {
  const data = { time, st, x, g, id };
  const lv = { st: ["alive", "dead"], g: ["c", "a", "b"] };
  it("coxph, survreg and survfit as R's Surv(time, st == \"dead\") ~ x + factor(g, levels = lv)", () => {
    const c = coxph("Surv(time, st) ~ x + g", data, { levels: lv });
    close(c.coefficients, [-0.146024879288325, 0.971625421829956, 0.203808192081434], 1e-9);
    close(c.loglik, [-27.5413588159818, -26.3017033880018], 1e-12);
    expect(c.coefNames).toEqual(["x", "ga", "gb"]);
    const r = survreg("Surv(time, st) ~ x + g", data, { levels: lv });
    close([...r.coefficients, r.scale[0]!, ...r.loglik],
      [3.9908360964755, 0.086712726113698, -0.627553055250806, -0.0761025705601689, 0.583795404085609, -55.8025568510608, -54.1131475413249], 1e-8);
    const f = survfit("Surv(time, st) ~ g", data, { levels: lv });
    close(f.surv, R_SURV, 1e-14);
    expect(f.table.rowNames).toEqual(["g=c", "g=a", "g=b"]);
    const s = coxph("Surv(time, st) ~ x + strata(g)", data, { levels: lv });
    close(s.coefficients, [0.0377441930933207], 1e-9);
    expect(s.strataNames).toEqual(["g=c", "g=a", "g=b"]);
  });
  it("a value not listed is missing (its row dropped) as R's factor(st, levels = ...): n 18", () => {
    const st2 = st.slice();
    st2[2] = "lost";
    st2[8] = "lost";
    const c = coxph("Surv(time, st) ~ x", { time, st: st2, x }, { levels: { st: ["alive", "dead"] } });
    close(c.coefficients, [-0.291503834134444], 1e-9);
    close(c.loglik, [-21.9573816223628, -21.7682550972297], 1e-12);
    expect(c.n).toBe(18);
    expect(() => coxph("Surv(time, st) ~ x", data, { levels: { st: ["alive", "dead", "lost"] } })).toThrow(/exactly two/);
  });
  it("coxme and survSplit: the same as the 0/1 coding", () => {
    const a = coxme("Surv(time, st) ~ x + (1 | id)", data, { levels: { st: ["alive", "dead"] } });
    const b = coxme("Surv(time, s) ~ x + (1 | id)", { ...data, s: s01 });
    expect(a.coefficients).toEqual(b.coefficients);
    expect(a.loglik).toEqual(b.loglik);
    const sp = survSplit("Surv(time, st) ~ .", { time, st, x }, { cut: [10, 30], levels: { st: ["alive", "dead"] } });
    expect(sp.st).toEqual([1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1]);
  });
});

describe("other survival arrays: rmst2, survivalROC, clogit (R's clogit(case == \"case\" ~ x + strata(st)))", () => {
  const arm = st.map((_, i) => (i % 2 === 0 ? "drug" : "placebo"));
  const arm01 = arm.map((a) => (a === "drug" ? 1 : 0));
  it("rmst2 with status and arm labels: the same as 0/1", () => {
    const a = rmst2(time, st, arm, { levels: { status: ["alive", "dead"], arm: ["placebo", "drug"] } });
    const b = rmst2(time, s01, arm01);
    expect(a.tau).toBe(b.tau);
    expect(a.difference).toEqual(b.difference);
    levelsError(() => rmst2(time, st, arm, { levels: { arm: ["placebo", "drug", "other"] } }), "levels.binaryCount");
  });
  it("survivalROC: the same as 0/1", () => {
    expect(survivalROC(time, st, x, { predictTime: 30, method: "KM", levels: { status: ["alive", "dead"] } }).auc)
      .toBe(survivalROC(time, s01, x, { predictTime: 30, method: "KM" }).auc);
  });
  it("clogit as R", () => {
    const cs = ["ctl", "case", "ctl", "ctl", "case", "ctl", "ctl", "ctl", "ctl", "ctl", "case", "ctl", "ctl", "ctl", "ctl", "case", "case", "ctl", "ctl", "ctl"];
    const strata = Array.from({ length: 20 }, (_, i) => Math.floor(i / 4) + 1);
    const c = clogit(cs, xm, strata, { levels: { y: ["ctl", "case"] } });
    close(c.coefficients, [1.28581871640243], 1e-9);
    close(c.loglik, [-6.93147180559945, -5.45690065930445], 1e-12);
    // a missing case drops its row (the recursion does not see the levels again)
    const cs2 = cs.slice() as (string | null)[];
    cs2[2] = null;
    expect(() => clogit(cs2, xm, strata, { levels: { y: ["ctl", "case"] } })).not.toThrow();
  });
});

// experiments/levels146/02-binary.R
const x1 = [0.5, 1.2, -0.3, 0.8, 1.5, -1, 0.2, 0.9, -0.5, 1.1, 0.3, -0.8, 1.4, 0, -0.2, 0.6, 0.7, -0.4, 1, 0.1];
const x2 = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4];
const yn = ["no", "yes", "no", "yes", "yes", "no", "no", "yes", "no", "yes", "no", "no", "yes", "no", "yes", "yes", "no", "no", "yes", "no"];

describe("binomial responses: glm, svyglm, glmnet, cvGlmnet, geeglm", () => {
  it("glm (matrix) and svyglm as R's factor(y, levels = c(\"yes\", \"no\"))", () => {
    const g = glm(x1, yn, { family: "binomial", levels: { y: ["yes", "no"] } });
    close(g.coefficients, [1.90858510043807, -3.76589126728293], 1e-9);
    close([g.deviance], [14.0567703917593], 1e-11);
    close(glm(x1, yn, { family: "binomial", levels: { y: ["no", "yes"] } }).coefficients, [-1.90858510043807, 3.76589126728293], 1e-9);
    const w = [1, 2, 1, 3, 1, 2, 2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 2, 1, 1];
    const s = svyglm(x1, yn, { weights: w, family: "quasibinomial", levels: { y: ["yes", "no"] } });
    close(s.coefficients, [1.19709726100323, -3.60558300227741], 1e-9);
    expect(() => glm(x1, yn, { levels: { y: ["yes", "no"] } })).toThrow(/binomial and quasibinomial families only/);
    // glmNb's matrix form shares glm's options: its own error (1.46.0)
    expect(() => glmNb(x1, x2, { levels: { y: ["yes", "no"] } })).toThrow(/glmNb: levels applies to the formula form only/);
    levelsError(() => glm(x1, yn, { family: "binomial", levels: { y: ["yes", "maybe"] } }), "levels.unlisted");
  });
  it("glmnet binomial and multinomial: the class order of R's factor(y, levels = ...)", () => {
    const X = x1.map((v, i) => [v, x2[i]!]);
    const yb = yn.map((v) => (v === "no" ? 1 : 0));
    const a = glmnet(X, yn, { family: "binomial", lambda: [0.05], levels: { y: ["yes", "no"] } });
    expect(a.beta).toEqual(glmnet(X, yb, { family: "binomial", lambda: [0.05] }).beta);
    // R 2.1185283981966 -2.77825850022793 -0.173102141201307 (glmnet's thresh 1e-7)
    close([...a.a0, ...a.beta[0]!], [2.1185283981966, -2.77825850022793, -0.173102141201307], 2e-5);
    const g3 = Array.from({ length: 20 }, (_, i) => ["lo", "mid", "hi", "mid", "lo"][i % 5]!);
    const m = glmnet(X, g3, { family: "multinomial", lambda: [0.05], levels: { y: ["mid", "hi", "lo"] } });
    expect(m.model.classes).toEqual(["mid", "hi", "lo"]);
    // R's intercepts sum to 0, rStats.js's differ by a constant (1.45.1, experiments/levels-log.md): centred
    const a0 = m.a0.map((r) => r[0]!);
    const mean = (a0[0]! + a0[1]! + a0[2]!) / 3;
    close(a0.map((v) => v - mean), [0.441789548839321, -0.567474656807856, 0.125685107968535], 2e-3);
    const sorted = glmnet(X, g3, { family: "multinomial", lambda: [0.05] });
    expect(sorted.model.classes).toEqual(["hi", "lo", "mid"]);
    const foldid = Array.from({ length: 20 }, (_, i) => (i % 4) + 1);
    const cv = cvGlmnet(X, yn, { family: "binomial", foldid, levels: { y: ["yes", "no"] } });
    expect(cv.cvm).toEqual(cvGlmnet(X, yb, { family: "binomial", foldid }).cvm);
    expect(() => glmnet(X, yn as never, { levels: { y: ["yes", "no"] } })).toThrow(/binomial and multinomial families only/);
  });
  it("geeglm with the response's levels: R's geeglm on the 0/1 response (R stops on a factor response)", () => {
    const id = Array.from({ length: 20 }, (_, i) => Math.floor(i / 4) + 1);
    const ge = geeglm("y ~ x1", { y: yn, x1, id }, { id: "id", family: "binomial", corstr: "exchangeable", levels: { y: ["yes", "no"] } });
    close(ge.coefficients, [1.98623686174473, -3.82049797256346], 1e-8);
    close([Math.sqrt(ge.covariance[0]![0]!), Math.sqrt(ge.covariance[1]![1]!)], [1.48295416071261, 1.62519815936587], 1e-7);
    expect(() => geeglm("y ~ x1", { y: yn, x1, id }, { id: "id", family: "binomial" })).toThrow(/the response must be numeric/);
    expect(() => geeglm("y ~ x1", { y: yn, x1, id }, { id: "id", levels: { y: ["yes", "no"] } })).toThrow(/binomial families only/);
  });
});

describe("treatments, outcomes and pilot data: the same as the 0/1 coding", () => {
  const tr = ["ctl", "trt", "ctl", "trt", "trt", "ctl", "ctl", "trt", "ctl", "trt", "ctl", "ctl", "trt", "ctl", "trt", "trt", "ctl", "ctl", "trt", "ctl"];
  const tr01 = tr.map((t) => (t === "trt" ? 1 : 0));
  it("match, weightit, balTab and trimWeights", () => {
    const m = match(tr, x1, { levels: { tr: ["ctl", "trt"] } });
    expect(m.indexControl.length).toBeGreaterThan(0);
    expect([m.indexTreated, m.indexControl, m.weights]).toEqual((({ indexTreated, indexControl, weights }) => [indexTreated, indexControl, weights])(match(tr01, x1)));
    const w = weightit(tr, { x1, x2 }, { levels: { tr: ["ctl", "trt"] } });
    expect(w.weights).toEqual(weightit(tr01, { x1, x2 }).weights);
    expect(balTab(tr, { x1 }, { levels: { tr: ["ctl", "trt"] } }).diffUn).toEqual(balTab(tr01, { x1 }).diffUn);
    expect(trimWeights(w.weights, { at: 0.9, treat: tr, levels: { treat: ["ctl", "trt"] } })).toEqual(trimWeights(w.weights, { at: 0.9, treat: tr01 }));
    // the reversed coding: the other group treated
    expect(weightit(tr, { x1, x2 }, { levels: { tr: ["trt", "ctl"] } }).weights).toEqual(weightit(tr01.map((t) => 1 - t), { x1, x2 }).weights);
    levelsError(() => match(tr, x1, { levels: { tr: ["ctl", "treated"] } }), "levels.unlisted");
    expect(() => balTab(tr, { tr: ["a", "b", "a", "b", "a", "b", "a", "b", "a", "b", "a", "b", "a", "b", "a", "b", "a", "b", "a", "b"] }, { levels: { tr: ["ctl", "trt"] } })).toThrow(/ambiguous|also named/);
  });
  it("btm's outcome of labels, cochranQTest's responses", () => {
    const d = { p1: ["a", "b", "c", "a", "b", "c"], p2: ["b", "c", "a", "c", "a", "b"], won: ["yes", "no", "yes", "yes", "no", "no"] };
    // R: coef -1.51261522523131 -0.756307612615656 for won 1, 0, 1, 1, 0, 0 (experiments/levels/04-more.txt)
    close(btm(d, { outcome: "won", player1: "p1", player2: "p2", levels: { outcome: ["no", "yes"] } }).coefficients,
      [-1.51261522523131, -0.756307612615656], 1e-8);
    // the players' order as an array (as before) or as levels.players
    expect(btm(d, { outcome: "won", player1: "p1", player2: "p2", levels: { outcome: ["no", "yes"], players: ["c", "a", "b"] } }).levels).toEqual(["c", "a", "b"]);
    expect(btm({ ...d, won: [1, 0, 1, 1, 0, 0] }, { outcome: "won", player1: "p1", player2: "p2", levels: ["c", "a", "b"] }).levels).toEqual(["c", "a", "b"]);
    const y = [["+", "+", "-"], ["+", "-", "-"], ["+", "+", "+"], ["-", "-", "-"], ["+", "+", "-"], ["+", "-", "+"]];
    const q = cochranQTest(y, { levels: { y: ["-", "+"] } });
    expect(q.statistic).toBe(3.5);
    expect(q.pValue).toBe(cochranQTest([[1, 1, 0], [1, 0, 0], [1, 1, 1], [0, 0, 0], [1, 1, 0], [1, 0, 1]]).pValue);
  });
  it("the pilot data of ssizeCT, powerCT, ssizeEpi, powerEpi, numDEpi", () => {
    const ptime = [1, 1, 2, 2, 2, 3, 4, 4, 5, 6, 1, 2, 3, 4, 5, 6, 7];
    const pstatus = [1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1];
    const pgroup = [...Array(10).fill("C"), ...Array(7).fill("E")] as string[];
    const lab = pstatus.map((v) => (v === 1 ? "event" : "censored"));
    const arm = pgroup.map((v) => (v === "C" ? "placebo" : "drug"));
    const L2 = { levels: { "pilot.status": ["censored", "event"], "pilot.group": ["placebo", "drug"] } };
    expect(powerCT({ time: ptime, status: lab, group: arm }, 120, 80, 0.6, L2).power).toBe(powerCT({ time: ptime, status: pstatus, group: pgroup }, 120, 80, 0.6).power);
    expect(ssizeCT({ time: ptime, status: lab, group: arm }, 0.8, 1.5, 0.6, L2).nE).toBe(ssizeCT({ time: ptime, status: pstatus, group: pgroup }, 0.8, 1.5, 0.6).nE);
    const ex1 = [0, 0, 1, 1, 0, 1, 0, 1];
    const ex2 = [3, 12, 21, 17, 4, 29, 11, 8];
    const ff = [1, 0, 1, 1, 0, 1, 0, 0];
    const E = { levels: { "pilot.x1": ["no", "yes"], "pilot.failureFlag": [false, true] } };
    const pilot = { x1: ex1.map((v) => (v ? "yes" : "no")), x2: ex2, failureFlag: ff.map((v) => v === 1) };
    expect(powerEpi(pilot, 100, 2, E).power).toBe(powerEpi({ x1: ex1, x2: ex2, failureFlag: ff }, 100, 2).power);
    expect(ssizeEpi(pilot, 0.8, 2, E).n).toBe(ssizeEpi({ x1: ex1, x2: ex2, failureFlag: ff }, 0.8, 2).n);
    expect(numDEpi(pilot, 0.8, 2, { levels: { "pilot.x1": ["no", "yes"] } }).D).toBe(numDEpi({ x1: ex1, x2: ex2 }, 0.8, 2).D);
    levelsError(() => numDEpi(pilot, 0.8, 2, E), "levels.unknownKey");
  });
});
