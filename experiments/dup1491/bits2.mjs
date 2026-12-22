// The results of the functions whose repeated work 1.49.1 removes, on random inputs, and of every call of rstats-ui's
// fixtures: node bits2.mjs <bundle of all entries> <out> <calls.json> <calls-extra.json>. Compare the outputs of two bundles
import { readFileSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const m = await import(pathToFileURL(process.argv[2]).href);
let s = 4711; const u = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 2 ** 32; };
const g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(6.283185307179586 * u());
const int = (a, b) => a + Math.floor(u() * (b - a + 1)), pick = (a) => a[int(0, a.length - 1)], seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const enc = (k, v) => typeof v === "number" ? (Number.isFinite(v) && !Object.is(v, -0) ? v : `#${Object.is(v, -0) ? "-0" : v}`) : ArrayBuffer.isView(v) ? Array.from(v) : v instanceof Map ? [...v] : typeof v === "function" ? "fn" : v;
const out = [], times = {};
const run = (n, f) => { const t = performance.now(); let r; try { m.setSeed?.(1); r = JSON.stringify(f(), enc); } catch (e) { r = `E:${e?.message}`; } out.push(`${n} ${r}`); const k = n.replace(/^\d+/, ""); times[k] = (times[k] ?? 0) + performance.now() - t; };
const only = process.argv[6]?.split(","); const on = (n) => !only || only.includes(n);
const sc = [1, 1, 1, 1e8, 1e-8, 2 ** 300, 2 ** -300, 2 ** 1000, 2 ** -1030];
if (on("cov")) for (let i = 0; i < 700; i++) {
  const p = int(2, 5), n = i % 40 ? int(1, 25) : 300, k = pick(sc), mis = u() < 0.3;
  const X = seq(n, () => { const c = g(); return seq(p, (j) => u() < 0.03 && mis ? NaN : u() < 0.001 ? Infinity : (i % 3 ? c + g() : Math.round(2 * c)) * (j === 1 ? k : 1) + (i % 5 === 0 ? 1e6 : 0)); });
  for (const use of ["everything", "complete.obs", "pairwise.complete.obs"]) for (const method of ["pearson", "spearman", "kendall"]) { run(`${i}cov${use}${method}`, () => m.cov(X, { use, method })); run(`${i}cor${use}${method}`, () => m.cor(X, { use, method })); }
  const Y = X.map((r) => r.slice(0, 2).reverse()); run(`${i}covXY`, () => m.cov(X, Y)); run(`${i}corXY`, () => m.cor(X, Y));
  run(`${i}alpha`, () => m.cronbachAlpha(X)); run(`${i}partialR`, () => m.partialR(X, 0, 1)); const c = X.map((r) => r[0]), d = X.map((r) => r[1]);
  run(`${i}cv`, () => m.cv(c)); run(`${i}cvd`, () => m.cv(d, { unbiased: true })); run(`${i}sf`, () => m.sfTest(d)); run(`${i}z`, () => m.zTest(d, { sigmaX: k })); run(`${i}z2`, () => m.zTest(c, d, { sigmaX: 1, sigmaY: k }));
}
if (on("tables")) for (let i = 0; i < 260; i++) {
  const n1 = int(2, 14), n2 = i % 2 ? n1 : int(2, 14), a = int(0, n1), b = int(0, n2), T = [[a, b], [n1 - a, n2 - b]];
  run(`${i}boschloo`, () => m.boschlooTest(T, { alternative: pick(["two.sided", "less", "greater"]) }));
  const r = int(2, 4), c = int(2, 4), P = seq(r, (y) => seq(c, (x) => Math.floor(u() * (4 + 14 * Math.exp(-((x - y) ** 2)))) * (i % 9 === 0 ? 1000 : 1)));
  for (const o of [{}, { ML: true }, { stdErr: true }, { ML: true, stdErr: true }]) run(`${i}polychor`, () => m.polychor(P, o));
  const x = seq(int(8, 40), g), y = x.map((v) => (v + g() > 0.5 ? 3 : v + g() > -0.5 ? 2 : 1)); for (const o of [{}, { ML: true }, { stdErr: true }]) run(`${i}polyserial`, () => m.polyserial(x, y, o));
}
if (on("clm")) for (let i = 0; i < 40; i++) {
  const n = int(20, 60), x = seq(n, g), gr = seq(n, () => pick(["a", "b"])), z = seq(n, g), y = x.map((v, j) => { const e = v + (gr[j] === "b" ? 0.8 : 0) + 1.6 * g(); return e < -0.7 ? "lo" : e < 0.8 ? "mid" : "hi"; });
  const d = { y, x: x.map((v) => v * (i % 5 ? 1 : 1e5)), g: gr, z }, o = { levels: { y: ["lo", "mid", "hi"] }, link: pick(["logit", "probit", "cloglog"]) };
  let f; run(`${i}clm`, () => { f = m.clm("y ~ x + g", d, i % 3 ? o : { ...o, scale: "~ z" }); return f; }); if (f) { run(`${i}clmConfint`, () => m.clmConfint(f)); run(`${i}clmConfint9`, () => m.clmConfint(f, { level: 0.9 })); run(`${i}clmScale`, () => m.clmScaleTest(f)); run(`${i}clmNominal`, () => m.clmNominalTest(f)); }
}
if (on("meta")) for (let i = 0; i < 160; i++) {
  const k = int(3, 12), K = pick([1, 1, 1, 1e60, 1e-60]), yi = seq(k, () => (0.3 + 0.5 * g()) * K), vi = seq(k, () => (0.02 + 0.3 * u()) * K * K), x = seq(k, g), te = yi, se = vi.map(Math.sqrt);
  for (const method of ["DL", "HE", "HS", "HSk", "SJ", "ML", "REML", "EB", "PM", "PMM", "EE"]) { run(`${i}rma${method}`, () => m.rma(yi, vi, { method })); if (i % 2) run(`${i}rmaMods${method}`, () => m.rma(yi, vi, { method, mods: x.map((v) => [v]), test: "knha" })); }
  let f; run(`${i}metagen`, () => { f = m.metagen(te, se, { methodTau: pick(["REML", "PM", "DL", "ML"]) }); return f; });
  if (f) { run(`${i}metainf`, () => m.metainf(f)); run(`${i}metacum`, () => m.metacum(f)); run(`${i}trimfill`, () => m.trimfill(f)); run(`${i}metabias`, () => m.metabias(f)); }
  let r; run(`${i}rmaU`, () => { r = m.rma(yi, vi, { method: pick(["REML", "PM", "DL", "EB"]), ...(i % 3 ? {} : { mods: x.map((v) => [v]) }) }); return r; });
  if (r) for (const h of ["regtest", "baujatPlotData", "leave1out", "confintRma", "ranktest", "influenceRma"]) if (m[h]) run(`${i}${h}`, () => m[h](r));
  if (i % 4 === 0) { const st = seq(k, (j) => Math.floor(j / 2)); let q; run(`${i}rmaMv`, () => { q = m.rmaMv(yi, vi, { data: { yi, vi, st, es: seq(k, (j) => j), o: seq(k, (j) => j % 2) }, random: pick(["~ 1 | st/es", ["~ 1 | st", "~ 1 | es"], "~ o | st"]), ...(i % 8 ? {} : { struct: "UN" }) }); return q; }); if (q) { run(`${i}confintMv`, () => m.confintRmaMv(q)); } }
}
if (on("surv")) for (let i = 0; i < 160; i++) {
  const n = int(12, 60), K = pick([1, 1, 1, 1e200, 1e-200]), t = seq(n, () => (i % 2 ? Math.ceil(-10 * Math.log(u())) : -10 * Math.log(u()))), st = seq(n, () => (u() < 0.7 ? 1 : 0)), X = seq(n, () => [(i % 7 ? 0 : 1e9) + g() * K, u() < 0.5 ? 1 : 0]);
  const o = { ...(i % 3 ? {} : { weights: seq(n, () => 0.5 + u()) }), ...(i % 4 ? {} : { strata: seq(n, () => pick(["a", "b"])) }), ties: pick(["efron", "breslow"]) }; if (i % 11 === 0) X[0][0] = NaN;
  run(`${i}survfitCox`, () => m.survfitCoxph(t, st, X, o)); run(`${i}survfitCoxN`, () => m.survfitCoxph(t, st, X, { ...o, newdata: [[0, 1], [K, 0]] }));
  const ev = seq(n, () => pick([0, 1, 1, 2, 2, 3])), gp = seq(n, () => pick(["x", "y"])); run(`${i}cuminc`, () => m.cuminc(t, ev)); run(`${i}cumincG`, () => m.cuminc(t, ev, { group: gp }));
}
if (on("reg")) for (let i = 0; i < 160; i++) {
  const n = int(10, 40), x = seq(n, g), z = seq(n, g), q = seq(n, g), K = pick(sc), gr = seq(n, () => pick(["a", "b", "c"])), y = x.map((v, j) => (1 + v + 0.5 * z[j] + g()) * K), c = x.map((v) => Math.floor(-Math.log(u()) * Math.exp(1 + 0.4 * v))), b = x.map((v) => (v + g() > 0 ? 1 : 0));
  const d = { x, z, q, y, c, b, g: gr, w: seq(n, (j) => (i % 4 ? 1 + u() : j % 6 ? 1 : 0)) }, w = i % 3 ? {} : { weights: "w" }; let f, p, l;
  run(`${i}lm`, () => { f = m.lm("y ~ x + z + q", d, w); return f; }); run(`${i}glmP`, () => { p = m.glm("c ~ x + z + q", d, { family: "poisson", ...w }); return p; }); run(`${i}glmB`, () => { l = m.glm("b ~ x + z", d, { family: "binomial" }); return l; });
  for (const h of ["lmInfluence", "lmDfbeta", "lmDfbetas", "lmInfluenceMeasures", "lmDiagnosticsData", "lmDffits", "lmCovratio", "lmCooksDistance", "lmRstudent"]) if (f && m[h]) run(`${i}${h}`, () => m[h](f));
  for (const h of ["glmInfluence", "glmDfbeta", "glmDfbetas", "glmInfluenceMeasures", "glmCovratio", "glmCooksDistance"]) for (const e of [p, l]) if (e && m[h]) run(`${i}${h}`, () => m[h](e));
  if (f) { for (const h of ["step", "stepAIC"]) { run(`${i}${h}`, () => m[h](f, d)); run(`${i}${h}Up`, () => m[h](m.lm("y ~ x", d, w), d, { scope: "~ x + z + q + g" })); if (p) run(`${i}${h}G`, () => m[h](p, d)); } }
  for (const e of [p, l]) if (e && i % 2) for (const test of ["LRT", "Rao"]) run(`${i}glmConfint${test}`, () => m.glmConfint(e, { test }));
  if (i % 4 === 0) run(`${i}ppr`, () => m.ppr(x.map((v, j) => [v, z[j]]), y, { nterms: int(1, 2) }));
}
if (on("other")) for (let i = 0; i < 120; i++) {
  const n = int(8, 25), x = seq(n, () => (i % 3 ? g() : Math.round(3 * g()))), y = seq(int(8, 25), () => (i % 3 ? g() + 0.2 : Math.round(3 * g()))), o = { eqb: 0.6 + u() };
  run(`${i}wTOST`, () => m.wilcoxTOST(x, y, o)); run(`${i}wTOST1`, () => m.wilcoxTOST(x, undefined, o)); if (y.length >= n) run(`${i}wTOSTp`, () => m.wilcoxTOST(x, y.slice(0, n), { ...o, paired: true }));
  let e = 0; const ts = seq(int(24, 48), (j) => (e = 0.6 * e + g()) + 0.05 * j); if (i % 3 === 0) { for (const order of [[1, 0, 0], [0, 1, 1], [1, 0, 1]]) for (const method of ["CSS-ML", "ML", "CSS"]) run(`${i}arima`, () => m.arima(ts, { order, method })); run(`${i}thetaf`, () => m.thetaf(ts, { h: 4 })); }
}
if (process.argv[4] && on("calls")) {
  const decode = (v) => Array.isArray(v) ? v.map(decode) : v === null || typeof v !== "object" ? v : "$num" in v ? (v.$num === "-0" ? -0 : Number(v.$num)) : "$undefined" in v ? undefined : "$typed" in v ? globalThis[v.$typed].from(v.values.map(decode)) : "$call" in v ? m[v.$call](...v.args.map(decode)) : Object.fromEntries(Object.entries(v).map(([k, w]) => [k, decode(w)]));
  const slow = /^(qmvnorm|confintGlmer|confintLmer|dunnettTest|glhtDunnett|kwManyOneConoverTest)$/;
  for (const f of process.argv.slice(4, 6)) for (const e of JSON.parse(readFileSync(f, "utf8")).functions) if (!slow.test(e.name)) (e.calls ?? []).forEach((c, i) => run(`${i}call:${e.name}`, () => m[e.name](...c.args.map(decode))));
}
writeFileSync(process.argv[3], out.join("\n") + "\n");
const err = {}; for (const l of out) { const q = /^\d*(\S+) E:(.*)/.exec(l); if (q) (err[q[1]] ??= [0, q[2].slice(0, 70)])[0]++; }
console.log(out.length, "calls; errors", JSON.stringify(err).slice(0, 2500)); writeFileSync(process.argv[3] + ".times", JSON.stringify(times));
