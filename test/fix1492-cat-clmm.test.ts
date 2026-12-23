// The likelihood of a scalar random term is the product over the groups of one-dimensional integrals: the expected
// value is computed here by the trapezoidal rule, at the fit's own parameters.
import { describe, expect, it } from "vitest";
import { clmm } from "../src/entries/mixed.js";

const d = { y: [] as string[], s: [] as string[], x: [] as number[] };
let q = 5;
const u = (): number => {
  q = (Math.imul(q, 1664525) + 1013904223) >>> 0;
  return (q + 0.5) / 2 ** 32;
};
for (let i = 0; i < 120; i++) {
  d.s.push(`s${i % 12}`);
  d.x.push(i % 5 === 0 ? 0 : Math.round((u() * 4 - 2) * 100) / 100);
  const e = Math.log(u() / (1 - u() * 0.999));
  const v = ((i % 12) - 5.5) / 5 * d.x[i]! + e;
  d.y.push(v < -0.5 ? "a" : v < 0.8 ? "b" : "c");
}
const levels = { y: ["a", "b", "c"] };

describe("clmm with a slope and no intercept, by quadrature", () => {
  for (const nAGQ of [5, 20, -20]) {
    it(`rows with x = 0 are in the likelihood (nAGQ ${nAGQ})`, () => {
      const f = clmm("y ~ 1 + (0 + x | s)", d, { nAGQ, levels });
      const sd = f.stDev[0]!;
      const thr = Object.values(f.alpha);
      const F = (t: number): number => 1 / (1 + Math.exp(-t));
      let logLik = 0;
      for (let g = 0; g < 12; g++) {
        const rows = d.s.flatMap((s, i) => (s === `s${g}` ? [i] : []));
        let sum = 0;
        const h = 0.01;
        for (let z = -10; z <= 10; z += h) {
          let p = Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
          for (const i of rows) {
            const k = levels.y.indexOf(d.y[i]!);
            const eta = sd * z * d.x[i]!;
            p *= (k === 2 ? 1 : F(thr[k]! - eta)) - (k === 0 ? 0 : F(thr[k - 1]! - eta));
          }
          sum += p * h;
        }
        logLik += Math.log(sum);
      }
      expect(f.logLik).toBeCloseTo(logLik, 1);
      expect(f.logLik).toBeCloseTo(clmm("y ~ 1 + (0 + x | s)", d, { levels }).logLik, 0);
    });
  }
});
