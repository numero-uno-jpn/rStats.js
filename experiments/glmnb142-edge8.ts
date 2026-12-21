// glmnb142-edge8.ts: the lower end of thetaMl's search. Below lo = Wp / (Wp (1/min(1, ymin) + 1) + W (1400 + max y/mu))
// the score of theta must be positive (the bound in src/models/glmNb.ts, thetaMaxima): checked with the score written
// directly, at lo and below it, for random data over wide ranges (non-integer responses and weights included).
import { digamma } from "../src/entries/special.js";
let a = 271828;
const unif = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 + 1 / 8589934592; };
// (for theta << 1: digamma(y + t) - digamma(t) = 1/t + digamma(y + t) - digamma(1 + t), without the cancellation of the two)
const score = (y: number[], mu: number[], w: number[], t: number) => y.reduce((s, v, i) => s + w[i]! * ((v > 0 ? 1 / t + digamma(v + t) - digamma(1 + t) : 0) + Math.log(t) + 1 - Math.log(t + mu[i]!) - (v + t) / (mu[i]! + t)), 0);
let worst = Infinity, fails = 0, n = 0, decades = 0;
for (let trial = 0; trial < 200000; trial++) {
  const m = 1 + Math.floor(unif() * 12);
  const range = 1 + unif() * 12;
  const y: number[] = [], mu: number[] = [], w: number[] = [];
  for (let i = 0; i < m; i++) {
    mu.push(10 ** ((unif() - 0.5) * 2 * range));
    const kind = unif();
    y.push(kind < 0.3 ? 0 : kind < 0.6 ? Math.ceil(unif() * 5) : kind < 0.8 ? 10 ** ((unif() - 0.5) * 2 * range) : Math.round(10 ** (unif() * range)));
    w.push(unif() < 0.7 ? 1 : 10 ** ((unif() - 0.5) * 6));
  }
  if (!y.some((v) => v > 0)) continue;
  let [W, Wp, yMin, rMax, big] = [0, 0, Infinity, 0, 0];
  for (let i = 0; i < m; i++) { W += w[i]!; if (y[i]! > 0) { Wp += w[i]!; yMin = Math.min(yMin, y[i]!); rMax = Math.max(rMax, y[i]! / mu[i]!); } big = Math.max(big, y[i]!, mu[i]!); }
  const lo = Math.max(1e-300, Wp / (Wp * (1 / Math.min(1, yMin) + 1) + W * (1400 + rMax)));
  n++;
  decades += Math.log10((1e3 * Math.max(big, 1)) / lo);
  for (const f of [1, 0.5, 1e-1, 1e-3, 1e-10, 1e-50]) {
    const t = lo * f;
    if (!(t >= 1e-300)) continue;
    const s = score(y, mu, w, t) * t / Wp; // relative to its leading term Wp / t
    if (!(s > 0)) { if (fails++ < 5) console.log("NOT POSITIVE", JSON.stringify({ y, mu, w, lo, t, s })); }
    worst = Math.min(worst, s);
  }
}
console.log({ data: n, fails, smallestScoreTimesThetaOverWp: worst, meanDecadesOfTheGrid: decades / n });
