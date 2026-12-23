// 1.49.2, review 4 causalmulti C5, C7 to C11: ckmeans and classIntervals against an exhaustive search and against the
// data without the values of weight 0; naiveBayesPredict in two units; rounded dissimilarity matrices; bounds of nlminb
import { describe, expect, it } from "vitest";
import { asDist, ckmeans, classIntervals, isoMDS, naiveBayes, naiveBayesPredict, sammon } from "../src/entries/multivariate.js";
import { nlminb, optim } from "../src/entries/numerics.js";

let seed = 11;
const uniform = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
const int = (k: number): number => Math.floor(k * uniform());
const normal = (): number => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());

/** The within sum of squares of a run, about its own mean and from its own first value */
const within = (x: readonly number[], w: readonly number[]): number => {
  const total = w.reduce((s, v) => s + v, 0);
  if (total === 0) return 0;
  const m = x.reduce((s, v, i) => s + w[i]! * (v - x[0]!), 0) / total;
  return x.reduce((s, v, i) => s + w[i]! * (v - x[0]! - m) ** 2, 0);
};
/** The least sum over all partitions of the sorted values into k runs */
const least = (x: readonly number[], w: readonly number[], k: number): number => {
  const o = x.map((_, i) => i).sort((a, b) => x[a]! - x[b]!), sx = o.map((i) => x[i]!), sw = o.map((i) => w[i]!);
  let d = sx.map((_, i) => within(sx.slice(0, i + 1), sw.slice(0, i + 1)));
  for (let m = 1; m < k; m++) d = sx.map((_, i) => Math.min(Infinity, ...Array.from({ length: Math.max(0, i - m + 1) }, (_, q) => d[q + m - 1]! + within(sx.slice(q + m, i + 1), sw.slice(q + m, i + 1)))));
  return d.at(-1)!;
};
const got = (x: readonly number[], w: readonly number[], cluster: readonly number[]): number =>
  [...new Set(cluster)].reduce((s, c) => s + within(x.filter((_, i) => cluster[i] === c), w.filter((_, i) => cluster[i] === c)), 0);

describe("ckmeans", () => {
  it("finds the best partition with several far values (C10)", () => {
    const x = [-1e9, 1e9, 9.2, 46.9, 6.4, 69.6, 33.8, 57.3, 36.3], y = [3, 1, 1, 2, 2, 2, 1, 3, 2];
    expect(got(x, y, ckmeans(x, 4, { y }).cluster) / least(x, y, 4)).toBeCloseTo(1, 9);
    const value = [(i: number) => [-1e8, 0, 1e8][i % 3]! + uniform(), (i: number) => (i < 2 ? (i - 0.5) * 2e9 : Math.round(1000 * uniform()) / 10), (i: number) => (i < 2 ? -1e9 - 3 * i : Math.round(1000 * uniform()) / 10)];
    for (const f of value) for (let t = 0; t < 40; t++) {
      const v = Array.from({ length: 8 + int(12) }, (_, i) => f(i)), w = v.map(() => (t % 2 ? 1 : 1 + int(3))), k = 2 + int(3);
      expect(got(v, w, ckmeans(v, k, { y: w }).cluster)).toBeLessThanOrEqual(least(v, w, k) * (1 + 1e-6));
      const breaks = classIntervals(v, k + 1, { style: "fisher" }).brks;
      const runs = v.map((q) => breaks.slice(1, -1).filter((b) => q >= b).length);
      expect(got(v, v.map(() => 1), runs)).toBeLessThanOrEqual(least(v, v.map(() => 1), k + 1) * (1 + 1e-6));
    }
  });
  it("chooses k as without the values of weight 0 (C5, C9)", () => {
    const x = [7, 2, 6, 0, 5, 7, 4, 9, 2, 7, 7, 6, 0, 4, 3, 8, 2, 7, 7, 2, 0, 7, 2], y = [0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 3, 2, 2, 0, 2, 0, 2, 0, 2, 0, 1, 0, 1];
    expect(ckmeans(x, [1, 9], { y, estimateK: "BIC 3.4.12" }).centers).toHaveLength(2);
    expect(ckmeans([5, 9, 8, 8, 4, 1, 8, 5, 1, 3, 0], [1, 9], { y: [0, 2, 0, 0, 2, 0, 2, 0, 0, 0, 2] }).centers).toEqual([5.25]);
    for (const estimateK of ["BIC", "BIC 3.4.12"] as const) for (let t = 0; t < 300; t++) {
      const v = Array.from({ length: 10 + int(20) }, () => int(10)), w = v.map(() => (uniform() < 0.5 ? 0 : t % 3 === 0 ? 2 : 1 + int(3)));
      const keep = v.map((_, i) => i).filter((i) => w[i]! > 0);
      if (keep.length === 0) continue;
      const [a, b] = [ckmeans(v, [1, 9], { y: w, estimateK }), ckmeans(keep.map((i) => v[i]!), [1, 9], { y: keep.map((i) => w[i]!), estimateK })];
      expect(a.centers).toHaveLength(b.centers.length);
      a.centers.forEach((c, i) => expect(c).toBeCloseTo(b.centers[i]!, 9));
      expect(a.warnings).toEqual(b.warnings);
    }
  });
});

