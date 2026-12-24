// K2 (experiments/fix1492/K/findings.md): the minimum of the check loss does not depend on the origin or the unit of a
// covariate. The expected value is the smallest loss over all vertices (p rows fitted exactly) of the data as given.
import { describe, expect, it } from "vitest";
import { rq, rqSummary } from "../src/models/rq.js";

let state = 11;
const random = (): number => (state = (state * 16807) % 2147483647) / 2147483647;

function solve(a: number[][], b: number[]): number[] | undefined {
  const n = b.length, m = a.map((r, i) => [...r, b[i]!]);
  for (let k = 0; k < n; k++) {
    let at = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(m[i]![k]!) > Math.abs(m[at]![k]!)) at = i;
    if (Math.abs(m[at]![k]!) < 1e-9) return undefined;
    [m[k], m[at]] = [m[at]!, m[k]!];
    for (let i = 0; i < n; i++) {
      if (i === k) continue;
      const f = m[i]![k]! / m[k]![k]!;
      for (let j = k; j <= n; j++) m[i]![j]! -= f * m[k]![j]!;
    }
  }
  return m.map((r, i) => r[n]! / r[i]!);
}

function smallestLoss(x: number[][], y: number[], w: number[], tau: number): number {
  const p = x[0]!.length;
  let best = Infinity;
  const pick = (from: number, rows: number[]): void => {
    if (rows.length === p) {
      const b = solve(rows.map((i) => x[i]!), rows.map((i) => y[i]!));
      if (b === undefined) return;
      let loss = 0;
      for (let i = 0; i < y.length; i++) {
        const r = y[i]! - x[i]!.reduce((s, v, j) => s + v * b[j]!, 0);
        loss += w[i]! * r * (tau - (r < 0 ? 1 : 0));
      }
      best = Math.min(best, loss);
      return;
    }
    for (let i = from; i < y.length; i++) pick(i + 1, [...rows, i]);
  };
  pick(0, []);
  return best;
}

interface Design { formula: string; columns: (a: number, b: number) => number[] }
const designs: Design[] = [
  { formula: "y ~ x", columns: (a) => [1, a] },
  { formula: "y ~ x + w", columns: (a, b) => [1, a, b] },
  { formula: "y ~ x + w - 1", columns: (a, b) => [a, b] },
];
const moves: [string, (v: number) => number, boolean][] = [
  ["as it is", (v) => v, true], ["+100", (v) => v + 100, false], ["+2000", (v) => v + 2000, false], ["+45000", (v) => v + 45000, false],
  ["+2.46e6", (v) => v + 2.46e6, false], ["x 1e-6", (v) => v * 1e-6, true], ["x 1e-3", (v) => v * 1e-3, true], ["x 1e6", (v) => v * 1e6, true],
];

describe("rq br reaches the minimum whatever the origin and unit of a covariate", () => {
  for (const [label, move, linearOnly] of moves) {
    it(label, () => {
      state = 11;
      const misses: string[] = [];
      for (let set = 0; set < 120; set++) {
        const design = designs[linearOnly ? set % 3 : set % 2]!;
        const n = 8 + (set % 7), ties = set % 4 === 0, weighted = set % 5 === 0;
        const tau = [0.1, 0.25, 0.5, 0.75, 0.9][Math.floor(random() * 5)]!;
        const x = Array.from({ length: n }, () => ties ? Math.floor(random() * 5) + 1 : Math.round((30 + 16 * (random() - 0.5)) * 10) / 10);
        const w = Array.from({ length: n }, () => Math.round((10 + 6 * (random() - 0.5)) * 10) / 10);
        const y = x.map((v, i) => ties ? Math.floor(random() * 4) : Math.round((20 + 0.4 * v + 0.2 * w[i]! + 8 * (random() - 0.5)) * 10) / 10);
        const weights = x.map(() => weighted ? 1 + Math.floor(random() * 3) : 1);
        // the loss of the model of x + k is that of the model of x where there is an intercept
        const moved = x.map(move);
        const best = smallestLoss(x.map((v, i) => design.columns(linearOnly ? moved[i]! / (move(1) - move(0)) : v, w[i]!)), y, weights, tau);
        const fit = rq(design.formula, { y, x: moved, w }, { tau, weights });
        if (!((fit.rho as number) <= best * (1 + 1e-7) + 1e-9)) misses.push(`set ${set} tau ${tau}: ${String(fit.rho)} for ${best}`);
      }
      expect(misses).toEqual([]);
    });
  }

  it("interactions with a covariate far from 0", () => {
    state = 5;
    for (let set = 0; set < 40; set++) {
      const n = 14, x = Array.from({ length: n }, () => Math.round((30 + 16 * (random() - 0.5)) * 10) / 10);
      const z = x.map((_, i) => i % 2), y = x.map((v, i) => Math.round((20 + 0.4 * v + 2 * z[i]! + 8 * (random() - 0.5)) * 10) / 10);
      const best = smallestLoss(x.map((v, i) => [1, v, z[i]!, v * z[i]!]), y, x.map(() => 1), 0.25);
      for (const k of [2000, 45000]) {
        expect(rq("y ~ x * z", { y, x: x.map((v) => v + k), z }, { tau: 0.25 }).rho).toBeLessThanOrEqual(best * (1 + 1e-7));
      }
    }
  });

  it("nid standard errors of the slopes are those of the unmoved covariates", () => {
    state = 3;
    const n = 60, x = Array.from({ length: n }, () => Math.round((30 + 16 * (random() - 0.5)) * 10) / 10);
    const w = x.map(() => 1 + Math.floor(random() * 4)), y = x.map((v) => Math.round((20 + 0.4 * v + 8 * (random() - 0.5)) * 10) / 10);
    for (const tau of [0.25, 0.5, 0.75]) {
      const se = (k: number) => rqSummary(rq("y ~ x + w", { y, x: x.map((v) => v + k), w }, { tau }), { se: "nid" }).coefficients.slice(1).map((c) => c.stdError);
      const base = se(0);
      for (const k of [100, 2000, 45000]) se(k).forEach((v, j) => expect(v / base[j]!).toBeCloseTo(1, 6));
    }
  });
});
