// Hypothesis tests on degenerate data against R (1.34.0, X3; experiments/degenerate134-htest.R,
// experiments/check134-X3-log.md): constant samples, all values tied, all differences 0, one or two observations, a
// table with a zero row or margin, 0 or n successes, a group of one or without spread.
import { describe, it } from "vitest";
import {
  ansariTest,
  bartlettTest,
  binomTest,
  chisqTest,
  cochranQTest,
  corTest,
  fisherTest,
  flignerTest,
  friedmanTest,
  jonckheereTest,
  kruskalTest,
  ksTest,
  mantelhaenTest,
  mcnemarTest,
  moodTest,
  onewayTest,
  pairwiseTTest,
  poissonTest,
  propTest,
  quadeTest,
  shapiroTest,
  tTest,
  varTest,
  wilcoxTest,
} from "../src/entries/tests.js";
import { pnorm } from "../src/entries/distributions.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134-htest";
const X = [1.2, 2.5, 3.1, 4.4, 5.0];
const CST = [3, 3, 3, 3, 3];
const rep = (v: number, n: number): number[] => new Array<number>(n).fill(v);
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
interface H { statistic: number; parameter?: number | number[]; pValue: number; estimate?: number | number[]; confInt?: [number, number]; warnings: string[] }
/** The fields R's ht() records (those R gives) */
const ht = (t: H): Fields => ({
  statistic: t.statistic, parameter: t.parameter, p: t.pValue, estimate: t.estimate, conf: t.confInt, warnings: t.warnings,
});

add("t.one_const", () => ht(tTest(CST)));
add("t.two_const_equal", () => ht(tTest(CST, rep(3, 4))));
add("t.welch_one_const", () => ht(tTest(CST, [1, 2, 3, 4])));
add("t.pooled_const", () => ht(tTest(rep(3, 4), rep(5, 4), { varEqual: true })));
add("t.paired_identical", () => ht(tTest(X, X, { paired: true })));
add("t.paired_shift", () => ht(tTest(X, X.map((v) => v + 1), { paired: true })));
add("t.one_obs", () => ht(tTest([5])));
add("t.two_one_each", () => ht(tTest([1], [2])));
add("wilcox.paired_zero", () => ht(wilcoxTest(X, X, { paired: true })));
add("wilcox.one_at_mu", () => ht(wilcoxTest(CST, { mu: 3 })));
add("wilcox.two_tied", () => ht(wilcoxTest(rep(3, 4), CST)));
add("wilcox.two_tied_ci", () => ht(wilcoxTest(rep(3, 4), CST, { confInt: true })));
add("wilcox.one_obs", () => ht(wilcoxTest([5])));
add("wilcox.one_obs_ci", () => ht(wilcoxTest([5], { confInt: true })));
// R's matrix(c(a, b, c, d), 2) is the table of rows (a, c) and (b, d)
add("chisq.zero_row", () => ht(chisqTest([[5, 3], [0, 0]])));
add("chisq.zero_col", () => ht(chisqTest([[5, 0], [3, 0]], { correct: false })));
add("chisq.one_cell", () => ht(chisqTest([[5, 0], [0, 0]])));
add("chisq.gof_zero", () => ht(chisqTest([0, 0, 0])));
add("chisq.gof_one", () => ht(chisqTest([4, 0, 0])));
add("fisher.zero_row", () => ht(fisherTest([[5, 3], [0, 0]]) as unknown as H));
// the interval's roots within R's uniroot tolerance (4e-6 and 1e-5 relative)
add("fisher.zero_cell", () => ht(fisherTest([[5, 3], [0, 4]]) as unknown as H), { tol: 2e-5 });
add("fisher.zero_diag", () => ht(fisherTest([[0, 3], [5, 0]]) as unknown as H), { tol: 2e-5 });
add("fisher.r_by_c_zero_row", () => ht(fisherTest([[5, 3, 2], [0, 0, 0]]) as unknown as H));
add("cor.const_pearson", () => ht(corTest(CST, [1, 2, 3, 4, 5])));
add("cor.const_spearman", () => ht(corTest(CST, [1, 2, 3, 4, 5], { method: "spearman" })));
add("cor.const_kendall", () => ht(corTest(CST, [1, 2, 3, 4, 5], { method: "kendall" })));
add("cor.n3_pearson", () => ht(corTest([1, 2, 3], [2, 1, 3])));
add("cor.n2_pearson", () => ht(corTest([1, 2], [2, 1])));
add("cor.perfect", () => ht(corTest([1, 2, 3, 4, 5], [2, 4, 6, 8, 10])));
add("cor.perfect_spearman", () => ht(corTest([1, 2, 3, 4, 5], [2, 4, 6, 8, 10], { method: "spearman" })));
add("k.kruskal_equal", () => ht(kruskalTest([CST, rep(3, 4)])));
add("k.kruskal_singletons", () => ht(kruskalTest([[1], [2], [3]])));
add("k.friedman_ties", () => ht(friedmanTest([rep(3, 3), rep(3, 3), rep(3, 3), rep(3, 3)])));
add("k.quade_ties", () => ht(quadeTest([rep(3, 3), rep(3, 3), rep(3, 3), rep(3, 3)]) as H));
add("k.cochran_same", () => ht(cochranQTest([[1, 1, 1], [0, 0, 0], [1, 1, 1]])));
add("k.fligner_equal", () => ht(flignerTest([CST, rep(3, 4)])));
add("k.bartlett_zero_var", () => ht(bartlettTest([CST, [1, 2, 3, 4]])));
add("k.oneway_single", () => ht(onewayTest([[1, 2, 3], [4, 5], [9]])));
add("k.oneway_zero_var", () => ht(onewayTest([[3, 3, 3], [4, 5, 6]])));
add("k.oneway_zero_var_pooled", () => ht(onewayTest([[3, 3, 3], [5, 5, 5]], { varEqual: true })));
add("misc.shapiro_equal", () => ht(shapiroTest(CST) as H));
add("misc.shapiro_n3", () => ht(shapiroTest([1, 2, 4]) as H));
add("misc.shapiro_n3_eq", () => ht(shapiroTest([1, 2, 3]) as H));
add("misc.ks_ties", () => ht(ksTest([0.1, 0.1, 0.5], (q) => pnorm(q))));
add("misc.var_one_const", () => ht(varTest(CST, X)));
add("misc.var_both_const", () => ht(varTest(CST, rep(4, 4))));
add("misc.mcnemar_zero_off", () => ht(mcnemarTest([[5, 0], [0, 7]])));
add("misc.binom_zero", () => ht(binomTest(0, 10)));
add("misc.binom_all", () => ht(binomTest(10, 10)));
add("misc.prop_zero", () => ht(propTest(0, 10)));
add("misc.prop_two_zero", () => ht(propTest([0, 0], [10, 10])));
add("misc.prop_two_all", () => ht(propTest([10, 10], [10, 10])));
add("misc.poisson_zero", () => ht(poissonTest(0, { T: 2 })));
add("misc.poisson_two_zero", () => ht(poissonTest([0, 0], { T: [1, 2] })));
add("misc.ansari_tied", () => ht(ansariTest(CST, rep(3, 4))));
add("misc.mood_tied", () => ht(moodTest(CST, rep(3, 4))));
// R's array(c(...), c(2, 2, 2)): stratum k is matrix(c[4k - 3 .. 4k], 2)
add("misc.mantelhaen_small_stratum", () => ht(mantelhaenTest([[[2, 0], [0, 3]], [[1, 0], [0, 0]]])));
add("misc.mantelhaen_zero_var", () => ht(mantelhaenTest([[[2, 3], [0, 0]], [[1, 4], [0, 0]]])));
add("misc.jt_ties", () => ht(jonckheereTest(rep(3, 6), [1, 1, 2, 2, 3, 3])));
add("misc.pairwise_t_const", () => {
  const p = pairwiseTTest([3, 3, 3, 5, 5, 5, 7, 7, 7], ["a", "a", "a", "b", "b", "b", "c", "c", "c"]);
  // R's p.value matrix (rows b, c; columns a, b) as a vector, column-major
  return { ...[p.pValue[0]![0]!, p.pValue[1]![0]!, p.pValue[0]![1] ?? NaN, p.pValue[1]![1]!], warnings: [] } as never;
}, { warnings: false });

