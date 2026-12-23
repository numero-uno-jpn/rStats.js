// 1.49.2, block P5, R1, R2, R6, R7: rq returns a minimum of the check loss for squares and products of covariates far
// from 0 (years, epoch milliseconds). The expected value is the least loss over all elemental subsets, computed on the
// covariate about its origin: the same model, so the same minimum.
import { describe, expect, it } from "vitest";
import { rq } from "../src/models/rq.js";

let state = 7;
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
function smallestLoss(x: number[][], y: number[], tau: number, w: number[] = y.map(() => 1)): number {
  let best = Infinity;
  const pick = (from: number, rows: number[]): void => {
    if (rows.length === x[0]!.length) {
      const b = solve(rows.map((i) => x[i]!), rows.map((i) => y[i]!));
      if (b === undefined) return;
      best = Math.min(best, y.reduce((s, v, i) => {
        const r = v - x[i]!.reduce((t, u, j) => t + u * b[j]!, 0);
        return s + w[i]! * r * (tau - (r < 0 ? 1 : 0));
      }, 0));
      return;
    }
    for (let i = from; i < y.length; i++) pick(i + 1, [...rows, i]);
  };
  pick(0, []);
  return best;
}
const years = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe("rq reaches the minimum on nearly parallel columns", () => {
  it("epoch milliseconds (R1)", () => {
    const x = [1568592000000, 1471564800000, 1445472000000, 1482364800000, 1558051200000, 1570060800000, 1498780800000, 1542672000000, 1540252800000, 1497052800000, 1575331200000, 1469404800000];
    const y = [4, 1, 2, 4, 3, 3, 4, 4, 2, 4, 3, 1], z = [0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1];
    for (const method of ["br", "fn"] as const) expect(rq("y~x+z", { x, y, z }, { tau: 0.75, method }).rho).toBeCloseTo(3.25, 8);
    const far = [2004, 2000, 2004, 2002, 2000, 2000, 2001, 2004, 2004, 2004, 2001, 2000].map((v) => v * 1e6);
    expect(rq("y~x+z", { x: far, y: [4, 2, 5, 5, 2, 3, 3, 5, 4, 4, 1, 3], z: [1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 1, 1] }, { tau: 0.9 }).rho).toBeCloseTo(1.2, 8);
  });
  it.each([
    [2015, 2024, [4.9, 3.6, 3.3, 4.4, 4.2, 2.6, 5.8, 3.9, 4.9, 4.2]],
    [2010, 2015, [4.7, 2.4, 4.2, 3, 5.5, 3.8]],
    [2015, 2024, [5.6, 3.3, 0.8, 2.6, 4, 4.3, 4.4, 4.9, 3, 5.1]],
    [2015, 2024, [3.7, 4.5, 3.4, 2.4, 5, 1.7, 4, 3.6, 5.1, 4.5]],
    [1990, 2020, [3.8, 4.2, 4.9, 3.5, 4.3, 4, 3.8, 3.7, 3.4, 4.7, 4.6, 4, 4.2, 4.7, 3.2, 4.8, 4.8, 5.1, 4.5, 4, 3.2, 2.9, 2.3, 1.4, 1.9, 2.1, 1.8, 1.7, -0.7, 0.7, -1.6]],
  ])("a quadratic in the years %d to %d (R1, R2, R6, R7)", (from, to, y) => {
    const x = years(from, to), best = smallestLoss(x.map((v) => [1, v - from, (v - from) ** 2]), y, 0.5);
    for (const method of ["br", "fn"] as const) {
      const fit = rq("y~x+I(x^2)", { x, y }, { tau: 0.5, method });
      expect((fit.rho as number) / best).toBeCloseTo(1, 7);
      expect(fit.warnings.filter((w) => w !== "Solution may be nonunique")).toEqual([]);
    }
  });
  it("random data: squares and products, origins, units, ties, weights and methods", () => {
    const misses: string[] = [];
    for (let set = 0; set < 240; set++) {
      const product = set % 2 === 0, n = 8 + (set % 5), ties = set % 3 === 0;
      const a = Array.from({ length: n }, () => (ties ? Math.floor(random() * 5) : Math.round(random() * 400) / 100)), z = a.map((_, i) => i % 2);
      if (new Set(a).size < 4) continue;
      const y = a.map((v) => (ties ? Math.floor(v + random() * 5) : v + Math.round(random() * 500) / 100));
      const w = a.map(() => (set % 4 === 0 ? 1 + Math.floor(random() * 3) : 1)), tau = [0.1, 0.25, 0.5, 0.75, 0.9, random()][set % 6]!;
      const [origin, unit] = ([[0, 1], [2000, 1], [45000, 1], [17000, 864e5], [2000, 1e-6], [2000, 1e6]] as const)[Math.floor(random() * 6)]!;
      const x = a.map((v) => (v + origin) * unit);
      const best = smallestLoss(a.map((v, i) => (product ? [1, v, z[i]!, v * z[i]!] : [1, v, v * v])), y, tau, w);
      if (!Number.isFinite(best)) continue;
      for (const method of ["br", "fn"] as const) {
        const rho = rq(product ? "y~x*z" : "y~x+I(x^2)", { x, y, z }, { tau, method, weights: w }).rho as number;
        // (at 45000 the rounding of x^2 itself is 1e-7 of a unit)
        if (!(rho <= best + 1e-5 * Math.max(best, 0.1))) misses.push(`${set} ${method} ${origin} ${unit}: ${rho} for ${best}`);
      }
    }
    expect(misses).toEqual([]);
  }, 60000);
  it("a dependent column is still an error", () => {
    const x = years(2015, 2024), y = x.map((v) => (v * 7) % 5);
    expect(() => rq("y~x+u", { x, y, u: x.map((v) => 3 * v - 1) })).toThrow("singular design matrix");
  });
});
