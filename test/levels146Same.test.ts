// 1.46.0 (a): the `levels` option only recodes the input before the computation that was already compared with R, so the
// new call (labels and `levels`) must give the whole result of the old call (the data recoded by hand: 0/1 for a binary
// input, labels that sort in the given order for the order of categories, the levels as texts for the numbers and
// booleans that the older formula options now take), not only the fields the other levels146 tests read. No R here: the
// recoding itself is compared with R in experiments/levels146 and test/levels146{Binary,Order,Widen}.test.ts. The last
// test lists every function whose options take `levels` (from the generated option keys in src) and fails on one
// without a case here or a reason in EXEMPT, so a new `levels` cannot be left out (the user's decision 2026-12-16: this
// replaces the random comparisons with R (fuzz1351) for the levels options).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { anova, coxZph, drop1, predict, setWarningHandler, step, survregPredict } from "../src/entries/tests.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";
import {
  aggregate, aov, ansariTest, chisqTest, clogit, cochranQTest, coxph, cuminc, dscfAllPairsTest, dunnettTest, dunnTest,
  frdAllPairsConoverTest, frdManyOneNemenyiTest, free1way, gamesHowellIntervals, gamesHowellTest, glhtDunnett, glm, jonckheereTest, kappa2,
  ksTest, kwAllPairsConoverTest, kwAllPairsDunnTest, kwAllPairsNemenyiTest, kwManyOneConoverTest, kwManyOneDunnTest, lm,
  manyOneUTest, mcnemarTest, modelMatrix, moodTest, multiclassRoc, numDEpi, pageTest, pairedPropDiffCI, pairwiseTTest, pairwiseWilcoxTest,
  powerCT, powerEpi, rmst2, scheffeTest, shirleyWilliamsTest, split, ssizeCT, ssizeEpi, survdiff, survfit,
  survfitCoxph, survivalROC, survreg, survSplit, svyglm, tamhaneT2Test, tapply, tTest, TukeyHSD, tukeyTest, varTest,
  wilcoxTest, williamsTest, xtabs,
} from "../src/index.js";
import { coxme, glmer, lmer, clmm } from "../src/entries/mixed.js";
import { clm, clmPredict, cvGlmnet, geeglm, glmnet, glmNb, loglm, multinom, multinomPredict, polr, rq } from "../src/entries/regression.js";
import { balTab, coxphWeightit, glmWeightit, match, tableOneSmd, trimWeights, weightit } from "../src/entries/causal.js";
import { lda, naiveBayes } from "../src/entries/multivariate.js";
import { btm } from "../src/models/bradleyterry.js";
import { noteTime } from "./helpers/timing.js";

// ---- recoding by hand and comparing whole results

/** Labels that sort in the order given (`P0P` < `P1P` < ...; one letter per variable, so two variables can differ) */
function tokens<T>(values: readonly (T | null)[], order: readonly T[], p = "Q"): (string | null)[] {
  return values.map((v) => (v === null ? null : `${p}${order.indexOf(v)}${p}`));
}
/** The old result with its tokens written back as the labels (in strings, keys of objects and Maps), for each letter */
function relabel(value: unknown, names: Record<string, readonly unknown[]>): unknown {
  const re = /([A-Z])(\d+)\1/g;
  const text = (s: string): string => s.replace(re, (m, p: string, i: string) => (names[p] ? String(names[p]![Number(i)]) : m));
  const go = (v: unknown): unknown => {
    if (typeof v === "string") return text(v);
    if (Array.isArray(v)) return v.map(go);
    if (ArrayBuffer.isView(v)) return v;
    if (v instanceof Map) return new Map([...v].map(([k, x]) => [go(k), go(x)]));
    if (v !== null && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [text(k), go(x)]));
    return v;
  };
  return go(value);
}
/** The paths where two results differ (the first few), for a readable failure */
function differences(a: unknown, b: unknown, path = "", out: string[] = []): string[] {
  if (out.length >= 8 || Object.is(a, b)) return out;
  const ka = a !== null && typeof a === "object" ? a : undefined;
  const kb = b !== null && typeof b === "object" ? b : undefined;
  if (ka && kb && !ArrayBuffer.isView(ka) && !(ka instanceof Map)) {
    const keys = new Set([...Object.keys(ka), ...Object.keys(kb)]);
    for (const k of keys) differences((ka as Record<string, unknown>)[k], (kb as Record<string, unknown>)[k], `${path}.${k}`, out);
  } else if (typeof a === "number" || typeof b === "number" || JSON.stringify(a) !== JSON.stringify(b)) {
    out.push(`${path}: ${String(a).slice(0, 120)} vs ${String(b).slice(0, 120)}`);
  }
  return out;
}
/** A copy without the fields at the dotted paths */
function without(value: unknown, paths: readonly string[]): unknown {
  // a copy with each function as a mark (a result may keep a closure, compared by reference otherwise)
  const clone = (v: unknown): unknown => {
    if (typeof v === "function") return "[function]";
    if (Array.isArray(v)) return v.map(clone);
    if (ArrayBuffer.isView(v)) return v;
    if (v instanceof Map) return new Map([...v].map(([k, x]) => [k, clone(x)]));
    if (v !== null && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clone(x)]));
    return v;
  };
  const copy = clone(value) as Record<string, unknown>;
  for (const p of paths) {
    const keys = p.split(".");
    let o: Record<string, unknown> | undefined = copy;
    for (const k of keys.slice(0, -1)) o = o?.[k] as Record<string, unknown> | undefined;
    if (o) delete o[keys.at(-1)!];
  }
  return copy;
}
/**
 * The new call's whole result equals the old call's, with the tokens written back when given. `echo` lists the fields
 * that keep the caller's input as given (the data a fit keeps for its later use, the options as passed): those differ
 * by construction, so they are left out here and their use is checked through the functions that read them.
 */