describe("naiveBayesPredict far from every class (C7)", () => {
  it("the posterior does not depend on the unit", () => {
    const at = (k: number, x: number): number => (naiveBayesPredict(naiveBayes("y ~ x", { y: ["a", "a", "a", "b", "b", "b"], x: [-1, 0, 1, -0.9, 0.1, 1.1].map((v) => v * k) }), { x: [x * k] }, { type: "raw" }) as number[][])[0]![0]!;
    for (const x of [38, 38.3, 38.45, 38.55, 38.6, 39]) for (const k of [1, 1e6, 1e-6]) {
      expect(at(k, x) * (1 + Math.exp((x ** 2 - (x - 0.1) ** 2) / 2))).toBeCloseTo(1, 9);
    }
  });
});

describe("a dissimilarity matrix with rounded triangles (C8)", () => {
  const a = Array.from({ length: 9 }, () => Array.from({ length: 4 }, () => normal()));
  const dot = (p: readonly number[], q: readonly number[]): number => p.reduce((s, v, i) => s + v * q[i]!, 0);
  const cosine = a.map((p) => a.map((q) => 1 - dot(p, q) / Math.sqrt(dot(p, p)) / Math.sqrt(dot(q, q))));
  it("is that of its lower triangle", () => {
    expect(cosine.some((r, i) => r.some((v, j) => v !== cosine[j]![i]!))).toBe(true);
    expect(isoMDS(cosine).points).toEqual(isoMDS(asDist(cosine)).points);
    expect(sammon(cosine).points).toEqual(sammon(asDist(cosine)).points);
    const wrong = cosine.map((r) => r.slice());
    wrong[0]![1]! += 1e-6;
    expect(() => isoMDS(wrong)).toThrow("must be symmetric");
    expect(() => sammon(wrong)).toThrow("must be symmetric");
  });
});

describe("the bounds of nlminb and L-BFGS-B (C11)", () => {
  it("are kept by every point evaluated and by the result", () => {
    let outside = 0;
    for (let t = 0; t < 1500; t++) {
      const n = 1 + int(4), s = Array.from({ length: n }, () => 10 ** (int(7) - 3));
      const L = s.map(() => s.map(() => normal())), c = s.map((v) => 2 * v * normal());
      const lower = s.map((v) => -v * uniform()), upper = s.map((v) => v * uniform()), start = s.map((_, i) => lower[i]! + uniform() * (upper[i]! - lower[i]!));
      const look = (x: readonly number[]): void => { if (x.some((v, i) => v < lower[i]! || v > upper[i]!)) outside++; };
      const f = (x: number[]): number => {
        look(x);
        const z = x.map((v, i) => (v - c[i]!) / s[i]!);
        return L.reduce((q, r) => q + dotOf(r, z) ** 2, 0.15 * dotOf(z, z));
      };
      look(nlminb(start, f, { lower, upper }).par);
      look(nlminb(start, f, { lower, upper, scale: s.map((v) => 1 / v) }).par);
      look(optim(start, f, { method: "L-BFGS-B", lower, upper }).par);
    }
    expect(outside).toBe(0);
  });
});
const dotOf = (a: readonly number[], b: readonly number[]): number => a.reduce((s, v, i) => s + v * b[i]!, 0);
