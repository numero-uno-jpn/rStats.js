// Edge-case values for the /format check (1.44.2, A2): about 100 results of the main families with NaN, empty or
// degenerate parts, warnings, one-sided alternatives, long names, many levels, Infinity. Each entry is built in a
// try (an input that a function rejects is left out and listed). Written for rStats.js.
import * as IO from "../../src/entries/io.js";
import * as E1 from "../../src/entries/descriptive.js";
import * as E2 from "../../src/entries/regression.js";
import * as E3 from "../../src/entries/tests.js";
import * as E4 from "../../src/entries/mixed.js";
import * as E5 from "../../src/entries/emmeans.js";
import * as E6 from "../../src/entries/multivariate.js";
import * as E7 from "../../src/entries/timeseries.js";
import * as R from "../../src/index.js";

const r = { ...E1, ...E2, ...E3, ...E4, ...E5, ...E6, ...E7, ...R } as unknown as Record<string, (...a: unknown[]) => unknown>;
const io = IO as unknown as Record<string, (...a: unknown[]) => unknown>;
const seq = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
const longName = "a_rather_long_variable_name_for_the_outcome";
const levels12 = seq(36, (i) => `group_${String.fromCharCode(65 + (i % 12))}`);
const y36 = seq(36, (i) => ((i * 7919) % 31) / 3 + (i % 12));

