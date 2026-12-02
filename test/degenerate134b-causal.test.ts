// Causal inference on degenerate data against R (1.34.0, X3b; experiments/degenerate134b-causal.R,
// experiments/check134-X3b-log.md): match with a constant covariate, one treated unit, more treated than controls, M
// above the controls; balTab with a constant covariate; weightit with a constant covariate, separation, one treated
// unit; trimWeights of equal weights; tableOneSmd of constants and absent levels; simSlopes with an exact fit and a
// constant moderator; sobelTest of an exact outcome; mediate with a constant mediator and an exact outcome.
import { describe, it } from "vitest";
import { balTab, match, mediate, simSlopes, sobelTest, tableOneSmd, trimWeights, weightit } from "../src/entries/causal.js";
import { setSeed } from "../src/entries/distributions.js";
import { lm } from "../src/models/lm.js";
import { setWarningHandler } from "../src/index.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134b-causal";
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
/** The warnings given through the handler while f runs (for results without a warnings field). */
const withHandlerWarnings = <T>(f: () => T): { value: T; warnings: string[] } => {
  const warnings: string[] = [];
  const previous = setWarningHandler((w) => { warnings.push(...(Array.isArray(w) ? w : [String((w as { message?: string }).message ?? w)])); });
  try {
    return { value: f(), warnings };
  } finally {
    setWarningHandler(previous);
  }
};

// match (after setSeed(1234), as R's set.seed(1234))
const TR8 = [1, 0, 1, 0, 0, 1, 0, 0];
const mt = (tr: number[], x: number[], options: Parameters<typeof match>[2] = {}) => {
  setSeed(1234);
  return match(tr, x, options);
};
const mres = (m: ReturnType<typeof match>): Fields => ({ indexTreated: m.indexTreated, indexControl: m.indexControl, weights: m.weights, warnings: m.warnings });
add("match.const_x", () => mres(mt(TR8, new Array<number>(8).fill(2))));
add("match.one_treated", () => mres(mt([1, 0, 0, 0, 0], [3, 1, 2, 5, 4])));
add("match.more_treated", () => mres(mt([1, 1, 1, 0], [1, 2, 3, 4])));
add("match.m_above", () => mres(mt([1, 0, 0], [1, 2, 3], { M: 3 })));
add("match.ate_const", () => mres(mt(TR8, new Array<number>(8).fill(2), { estimand: "ATE" })));
add("match.two", () => mres(mt([1, 0], [1, 5])));
add("match.m_above2", () => mres(mt([1, 0, 0, 1, 0], [1, 2, 3, 4, 5], { M: 4 })));
add("match.m_above3", () => mres(mt([1, 1, 0, 0, 0, 0], [1, 6, 2, 3, 4, 5], { M: 5 })));
add("match.m_equal", () => mres(mt([1, 0, 0], [1, 2, 3], { M: 2 })));

// balTab
const XB = [1, 4, 2, 5, 3, 7, 6, 8];
const bal = (b: ReturnType<typeof balTab>): Fields => ({ diffUn: b.diffUn, diffAdj: b.diffAdj, vRatioUn: b.vRatioUn, vRatioAdj: b.vRatioAdj, warnings: b.warnings ?? [] });
const bm = (v: number[], options: Record<string, unknown> = {}): Fields => bal(balTab(TR8, { v }, { match: mt(TR8, XB), ...options }));
add("baltab.const", () => bm(new Array<number>(8).fill(3)));
add("baltab.const_treated", () => bm([2, 1, 2, 4, 3, 2, 5, 6]));
add("baltab.binary_all1", () => bm(new Array<number>(8).fill(1), { binary: "std" }));
add("baltab.equal_tr", () => bm(TR8.map((t) => 2 * t + 1)));

// weightit
const wv = (tr: number[], cov: Record<string, number[]>, options: Parameters<typeof weightit>[2] = {}): Fields => {
  const w = weightit(tr, cov, options);
  return { weights: w.weights, ps: w.ps, warnings: w.warnings };
};
add("weightit.const_x", () => wv(TR8, { x: new Array<number>(8).fill(1) }, { estimand: "ATE" }));
add("weightit.sep", () => wv([0, 0, 0, 1, 1, 1, 0, 1], { x: [1, 2, 3, 6, 7, 8, 4, 5] }, { estimand: "ATE" }));
add("weightit.one_treated", () => wv([1, 0, 0, 0, 0, 0], { x: [3, 1, 2, 5, 4, 6] }, { estimand: "ATE" }));
add("weightit.att_one", () => wv([1, 0, 0, 0, 0, 0], { x: [3, 1, 2, 5, 4, 6] }, { estimand: "ATT" }));
add("weightit.const_x_bal", () => {
  const cov = { x: XB, z: new Array<number>(8).fill(1) };
  return bal(balTab(TR8, cov, { weightit: weightit(TR8, cov, { estimand: "ATE" }) }));
});

