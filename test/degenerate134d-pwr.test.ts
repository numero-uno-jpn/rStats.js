// The power calculations of pwr on degenerate inputs against R (1.34.0, final; experiments/degenerate134d-pwr.R,
// experiments/check134-final-log.md): an effect size of 0, a power equal to the level or below it, the smallest sizes,
// effect sizes at their limits, and the effect-size helpers with equal probabilities, an independent table, a zero
// probability and a deterministic table.
import { describe, it } from "vitest";
import {
  esH,
  esW1,
  esW2,
  pwr2p2nTest,
  pwr2pTest,
  pwrAnovaTest,
  pwrChisqTest,
  pwrF2Test,
  pwrNormTest,
  pwrPTest,
  pwrRTest,
  pwrT2nTest,
  pwrTTest,
} from "../src/entries/tests.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134d-pwr";
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
type Common = { sigLevel: number; power: number; warnings: string[] };
const common = (r: Common): Fields => ({ sig: r.sigLevel, power: r.power, warnings: r.warnings });

const tt = (r: ReturnType<typeof pwrTTest>): Fields => ({ n: r.n, d: r.d, ...common(r) });
add("t.d0_power", () => tt(pwrTTest({ n: 10, d: 0 })));
add("t.d0_n", () => tt(pwrTTest({ d: 0, power: 0.8 })));
add("t.d0_sig", () => tt(pwrTTest({ n: 10, d: 0, sigLevel: null, power: 0.8 })));
add("t.n2", () => tt(pwrTTest({ n: 2, d: 1 })));
add("t.n2_one", () => tt(pwrTTest({ n: 2, d: 1, type: "one.sample" })));
add("t.n1_one", () => tt(pwrTTest({ n: 1, d: 1, type: "one.sample" })));
add("t.power_eq_sig_n", () => tt(pwrTTest({ d: 0.5, power: 0.05 })));
add("t.power_below_sig_n", () => tt(pwrTTest({ d: 0.5, power: 0.03 })));
add("t.power_eq_sig_d", () => tt(pwrTTest({ n: 20, d: null, power: 0.05 })));
add("t.d_huge", () => tt(pwrTTest({ n: 5, d: 50 })));
add("t.d_huge_n", () => tt(pwrTTest({ d: 50, power: 0.8 })));
add("t.greater_neg_d", () => tt(pwrTTest({ n: 10, d: -0.5, alternative: "greater" })));
add("t.less_d0", () => tt(pwrTTest({ n: 10, d: 0, alternative: "less" })));
add("t.power1_n", () => tt(pwrTTest({ d: 0.5, power: 1 })));
add("t.n1_two", () => tt(pwrTTest({ n: 1, d: 1 })));
add("t.n1_paired", () => tt(pwrTTest({ n: 1, d: 1, type: "paired" })));

const t2 = (r: ReturnType<typeof pwrT2nTest>): Fields => ({ n1: r.n1, n2: r.n2, d: r.d, ...common(r) });
add("t2n.d0", () => t2(pwrT2nTest({ n1: 10, n2: 15, d: 0 })));
add("t2n.d0_n2", () => t2(pwrT2nTest({ n1: 10, d: 0, power: 0.8 })));
add("t2n.n2_2", () => t2(pwrT2nTest({ n1: 2, n2: 2, d: 1 })));
add("t2n.n1_1", () => t2(pwrT2nTest({ n1: 1, n2: 2, d: 1 })));
add("t2n.power_eq_sig_n2", () => t2(pwrT2nTest({ n1: 10, d: 0.5, power: 0.05 })));
add("t2n.n2_unreachable", () => t2(pwrT2nTest({ n1: 3, d: 0.2, power: 0.99 })));

const hp = (r: ReturnType<typeof pwr2pTest>): Fields => ({ h: r.h, n: r.n, ...common(r) });
add("p2.h0", () => hp(pwr2pTest({ h: 0, n: 30 })));
add("p2.h0_n", () => hp(pwr2pTest({ h: 0, power: 0.8 })));
add("p2.h_pi", () => hp(pwr2pTest({ h: Math.PI, n: 5 })));
add("p2.h_pi_n", () => hp(pwr2pTest({ h: Math.PI, power: 0.8 })));
add("p2.n1", () => hp(pwr2pTest({ h: 0.5, n: 1 })));
add("p2.power_eq_sig", () => hp(pwr2pTest({ h: 0.3, power: 0.05 })));
add("p2.d_solve_power_eq_sig", () => hp(pwr2pTest({ n: 30, h: null, power: 0.05 })));
add("p1.h0", () => hp(pwrPTest({ h: 0, n: 30 })));
add("p1.h0_n", () => hp(pwrPTest({ h: 0, power: 0.8 })));
add("p1.h_pi", () => hp(pwrPTest({ h: Math.PI, n: 2 })));
add("p1.n1", () => hp(pwrPTest({ h: 0.5, n: 1 })));
add("p1.greater_neg", () => hp(pwrPTest({ h: -0.5, n: 30, alternative: "greater" })));

