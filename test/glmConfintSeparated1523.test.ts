// glmConfint on a separated group (1.52.3): the finite limit of a group whose responses are all 1 was NaN for one group in
// eight, as the first step of the search (a standard error in the thousands) reached fits that stop at no maximum. The
// same data with 0 and 1 exchanged give the same limits with the signs turned. Found by rstats-fuzz (tables#1104).
import { describe, expect, it } from "vitest";
import { glm, glmConfint, qnorm } from "../src/index.js";

const quiet = <T>(f: () => T): T => f();
const rep = (v: number | string, n: number): (number | string)[] => Array.from({ length: n }, () => v);
/** Groups [ones, zeros]; the last is separated */
function data(groups: readonly (readonly [number, number])[]): { y: number[]; g: string[] } {
  return {
    y: groups.flatMap(([a, b]) => [...rep(1, a), ...rep(0, b)]) as number[],
    g: groups.flatMap(([a, b], i) => rep(`g${i}`, a + b)) as string[],
  };
}
const limits = (d: { y: number[]; g: string[] }, j: number): [number, number] => quiet(() => {
  const r = glmConfint(glm("y ~ g", d, { family: "binomial" }), { parm: [j] });
  return [r.lower[0]!, r.upper[0]!];
});
/** The limit of the last group's log odds ratio against the first from the two binomial likelihoods alone */
function exact(a: number, b: number, m: number): number {
  const ll = (t: number): number => a * t - (a + b) * Math.log1p(Math.exp(t));
  const top = ll(Math.log(a / b)), cut = (qnorm(0.975) as number) ** 2 / 2;
  // given beta: the maximum over the intercept of ll(t) + m (t + beta) - m log(1 + exp(t + beta))
  const drop = (beta: number): number => {
    const f = (t: number): number => ll(t) - m * Math.log1p(Math.exp(-(t + beta)));
    let lo = -30, hi = 30;
    const g = (Math.sqrt(5) - 1) / 2;
    for (let i = 0; i < 120; i++) { const u = hi - g * (hi - lo), v = lo + g * (hi - lo); if (f(u) > f(v)) hi = v; else lo = u; }
    return top - f((lo + hi) / 2);
  };
  let lo = -20, hi = 30;
  for (let i = 0; i < 100; i++) { const mid = (lo + hi) / 2; if (drop(mid) > cut) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

describe("glmConfint on a separated group", () => {
  it("the limits of the data found by rstats-fuzz", () => {
    const [lo, hi] = limits(data([[8, 9], [11, 8], [7, 11], [14, 0]]), 3);
    expect(hi).toBe(Infinity);
    expect(lo).toBeCloseTo(exact(8, 9, 14), 5);
  });
  it("responses all 1 and all 0 mirror each other, whatever the sizes", () => {
    for (let k = 1; k <= 3; k++) for (let m = 4; m <= 19; m += 3) for (const a of [1, 5, 9]) {
      const groups = [...Array.from({ length: k }, (_, i): [number, number] => [a + i, 8 - (i % 3)]), [m, 0] as [number, number]];
      const d = data(groups), [lo, hi] = limits(d, k), [lo0, hi0] = limits({ ...d, y: d.y.map((v) => 1 - v) }, k);
      expect([hi, lo0]).toEqual([Infinity, -Infinity]);
      expect(lo, JSON.stringify(groups)).toBeCloseTo(-hi0, 6);
      expect(lo, JSON.stringify(groups)).toBeCloseTo(exact(a, 8, m), 5);
    }
  });
  // nearly and completely separated data: the values of the profile by a fit of its own in 40 digits (decimal arithmetic)
  const rows = {
    x1: [46.7, 39.8, 36.4, 32.2, 46.6, 50.6, 45.2, 36.4, 13.7, 16.9, 59.4, 61.9, 54.3, 4.1, 63, 37.7, 19.8],
    x2: [243, 192, 210, 143, 245, 227, 200, 205, 80, 81, 272, 335, 253, 39, 288, 169, 117],
    g: ["b", "a", "d", "b", "b", "c", "d", "a", "b", "d", "b", "a", "a", "b", "b", "d", "c"],
    y: [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0],
  };
  const turned = (d: typeof rows): typeof rows => ({ ...d, y: d.y.map((v) => 1 - v) });
  const fitLimits = (d: typeof rows, j: number): [number, number] => {
    const r = glmConfint(glm("y ~ x1 + x2 + g", d, { family: "binomial" }), { parm: [j] });
    return [r.lower[0]!, r.upper[0]!];
  };
  it("completely separated data: a finite limit that was NaN, and the same with 0 and 1 exchanged", () => {
    const [lo, hi] = fitLimits(rows, 2), [lo0, hi0] = fitLimits(turned(rows), 2);
    expect([hi, lo0]).toEqual([Infinity, -Infinity]);
    expect(lo).toBeCloseTo(0.3975967, 6);
    expect(hi0).toBeCloseTo(-0.3975967, 6);
  });
  it("completely separated data: a finite limit that was infinite", () => {
    const d = {
      x1: [30.8, 53.7, 24.5, 38, 44.9, 29.8, 61.6, 48.8, 40.4, 32.4, 26.9, 44.9, 24, 13.7, 53.3, 37.9, 55.8, 66.1, 72, 63.5],
      x2: [140, 270, 98, 217, 241, 131, 335, 255, 202, 179, 115, 221, 140, 70, 277, 196, 309, 311, 370, 337],
      g: ["b", "a", "b", "b", "b", "d", "d", "b", "a", "a", "d", "a", "a", "d", "c", "c", "d", "b", "c", "d"],
      y: [0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1, 1],
    };
    const [lo, hi] = fitLimits(d, 0), [lo0, hi0] = fitLimits(turned(d), 0);
    expect([lo, hi0]).toEqual([-Infinity, Infinity]);
    expect(hi).toBeCloseTo(-7.9693199, 5);
    expect(lo0).toBeCloseTo(7.9693199, 5);
  });
  it("nearly separated data whose restricted fits stop at no maximum", () => {
    const d = {
      x1: [42.4, 66.5, 59.6, 54.1, 52.1, 42.1, 43.6, 44.3, 68.5, 11.1, 64.9, 45.9, 48.1, 66.8, 40.8, 43.6, 47.1],
      x2: [159, 327, 335, 291, 276, 103, 191, 227, 346, 56, 281, 268, 216, 273, 228, 165, 239],
      g: ["low", "low", "low", "low", "low", "control", "control", "control", "high", "high", "high", "high", "mid", "mid", "mid", "mid", "mid"],
      y: [0, 1, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1],
    };
    const q = glmConfint(glm("y ~ x1 + x2 + g", d, { family: "binomial" }), { level: 0.99, parm: [0] });
    expect(q.upper[0]).toBe(Infinity);
    expect(q.lower[0]).toBeCloseTo(-200.672528, 4);
  });
  it("completely separated data: limits that were finite where the profile never reaches the cutoff", () => {
    for (let seed = 1; seed <= 6; seed++) {
      let s = seed * 7919;
      const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
      const x = Array.from({ length: 18 }, () => Math.round(1000 * (u() + u() + u())) / 10), g = x.map(() => "abc"[Math.floor(u() * 3)]!);
      const y = x.map((v) => (v > 150 ? 1 : 0)), d = { x, g, y };
      if (new Set(g).size < 3) continue;
      const a = glmConfint(glm("y ~ x + g", d, { family: "binomial" })), b = glmConfint(glm("y ~ x + g", { ...d, y: y.map((v) => 1 - v) }, { family: "binomial" }));
      const near = (p: number, q: number): boolean => p === q || Math.abs(p - q) <= 1e-5 * Math.abs(p);
      a.lower.forEach((v, j) => expect(near(v, -b.upper[j]!), `${seed} lower ${j}: ${v} ${-b.upper[j]!}`).toBe(true));
      a.upper.forEach((v, j) => expect(near(v, -b.lower[j]!), `${seed} upper ${j}: ${v} ${-b.lower[j]!}`).toBe(true));
      // the slope of a completely separating predictor: a finite lower limit above 0 and no upper one
      expect(a.lower[1]!).toBeGreaterThan(0);
      expect(a.upper[1]).toBe(Infinity);
    }
  });
  it("a poisson group of zeros: a finite upper limit, where the deviance without the group rises by the cutoff squared", () => {
    // tables#11700019772: the iterations to the last digit took the coefficient to -1e146
    const d = {
      x1: [26.6, 23.8, 21.8, 24.7, 27.9, 23.2, 28.9, 23, 22.4, 28.2, 28.2, 28.3, 32.4, 22.4, 28, 25.1, 29.4, 27.9],
      x2: [5.9, 9.6, 4.6, 8.9, 8.4, 6.6, 8.2, 8.4, 8.6, 4.4, 4.2, 6.9, 9, 6.1, 8.4, 9.7, 9.4, 6.6],
      g: ["high", "mid", "high", "control", "low", "low", "high", "high", "low", "control", "low", "high", "control", "mid", "control", "mid", "control", "high"],
      y: [3, 0, 2, 0, 0, 0, 4, 4, 2, 1, 1, 3, 1, 0, 1, 0, 0, 0],
    };
    const q = glmConfint(glm("y ~ x1 + x2 + g", d, { family: "poisson" }), { parm: [5] });
    expect(q.lower[0]).toBe(-Infinity);
    const o = { x1: d.x1, x2: d.x2, y: d.y, low: d.g.map((v) => Number(v === "low")), high: d.g.map((v) => Number(v === "high")), off: d.g.map((v) => (v === "mid" ? q.upper[0]! : 0)) };
    const rest = d.g.map((v) => Number(v !== "mid"));
    const at = glm("y ~ x1 + x2 + low + high + offset(off)", o, { family: "poisson", epsilon: 1e-12 }).deviance;
    const none = glm("y ~ x1 + x2 + low + high", o, { family: "poisson", epsilon: 1e-12, weights: rest }).deviance;
    expect(Math.sqrt(at - none)).toBeCloseTo(qnorm(0.975) as number, 6);
  });

  it("a fit whose coefficients of 4e14 cancel: its deviance is below the least one (tables#11900011868)", () => {
    // every limit was NaN; those of the data with 0 and 1 exchanged were found
    const d = {
      x1: [132, 136, 129, 125, 115, 115, 137, 126, 136, 141, 103, 84, 118, 128, 134, 144, 152, 127, 134, 123, 95],
      x2: [119, 132, 122, 126, 134, 124, 133, 130, 116, 134, 97, 100, 116, 124, 130, 135, 155, 134, 120, 128, 106],
      g: [..."CCCCCCCCDDDDDBBBBAAAA"], y: [1, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0],
    };
    const q = glmConfint(glm("y ~ x1 + x2 + g", d, { family: "binomial" }));
    const e = glmConfint(glm("y ~ x1 + x2 + g", { ...d, y: d.y.map((v) => 1 - v) }, { family: "binomial" }));
    const same = (a: number, b: number): void => { if (Number.isFinite(a)) expect(Math.abs(a - b)).toBeLessThan(1e-4 * Math.abs(a)); else expect(a).toBe(b); };
    q.lower.forEach((v, j) => same(v, -e.upper[j]!));
    q.upper.forEach((v, j) => same(v, -e.lower[j]!));
    expect(q.lower[1]).toBeCloseTo(-0.41823125, 6);
    expect(q.lower[0]).toBe(-Infinity);
    expect(q.upper[5]).toBe(Infinity);
  });
  // tables#12200588818: in 20 of 49 orders of these rows the upper limit of placebo was NaN, as the means of a poisson fit far
  // out in the profile overflowed (e^1000) before the other columns brought the predictor back, which ended the search
  it("has the same limits in any order of the rows, where the means overflow far out (poisson)", () => {
    const d = {
      x1: [5.39, 5.39, 5.09, 5.57, 5.95, 5.67, 5.22, 6.8, 4.9, 4.74, 5.5, 4.79, 3.86, 5.05, 5.57],
      g: ["placebo", "drug2", "drug", "drug3", "placebo", "drug2", "placebo", "drug", "drug2", "drug3", "drug3", "drug", "drug3", "drug3", "drug2"],
      y: [0, 2, 0, 0, 0, 1, 0, 0, 2, 1, 1, 0, 3, 0, 0],
    };
    for (const order of [d.y.map((_, i) => i), [0, 9, 12, 1, 7, 8, 10, 3, 5, 13, 2, 6, 14, 4, 11], [7, 11, 13, 9, 10, 0, 12, 2, 4, 14, 6, 1, 3, 8, 5]]) {
      const q = glmConfint(glm("y ~ x1 + g", { x1: order.map((i) => d.x1[i]!), g: order.map((i) => d.g[i]!), y: order.map((i) => d.y[i]!) }, { family: "poisson" }));
      expect([q.lower[4], q.upper[4]]).toEqual([-Infinity, Infinity]);
      expect(q.upper[0]).toBeCloseTo(10.895258, 5);
      expect(q.lower[2]).toBeCloseTo(0.6115383, 5);
      expect(q.upper[2]).toBe(Infinity);
      expect(q.lower[3]).toBeCloseTo(-0.6260819, 5);
    }
  });
});
