// The smallest calls of the findings (findings.md): node experiments/fix1492/K/repro.mjs [--rev commit] [--bundle file] [id ...]
// Each entry gives [what the call returns, what it must return]; "WRONG" when they differ, "ok" once repaired.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { makeBundle } from "./bundle.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)), argv = process.argv.slice(2), take = (n) => { const i = argv.indexOf(`--${n}`); return i < 0 ? undefined : argv.splice(i, 2)[1]; };
const rev = take("rev"), bundle = take("bundle") ?? makeBundle(resolve(HERE, "../../.."), join(tmpdir(), `rstats-K-repro-${rev ?? "now"}`), rev), m = await import(resolve(bundle)); m.setWarningHandler?.(() => {});
// data by a fixed recurrence
let u = 5; const R = () => (u = (u * 16807) % 2147483647) / 2147483647, N = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const n = 60, x = Array.from({ length: n }, () => Math.round((30 + 8 * N()) * 10) / 10), G = x.map((_, i) => "123"[i % 3]), s = x.map((_, i) => `s${Math.floor(i / 6)}`), e = {};
const y = x.map((v, i) => Math.round((20 + 0.4 * v + 2 * (G[i] === "2") + 3 * N() + 4 * (e[s[i]] ??= N())) * 10) / 10), b = y.map((v) => v > 34 ? 1 : 0), w = x.map(() => 1 + Math.floor(R() * 4)), o = y.map((v) => v < 32 ? "o1" : v < 37 ? "o2" : "o3");
const A = { y, b, o, s, G, G2: x }, B = { y, b, o, s, G, X: x }, both = (f) => [f(A, "G2"), f(B, "X")], add = (v, k) => v.map((t) => t + k), mul = (v, k) => v.map((t) => t * k), put = (v, i, t) => { const c = [...v]; c[i] = t; return c; }, drop = (v, i) => v.filter((_, k) => k !== i);
const emm = (f) => m.emmSummary(m.emmeans(f, "G")).data.emmean, T = [3, 8, 5, 12, 9, 14, 2, 7, 11, 6, 4, 10], E = [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0], C = [5, 9, 7, 4, 12, 8, 3, 10, 6, 11, 2, 13], Z = [0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0], V = [1, 2, 0, 1, 2, 0, 1, 2, 1, 0, 1, 2];
const p = [14, 17, 12, 19, 25, 21, 15, 30, 28, 11], q = [18, 24, 22, 31, 27, 29, 35, 20, 33, 26], g = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3], h = [5, 7, 6, 9, 8, 11, 10, 12, 9, 13, 12, 15];
const jp = { "血圧": h, "体重": p.concat([20, 22]), "群": g.map((v) => "abc"[v - 1]), id: g.map((_, i) => String(i % 4)) }, en = { y: h, z: p.concat([20, 22]), g: jp["群"], id: jp.id };
const loss = (f, X) => { const c = Object.values(f.coefficients); return y.reduce((a, v, i) => { const r = v - c[0] - c[1] * X[i] - c[2] * w[i]; return a + r * (0.25 - (r < 0 ? 1 : 0)); }, 0); };
const AIR = [102, 109, 113, 112, 110, 105, 102, 96, 90, 88, 89, 93, 103, 108, 112, 120, 118, 115, 110, 105, 99, 97, 100, 100, 108, 110, 121, 126, 125, 120, 112, 106, 101, 98, 100, 106, 116, 117, 128, 136, 133, 123, 120, 113, 108, 101, 103, 108, 119, 126, 128, 128, 131, 130, 119, 114, 107, 106, 111, 116, 122, 130, 133, 134, 136, 136, 129, 120, 117, 115, 114, 123];
const air = (k) => m.arima(add(AIR, k), { order: [0, 1, 1], seasonal: [0, 1, 1], frequency: 12 }).coef, WX = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], WY = [52.4, 68.3, 81, 105.2, 114.1, 142.7, 151.8, 160.8, 159.4, 155.4, 163.7, 150.1, 46.9, 61.1, 87, 106.1, 127.2, 138.5, 160.1, 145.4, 162, 157.4, 168.5, 158.9];
const last = (a) => a[a.length - 1], cc = (f) => f.coef ?? f.coefficients;
const REPRO = {
  "K1 lmer emmeans": () => both((d, v) => emm(m.lmer(`y ~ ${v} + G + (1|s)`, d))),
  "K1 lmer predict": () => both((d, v) => m.lmerPredict(m.lmer(`y ~ ${v} + G + (1|s)`, d), { newdata: { [v]: [30, 20], G: ["1", "2"], s: ["s1", "s2"] } }).fit),
  "K1 lmer jointTests": () => both((d, v) => m.jointTests(m.lmer(`y ~ ${v} + G + (1|s)`, d)).data["p.value"]),
  "K1 glmer emmeans": () => both((d, v) => emm(m.glmer(`b ~ ${v} + G + (1|s)`, d, { family: "binomial" }))),
  "K1 polr emmeans": () => both((d, v) => emm(m.polr(`o ~ ${v} + G`, d))),
  "K1 clmm emmeans": () => both((d, v) => emm(m.clmm(`o ~ ${v} + G + (1|s)`, d))),
  "K1 coeftest": () => both((d, v) => m.coeftest(m.lm(`y ~ ${v} + G`, d)).pValue),
  "K1 coefci": () => both((d, v) => m.coefci(m.lm(`y ~ ${v} + G`, d)).lower),
  "K2 rq loss, x + 2000": () => [loss(m.rq("y ~ x + w", { y, x: add(x, 2000), w }, { tau: 0.25 }), add(x, 2000)), loss(m.rq("y ~ x + w", { y, x, w }, { tau: 0.25 }), x)],
  "K2 rq nid p, x + 2000": () => [2000, 0].map((k) => m.rqSummary(m.rq("y ~ x + w", { y, x: add(x, k), w }, { tau: 0.5 }), { se: "nid" }).coefficients.slice(1).map((c) => c.pValue)),
  "K3 kruskalTest": () => ["", null].map((v) => m.kruskalTest(h, put(g, 5, v)).pValue),
  "K3 dunnettTest": () => ["", null].map((v) => m.dunnettTest(h, put(g, 5, v)).pValue),
  "K3 survdiff": () => ["", null].map((v) => m.survdiff(T, E, put(g, 5, v)).pValue),
  "K3 cuminc status": () => ["", null].map((v) => m.cuminc(T, put(V, 5, v)).curves.map((c) => last(c.est))),
  "K3 crr status": () => ["", null].map((v) => cc(m.crr(T, put(V, 5, v), C.map((t) => [t])))),
  "K3 lda": () => ["", null].map((v) => m.lda(h.map((t, i) => [t, C[i]]), put(g, 5, v)).prior),
  "K4 loess \"\"": () => ["", null].map((v) => m.loess("y ~ x", { y: put(AIR.slice(0, 14), 5, v), x: WX.slice(0, 12).concat([13, 14]) }).fitted.slice(0, 3)),
  "K5 survfit newdata, x + 45000": () => [45000, 0].map((k) => m.survfit(m.coxph("Surv(T, E) ~ C * Z", { T, E, C: add(C, k), Z }), { newdata: { C: [7 + k], Z: [1] } }).surv),
  "K5 predictCrr, x + 45000": () => [45000, 0].map((k) => last(m.predictCrr(m.crr(T, V, C.map((t) => [t + k])), [[7 + k]]))),
  "K5 clmPredict, scale + 45000": () => [45000, 0].map((k) => m.clmPredict(m.clm("o ~ G", { ...B, X: add(x, k) }, { scale: "~ X" }), { newdata: { G: ["1"], X: [30 + k] } }).fit),
  "K5 clm emmeans, scale + 45000": () => [45000, 0].map((k) => m.emmSummary(m.emmeans(m.clm("o ~ G", { ...B, X: add(x, k) }, { scale: "~ X" }), "G")).data.SE),
  "K6 wilcoxTest limits, * 1e-6": () => [1e-6, 1].map((k) => { const r = m.wilcoxTest(mul(p, k), mul(q, k), { confInt: true, exact: false, tolRoot: k === 1 ? 1e-8 : undefined }); return mul(r.confInt, 1 / k); }),
  "K6 wilcoxTOST limits, * 1e-6": () => [1e-6, 1].map((k) => mul(m.wilcoxTOST(mul(p, k), mul(q, k), { eqb: 5 * k }).location.confInt, 1 / k)),
  "K7 lmerAnova type 1, weight NaN": () => { const f = (d, W) => m.lmerAnova(m.lmer("y ~ X + G + (1|s)", d, { weights: W }), { type: 1 }).sumSq; return [f(B, put(w, 3, NaN)), f(Object.fromEntries(Object.entries(B).map(([k, v]) => [k, drop(v, 3)])), drop(w, 3))]; },
  "K8 arima airline, y + 2000": () => [air(2000), air(1000)],
  "K9 nlsConfint SSweibull, x * 1000": () => [1000, 1].map((k) => m.nlsConfint(m.nls("y ~ SSweibull(x, A, D, l, p)", { y: WY, x: mul(WX, k) })).values[3]),
  "K10 aggregate": () => [m.aggregate("血圧 ~ 群", jp, (v) => m.mean(v))["血圧"], m.aggregate("y ~ g", en, (v) => m.mean(v)).y],
  "K10 manova": () => [m.manova("cbind(血圧, 体重) ~ 群", jp).df ?? 1, m.manova("cbind(y, z) ~ g", en).df ?? 1],
  "K10 friedmanTest": () => [m.friedmanTest("血圧 ~ 群 | id", jp).pValue, m.friedmanTest("y ~ g | id", en).pValue],
  "K10 quadeTest": () => [m.quadeTest("血圧 ~ 群 | id", jp).pValue, m.quadeTest("y ~ g | id", en).pValue],
  "K11 aggregate \"\" in y": () => ["", null].map((v) => m.aggregate("y ~ g", { ...en, y: put(h, 5, v) }, (t) => m.mean(t)).y),
  "K12 coxph frailty weight 0": () => [m.coxph("Surv(T, E) ~ C + frailty(g)", { T, E, C, g: g.map((v) => "abc"[v - 1]) }, { weights: T.map((_, i) => i === 1 ? "" : 1) }).n, 11],
  "K13 forecastArima sigma2, y + 45000": () => [45000, 0].map((k) => m.forecastArima(add(AIR, k), { order: [1, 1, 1] }).sigma2),
  "K14 clmConvergence, x + 45000": () => [45000, 0].map((k) => m.clmConvergence(m.clm("o ~ G + X", { ...B, X: add(x, k) })).coefficients.stdErr.slice(2)),
  "K15 glmer, x + 2.46e6": () => [2.46e6, 0].map((k) => m.glmer("b ~ X + (1|s)", { ...B, X: add(x, k) }, { family: "binomial" }).logLik),
  "K16 match, * 0.1": () => [10, 1].map((k) => m.match([1, 0, 0, 0, 1, 0, 0, 1, 0], [3, 1, 5, 9, 12, 11, 13, 20, 19].map((v) => (v + 370) / k)).tieSizes),
};
const flat = (v, k = []) => { if (Array.isArray(v) || ArrayBuffer.isView(v)) v.forEach((t) => flat(t, k)); else k.push(v); return k; }, show = (v) => JSON.stringify(v, (_, t) => typeof t === "number" ? (Number.isFinite(t) ? Number(t.toPrecision(5)) : String(t)) : t)?.slice(0, 120);
let bad = 0;
for (const [id, f] of Object.entries(REPRO)) { if (argv.length && !argv.some((a) => id.split(" ")[0] === a)) continue; let r; const g1 = (k) => { try { return f(); } catch (err) { return err.message.slice(0, 110); } }; r = g1();
  const ok = Array.isArray(r) && (() => { const [a, c] = r.map((v) => flat(v)); return a.length === c.length && a.every((v, i) => Object.is(v, c[i]) || Math.abs(v - c[i]) <= 1e-2 * Math.abs(c[i])); })();
  if (!ok) bad++; console.log(`${ok ? "ok   " : "WRONG"} ${id}: ${Array.isArray(r) ? `got ${show(r[0])} for ${show(r[1])}` : `error: ${r}`}`); }
console.log(`${bad} wrong of ${argv.length ? "those asked" : Object.keys(REPRO).length}`);