const dn = (r: ReturnType<typeof pwrNormTest>): Fields => ({ d: r.d, n: r.n, ...common(r) });
add("norm.d0", () => dn(pwrNormTest({ d: 0, n: 20 })));
add("norm.d0_n", () => dn(pwrNormTest({ d: 0, power: 0.8 })));
add("norm.n1", () => dn(pwrNormTest({ d: 0.5, n: 1 })));
add("norm.power_eq_sig_n", () => dn(pwrNormTest({ d: 0.5, power: 0.05 })));
add("norm.d0_sig", () => dn(pwrNormTest({ d: 0, n: 20, sigLevel: null, power: 0.8 })));

const h2 = (r: ReturnType<typeof pwr2p2nTest>): Fields => ({ h: r.h, n1: r.n1, n2: r.n2, ...common(r) });
add("p2n.h0", () => h2(pwr2p2nTest({ h: 0, n1: 20, n2: 30 })));
add("p2n.h0_n2", () => h2(pwr2p2nTest({ h: 0, n1: 20, power: 0.8 })));
add("p2n.n1_1", () => h2(pwr2p2nTest({ h: 0.5, n1: 1, n2: 1 })));
add("p2n.n2_unreachable", () => h2(pwr2p2nTest({ h: 0.2, n1: 5, power: 0.99 })));

const rr = (r: ReturnType<typeof pwrRTest>): Fields => ({ n: r.n, r: r.r, ...common(r) });
add("r.r0", () => rr(pwrRTest({ n: 20, r: 0 })));
add("r.r0_n", () => rr(pwrRTest({ r: 0, power: 0.8 })));
add("r.r1", () => rr(pwrRTest({ n: 20, r: 1 })));
add("r.r1_n", () => rr(pwrRTest({ r: 1, power: 0.8 })));
add("r.r_minus1", () => rr(pwrRTest({ n: 20, r: -1 })));
add("r.n4", () => rr(pwrRTest({ n: 4, r: 0.5 })));
add("r.n3", () => rr(pwrRTest({ n: 3, r: 0.5 })));
add("r.power_eq_sig_n", () => rr(pwrRTest({ r: 0.3, power: 0.05 })));
add("r.less_r0", () => rr(pwrRTest({ n: 20, r: 0, alternative: "less" })));

const cs = (r: ReturnType<typeof pwrChisqTest>): Fields => ({ w: r.w, N: r.N, df: r.df, ...common(r) });
add("chisq.w0", () => cs(pwrChisqTest({ w: 0, N: 50, df: 2 })));
add("chisq.w0_N", () => cs(pwrChisqTest({ w: 0, df: 2, power: 0.8 })));
add("chisq.N1", () => cs(pwrChisqTest({ w: 0.3, N: 1, df: 1 })));
add("chisq.power_eq_sig_N", () => cs(pwrChisqTest({ w: 0.3, df: 1, power: 0.05 })));
add("chisq.w_huge", () => cs(pwrChisqTest({ w: 10, N: 5, df: 3 })));

const an = (r: ReturnType<typeof pwrAnovaTest>): Fields => ({ k: r.k, n: r.n, f: r.f, ...common(r) });
add("anova.f0", () => an(pwrAnovaTest({ k: 3, n: 10, f: 0 })));
add("anova.f0_n", () => an(pwrAnovaTest({ k: 3, f: 0, power: 0.8 })));
add("anova.n2", () => an(pwrAnovaTest({ k: 3, n: 2, f: 0.5 })));
add("anova.k2", () => an(pwrAnovaTest({ k: 2, n: 10, f: 0.5 })));
add("anova.k2_n", () => an(pwrAnovaTest({ k: 2, f: 0.5, power: 0.8 })));
add("anova.power_eq_sig_n", () => an(pwrAnovaTest({ k: 3, f: 0.25, power: 0.05 })));
add("anova.f0_sig", () => an(pwrAnovaTest({ k: 3, n: 10, f: 0, sigLevel: null, power: 0.8 })));