function same(fresh: unknown, old: unknown, names?: Record<string, readonly unknown[]>, echo: readonly string[] = []): void {
  const expected = without(names ? relabel(old, names) : old, echo);
  const actual = without(fresh, echo);
  expect(actual, differences(actual, expected).join("\n")).toEqual(expected);
}

/** The data a formula fit keeps for its later use (the caller's columns as given) */
const DATA = ["formulaInfo.data"];
/** The options a fit keeps as passed (the levels as numbers or as texts) */
const OPTS = ["fitOptions.levels"];

const CASES: [fn: string, what: string, run: () => void][] = [];
const add = (fn: string, what: string, run: () => void): void => {
  CASES.push([fn, what, run]);
};

// ---- binary inputs: labels and levels against the 0/1 coding (or sorting labels where the function takes labels)

const time = [5, 8, 12, 12, 15, 20, 22, 25, 30, 31, 35, 40, 42, 45, 50, 60, 7, 18, 27, 33];
const st = ["dead", "alive", "dead", "dead", "alive", "dead", "dead", "alive", "dead", "alive",
  "dead", "dead", "alive", "dead", "alive", "alive", "dead", "alive", "dead", "dead"];
const s01 = st.map((s) => (s === "dead" ? 1 : 0));
const x = [0.5, 1.2, -0.3, 0.8, 1.5, -1, 0.2, 0.9, -0.5, 1.1, 0.3, -0.8, 1.4, 0, -0.2, 0.6, 0.7, -0.4, 1, 0.1];
const xm = x.map((v) => [v]);
const x2 = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4];
const g3 = Array.from({ length: 20 }, (_, i) => ["b", "a", "c", "a", "b"][i % 5]!);
const G3 = ["c", "a", "b"];
const id = Array.from({ length: 20 }, (_, i) => ["p", "q", "r", "s", "t"][Math.floor(i / 4)]!);
const SL = ["alive", "dead"];
const arm = st.map((_, i) => (i % 2 === 0 ? "drug" : "placebo"));
const arm01 = arm.map((a) => (a === "drug" ? 1 : 0));
const yn = ["no", "yes", "no", "yes", "yes", "no", "no", "yes", "no", "yes", "no", "no", "yes", "no", "yes", "yes", "no", "no", "yes", "no"];
const YN = ["yes", "no"];
const yn01 = yn.map((v) => (v === "no" ? 1 : 0));
const tr = ["ctl", "trt", "ctl", "trt", "trt", "ctl", "ctl", "trt", "ctl", "trt", "ctl", "ctl", "trt", "ctl", "trt", "trt", "ctl", "ctl", "trt", "ctl"];
const tr01 = tr.map((t) => (t === "trt" ? 1 : 0));
const TR = { tr: ["ctl", "trt"] };

add("survfit", "status and group", () => same(
  survfit(time, st, { group: g3, levels: { status: SL, group: G3 } }),
  survfit(time, s01, { group: tokens(g3, G3) as string[] }), { Q: G3 }));
add("survfit", "formula", () => same(
  survfit("Surv(time, st) ~ g", { time, st, g: g3 }, { levels: { st: SL, g: G3 } }),
  survfit("Surv(time, st) ~ g", { time, st: s01, g: tokens(g3, G3) }), { Q: G3 }));
add("survdiff", "status and group", () => same(
  survdiff(time, st, g3, { levels: { status: SL, group: G3 } }),
  survdiff(time, s01, tokens(g3, G3) as string[]), { Q: G3 }));
add("coxph", "status", () => same(coxph(time, st, xm, { levels: { status: SL } }), coxph(time, s01, xm)));
add("coxph", "formula", () => same(
  coxph("Surv(time, st) ~ x + g", { time, st, x, g: g3 }, { levels: { st: SL, g: G3 } }),
  coxph("Surv(time, st) ~ x + g", { time, st: s01, x, g: tokens(g3, G3) }), { Q: G3 }, DATA));
add("survfitCoxph", "status", () => same(survfitCoxph(time, st, xm, { levels: { status: SL } }), survfitCoxph(time, s01, xm)));
add("survreg", "event", () => same(survreg(time, st, xm, { levels: { event: SL } }), survreg(time, s01, xm)));
add("survreg", "formula", () => same(
  survreg("Surv(time, st) ~ x", { time, st, x }, { levels: { st: SL } }),
  survreg("Surv(time, st) ~ x", { time, st: s01, x }), undefined, DATA));
add("coxme", "formula", () => same(
  coxme("Surv(time, st) ~ x + (1 | id)", { time, st, x, id }, { levels: { st: SL } }),
  coxme("Surv(time, st) ~ x + (1 | id)", { time, st: s01, x, id }), undefined, ["formulaParts.data", "formulaParts.options.levels", ...DATA]));
add("survSplit", "formula", () => same(
  survSplit("Surv(time, st) ~ .", { time, st, x }, { cut: [10, 30], levels: { st: SL } }),
  survSplit("Surv(time, st) ~ .", { time, st: s01, x }, { cut: [10, 30] })));
add("rmst2", "status and arm", () => same(
  rmst2(time, st, arm, { levels: { status: SL, arm: ["placebo", "drug"] } }), rmst2(time, s01, arm01)));
