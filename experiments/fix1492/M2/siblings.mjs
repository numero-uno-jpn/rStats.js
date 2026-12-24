// node siblings.mjs bundle : predictions of the other model families with a covariate x + 45000 in an interaction
import { resolve } from "node:path";
const m = await import(resolve(process.argv[2])); m.setWarningHandler(() => {});
let u = 5; const R = () => (u = (u * 16807) % 2147483647) / 2147483647, N = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const n = 90, c = Array.from({ length: n }, () => Math.round(100 * R()) / 100), z = c.map((_, i) => i % 2), s = c.map((_, i) => `s${i % 9}`), g = c.map((_, i) => "ab"[i % 3 ? 0 : 1]);
const t = c.map((v, i) => Math.ceil(-Math.log(R()) * 20 * Math.exp(-2 * v + z[i] * v))), e = c.map(() => R() < 0.8 ? 1 : 0);
const y = c.map((v, i) => v + z[i] * v + N()), o = y.map((v) => v < 0.3 ? "a" : v < 1.2 ? "b" : "c"), b = y.map((v) => v > 0.8 ? 1 : 0), p = y.map((v) => 1 / (1 + Math.exp(-v)));
const d = (k) => ({ t, e, c: c.map((v) => v + k), z, s, g, y, o, b, p }), nd = (k) => ({ c: [0.7 + k, 0.2 + k], z: [1, 0], s: ["s1", "s2"], g: ["a", "b"] });
const calls = {
  coxme: (k) => { const f = m.coxme("Surv(t, e) ~ c * z + (1 | s)", d(k)); return [f.linearPredictors.slice(0, 4).map((v, _, a) => v - a[0])]; },
  survreg: (k) => m.survregPredict(m.survreg("Surv(t, e) ~ c * z", d(k)), { newdata: nd(k) }),
  clmm: (k) => m.clmmPredict(m.clmm("o ~ c * z + (1 | s)", d(k)), { newdata: nd(k), type: "prob" }).fit,
  polr: (k) => m.polrPredict(m.polr("o ~ c * z", d(k)), { newdata: nd(k), type: "probs" }),
  multinom: (k) => m.multinomPredict(m.multinom("o ~ c * z", d(k)), { newdata: nd(k), type: "probs" }),
  betareg: (k) => m.betaregPredict(m.betareg("p ~ c * z | c", d(k)), { newdata: nd(k) }),
  "betareg var": (k) => m.betaregPredict(m.betareg("p ~ z | c", d(k)), { newdata: nd(k), type: "variance" }),
  glm: (k) => m.glmPredict(m.glm("b ~ c * z", d(k), { family: "binomial" }), { newdata: nd(k), seFit: true }),
  glmer: (k) => m.glmerPredict(m.glmer("b ~ c * z + (1 | s)", d(k), { family: "binomial" }), { newdata: nd(k), type: "response" }),
  "emm polr": (k) => m.emmSummary(m.emmeans(m.polr("o ~ g + c", d(k)), "g")).data.SE,
  "emm cox": (k) => m.emmSummary(m.emmeans(m.coxph("Surv(t, e) ~ g + c", d(k)), "g")).data,
  "emm multinom": (k) => m.emmSummary(m.emmeans(m.multinom("o ~ g + c", d(k)), "g")).data,
  "emm betareg": (k) => m.emmSummary(m.emmeans(m.betareg("p ~ g | c", d(k)), "g")).data,
};
for (const [name, f] of Object.entries(calls)) for (const k of [2000, 45000]) {
  let r; try { const a = JSON.stringify(f(0)), bb = f(k); const flat = (v, o = []) => { if (typeof v === "number") o.push(v); else if (v && typeof v === "object") Object.values(v).forEach((q) => flat(q, o)); return o; }; const x = flat(JSON.parse(a)), w = flat(bb); const worst = Math.max(...x.map((v, i) => Math.abs(v - w[i]) / (Math.abs(v) + 1e-6))); r = `worst rel ${worst.toPrecision(3)}`; } catch (err) { r = err.message.slice(0, 120); }
  console.log(name, k, r);
}
if (process.argv[3]) for (const k of [0, 2000, 45000]) for (const name of ["survreg", "emm cox"]) console.log(name, k, JSON.stringify(calls[name](k)));
if (process.argv[3]) for (const k of [0, 45000]) console.log("clmm", k, JSON.stringify(m.clmmPredict(m.clmm("o ~ c * z + (1 | s)", d(k)), { newdata: nd(k), type: "prob" })).slice(0, 300));
if (process.argv[3] === "fits") for (const k of [0, 2000, 45000]) { const a = m.survreg("Surv(t, e) ~ c * z", d(k)), q = m.clmm("o ~ c * z + (1 | s)", d(k)); console.log("FIT", k, JSON.stringify(a.coefficients), a.scale, JSON.stringify(a.loglik), JSON.stringify(a.warnings), "clmm", q.logLik, JSON.stringify(q.coefficients), JSON.stringify(q.warnings)); }
