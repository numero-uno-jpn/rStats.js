// Valid calls for the functions with string options that the fixtures of rstats-ui have no usable call of
// (also read by experiments/fix1492/G/strings.mjs)
export default (m: any): Record<string, unknown[][]> => {
  const x = [5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.3, 5.9, 6.2, 4.8, 5.5, 5.7], y = [4.1, 4.4, 4.6, 5.2, 4.3, 4.9, 4.7, 5.0, 4.2, 4.5, 5.1, 4.8];
  const g = ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"], t = x.map((_, i) => i + 1), st = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1], bin = [0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1], cnt = [1, 2, 0, 3, 4, 2, 5, 6, 3, 7, 8, 9];
  const data = { x, y, g, cnt, bin, id: [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4] };
  const ts = Array.from({ length: 48 }, (_, i) => 20 + 0.3 * i + 3 * Math.sin((i * Math.PI) / 6) + ((i * 7) % 5) / 3);
  const groups = Array.from({ length: 6 }, (_, i) => x.slice(0, 5).map((v, j) => v + ((i * 3 + j * 2) % 7) / 10));
  const counts = [3, 5, 2, 4, 6, 3], sizes = [50, 50, 50, 50, 50, 50];
  const yi = [0.1, 0.3, 0.35, 0.65, 0.45, 0.2], vi = [0.04, 0.05, 0.02, 0.06, 0.03, 0.05];
  const table = () => m.table(["a", "a", "b", "b", "b", "c", "c", "a"], ["x", "y", "x", "y", "y", "x", "y", "x"]);
  const cox = () => m.lm("y ~ x", data);
  const weights = m.weightit(bin, { x }, { estimand: "ATE" });
  const calls = {
    qcc: [[groups], [counts, { type: "p", sizes }]], cusum: [[groups]], mqcc: [[[groups, groups.map((r) => r.map((v, j) => v + (j % 3) / 5))]]], qccOverdispersionTest: [[counts, { size: 50 }]],
    qsmirnov: [[0.5, [5, 6]]], jointTests: [[() => m.refGrid(m.lm("y ~ g + x", data))]], report: [[() => m.tTest(x, y)], [() => m.metagen(yi, vi)]],
    bootMerLmer: [[() => m.lmer("y ~ x + (1 | g)", data), (f: any) => f.coefficients?.map?.((c: any) => c.estimate) ?? [1], { nsim: 2, seed: 1 }]],
    caCoord: [[() => m.ca([[5, 3, 2], [2, 6, 4], [3, 3, 7]])]], mjca: [[{ p: ["a", "a", "b", "b", "a", "b"], q: ["x", "y", "x", "y", "x", "y"], r: ["u", "v", "v", "u", "v", "v"] }], [[{ p: "a", q: "x" }, { p: "a", q: "y" }, { p: "b", q: "x" }, { p: "b", q: "y" }, { p: "a", q: "x" }, { p: "b", q: "y" }]]],
    uniroot: [[(v: any) => v * v - 2, 0, 2]], ode: [[[1], [0, 0.5, 1], (tt: any, s: any) => [-s[0]], []]], grad: [[(p: any) => p[0] ** 2, [1]]], hessian: [[(p: any) => p[0] ** 2, [1]]], jacobian: [[(p: any) => [p[0] ** 2], [1]]],
    optim: [[[1, 1], (p: any) => (p[0] - 2) ** 2 + (p[1] - 1) ** 2]], constrOptim: [[[1, 1], (p: any) => (p[0] - 2) ** 2 + (p[1] - 1) ** 2, [[1, 0], [0, 1]], [0, 0]]],
    rqSummary: [[() => m.rq("y ~ x", data)]], rqPredictInterval: [[() => m.rq("y ~ x", data), [[1, 5]]], [() => m.rq("y ~ x", data), { x: [5, 6] }]],
    geeglm: [["y ~ x", data, { id: "id" }], ["y ~ x", data, { id: "id", family: { family: "gaussian" } }]], geeVcov: [[() => m.geeglm("y ~ x", data, { id: "id" })]], geePredict: [[() => m.geeglm("y ~ x", data, { id: "id" })]],
    geeAnova: [[() => m.geeglm("y ~ x", data, { id: "id" })]], glmnet: [[x.map((v, i) => [v, y[i]]), cnt], [x.map((v, i) => [v, y[i]]), ["u", "v", "w", "u", "v", "w", "u", "v", "w", "u", "v", "w"], { family: "multinomial" }]],
    loglmResiduals: [[() => m.loglm([[3, 5], [6, 2]], [[1], [2]])]], mle: [[(p: any) => x.reduce((s, v) => s + (v - p.mu) ** 2, 0), { start: { mu: 5 } }]], mleConfint: [[() => m.mle((p: any) => x.reduce((s, v) => s + (v - p.mu) ** 2, 0), { start: { mu: 5 } })]],
    wilcoxTest: [[x], [x, y]], corTest: [[x, y]], binomTest: [[[3, 7]], [3, 10]], propTest: [[[[3, 7], [5, 5]]], [3, 10]], varTest: [[x, y]], bartlettTest: [[x, g], [[x, y]]], ansariTest: [[x, y]],
    Anova: [[cox]], roc: [["bin ~ x", data], [{ controls: x, cases: y }], [bin, x]], rocTest: [[() => m.roc(bin, x), () => m.roc(bin, y)], [bin, x, y]], timeROC: [[t, st, x, { times: [5] }]], seSpPPVNPV: [[5, t, st, x, { times: [5] }]],
    escalc: [["OR", { ai: [3, 5], bi: [10, 12], ci: [4, 2], di: [9, 11] }]], rma: [[{ yi, vi }], [yi, vi]], confintRma: [[() => m.rma(yi, vi)]], regtest: [[() => m.rma(yi, vi)], [yi, vi]],
    metapropGlmm: [[[3, 5, 8, 4], [20, 25, 30, 22]]], metaSubgroup: [[() => m.metagen(yi, vi.map(Math.sqrt)), ["a", "a", "a", "b", "b", "b"], (rows: number[]) => m.metagen(rows.map((i) => yi[i]), rows.map((i) => Math.sqrt(vi[i]!)))]],
    netrank: [[() => m.netmeta([0.1, 0.3, 0.2, 0.5], [0.2, 0.2, 0.25, 0.3], ["A", "B", "A", "A"], ["B", "C", "C", "B"], ["s1", "s2", "s3", "s4"])]], netleague: [[() => m.netmeta([0.1, 0.3, 0.2, 0.5], [0.2, 0.2, 0.25, 0.3], ["A", "B", "A", "A"], ["B", "C", "C", "B"], ["s1", "s2", "s3", "s4"])]],
    pairwise: [[{ treat: [["A", "B"], ["B", "C"]], event: [[3, 5], [4, 6]], n: [[20, 20], [25, 25]] }], [{ treat: ["A", "B", "B", "C"], event: [3, 5, 4, 6], n: [20, 20, 25, 25], studlab: [1, 1, 2, 2] }]],
    acf: [[x]], ccf: [[x, y]], boxCoxLambda: [[ts, { frequency: 12 }]], forecastArima: [[ts, { order: [1, 0, 0] }]], ndiffs: [[ts]], mstl: [[ts, { frequency: 12 }]], nsdiffs: [[ts, { frequency: 12 }]],
    ets: [[ts]], tsFilter: [[ts, [0.5, 0.5]]], boxTest: [[x]], ses: [[ts]], holt: [[ts]], bizdays: [[{ finCenter: "London" }]], dmTest: [[x.map((v) => v - 5), y.map((v) => v - 5)]], kpssTest: [[ts]], runsTest: [[bin.map(String)], [bin]],
    lmerAnova: [[() => m.lmer("y ~ x + (1 | g)", data)]], powerRocTest: [[{ auc: 0.8, ncontrols: 30, ncases: 25 }], [() => m.roc(bin, x)], [() => m.roc(bin, x), () => m.roc(bin, y)]], predictSpline: [[() => m.interpSpline([1, 2, 4, 5, 7], [1, 3, 2, 5, 4]), [3]]],
    qmvnorm: [[0.5, { corr: [[1, 0.3], [0.3, 1]] }]], confintLmer: [[() => m.lmer("y ~ x + (1 | g)", data), { method: "boot", nsim: 3, seed: 1 }]],
    confintGlmer: [[() => m.glmer("bin ~ x + (1 | g)", data, { family: "binomial" }), { method: "boot", nsim: 3, seed: 1 }]], bootMerGlmer: [[() => m.glmer("bin ~ x + (1 | g)", data, { family: "binomial" }), (_: any) => [1], { nsim: 2, seed: 1 }]],
    lmWeightit: [[bin, x, { weightit: weights }]], glmWeightit: [[bin, x, { weightit: weights }]], coxphWeightit: [[t, st, bin, { weightit: weights }]],
    survfit: [[() => m.coxph("Surv(t, st) ~ x", { t, st, x })]],
    readCsv: [["a,b\n1,x\n2,y\n"]], readCsv2: [["a;b\n1,5;x\n2;y\n"]], readDelim: [["a\tb\n1\tx\n2\ty\n"]], readDelim2: [["a\tb\n1,5\tx\n2\ty\n"]],
    frdAllPairsConoverTest: [[[[1, 2, 3], [2, 3, 1], [1, 3, 2], [1, 2, 3], [2, 1, 3]]]],
  };
  return calls;
};
