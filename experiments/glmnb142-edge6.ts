// glmnb142-edge6.ts: the rewritten thetaMl (the search over a grid of log theta) on inputs at the ends of the doubles:
// does it return, and what. Log: experiments/glmnb142-log.md, section 4.
import { thetaMd, thetaMl, thetaMm } from "../src/entries/regression.js";
const sig = (v: unknown): unknown => (typeof v === "number" ? Number(v.toPrecision(10)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sig(x)])) : v);
function t(label: string, f: () => unknown): void {
  const t0 = performance.now();
  try { console.log(label, JSON.stringify(sig(f()), (_k, v) => (typeof v === "number" && !Number.isFinite(v) ? String(v) : v)), `${(performance.now() - t0).toFixed(1)}ms`); }
  catch (e) { console.log(label, "ERROR", (e as Error).message.slice(0, 150), `${(performance.now() - t0).toFixed(1)}ms`); }
}
const cases: Record<string, [number[], number[], number[]?]> = {
  "mu 1e-300, y > 0": [[1, 0, 3, 0], [1e-300, 1e-300, 1e-300, 1e-300]],
  "mu 1e-300 and 1e300": [[1, 0, 3, 5], [1e-300, 1e300, 1e-300, 1e300]],
  "y 1e300, mu 1e-300": [[1e300, 0, 3e300], [1e-300, 1e-300, 1e-300]],
  "y 1e300, mu 1e300": [[1e300, 0, 3e300], [1e300, 1e300, 1e300]],
  "y tiny non-integer": [[1e-5, 3e-5, 0, 2e-4], [5e-5, 5e-5, 5e-5, 5e-5]],
  "y 1e-300": [[1e-300, 3e-300, 0, 2e-300], [1e-300, 1e-300, 1e-300, 1e-300]],
  "one observation": [[7], [3]],
  "one observation, y = mu": [[3], [3]],
  "two observations": [[0, 9], [3, 3]],
  "y = mu": [[1, 4, 2, 8], [1, 4, 2, 8]],
  "max double": [[Number.MAX_VALUE, 1, 0], [Number.MAX_VALUE, 1, 1]],
  "min double mu": [[1, 2, 0], [5e-324, 5e-324, 5e-324]],
  "weights 1e-308 and 1e308": [[0, 9, 2, 31, 5], [4, 6, 5, 9, 7], [1e-308, 1e308, 1e-308, 1e308, 1]],
  "weights subnormal": [[0, 9, 2, 31, 5], [4, 6, 5, 9, 7], [5e-324, 5e-324, 5e-324, 5e-324, 5e-324]],
  "mixed scales": [[0, 1, 1e8, 3, 1e15, 0, 2], [0.01, 1, 1e8, 1e-6, 2e15, 1e10, 5]],
  "n = 2000, y in 0..3": [Array.from({ length: 2000 }, (_, i) => i % 4), Array.from({ length: 2000 }, (_, i) => 0.5 + (i % 7) / 3)],
};
for (const [k, [y, mu, w]] of Object.entries(cases)) {
  const o = w === undefined ? {} : { weights: w };
  t(`ml ${k}`, () => thetaMl(y, mu, o));
  t(`md ${k}`, () => thetaMd(y, mu, Math.max(1, y.length - 1), o));
  t(`mm ${k}`, () => thetaMm(y, mu, Math.max(1, y.length - 1), o));
}