add("survivalROC", "status", () => same(
  survivalROC(time, st, x, { predictTime: 30, method: "KM", levels: { status: SL } }),
  survivalROC(time, s01, x, { predictTime: 30, method: "KM" })));
const cs = ["ctl", "case", "ctl", "ctl", "case", "ctl", "ctl", "ctl", "ctl", "ctl", "case", "ctl", "ctl", "ctl", "ctl", "case", "case", "ctl", "ctl", "ctl"];
const strata = Array.from({ length: 20 }, (_, i) => Math.floor(i / 4) + 1);
add("clogit", "y", () => same(
  clogit(cs, xm, strata, { levels: { y: ["ctl", "case"] } }), clogit(cs.map((v) => (v === "case" ? 1 : 0)), xm, strata)));
add("glm", "y of a matrix", () => same(
  glm(x, yn, { family: "binomial", levels: { y: YN } }), glm(x, yn01, { family: "binomial" })));
const sw = [1, 2, 1, 3, 1, 2, 2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 2, 1, 1];
add("glmWeightit", "y", () => {
  const w = weightit(yn01.map((_, i) => (i % 3 === 0 ? 1 : 0)), { z: yn01.map((_, i) => (i * 7) % 5) });
  same(glmWeightit(x, yn, { weightit: w, family: "binomial", levels: { y: YN } }), glmWeightit(x, yn01, { weightit: w, family: "binomial" }));
});
add("coxphWeightit", "status", () => {
  const w = weightit(s01.map((_, i) => (i % 3 === 0 ? 1 : 0)), { z: s01.map((_, i) => (i * 7) % 5) });
  same(coxphWeightit(time, st, xm, { weightit: w, levels: { status: SL } }), coxphWeightit(time, s01, xm, { weightit: w }));
});
add("svyglm", "y", () => same(
  svyglm(x, yn, { weights: sw, family: "quasibinomial", levels: { y: YN } }), svyglm(x, yn01, { weights: sw, family: "quasibinomial" })));
const X2 = x.map((v, i) => [v, x2[i]!]);
add("glmnet", "binomial y", () => same(
  glmnet(X2, yn, { family: "binomial", lambda: [0.05], levels: { y: YN } }),
  glmnet(X2, tokens(yn, YN) as string[], { family: "binomial", lambda: [0.05] }), { Q: YN }));
const c3 = Array.from({ length: 20 }, (_, i) => ["lo", "mid", "hi", "mid", "lo"][i % 5]!);
const C3 = ["mid", "hi", "lo"];
add("glmnet", "multinomial y", () => same(
  glmnet(X2, c3, { family: "multinomial", lambda: [0.05], levels: { y: C3 } }),
  glmnet(X2, tokens(c3, C3) as string[], { family: "multinomial", lambda: [0.05] }), { Q: C3 }));
const foldid = Array.from({ length: 20 }, (_, i) => (i % 4) + 1);
add("cvGlmnet", "binomial y", () => same(
  cvGlmnet(X2, yn, { family: "binomial", foldid, levels: { y: YN } }),
  cvGlmnet(X2, tokens(yn, YN) as string[], { family: "binomial", foldid }), { Q: YN }));
const gid = Array.from({ length: 20 }, (_, i) => Math.floor(i / 4) + 1);
add("geeglm", "the response", () => same(
  geeglm("y ~ x", { y: yn, x, id: gid }, { id: "id", family: "binomial", corstr: "exchangeable", levels: { y: YN } }),
  geeglm("y ~ x", { y: yn01, x, id: gid }, { id: "id", family: "binomial", corstr: "exchangeable" }), undefined, ["model.data"]));
const bt = { p1: ["a", "b", "c", "a", "b", "c"], p2: ["b", "c", "a", "c", "a", "b"], won: ["yes", "no", "yes", "yes", "no", "no"] };
const btOpts = { outcome: "won", player1: "p1", player2: "p2" } as const;
add("btm", "outcome", () => same(
  btm(bt, { ...btOpts, levels: { outcome: ["no", "yes"] } }), btm({ ...bt, won: [1, 0, 1, 1, 0, 0] }, btOpts)));
add("btm", "players as numbers (the array form)", () => {
  const d = { p1: [1, 2, 3, 1, 2, 3], p2: [2, 3, 1, 3, 1, 2], won: [1, 0, 1, 1, 0, 0] };
  same(btm(d, { ...btOpts, levels: [3, 1, 2] }), btm(d, { ...btOpts, levels: ["3", "1", "2"] }));
});
add("match", "tr", () => same(match(tr, x, { levels: TR }), match(tr01, x)));
add("weightit", "tr", () => same(weightit(tr, { x, x2 }, { levels: TR }), weightit(tr01, { x, x2 })));
add("balTab", "tr", () => same(balTab(tr, { x }, { levels: TR }), balTab(tr01, { x })));
add("balTab", "a covariate's levels as numbers", () => {
  const cat = x2.map((v) => String(v % 3));
  same(balTab(tr01, { cat }, { levels: { cat: [2, 0, 1] } }), balTab(tr01, { cat }, { levels: { cat: ["2", "0", "1"] } }));
});
add("trimWeights", "treat", () => {
  const w = weightit(tr01, { x, x2 }).weights;
  same(trimWeights(w, { at: 0.9, treat: tr, levels: { treat: TR.tr } }), trimWeights(w, { at: 0.9, treat: tr01 }));
});
const qy = [["+", "+", "-"], ["+", "-", "-"], ["+", "+", "+"], ["-", "-", "-"], ["+", "+", "-"], ["+", "-", "+"]];
add("cochranQTest", "y", () => same(
  cochranQTest(qy, { levels: { y: ["-", "+"] } }), cochranQTest(qy.map((r) => r.map((v) => (v === "+" ? 1 : 0))))));
