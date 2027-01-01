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
});
