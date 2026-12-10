// glmnb142-edge4.ts: as edge3 (whose generator cycled: the product left the doubles), with mulberry32, and at the means
// of a Poisson fit: how often does the score of theta dip below 0 although S <= 0, and is the inner maximum above the
// Poisson limit? Log: experiments/glmnb142-log.md, section 4.
import { digamma } from "../src/entries/special.js";
import { glm } from "../src/entries/tests.js";
import { glmNb } from "../src/entries/regression.js";

let a = 20261210;
const unif = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 + 1 / 8589934592; };
const score = (y: number[], mu: number[], t: number) => y.reduce((s, v, i) => s + digamma(v + t) - digamma(t) + Math.log(t) + 1 - Math.log(t + mu[i]!) - (v + t) / (mu[i]! + t), 0);
const loglik = (y: number[], mu: number[], t: number) => { let s = 0; for (let i = 0; i < y.length; i++) { for (let k = 0; k < y[i]!; k++) s += Math.log(t + k); s += t * Math.log(t / (t + mu[i]!)) - y[i]! * Math.log(t + mu[i]!); } return s; };
const llPois = (y: number[], mu: number[]) => y.reduce((s, v, i) => s - mu[i]!, 0); // the same terms left out: y log mu is not in loglik either... (see below)
const grid: number[] = [];
for (let e = -5; e <= 7.0001; e += 0.02) grid.push(10 ** e);
function scan(y: number[], mu: number[]) {
  const sc = grid.map((t) => score(y, mu, t));
  const signs: number[] = [];
  for (const v of sc) if (Math.abs(v) > 1e-12 * y.length) { const sg = Math.sign(v); if (signs[signs.length - 1] !== sg) signs.push(sg); }
  const roots = sc.flatMap((v, k) => (k > 0 && Math.sign(v) !== Math.sign(sc[k - 1]!) && Math.abs(v) > 1e-12 * y.length ? [grid[k]!] : []));
  return { pattern: signs.map((v) => (v > 0 ? "+" : "-")).join(""), roots };
}
const kinds: Record<string, number> = {};
let shown = 0;
for (const mode of ["fixed means", "poisson fit"]) {
  for (let trial = 0; trial < (mode === "fixed means" ? 300000 : 60000); trial++) {
    const n = 3 + Math.floor(unif() * 10);
    let y: number[] = [], mu: number[] = [];
    if (mode === "fixed means") {
      for (let i = 0; i < n; i++) { const m = 10 ** (unif() * 3 - 1.5); mu.push(m); y.push(Math.floor(unif() * unif() * 3 * (m + 1) + unif() * 1.2)); }
      if (!y.some((v) => v > 0)) continue;
    } else {
      const slope = unif() * 1.2, x = Array.from({ length: n }, (_, i) => i - n / 2);
      const kind = Math.floor(unif() * 3);
      y = x.map((v) => { const m = Math.exp(0.5 + slope * v); return kind === 0 ? Math.round(m + (unif() - 0.5) * 2 * Math.sqrt(m) * unif() * 2) : kind === 1 ? Math.floor(m * 2 * unif() + unif()) : Math.round(m) + (unif() < 0.15 ? 1 + Math.floor(unif() * 3) : 0); }).map((v) => Math.max(0, v));
      if (y.filter((v) => v > 0).length < 2) continue;
      try { const f = glm(x, y, { family: "poisson" }); if (!f.converged || f.warnings.length > 0) continue; mu = f.fittedValues; } catch { continue; }
      var xs = x;
    }
    const S = y.reduce((s, v, i) => s + (v - mu[i]!) ** 2 - v, 0);
    const { pattern, roots } = scan(y, mu);
    let key = `${mode}: S${S > 0 ? ">0" : "<=0"} ${pattern}`;
    if (S <= 0 && pattern === "+-+") {
      // the difference to the Poisson limit: loglik(theta) leaves out y log mu - lgamma(y + 1), the Poisson log density is those - mu
      const d = loglik(y, mu, roots[0]!) - llPois(y, mu);
      key += d > 0 ? " inner maximum above the limit" : " limit above";
      if (shown++ < 6) {
        let nb: unknown = "";
        if (mode === "poisson fit") { const f = glmNb(xs!, y); const g = glmNb(xs!, y, { initTheta: roots[0]! }); nb = { now: [f.theta, f.twoLogLik], fromRoot: [g.theta, g.twoLogLik] }; }
        console.log(key, JSON.stringify({ y, mu: mu.map((v) => Number(v.toPrecision(4))), S, roots, d, nb }));
      }
    }
    if (S > 0 && pattern !== "+-") console.log("!!", key, JSON.stringify({ y, mu }));
    kinds[key] = (kinds[key] ?? 0) + 1;
  }
}
console.log(kinds);