const ptime = [1, 1, 2, 2, 2, 3, 4, 4, 5, 6, 1, 2, 3, 4, 5, 6, 7];
const pstatus = [1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1];
const pgroup = [...Array(10).fill("C"), ...Array(7).fill("E")] as string[];
const pilotCT = { time: ptime, status: pstatus.map((v) => (v === 1 ? "event" : "censored")), group: pgroup.map((v) => (v === "C" ? "placebo" : "drug")) };
const CT = { levels: { "pilot.status": ["censored", "event"], "pilot.group": ["placebo", "drug"] } };
add("powerCT", "pilot", () => same(powerCT(pilotCT, 120, 80, 0.6, CT), powerCT({ time: ptime, status: pstatus, group: pgroup }, 120, 80, 0.6)));
add("ssizeCT", "pilot", () => same(ssizeCT(pilotCT, 0.8, 1.5, 0.6, CT), ssizeCT({ time: ptime, status: pstatus, group: pgroup }, 0.8, 1.5, 0.6)));
const ex1 = [0, 0, 1, 1, 0, 1, 0, 1];
const ex2 = [3, 12, 21, 17, 4, 29, 11, 8];
const ff = [1, 0, 1, 1, 0, 1, 0, 0];
const pilotEpi = { x1: ex1.map((v) => (v ? "yes" : "no")), x2: ex2, failureFlag: ff.map((v) => v === 1) };
const EPI = { levels: { "pilot.x1": ["no", "yes"], "pilot.failureFlag": [false, true] } };
add("powerEpi", "pilot", () => same(powerEpi(pilotEpi, 100, 2, EPI), powerEpi({ x1: ex1, x2: ex2, failureFlag: ff }, 100, 2)));
add("ssizeEpi", "pilot", () => same(ssizeEpi(pilotEpi, 0.8, 2, EPI), ssizeEpi({ x1: ex1, x2: ex2, failureFlag: ff }, 0.8, 2)));
add("numDEpi", "pilot", () => same(
  numDEpi(pilotEpi, 0.8, 2, { levels: { "pilot.x1": ["no", "yes"] } }), numDEpi({ x1: ex1, x2: ex2 }, 0.8, 2)));
const g2 = Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? "b" : "a"));
add("tableOneSmd", "group", () => same(
  tableOneSmd(x, g2, { levels: { group: ["b", "a"] } }), tableOneSmd(x, tokens(g2, ["b", "a"]) as string[])));

// ---- the order of categories: labels and levels against labels that sort in that order

const y4 = [5.2, 4.8, 6.1, 5.9, 7.2, 6.8, 4.1, 4.5, 6.6, 7.9, 5.5, 3.9, 6.3, 7.1, 4.4, 5.1, 6.9, 7.4, 3.8, 5.0];
const g4 = Array.from({ length: 20 }, (_, i) => ["lo", "mid", "hi", "ctl"][i % 4]!);
const G4 = ["ctl", "lo", "mid", "hi"];
const t4 = tokens(g4, G4) as string[];
const b4 = Array.from({ length: 20 }, (_, i) => Math.floor(i / 4) + 1);
type GroupTest = (y: number[], g: string[], o?: object) => unknown;
const groupTests: [string, GroupTest][] = [
  ["dunnettTest", dunnettTest], ["kwManyOneDunnTest", kwManyOneDunnTest], ["manyOneUTest", manyOneUTest],
  ["kwManyOneConoverTest", kwManyOneConoverTest], ["glhtDunnett", glhtDunnett], ["pairwiseTTest", pairwiseTTest],
  ["pairwiseWilcoxTest", pairwiseWilcoxTest], ["TukeyHSD", TukeyHSD], ["kwAllPairsConoverTest", kwAllPairsConoverTest],
  ["kwAllPairsDunnTest", kwAllPairsDunnTest], ["kwAllPairsNemenyiTest", kwAllPairsNemenyiTest], ["dunnTest", dunnTest],
  ["tukeyTest", tukeyTest], ["gamesHowellTest", gamesHowellTest], ["gamesHowellIntervals", gamesHowellIntervals], ["dscfAllPairsTest", dscfAllPairsTest],
  ["scheffeTest", scheffeTest], ["tamhaneT2Test", tamhaneT2Test],
] as [string, GroupTest][];
for (const [name, f] of groupTests) {
  add(name, "g", () => same(f(y4, g4, { levels: { g: G4 } }), f(y4, t4), { Q: G4 }));
}
add("free1way", "groups", () => same(free1way(y4, g4, { levels: { groups: G4 } }), free1way(y4, t4), { Q: G4 }));
add("frdManyOneNemenyiTest", "groups", () => same(
  frdManyOneNemenyiTest(y4, g4, b4, { levels: { groups: G4 } }), frdManyOneNemenyiTest(y4, t4, b4), { Q: G4 }));
add("frdAllPairsConoverTest", "groups", () => same(
  frdAllPairsConoverTest(y4, g4, b4, { levels: { groups: G4 } }), frdAllPairsConoverTest(y4, t4, b4), { Q: G4 }));