const KNOWN: Record<string, string> = {
  "t.paired_identical": "all differences 0: R's t is 0 / 0 (NaN), rStats.js throws \"data are essentially constant\" as R does for other constant data (design rule 1)",
  "cor.perfect": "an exact line: rStats.js's r is 1 and t Inf, R's r is 1 - 2e-16 from rounding and t 8.2e7",
  "k.oneway_zero_var": "Welch's test with one constant group: R NaN, rStats.js the limit as its variance goes to 0 (D0080)",
  "k.oneway_zero_var_pooled": "groups constant within, pooled variance 0: R F = Inf and p 0, rStats.js throws (design rule 1; proposed entry, X3: aov gives Inf there, D0119)",
  "misc.ks_ties": "the asymptotic p-value: R sums Kolmogorov's series to 1e-6 (D0114)",
  "misc.var_both_const": "both samples constant: R NaN, rStats.js throws (design rule 1)",
  "misc.mcnemar_zero_off": "no discordant pairs: R NaN, rStats.js throws (design rule 1)",
  "misc.prop_two_zero": "no successes in any group: R NaN, rStats.js throws as propTrendTest (#319; design rule 1)",
  "misc.prop_two_all": "only successes: R NaN, rStats.js throws as propTrendTest (#319; design rule 1)",
  "misc.jt_ties": "all values tied: the permutation variance with ties is 0 (D0075), rStats.js's p NaN; DescTools's variance without ties gives p 1",
  "misc.pairwise_t_const": "groups constant within, pooled variance 0: R's p-values 0 (t infinite), rStats.js throws (as onewayTest; proposed entry, X3)",
  "k.quade_ties": "every block with all values tied: R's quade.test gives (k!)^(1 - b) (Conover's limit for identical distinct rankings), rStats.js NaN (1.49.2)",
};

describe("hypothesis tests on degenerate data against R (experiments/degenerate134-htest.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
