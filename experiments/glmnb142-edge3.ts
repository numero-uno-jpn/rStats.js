// glmnb142-edge3.ts: is the likelihood of theta for given means unimodal? thetaMl takes S = sum w ((y - mu)^2 - y) <= 0
// as "no overdispersion" (theta = Infinity) and otherwise the one root of the score. A random search for data where
// the score changes sign more than once, or changes sign although S <= 0. Log: experiments/glmnb142-log.md, section 4.
import { digamma } from "../src/entries/special.js";
import { thetaMl } from "../src/entries/regression.js";

let seed = 2026;
const unif = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) + 0.5) / 2147483648;
const score = (y: number[], mu: number[], t: number) => y.reduce((s, v, i) => s + digamma(v + t) - digamma(t) + Math.log(t) + 1 - Math.log(t + mu[i]!) - (v + t) / (mu[i]! + t), 0);
const loglik = (y: number[], mu: number[], t: number) => { // up to the terms without theta, by sums (y small integers)
  let s = 0;
  for (let i = 0; i < y.length; i++) { for (let k = 0; k < y[i]!; k++) s += Math.log(t + k); s += t * Math.log(t / (t + mu[i]!)) - y[i]! * Math.log(t + mu[i]!); }
  return s;
};
const grid: number[] = [];
for (let e = -4; e <= 6.0001; e += 0.02) grid.push(10 ** e);
const kinds: Record<string, number> = {};
const shown: Record<string, number> = {};
for (let trial = 0; trial < 200000; trial++) {
  const n = 2 + Math.floor(unif() * 7);
  const style = Math.floor(unif() * 4);
  const y: number[] = [], mu: number[] = [];
  for (let i = 0; i < n; i++) {
    const m = style === 0 ? 0.2 + unif() * 5 : style === 1 ? 10 ** (unif() * 4 - 2) : style === 2 ? 1 + Math.floor(unif() * 3) : 10 ** (unif() * 2 - 1);
    mu.push(m);
    y.push(style === 3 ? Math.floor(unif() * 3) * Math.floor(unif() * 12) : Math.floor(unif() * unif() * 3 * (m + 1) + unif() * 1.2));
  }
  if (!y.some((v) => v > 0)) continue;
  const S = y.reduce((s, v, i) => s + (v - mu[i]!) ** 2 - v, 0);
  const sc = grid.map((t) => score(y, mu, t));
  // sign changes, ignoring values lost in rounding at large theta
  const signs: number[] = [];
  for (let k = 0; k < sc.length; k++) { const tol = 1e-13 * n; if (Math.abs(sc[k]!) > tol) { const sg = Math.sign(sc[k]!); if (signs[signs.length - 1] !== sg) signs.push(sg); } }
  const key = `S${S > 0 ? ">0" : "<=0"} signs ${signs.map((v) => (v > 0 ? "+" : "-")).join("")}`;
  kinds[key] = (kinds[key] ?? 0) + 1;
  const expected = S > 0 ? key.endsWith("signs +-") : key.endsWith("signs +");
  if (!expected && (shown[key] = (shown[key] ?? 0) + 1) <= 3) {
    const r = thetaMl(y, mu);
    const roots = sc.flatMap((v, k) => (k > 0 && Math.sign(v) !== Math.sign(sc[k - 1]!) ? [grid[k]!] : []));
    console.log(key, JSON.stringify({ y, mu: mu.map((v) => Number(v.toPrecision(5))), S, roots, thetaMl: r.theta, llAtRoots: roots.map((t) => loglik(y, mu, t)), llInf: loglik(y, mu, 1e9), scEnds: [sc[0], sc[sc.length - 1]] }));
  }
}
console.log(kinds);