add("pageTest", "groups", () => same(pageTest(y4, g4, b4, { levels: { groups: G4 } }), pageTest(y4, t4, b4), { Q: G4 }));
const dose = Array.from({ length: 20 }, (_, i) => ["10", "0", "5", "20"][i % 4]!);
const DOSE = ["0", "5", "10", "20"];
add("williamsTest", "g", () => same(
  williamsTest(y4, dose, { levels: { g: DOSE } }), williamsTest(y4, tokens(dose, DOSE) as string[]), { Q: DOSE }));
add("shirleyWilliamsTest", "g", () => same(
  shirleyWilliamsTest(y4, dose, { levels: { g: DOSE }, alternative: "greater" }),
  shirleyWilliamsTest(y4, tokens(dose, DOSE) as string[], { alternative: "greater" }), { Q: DOSE }));
type FormulaTest = (f: string, d: object, o?: object) => unknown;
const twoSample: [string, FormulaTest, object][] = [
  ["tTest", tTest, {}], ["wilcoxTest", wilcoxTest, { exact: false }], ["varTest", varTest, {}],
  ["ansariTest", ansariTest, {}], ["moodTest", moodTest, {}], ["ksTest", ksTest, {}],
] as [string, FormulaTest, object][];
for (const [name, f, o] of twoSample) {
  add(name, "the formula's groups", () => same(
    f("y ~ g", { y: y4, g: g2 }, { ...o, levels: { g: ["b", "a"] } }), f("y ~ g", { y: y4, g: tokens(g2, ["b", "a"]) }, o), { Q: ["b", "a"] }));
}
const r1 = ["a", "b", "c", "a", "b", "c", "a", "a", "b", "c", "c", "b", "a", "b", "c", "a", "b", "c", "a", "b"];
const r2 = ["a", "b", "b", "a", "c", "c", "a", "b", "b", "c", "a", "b", "a", "b", "c", "c", "b", "c", "b", "b"];
add("chisqTest", "x and y", () => same(
  chisqTest(r1, r2, { levels: { x: ["c", "a", "b"], y: ["b", "c", "a"] } }),
  chisqTest(tokens(r1, ["c", "a", "b"]) as string[], tokens(r2, ["b", "c", "a"], "R") as string[]),
  { Q: ["c", "a", "b"], R: ["b", "c", "a"] }));
add("pairedPropDiffCI", "x and y", () => same(
  pairedPropDiffCI(["a", "b", "b", "a", "b"], ["b", "b", "a", "a", "a"], { levels: { x: ["b", "a"], y: ["b", "a"] } }),
  { ...pairedPropDiffCI(["2", "1", "1", "2", "1"], ["1", "1", "2", "2", "2"]), event: "b" }));
add("mcnemarTest", "x and y", () => same(
  mcnemarTest(r1, r2, { levels: { x: ["c", "a", "b"], y: ["c", "a", "b"] } }),
  mcnemarTest(tokens(r1, ["c", "a", "b"]) as string[], tokens(r2, ["c", "a", "b"]) as string[]), { Q: ["c", "a", "b"] }));
const ratings = r1.map((v, i) => [v, r2[i]!]);
for (const weight of ["unweighted", "equal", "squared"] as const) {
  add("kappa2", `ratings, ${weight}`, () => same(
    kappa2(ratings, { weight, levels: { ratings: ["c", "a", "b"] } }),
    kappa2(ratings.map((r) => tokens(r, ["c", "a", "b"]) as string[]), { weight, levels: { ratings: ["Q0Q", "Q1Q", "Q2Q"] } }),
    { Q: ["c", "a", "b"] }));
}
const cl = Array.from({ length: 20 }, (_, i) => ["s", "v", "e", "s", "v"][i % 5]!);
const CL = ["v", "e", "s"];
const Xc = y4.map((v, i) => [v, b4[i]!]);
add("naiveBayes", "y", () => same(naiveBayes(Xc, cl, { levels: { y: CL } }), naiveBayes(Xc, tokens(cl, CL) as string[]), { Q: CL }));
add("lda", "grouping", () => same(lda(Xc, cl, { levels: { grouping: CL } }), lda(Xc, tokens(cl, CL) as string[]), { Q: CL }));
add("lda", "groupLevels, the alias", () => same(lda(Xc, cl, { groupLevels: CL }), lda(Xc, cl, { levels: { grouping: CL } })));
const ftime = [5, 8, 12, 12, 15, 20, 22, 25, 30, 31, 35, 40, 42, 45, 50, 60, 7, 18, 27, 33];
const fstat = [1, 2, 0, 1, 2, 1, 0, 2, 1, 1, 0, 2, 1, 2, 0, 1, 2, 1, 0, 1];
const grp = Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? "B" : "A"));
add("cuminc", "group", () => same(
  cuminc(ftime, fstat, { group: grp, levels: { group: ["B", "A"] } }),
  cuminc(ftime, fstat, { group: tokens(grp, ["B", "A"]) as string[] }), { Q: ["B", "A"] }));
add("cuminc", "status (the causes' order)", () => {
  // causes 7 and 3 listed as [0, 3, 7] against the codes 1 (for 3) and 2 (for 7): the causes' names written back
  const back = (r: ReturnType<typeof cuminc>): unknown => JSON.parse(JSON.stringify(r).replace(/"cause":"(\d)"/g, (_, c: string) => `"cause":"${[0, 3, 7][Number(c)]}"`)
    .replace(/"name":"([AB]) (\d)"/g, (_, g: string, c: string) => `"name":"${g} ${[0, 3, 7][Number(c)]}"`));
  expect(back(cuminc(ftime, fstat.map((v) => [0, 2, 1][v]!), { group: grp })))
    .toEqual(JSON.parse(JSON.stringify(cuminc(ftime, fstat.map((v) => [0, 7, 3][v]!), { group: grp, levels: { status: [0, 3, 7] } }))));
});
const O4 = ["mid", "lo", "hi", "ctl"];
add("tapply", "index", () => same(
  tapply(y4, g4, (v) => v.length, { levels: { index: O4 } }), tapply(y4, tokens(g4, O4) as string[], (v) => v.length), { Q: O4 }));
