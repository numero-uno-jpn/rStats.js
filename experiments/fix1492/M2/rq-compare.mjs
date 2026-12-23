// node rq-compare.mjs old-bundle new-bundle : rq, rqSummary (nid, rank) on random data, bits before and after,
// the loss against all vertices, and the same data with a moved covariate
import { resolve } from "node:path";
const [o, n] = await Promise.all(process.argv.slice(2, 4).map((p) => import(resolve(p))));
o.setWarningHandler(() => {}); n.setWarningHandler(() => {});
let u = 9; const R = () => (u = (u * 16807) % 2147483647) / 2147483647, N = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const run = (m, f) => { try { return f(m); } catch (e) { return `error: ${e.message}`; } };
const str = (v) => JSON.stringify(v, (_, t) => typeof t === "number" ? (Object.is(t, -0) ? "-0" : String(t)) : t);
const stat = { calls: 0, same: 0, changedLower: 0, changedNotLower: 0, moved: {}, errors: { old: 0, new: 0 } };
const examples = [];
for (let set = 0; set < 1500; set++) {
  const kind = set % 5, len = [10, 14, 20, 40, 100, 400][Math.floor(R() * 6)], tau = [0.1, 0.2, 0.25, 0.5, 0.75, 0.9, 0.95][Math.floor(R() * 7)];
  const x = Array.from({ length: len }, () => kind === 1 ? Math.floor(R() * 6) : Math.round((30 + 8 * N()) * 10) / 10);
  const z = x.map(() => R() < 0.5 ? 0 : 1), w = x.map(() => 1 + Math.floor(R() * 4));
  const y = x.map((v, i) => kind === 1 ? Math.floor(R() * 4) + z[i] : Math.round((20 + 0.4 * v + 2 * z[i] + 3 * N()) * 10) / 10);
  const formula = ["y ~ x", "y ~ x", "y ~ x + w", "y ~ x * z", "y ~ x + z + w"][kind], weights = set % 7 === 0 ? w : undefined;
  const d = { y, x, z, w }, opt = { tau, ...(weights ? { weights } : {}) };
  const calls = { rq: (m) => { const f = m.rq(formula, d, opt); return { c: f.coefficients, rho: f.rho, w: f.warnings, r: f.residuals }; } };
  if (set % 3 === 0) calls.nid = (m) => m.rqSummary(m.rq(formula, d, opt), { se: "nid" }).coefficients;
  if (set % 6 === 0) calls.rank = (m) => m.rqSummary(m.rq(formula, d, opt), { se: "rank" }).coefficients;
  if (set % 10 === 0) calls.fn = (m) => m.rq(formula, d, { ...opt, method: "fn" }).coefficients;
  for (const [name, f] of Object.entries(calls)) {
    const a = run(o, f), b = run(n, f); stat.calls++;
    if (typeof a === "string") stat.errors.old++; if (typeof b === "string") { stat.errors.new++; if (a !== b) examples.push({ set, name, b }); }
    if (str(a) === str(b)) stat.same++;
    else if (name === "rq" && b.rho < a.rho * (1 - 1e-10)) stat.changedLower++;
    else { stat.changedNotLower++; if (examples.length < 12) examples.push({ set, name, formula, tau, len, a: str(a).slice(0, 200), b: str(b).slice(0, 200) }); }
  }
  // the same data moved: the loss must not change
  for (const [label, move] of [["+2000", (v) => v + 2000], ["+45000", (v) => v + 45000], ["+2.46e6", (v) => v + 2.46e6], ["x1e-6", (v) => v * 1e-6], ["x1e6", (v) => v * 1e6]]) {
    if (weights && label.startsWith("x") && kind < 0) continue;
    const s = (stat.moved[label] ??= { oldWrong: 0, newWrong: 0, newError: 0, n: 0 });
    const d2 = { ...d, x: x.map(move) };
    for (const [m, key] of [[o, "oldWrong"], [n, "newWrong"]]) {
      const base = run(m, (q) => q.rq(formula, d, opt).rho), moved = run(m, (q) => q.rq(formula, d2, opt).rho);
      const best = Math.min(run(n, (q) => q.rq(formula, d, opt).rho), run(o, (q) => q.rq(formula, d, opt).rho));
      void base; if (key === "newWrong") s.n++;
      if (typeof moved === "string") { if (key === "newWrong") { s.newError++; if (examples.length < 20) examples.push({ set, label, moved }); } else s.oldWrong++; }
      else if (moved > best * (1 + 1e-6) + 1e-9) { s[key]++; if (key === "newWrong" && examples.length < 20) examples.push({ set, label, formula, tau, moved, best }); }
    }
  }
}
console.log(JSON.stringify(stat)); for (const e of examples.slice(0, 20)) console.log(JSON.stringify(e));
