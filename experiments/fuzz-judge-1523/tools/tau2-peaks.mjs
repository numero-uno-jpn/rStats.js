// tau2 (ML, REML) of the pooled cases of rstats-fuzz, with metainf and metacum, against the likelihood on a grid:
// LIB=<bundle> node tau2-peaks.mjs <seconds> <first index> [ids ...]   (ids: every fit is printed)
import { caseOf, makeCase, scripts } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
const R = await import(process.env.LIB);
R.setWarningHandler?.(() => {});
const [secs, first, ...ids] = process.argv.slice(2);
const loglik = (y, v, reml) => (q) => {
  let a = 0, b = 0, s = 0;
  for (let i = 0; i < y.length; i++) { const w = 1 / (v[i] + q); a += w * y[i]; b += w; }
  const m = a / b;
  for (let i = 0; i < y.length; i++) s -= 0.5 * (Math.log(v[i] + q) + (y[i] - m) ** 2 / (v[i] + q));
  return reml ? s - 0.5 * Math.log(b) : s;
};
let fits = 0, wrong = 0, two = 0, cases = 0;
const check = (id, what, y, v, reml, tau2, show) => {
  if (y.length < 2 || !Number.isFinite(tau2)) return;
  const f = loglik(y, v, reml), top = Math.max(...v, ...y.map((a) => (a - y[0]) ** 2));
  const g = [0, ...Array.from({ length: 1200 }, (_, i) => top * 10 ** (-9 + i / 100))], L = g.map(f), peaks = [];
  g.forEach((q, i) => { if ((i === 0 || L[i] > L[i - 1]) && (i === g.length - 1 || L[i] >= L[i + 1])) peaks.push([q, L[i]]); });
  const best = Math.max(...L), at = f(tau2);
  fits++;
  if (peaks.length > 1) two++;
  const bad = best - at > 1e-6 * (1 + Math.abs(best));
  if (bad) wrong++;
  if (show || bad) console.log(id, what, bad ? "NOT THE MAXIMUM" : "maximum", "tau2", tau2, "ll", at.toFixed(6), "peaks", peaks.map((p) => p[0].toPrecision(4) + ": " + p[1].toFixed(6)).join("  "));
};
const one = (c, show) => {
  const method = c.args.methodTau ?? "REML";
  if (!/^meta(cont|bin|prop|cor|mean|inc|rate|gen)$/.test(c.args.kind) || !/^(ML|REML)$/.test(method)) return;
  // the fit of the case: the statements of its own script up to `fit`
  const js = scripts(c).js, from = js.indexOf("const d = "), to = js.indexOf("\n", js.indexOf("const fit = "));
  let fit;
  try { fit = new Function("R", js.slice(from, to) + "\nreturn fit;")(R); } catch { return; }
  cases++;
  const k = fit.TE.map((_, i) => i).filter((i) => Number.isFinite(fit.TE[i]) && fit.seTE[i] > 0 && Number.isFinite(fit.seTE[i]));
  const at = (rows, what, tau2) => check(c.id, what, rows.map((i) => fit.TE[i]), rows.map((i) => fit.seTE[i] ** 2), method === "REML", tau2, show);
  at(k, "fit", fit.tau2);
  if (k.length !== fit.TE.length || k.length > 20) return;
  try {
    const inf = R.metainf(fit, { pooled: "random" }), cum = R.metacum(fit, { pooled: "random" });
    k.forEach((i) => { at(k.filter((h) => h !== i), "metainf " + (i + 1), inf.tau2[i]); if (i > 0) at(k.slice(0, i + 1), "metacum " + (i + 1), cum.tau2[i]); });
  } catch { /* no refit */ }
};
for (const id of ids) one(caseOf(id), true);
for (let i = 0, end = Date.now() + secs * 1000; Date.now() < end; i++) one(makeCase("pooled", Number(first) + i, i % 2 === 0), false);
console.log("cases", cases, "fits", fits, "with two maxima", two, "not at the maximum", wrong);