add("split", "f", () => same(split(y4, g4, { levels: { f: O4 } }), split(y4, tokens(g4, O4) as string[]), { Q: O4 }));
add("aggregate", "by", () => same(
  aggregate({ y4 }, { g: g4 }, (v) => v.length, { levels: { g: O4 } }),
  aggregate({ y4 }, { g: tokens(g4, O4) as string[] }, (v) => v.length), { Q: O4 }));
add("aggregate", "formula", () => same(
  aggregate("y ~ g", { y: y4, g: g4 }, (v) => v.length, { levels: { g: O4 } }),
  aggregate("y ~ g", { y: y4, g: tokens(g4, O4) }, (v) => v.length), { Q: O4 }));
add("jonckheereTest", "levels as numbers", () => {
  const dn = dose.map(Number);
  same(jonckheereTest(y4, dn, { levels: [0, 5, 10, 20] }), jonckheereTest(y4, dn, { levels: ["0", "5", "10", "20"] }));
});
add("multiclassRoc", "levels as numbers", () => {
  const dn = dose.map(Number);
  same(multiclassRoc(dn, y4, { levels: [20, 0, 5, 10] }), multiclassRoc(dn, y4, { levels: ["20", "0", "5", "10"] }));
});

// ---- the formula options that took levels before: numbers and booleans against their texts

const n = 24;
const wd = Array.from({ length: n }, (_, i) => [1, 5, 10][i % 3]!);
const flag = Array.from({ length: n }, (_, i) => i % 4 < 2);
const wx = Array.from({ length: n }, (_, i) => Math.sin(i * 1.7) * 2 + i / 6);
const wy = wx.map((v, i) => v + (wd[i]! === 10 ? 1 : 0) + (flag[i]! ? 0.5 : 0) + Math.cos(i * 3.1));
const wb = wy.map((v, i) => (v + Math.sin(i * 7) > 2 ? 1 : 0));
const wc = wy.map((v) => Math.max(0, Math.round(v + 2)));
const ord = wy.map((v) => (v < 1 ? "low" : v < 3 ? "mid" : "high"));
const sid = Array.from({ length: n }, (_, i) => `s${i % 6}`);
const data = { y: wy, yb: wb, yc: wc, x: wx, dose: wd, flag, ord, id: sid };
const NUM = { dose: [10, 1, 5], flag: [true, false] };
const TXT = { dose: ["10", "1", "5"], flag: ["TRUE", "FALSE"] };
const ORD = { ord: ["low", "mid", "high"] };
/** The new call (levels as numbers and booleans) against the old (as texts); the fit keeps the levels as passed */
function widened<T>(fn: string, what: string, call: (levels: Readonly<Record<string, readonly (string | number | boolean)[]>>) => T, more?: (a: T, b: T) => void, echo = OPTS): void {
  add(fn, what, () => {
    const a = call(NUM);
    const b = call(TXT);
    same(a, b, undefined, echo);
    more?.(a, b);
  });
}
widened("lm", "numbers and booleans; predict, drop1, step, anova and emmeans of the fit", (levels) => lm("y ~ x + dose + flag", data, { levels }), (a, b) => {
  same(predict(a, data), predict(b, data));
  same(drop1(a, data), drop1(b, data));
  same(anova(a), anova(b));
  same(emmSummary(emmeans(a, "dose")), emmSummary(emmeans(b, "dose")));
  const sa = step(a, data);
  const sb = step(b, data);
  same(sa.anova, sb.anova);
  same(sa.fit, sb.fit, undefined, OPTS);
});
widened("aov", "numbers and booleans", (levels) => aov("y ~ dose + flag", data, { levels }));
widened("glm", "formula, numbers; drop1 and emmeans of the fit", (levels) => glm("yb ~ x + dose", data, { family: "binomial", levels }), (a, b) => {
  same(drop1(a, data), drop1(b, data));
  same(emmSummary(emmeans(a, "dose")), emmSummary(emmeans(b, "dose")));
});
widened("glmNb", "numbers", (levels) => glmNb("yc ~ x + dose", data, { levels }));
widened("rq", "numbers", (levels) => rq("y ~ x + dose", data, { levels }));
widened("modelMatrix", "numbers and booleans", (levels) => modelMatrix("~ dose + flag", data, { levels }));
widened("multinom", "numbers; multinomPredict of the fit", (levels) => multinom("ord ~ x + dose", data, { levels: { ...ORD, ...levels } }), (a, b) => {
  same(multinomPredict(a, { newdata: data, type: "probs" }), multinomPredict(b, { newdata: data, type: "probs" }));
});
widened("polr", "numbers", (levels) => polr("ord ~ x + dose", data, { levels: { ...ORD, ...levels } }));
widened("clm", "booleans; clmPredict of the fit", (levels) => clm("ord ~ x + flag", data, { levels: { ...ORD, ...levels } }), (a, b) => {
  same(clmPredict(a, { newdata: data }), clmPredict(b, { newdata: data }));
}, [...OPTS, "clmState.options.levels"]);
widened("lmer", "booleans", (levels) => lmer("y ~ x + flag + (1 | id)", data, { levels }));
widened("glmer", "booleans", (levels) => glmer("yb ~ x + flag + (1 | id)", data, { family: "binomial", levels }));
widened("clmm", "numbers", (levels) => clmm("ord ~ x + (1 | id)", data, { levels: { ...ORD, ...levels } }));
widened("lda", "formula, numbers", (levels) => lda("dose ~ x + y", data, { levels }));
widened("xtabs", "numbers and booleans", (levels) => xtabs("~ dose + flag", data, { levels }));
add("loglm", "numbers", () => {
  const counts = { n: [3, 5, 2, 7, 4, 6], a: [1, 2, 1, 2, 1, 2], b: ["u", "u", "v", "v", "w", "w"] };
  same(loglm("n ~ a + b", counts, { levels: { a: [2, 1] } }), loglm("n ~ a + b", counts, { levels: { a: ["2", "1"] } }), undefined, OPTS);
});