export const edgeCases: [string, () => unknown][] = [
  // htest
  ["tTest one-sided less", () => r.tTest!([1.2, 2.3, 1.9, 2.8, 3.1], { alternative: "less", mu: 3 })],
  ["tTest one-sided greater paired", () => r.tTest!([5, 6, 7, 8, 9], [4.5, 6.2, 6.1, 7.4, 8.2], { paired: true, alternative: "greater" })],
  ["tTest equal values (sd 0, error or NaN)", () => r.tTest!([2, 2, 2, 2], [1, 1, 1, 1.0000001])],
  ["tTest tiny p", () => r.tTest!(seq(40, (i) => 10 + (i % 5) / 10), seq(40, (i) => i % 5 / 10))],
  ["tTest conf level 0.99 var.equal", () => r.tTest!([1, 2, 3, 4, 5], [2, 4, 6, 8, 10], { varEqual: true, confLevel: 0.99 })],
  ["wilcoxTest ties warning", () => r.wilcoxTest!([1, 2, 2, 3, 3, 3], [2, 3, 4, 4, 5], { confInt: true })],
  ["wilcoxTest one sample conf int", () => r.wilcoxTest!([1.1, -0.4, 2.3, 0.8, 1.9, 2.2], { confInt: true, alternative: "greater" })],
  ["chisqTest small expected (warning)", () => r.chisqTest!([[1, 2], [3, 0]])],
  ["chisqTest goodness of fit", () => r.chisqTest!([10, 20, 30], { p: [0.2, 0.3, 0.5] })],
  ["chisqTest 4x5", () => r.chisqTest!([[12, 5, 7, 9, 3], [4, 8, 6, 5, 10], [7, 7, 7, 7, 7], [1, 15, 3, 2, 9]])],
  ["fisherTest 2x2 zero cell", () => r.fisherTest!([[0, 5], [6, 2]])],
  ["fisherTest less", () => r.fisherTest!([[3, 1], [1, 3]], { alternative: "less" })],
  ["binomTest extreme", () => r.binomTest!(0, 20)],
  ["binomTest greater", () => r.binomTest!(19, 20, { p: 0.5, alternative: "greater" })],
  ["propTest two groups", () => r.propTest!([15, 25], [50, 50])],
  ["propTest one group no correction", () => r.propTest!(7, 30, { correct: false })],
  ["corTest spearman ties", () => r.corTest!([1, 2, 2, 3, 4, 5], [2, 1, 4, 3, 6, 5], { method: "spearman" })],
  ["corTest kendall less", () => r.corTest!([1, 2, 3, 4, 5, 6, 7], [7, 5, 6, 3, 4, 1, 2], { method: "kendall", alternative: "less" })],
  ["corTest perfect", () => r.corTest!([1, 2, 3, 4], [2, 4, 6, 8])],
  ["shapiroTest", () => r.shapiroTest!([2.1, 3.4, 1.9, 5.6, 2.2, 2.8, 9.9, 3.1])],
  ["kruskalTest", () => r.kruskalTest!([1, 2, 3, 4, 5, 6, 7, 8, 9], ["a", "a", "a", "b", "b", "b", "c", "c", "c"])],
  ["pairwiseTTest holm", () => r.pairwiseTTest!(y36.slice(0, 24), levels12.slice(0, 24).map((g) => g.slice(-1) < "E" ? "low" : g.slice(-1) < "I" ? "mid" : "high"))],
  ["fTest", () => r.varTest!([1, 2, 3, 4, 10], [2, 3, 3, 4, 4], { alternative: "greater" })],
  ["mcnemarTest", () => r.mcnemarTest!([[10, 5], [1, 12]])],
  ["ksTest", () => r.ksTest!([0.1, 0.4, 0.35, 0.8, 0.95], "pnorm")],
  ["bartlettTest", () => r.bartlettTest!([[1, 2, 3, 2], [8, 9, 1, 15]])],
  ["oneway", () => r.onewayTest!("y ~ g", { y: [1, 2, 3, 2, 8, 9, 1, 15, 4, 4, 5, 6], g: ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"] })],
  // linear models
  ["lm aliased coefficient", () => r.lm!("y ~ x1 + x2", { y: [1, 3, 2, 5, 4, 6], x1: [1, 2, 3, 4, 5, 6], x2: [2, 4, 6, 8, 10, 12] })],
  ["lm summary aliased", () => r.lm!("y ~ x1 + x2", { y: [1, 3, 2, 5, 4, 6], x1: [1, 2, 3, 4, 5, 6], x2: [2, 4, 6, 8, 10, 12] })],
  ["lm perfect fit summary (warning)", () => r.lm!("y ~ x", { y: [2, 4, 6, 8], x: [1, 2, 3, 4] })],
  ["lm long name and 12 levels", () => r.lm!(`${longName} ~ g`, { [longName]: y36, g: levels12 })],
  ["lm anova 12 levels", () => r.anova!(r.lm!(`${longName} ~ g`, { [longName]: y36, g: levels12 }))],
  ["lm no intercept", () => r.lm!("y ~ 0 + x", { y: [1.1, 1.9, 3.2, 3.9], x: [1, 2, 3, 4] })],
  ["lm with NA rows", () => r.lm!("y ~ x", { y: [1, null, 3, 4, 5.5], x: [1, 2, null, 4, 5] })],
  ["lm interaction", () => r.lm!("y ~ a * b", { y: [1, 2, 3, 4, 2, 3, 5, 6], a: ["p", "p", "q", "q", "p", "p", "q", "q"], b: ["u", "v", "u", "v", "u", "v", "u", "v"] })],
  ["anova two models", () => r.anova!(r.lm!("y ~ x", { y: [1, 3, 2, 5, 4, 7], x: [1, 2, 3, 4, 5, 6], z: [0, 1, 0, 1, 1, 0] }), r.lm!("y ~ x + z", { y: [1, 3, 2, 5, 4, 7], x: [1, 2, 3, 4, 5, 6], z: [0, 1, 0, 1, 1, 0] }))],
  // glm
  ["glm separation (warning)", () => r.glmSummary!(r.glm!("y ~ x", { y: [0, 0, 0, 1, 1, 1], x: [1, 2, 3, 4, 5, 6] }, { family: "binomial" }))],
  ["glm poisson", () => r.glmSummary!(r.glm!("y ~ x", { y: [0, 1, 1, 3, 5, 8], x: [1, 2, 3, 4, 5, 6] }, { family: "poisson" }))],
  ["glm gamma", () => r.glmSummary!(r.glm!("y ~ x", { y: [1.2, 2.3, 2.9, 4.8, 5.1, 7.7], x: [1, 2, 3, 4, 5, 6] }, { family: "Gamma" }))],
  ["glm anova", () => r.glmAnova!(r.glm!("y ~ x + z", { y: [0, 1, 1, 3, 5, 8, 2, 4], x: [1, 2, 3, 4, 5, 6, 7, 8], z: [1, 0, 1, 0, 1, 0, 1, 0] }, { family: "poisson" }))],
  ["glm quasibinomial", () => r.glmSummary!(r.glm!("y ~ x", { y: [0.1, 0.3, 0.2, 0.6, 0.7, 0.9], x: [1, 2, 3, 4, 5, 6] }, { family: "quasibinomial" }))],
  // survival
  ["survfit all censored", () => r.survfit!([1, 2, 3, 4], [0, 0, 0, 0])],
  ["survfit one event", () => r.survfit!([1, 2, 3, 4, 5], [0, 1, 0, 0, 0])],
  ["survfit two groups", () => r.survfit!("Surv(time, status) ~ g", { time: [1, 3, 4, 6, 8, 2, 5, 9, 10, 12], status: [1, 1, 0, 1, 0, 1, 0, 1, 1, 0], g: ["ctl", "ctl", "ctl", "ctl", "ctl", "trt", "trt", "trt", "trt", "trt"] })],
  ["survdiff", () => r.survdiff!([1, 3, 4, 6, 8, 2, 5, 9, 10, 12], [1, 1, 0, 1, 0, 1, 0, 1, 1, 0], ["ctl", "ctl", "ctl", "ctl", "ctl", "trt", "trt", "trt", "trt", "trt"])],
  ["coxph", () => r.coxph!("Surv(time, status) ~ x + g", { time: [1, 3, 4, 6, 8, 2, 5, 9, 10, 12], status: [1, 1, 0, 1, 0, 1, 0, 1, 1, 0], x: [2, 5, 3, 1, 4, 6, 2, 8, 1, 3], g: ["ctl", "ctl", "ctl", "ctl", "ctl", "trt", "trt", "trt", "trt", "trt"] })],
  ["coxph no events in a group (warning)", () => r.coxph!("Surv(time, status) ~ g", { time: [1, 3, 4, 6, 8, 2, 5, 9], status: [1, 1, 1, 1, 0, 0, 0, 0], g: ["a", "a", "a", "a", "b", "b", "b", "b"] })],
  // emmeans
  ["emmeans 12 levels", () => r.emmeans!(r.lm!("y ~ g", { y: y36, g: levels12 }), "~ g")],
  ["emmeans pairwise", () => r.emmeans!(r.lm!("y ~ g", { y: [1, 2, 3, 4, 5, 6, 7, 8, 9], g: ["lo", "lo", "lo", "mid", "mid", "mid", "hi", "hi", "hi"] }), "pairwise ~ g")],
  ["emmeans a factor named df", () => r.emmeans!(r.lm!("y ~ df", { y: [1, 2, 3, 4, 5, 6], df: ["u", "u", "v", "v", "w", "w"] }), "~ df")],
  // meta
  ["metagen k = 2", () => r.metagen!([0.2, 0.5], [0.1, 0.2])],
  ["metagen no heterogeneity", () => r.metagen!([0.3, 0.3, 0.3, 0.3], [0.1, 0.1, 0.1, 0.1])],
  ["metagen large heterogeneity", () => r.metagen!([-1, 0.5, 2, 3.5, -2], [0.2, 0.1, 0.3, 0.2, 0.25])],
  ["metabin zero cells", () => r.metabin!([0, 2, 1], [20, 25, 30], [3, 5, 0], [20, 25, 30])],
  ["rma REML", () => r.rma!([0.1, 0.3, 0.35, 0.65, 0.45], [0.04, 0.03, 0.05, 0.02, 0.03])],
  // multivariate
  ["prcomp one column", () => r.prcomp!([[1], [2], [4], [3]])],
  ["prcomp scale", () => r.prcomp!([[1, 2, 3], [2, 1, 5], [4, 4, 1], [3, 7, 2], [5, 5, 5]], { scale: true })],
  ["kmeans 3", () => r.kmeans!([[1, 1], [1.2, 0.8], [5, 5], [5.2, 4.9], [9, 1], [8.8, 1.3]], 3)],
  ["hclust", () => r.hclust!(r.dist!([[1, 1], [1.2, 0.8], [5, 5], [5.2, 4.9], [9, 1]]))],
  ["factanal one factor", () => r.factanal!([[1, 2, 3, 2], [2, 3, 3, 4], [3, 3, 5, 5], [4, 5, 6, 5], [5, 6, 6, 7], [6, 6, 8, 8], [2, 1, 2, 3], [7, 8, 7, 9]], 1)],
  // time series
  ["arima short series", () => r.arima!([1.2, 0.8, 1.5, 1.1, 0.9, 1.4, 1.3, 1.0, 1.6, 1.2], { order: [1, 0, 0] })],
  ["arima with drift", () => r.arima!(seq(24, (i) => i + Math.sin(i)), { order: [0, 1, 1], includeMean: true })],
  ["acf", () => r.acf!([1, 3, 2, 5, 4, 6, 5, 8, 7, 9])],
  ["boxTest", () => r.boxTest!([1, 3, 2, 5, 4, 6, 5, 8, 7, 9], { lag: 3, type: "Ljung-Box" })],
  ["holtWinters no seasonal", () => r.holtWinters!([3, 4, 5, 4, 6, 7, 6, 8], { gamma: false })],
  // descriptive
  ["boxplotStats with NaN", () => r.boxplotStats!([1, 2, NaN, 4, 100])],
  ["quantile types", () => r.quantile!([1, 2, 3, 4, 5, 6, 7], [0.1, 0.5, 0.9], { type: 6 })],
  ["table many levels", () => r.table!(levels12)],
  ["tapply", () => r.tapply!(y36, levels12, (v: number[]) => v.length)],
  // io
  ["readCsv Japanese names", () => io.readCsv!("名前,年齢,得点\n田中,30,85.5\n鈴木,NA,90\n")],
  ["readCsv empty", () => io.readCsv!("a,b\n")],
  ["readCsv all NA column", () => io.readCsv!("x,y\n1,NA\n2,NA\n")],
  ["readCsv long names", () => io.readCsv!(`${longName},${longName}_2\n1,2\n3,4\n`)],
  ["readCsv warning (ragged)", () => io.readCsv!("a,b\n1,2,3\n4\n")],
  // mixed
  ["lmer", () => r.lmer!("y ~ x + (1 | g)", { y: [1, 2, 3, 4, 2, 3, 5, 6, 3, 5, 6, 8], x: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4], g: ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"] })],
  ["lmer singular (warning)", () => r.lmer!("y ~ x + (1 | g)", { y: [1, 2.1, 3, 4, 1.1, 2, 3, 4.1, 1, 2, 3.1, 4], x: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4], g: ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"] })],
  // power
  ["powerTTest solve n", () => r.powerTTest!({ delta: 0.5, sd: 1, power: 0.8 })],
  ["powerTTest one sided", () => r.powerTTest!({ n: 20, delta: 1, sd: 1, alternative: "one.sided" })],
  ["powerPropTest", () => r.powerPropTest!({ p1: 0.5, p2: 0.75, power: 0.9 })],
  // roc
  ["roc", () => r.roc!([0, 0, 1, 1, 0, 1, 1, 0], [0.1, 0.4, 0.35, 0.8, 0.2, 0.9, 0.7, 0.6])],
  ["roc perfect", () => r.roc!([0, 0, 1, 1], [0.1, 0.2, 0.8, 0.9])],
  // nonparametric/other
  ["tukeyHSD", () => r.TukeyHSD!([1, 2, 3, 2, 8, 9, 7, 8, 4, 4, 5, 6], ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"])],
  ["friedmanTest", () => r.friedmanTest!([[1, 2, 3], [2, 3, 1], [1, 3, 2], [1, 2, 3]])],
  ["infinite input t", () => r.tTest!([1, 2, Infinity, 4])],
  ["empty-ish two values", () => r.tTest!([1, 2])],
];

export function edgeValues(): { name: string; value?: unknown; error?: string }[] {
  return edgeCases.map(([name, f]) => {
    try {
      return { name, value: f() };
    } catch (e) {
      return { name, error: String(e).slice(0, 200) };
    }
  });
}