// trimWeights of a vector
const tw = (w: number[], options: Parameters<typeof trimWeights>[1]): Fields => {
  const r = withHandlerWarnings(() => trimWeights(w, options));
  return { ...r.value, warnings: r.warnings };
};
add("trim.equal", () => tw(new Array<number>(6).fill(2), { at: 0.8 }));
add("trim.two", () => tw([1, 5], { at: 0.5 }));
add("trim.equal_lower", () => tw(new Array<number>(6).fill(2), { at: 0.8, lower: true }));

// tableOneSmd
const GG = ["a", "a", "a", "a", "b", "b", "b", "b"];
const smd = (v: (number | string)[], factor = false): Fields => ({ ...[tableOneSmd(v, GG, { factor })], warnings: [] });
add("smd.const", () => smd(new Array<number>(8).fill(2)));
add("smd.const_per_group", () => smd([1, 1, 1, 1, 3, 3, 3, 3]));
add("smd.one_const", () => smd([1, 1, 1, 1, 2, 4, 3, 5]));
add("smd.level_absent", () => smd(["x", "y", "x", "y", "x", "x", "x", "x"], true));
add("smd.one_level", () => smd(new Array<string>(8).fill("x"), true));

// simSlopes
const X = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const W = [2, 5, 1, 4, 3, 6, 2, 5, 4, 3];
const E = [0.3, -0.2, 0.1, 0.4, -0.3, 0.2, -0.1, 0.25, 0.05, -0.15];
const WB = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1];
const ssv = (data: Record<string, number[]>, options: Partial<Parameters<typeof simSlopes>[2]> = {}): Fields => {
  const fit = lm("Y ~ X * W", data);
  const r = simSlopes(fit, data, { pred: "X", modx: "W", johnsonNeyman: false, ...options });
  return { values: r.values, estimate: r.estimate, se: r.se, lower: r.lower, upper: r.upper, statistic: r.statistic, p: r.p, warnings: r.warnings ?? [] };
};
add("simslopes.exact", () => ssv({ Y: X.map((x, i) => 1 + x + W[i]! + 0.5 * x * W[i]!), X, W }));
add("simslopes.two_values", () => ssv({ Y: X.map((x, i) => x * (1 + WB[i]!) + E[i]!), X, W: WB }, { modxValues: [0, 1] }));
add("simslopes.const_w", () => ssv({ Y: X.map((x, i) => x + E[i]!), X, W: new Array<number>(10).fill(2) }));

// sobelTest
const MV = [1.2, 2.5, 2.9, 4.4, 5.1, 5.8, 7.4, 8.1, 8.8, 10.3];
const X3 = [1, 1, 1, 2, 2, 2, 3, 3, 3, 2];
const M3 = [3, 1, 2, 3, 1, 2, 3, 1, 2, 2];
const sob = (dm: Record<string, number[]>, dy: Record<string, number[]>): Fields => {
  const r = sobelTest(lm("M ~ X", dm), lm("Y ~ X + M", dy), { treat: "X", mediator: "M" });
  return { a: r.a, sa: r.sa, b: r.b, sb: r.sb, ab: r.ab, se: r.se, z: r.z, p: r.p, warnings: r.warnings ?? [] };
};
add("sobel.exact_y", () => sob({ M: MV, X }, { Y: X.map((x, i) => 2 * x + 3 * MV[i]!), X, M: MV }));
add("sobel.no_effect", () => sob({ M: M3, X: X3 }, { Y: W, X: X3, M: M3 }));

// mediate (100 simulations after setSeed(1234))
const medv = (data: Record<string, number[]>): Fields => {
  const m = lm("M ~ Xb", data), y = lm("Y ~ Xb + M", data);
  setSeed(1234);
  const r = mediate(m, y, data, { treat: "Xb", mediator: "M", sims: 100 });
  const o: Fields = { warnings: r.warnings ?? [] };
  for (const k of ["d0", "d1", "z0", "z1", "tau", "n0", "n1"] as const) {
    const e = r[k];
    o[`${k}_est`] = e.estimate; o[`${k}_ci`] = e.ci; o[`${k}_p`] = e.p;
  }
  return o;
};
add("mediate.const_m", () => medv({ M: new Array<number>(10).fill(2), Xb: WB, Y: W }));
add("mediate.exact_m", () => medv({ M: WB.map((v) => 1 + 2 * v), Xb: WB, Y: W }));
add("mediate.exact_y", () => medv({ M: MV, Xb: WB, Y: WB.map((v, i) => 1 + v + 2 * MV[i]!) }), { tol: 1e-9 });

const CONST_X =
  "a constant covariate: every control is at distance 0 (R's distances are scaled by the covariate's variance, 0 here); R and rStats.js draw among the tied controls differently (reported, X3b)";
const KNOWN: Record<string, string> = {
  "match.const_x": CONST_X,
  "match.ate_const": CONST_X,
  "weightit.sep": "R's message is wrapped at the console's width (\\n); rStats.js gives it unwrapped (as test/weightit.test.ts compares it)",
  "simslopes.exact": "an exact fit: the t statistics are ratios of rounding residue (R's standard errors 1e-16, rStats.js's 1e-32; X3's proposal P1)",
};

describe("causal inference on degenerate data against R (experiments/degenerate134b-causal.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