// ---- the survival fits made with labels and levels, read by the functions that take a fit

add("coxph", "survfit, coxZph and drop1-like use of the formula fit", () => {
  const a = coxph("Surv(time, st) ~ x + g", { time, st, x, g: g3 }, { levels: { st: SL, g: G3 } });
  const b = coxph("Surv(time, st) ~ x + g", { time, st: s01, x, g: tokens(g3, G3) });
  same(survfit(a), survfit(b), { Q: G3 });
  same(coxZph(a), coxZph(b), { Q: G3 });
});
add("survreg", "survregPredict of the formula fit", () => {
  const a = survreg("Surv(time, st) ~ x + g", { time, st, x, g: g3 }, { levels: { st: SL, g: G3 } });
  const b = survreg("Surv(time, st) ~ x + g", { time, st: s01, x, g: tokens(g3, G3) });
  same(survregPredict(a, { type: "response" }), survregPredict(b, { type: "response" }));
  same(survregPredict(a, { newdata: { x: [0, 1], g: ["a", "b"] }, type: "lp" }), survregPredict(b, { newdata: { x: [0, 1], g: tokens(["a", "b"], G3) }, type: "lp" }));
});

// ---- every function with a `levels` option has a case or a reason

/** Options whose `levels` is not the 1.46.0 option (another meaning, or unchanged by design) */
const EXEMPT: Record<string, string> = {
  asFactor: "haven's choice of the labels or the values of a labelled column, another meaning",
  addmargins: "the levels of a table given as data (TableInput), not an option",
  ftable: "the levels of a table given as data (TableInput), not an option",
  marginTable: "the levels of a table given as data (TableInput), not an option",
  propTable: "the levels of a table given as data (TableInput), not an option",
  roc: "pROC's [control, case] without keys, unchanged (design-a-levels.ja.md section 3)",
  rocTest: "pROC's [control, case] without keys, unchanged (design-a-levels.ja.md section 3)",
};

/** The exported functions whose generated option keys (option-keys.mjs) include levels or groupLevels */
function functionsWithLevels(): string[] {
  const out = new Set<string>();
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (p.endsWith(".ts")) {
        const src = readFileSync(p, "utf8");
        const consts = new Set<string>();
        for (const m of src.matchAll(/const (\w+_KEYS\w*) = (?:\/\* @__PURE__ \*\/ new Set\()?\[([^\]]*)\]/g)) {
          if (/"(levels|groupLevels)"/.test(m[2]!)) consts.add(m[1]!);
        }
        for (const m of src.matchAll(/checkOptions\(.*?\b(\w+_KEYS\w*),\s*"(\w+)"/g)) if (consts.has(m[1]!)) out.add(m[2]!);
      }
    }
  };
  walk(fileURLToPath(new URL("../src", import.meta.url)));
  return [...out].sort();
}

describe("the new call with levels gives the whole result of the old call", () => {
  for (const [fn, what, run] of CASES) it(`${fn}: ${what}`, run);
});

describe("every function with a levels option", () => {
  it("has a case here or a reason in EXEMPT", () => {
    const found = functionsWithLevels();
    expect(found.length).toBeGreaterThan(80);
    const covered = new Set(CASES.map(([fn]) => fn));
    expect(found.filter((fn) => !covered.has(fn) && !(fn in EXEMPT))).toEqual([]);
    expect(Object.keys(EXEMPT).filter((fn) => !found.includes(fn))).toEqual([]);
  });
});

// ---- the independent review of stage (a) (experiments/levels146-review.md): its confirmed findings, fixed