const f2 = (r: ReturnType<typeof pwrF2Test>): Fields => ({ u: r.u, v: r.v, f2: r.f2, ...common(r) });
add("f2.f2_0", () => f2(pwrF2Test({ u: 2, v: 20, f2: 0 })));
add("f2.f2_0_v", () => f2(pwrF2Test({ u: 2, f2: 0, power: 0.8 })));
add("f2.v1", () => f2(pwrF2Test({ u: 2, v: 1, f2: 0.35 })));
add("f2.u1_v1", () => f2(pwrF2Test({ u: 1, v: 1, f2: 0.35 })));
add("f2.power_eq_sig_v", () => f2(pwrF2Test({ u: 2, f2: 0.15, power: 0.05 })));
add("f2.f2_0_u", () => f2(pwrF2Test({ v: 20, f2: 0, power: 0.8 })));

// the effect solved for a power equal to the level
add("eq_sig.t_d", () => tt(pwrTTest({ n: 30, d: null, power: 0.05 })));
add("eq_sig.t2n_d", () => t2(pwrT2nTest({ n1: 10, n2: 15, d: null, power: 0.05 })));
add("eq_sig.p2_h_greater", () => hp(pwr2pTest({ n: 30, h: null, power: 0.05, alternative: "greater" })), { fieldTol: { h: 1e-9 } });
add("eq_sig.p1_h", () => hp(pwrPTest({ n: 30, h: null, power: 0.05 })));
add("eq_sig.norm_d", () => dn(pwrNormTest({ n: 30, d: null, power: 0.05 })));
add("eq_sig.p2n_h", () => h2(pwr2p2nTest({ n1: 20, n2: 30, h: null, power: 0.05 })));
add("eq_sig.r_r", () => rr(pwrRTest({ n: 20, r: null, power: 0.05 })));
add("eq_sig.chisq_w", () => cs(pwrChisqTest({ N: 50, df: 2, w: null, power: 0.05 })));
add("eq_sig.anova_f", () => an(pwrAnovaTest({ k: 3, n: 10, f: null, power: 0.05 })));
add("eq_sig.f2_f2", () => f2(pwrF2Test({ u: 2, v: 20, f2: null, power: 0.05 })));

const one = (v: number): Fields => [v] as unknown as Fields;
const NOW = { warnings: false } as const;
add("es.h_equal", () => one(esH(0.3, 0.3)), NOW);
add("es.h_0_1", () => one(esH(0, 1)), NOW);
add("es.h_1_0", () => one(esH(1, 0)), NOW);
add("es.w1_equal", () => one(esW1([0.2, 0.3, 0.5], [0.2, 0.3, 0.5])), NOW);
add("es.w1_zero_p0", () => one(esW1([0, 0.5, 0.5], [0.2, 0.3, 0.5])), NOW);
add("es.w1_zero_both", () => one(esW1([0, 0.5, 0.5], [0, 0.3, 0.7])), NOW);
add("es.w2_indep", () => one(esW2([[0.12, 0.28], [0.18, 0.42]])), { warnings: false, tol: 1e-12 });
add("es.w2_diag", () => one(esW2([[0.5, 0], [0, 0.5]])), NOW);
add("es.w2_zero_row", () => one(esW2([[0, 0], [0.3, 0.7]])), NOW);
add("es.w2_one_cell", () => one(esW2([[1, 0], [0, 0]])), NOW);

const N1 = "n = 1: no degrees of freedom, the power is not defined; pwr gives NaN with 'NaNs produced', rStats.js throws (design rule 1, D0403; that entry's 'as pwr' to be corrected: pwr.t.test does not stop)";
const W0 = "a cell with both probabilities 0 (an empty row or column of ES.w2) adds 0; R's 0 / 0 is NaN (D0333)";
const known: Record<string, string> = {
  "t.n1_one": N1,
  "t.n1_two": N1,
  "t.n1_paired": N1,
  "es.w1_zero_both": W0,
  "es.w2_zero_row": W0,
  "es.w2_one_cell": W0,
};

describe("pwr's power calculations on degenerate inputs against R (degenerate134d-pwr)", () => {
  it("agrees with R or differs only where listed", () => {
    checkDegenerate(EXP, cases, known);
  });
});
