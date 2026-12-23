// X2: every option whose generated check lets prefixes through: is a prefix taken as the full value, or refused?
const N = await import(process.env.NEW);
let s = 1; const U = () => (s = (s * 48271) % 2147483647) / 2147483647;
const n = 60, x = Array.from({ length: n }, (_, i) => +(Math.sin(i / 3) + 2 * U() + i / 20).toFixed(3)), y = x.map(v => +(v + U()).toFixed(3));
const bin = x.map((v, i) => (U() < .5 ? 1 : 0)), g = x.map((_, i) => i % 3 + 1), time = x.map((_, i) => +(1 + 9 * U()).toFixed(1));
const d = { x, y, bin, g: g.map(v => "g" + v), time, status: bin };
const J = f => { try { return JSON.stringify(f(), (k, v) => (k === "warnings" ? undefined : v)); } catch (e) { return "ERR " + e.message.slice(0, 50); } };
const ts = x, mat = Array.from({ length: 8 }, (_, i) => [x[i], x[i + 8], x[i + 16]]);
const X2 = x.map((_, i) => [x[i], y[(i + 7) % n]]);
const mg = i => N.metagen(i.map(k => x[k]), i.map(k => .1 + Math.abs(y[k]) / 9));
const sub = o => N.metaSubgroup(mg([0, 1, 2, 3, 4, 5, 6, 7, 8]), g.slice(0, 9).map(String), mg, { tauCommon: true, ...o });
const cases = {
  "arima.hessian": [["R", "exact"], v => N.arima(ts, { order: [1, 0, 0], hessian: v })],
  "nsdiffs.test": [["seas", "ocsb", "hegy", "ch"], v => N.nsdiffs(ts, { frequency: 4, test: v })],
  "ocsbTest.lagMethod": [["AIC", "AICc", "BIC", "fixed"], v => N.ocsbTest(ts, { frequency: 4, lagMethod: v })],
  "terasvirtaTest.type": [["Chisq", "F"], v => N.terasvirtaTest(ts, { type: v })],
  "spectrum.arMethod": [["yule-walker", "burg", "ols", "mle", "yw"], v => N.spectrum(ts, { method: "ar", arMethod: v })],
  "classIntervals.scalest": [["iqr", "minim", "stdev"], v => N.classIntervals(x, 4, { style: "dpih", scalest: v })],
  "loess.traceHat": [["exact", "approximate"], v => N.loess("y ~ x", d, { traceHat: v })],
  "kappa.norm": [["1", "I", "2"], v => N.kappa([[1, 2], [3, 5]], { norm: v })],
  "survfit.confType": [["log", "log-log", "plain", "none", "logit", "arcsin"], v => N.survfit(time, bin, { confType: v })],
  "coxph.ties": [["efron", "breslow", "exact"], v => N.coxph("Surv(time, status) ~ x", d, { ties: v })],
  "survivalROC.window": [["asymmetric", "symmetric"], v => N.survivalROC(time, bin, x, { predictTime: 5, method: "NNE", span: .1, window: v })],
  "tTest.alternative": [["two.sided", "less", "greater"], v => N.tTest(x, y, { alternative: v })],
  "zTest.alternative": [["two.sided", "less", "greater"], v => N.zTest(x, { sigmaX: 1, alternative: v })],
  "qcc.stdDev": [["MR", "SD"], v => N.qcc(x, { type: "xbar.one", stdDev: v })],
  "metaSubgroup.methodTau": [["DL", "REML", "ML", "PM", "SJ", "HS", "HE", "EB"], v => sub({ methodTau: v })],
  "metaSubgroup.methodRandomCi": [["HK", "classic"], v => sub({ methodRandomCi: v })],
  "emmeans.covReduce": [["mean", "median", "range"], v => N.emmeans(N.lm("y ~ g + x", d), "g", { covReduce: v })],
  "emmeans.wtNuis": [["equal", "proportional"], v => N.emmeans(N.lm("y ~ g + x", d), "g", { wtNuis: v, nuisance: [] })],
  "emmeans.regrid": [["response", "log", "logit"], v => N.jointTests(N.glm("bin ~ g + x", d, { family: "binomial" }), { regrid: v })],
  "glmnet.typeMultinomial": [["grouped", "ungrouped"], v => N.glmnet(X2, d.g, { family: "multinomial", nlambda: 5, typeMultinomial: v })],
};
for (const [name, [values, f]] of Object.entries(cases)) for (const v of values) {
  const full = J(() => f(v));
  if (full.startsWith("ERR")) { console.log(name, v, "full:", full); continue; }
  for (let k = 1; k < v.length; k++) {
    const p = v.slice(0, k); if (values.includes(p) || values.filter(q => q.startsWith(p)).length > 1) continue;
    const r = J(() => f(p));
    if (r !== full && !r.startsWith("ERR")) console.log("SILENT", name, JSON.stringify(p), "is not", v);
    break;
  }
}