describe("review of 1.46.0 stage (a)", () => {
  it("L1 jonckheereTest: boolean labels matched as TRUE/FALSE, as the list, the same as their texts", () => {
    // (booleans are not among the declared group labels, but JavaScript callers pass them)
    const fl = y4.map((_, i) => i % 3 === 0) as unknown as string[];
    const tx = fl.map((f) => (f ? "TRUE" : "FALSE"));
    same(jonckheereTest(y4, fl, { levels: [false, true] }), jonckheereTest(y4, tx, { levels: ["FALSE", "TRUE"] }));
    same(jonckheereTest(y4, fl, { levels: ["FALSE", "TRUE"] }), jonckheereTest(y4, tx, { levels: ["FALSE", "TRUE"] }));
  });
  it("L2 chisqTest and mcnemarTest: levels on a table or on counts is an error (it was ignored)", () => {
    expect(() => chisqTest([[10, 5], [3, 12]], { levels: { x: ["a", "b"] } })).toThrow(/levels apply to the form \(x, y\)/);
    expect(() => chisqTest([10, 20, 30], { p: [0.2, 0.3, 0.5], levels: { x: ["a", "b", "c"] } })).toThrow(/levels apply to the form \(x, y\)/);
    expect(() => mcnemarTest([[10, 5], [3, 12]], { levels: { x: ["a", "b"] } })).toThrow(/levels apply to the form \(x, y\)/);
  });
  it("L4 btm: a player listed twice by its text is an error", () => {
    const d = { p1: [1, 2, 3, 1, 2, 3, 1], p2: [2, 3, 1, 3, 1, 2, 2], w: [1, 0, 1, 0, 1, 1, 0] };
    const o = { outcome: "w", player1: "p1", player2: "p2" } as const;
    expect(() => btm(d, { ...o, levels: [1, "1", 2, 3] })).toThrow(/"1" twice \(factor level \[2\] is duplicated\)/);
    expect(() => btm(d, { ...o, levels: { players: [1, "1", 2, 3] } })).toThrow(/duplicated/);
  });
  it("L5 a long list of levels is checked in linear time (30000 levels)", () => {
    const k = 30000;
    const g = Array.from({ length: k }, (_, i) => `g${i}`);
    const t0 = performance.now();
    tapply(g.map((_, i) => i), g, (v) => v.length, { levels: { index: g } });
    noteTime(performance.now() - t0, 1000);
  });
});

describe("review L3: a key of levels that is not a column of the data is a warning in the formula forms", () => {
  const typo = { zz: ["a", "b"] };
  const message = "levels has the key 'zz', which is not a column of the data (nor a variable of the formula): it is not used";
  const sd = { time, st: s01, x, g: g3, id };
  const td = { y: y4, g: g2 };
  // results with warnings: the warning is among them
  const calls: [string, () => { warnings: readonly string[] }][] = [
    ["survfit", () => survfit("Surv(time, st) ~ g", sd, { levels: typo })],
    ["coxph", () => coxph("Surv(time, st) ~ x", sd, { levels: typo })],
    ["survreg", () => survreg("Surv(time, st) ~ x", sd, { levels: typo })],
    ["coxme", () => coxme("Surv(time, st) ~ x + (1 | id)", sd, { levels: typo })],
    ["geeglm", () => geeglm("y ~ x", { y: yn01, x, id: gid }, { id: "id", family: "binomial", levels: typo })],
    ["tTest", () => tTest("y ~ g", td, { levels: typo })],
    ["wilcoxTest", () => wilcoxTest("y ~ g", td, { levels: typo, exact: false })],
    ["varTest", () => varTest("y ~ g", td, { levels: typo })],
    ["ansariTest", () => ansariTest("y ~ g", td, { levels: typo })],
    ["moodTest", () => moodTest("y ~ g", td, { levels: typo })],
    ["ksTest", () => ksTest("y ~ g", td, { levels: typo })],
    ["lm", () => lm("y ~ x + dose", data, { levels: typo })],
    ["aov", () => aov("y ~ dose", data, { levels: typo })],
    ["glm", () => glm("yb ~ x", data, { family: "binomial", levels: typo })],
    ["glmNb", () => glmNb("yc ~ x", data, { levels: typo })],
    ["rq", () => rq("y ~ x", data, { levels: typo })],
    ["modelMatrix", () => modelMatrix("~ dose", data, { levels: typo })],
    ["multinom", () => multinom("ord ~ x", data, { levels: typo })],
    ["polr", () => polr("ord ~ x", data, { levels: typo })],
    ["clm", () => clm("ord ~ x", data, { levels: typo })],
    ["lmer", () => lmer("y ~ x + (1 | id)", data, { levels: typo })],
    ["glmer", () => glmer("yb ~ x + (1 | id)", data, { family: "binomial", levels: typo })],
    ["clmm", () => clmm("ord ~ x + (1 | id)", data, { levels: typo })],
    ["lda", () => lda("dose ~ x + y", data, { levels: typo }) as unknown as { warnings: string[] }],
    ["loglm", () => loglm("n ~ a", { n: [3, 5, 2, 7], a: ["u", "v", "u", "v"] }, { levels: typo })],
  ];
  for (const [fn, call] of calls) it(fn, () => expect(call().warnings).toContain(message));
  it("survSplit, aggregate and xtabs (results without warnings): to the warning handler", () => {
    const seen: string[] = [];
    const previous = setWarningHandler((m, source) => { seen.push(`${source}: ${m}`); });
    try {
      survSplit("Surv(time, st) ~ .", { time, st: s01, x }, { cut: [10], levels: typo });
      aggregate("y ~ g", td, (v) => v.length, { levels: typo });
      xtabs("~ dose + flag", data, { levels: typo });
    } finally {
      setWarningHandler(previous);
    }
    expect(seen).toEqual([`survSplit: ${message}`, `aggregate: ${message}`, `xtabs: ${message}`]);
  });
  it("the result is that of the call without the key; a column the formula does not use gives no warning", () => {
    same(without(tTest("y ~ g", td, { levels: { ...typo, g: ["b", "a"] } }), ["warnings"]), without(tTest("y ~ g", td, { levels: { g: ["b", "a"] } }), ["warnings"]));
    expect(lm("y ~ x", data, { levels: { dose: [10, 1, 5] } }).warnings).toEqual([]);
  });
  it("prediction on new data without the response gives no warning", () => {
    const f = coxph("Surv(time, st) ~ x + g", { time, st, x, g: g3 }, { levels: { st: SL, g: G3 } });
    expect(f.warnings).toEqual([]);
    expect(() => survfit(f, { newdata: { x: [0], g: ["a"] } })).not.toThrow();
  });
});
