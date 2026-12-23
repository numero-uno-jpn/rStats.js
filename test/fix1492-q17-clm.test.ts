// 1.49.2, round 5 O3, O4. With a scale part the likelihood can have several maxima with a coefficient held. A finite limit
// has the likelihood-ratio statistic of the level. Expected: the own likelihood below, minimised from several starts
import { describe, expect, it } from "vitest";
import { optim, pnorm, setWarningHandler, type DataFrame } from "../src/index.js";
import { clm, clmConfint } from "../src/entries/regression.js";

interface Data { y: number[]; x: number[]; g: number[] }
// the first two are the reviewer's sets of 20, the third a set of 40
const A: Data = {"y":[3,3,3,3,2,3,2,1,1,3,3,1,3,3,3,3,3,3,3,3],"x":[0.540579,2,1,0.642211,0,1,1,-1.329978,-1.21629,2,-0.464346,0.193875,3,-0.054145,-0.404907,2,0.966865,1,1,3],"g":[0,1,0,1,0,0,0,1,1,1,0,1,1,0,1,0,0,1,0,1]};
const B: Data = {"y":[3,3,1,3,3,2,3,3,3,1,3,1,3,3,2,3,2,3,3,1],"x":[1,1,-1.054062,1.099207,2,-0.438171,1,2,-0.25492,-1.900108,1,-0.044786,1,3,0.367434,2,0.737616,2,-0.104678,-0.34032],"g":[0,1,1,0,0,1,0,1,1,1,0,0,1,0,1,1,0,0,1,1]};
const C: Data = {"y":[2,3,3,2,1,2,2,3,2,3,3,2,2,3,3,1,2,2,2,3,3,1,1,2,2,2,2,3,3,2,2,2,2,3,3,2,2,3,1,3],"x":[1.354645,1.629452,0,-1.019257,-0.05011,-0.021189,0,-0.915872,2,0,2.101679,3,1,1,3,0,1,-1.109588,0,0.137867,3,0.667276,0,2,1,3,2,0.463312,-1.081,2,1,-0.323509,0,1.061605,1.751193,1.286597,-0.861144,1,2,1],"g":[1,1,1,0,0,1,0,1,1,0,1,0,1,0,1,0,0,1,0,0,1,0,0,0,1,1,0,1,1,1,1,1,0,0,0,1,1,1,0,1]};
const LEVEL = 3.841458820694124;

/** The likelihood-ratio statistic of a probit model y ~ x + g with the scale s, coefficient k (2: x, 3: g, 4: scale) held at v; the lowest of several searches */
function statistic(d: Data, s: number[], logLik: number, k: number, v: number, near: number[][]): number {
  const nll = (p: readonly number[]): number => {
    let sum = 0;
    d.y.forEach((y, i) => {
      const sd = Math.exp(p[4]! * s[i]!), e = p[2]! * d.x[i]! + p[3]! * d.g[i]!, t = [-Infinity, p[0]!, p[0]! + Math.exp(p[1]!), Infinity];
      const [lo, hi] = [(t[y - 1]! - e) / sd, (t[y]! - e) / sd];
      const q = lo > 0 ? (pnorm(-lo) as number) - (pnorm(-hi) as number) : (pnorm(hi) as number) - (pnorm(lo) as number);
      sum -= q > 0 ? Math.log(q) : -1e4;
    });
    return sum;
  };
  const free = [0, 1, 2, 3, 4].filter((j) => j !== k);
  const f = (q: readonly number[]): number => { const p = [0, 0, 0, 0, 0]; p[k] = v; free.forEach((j, i) => { p[j] = q[i]!; }); return nll(p); };
  let best = Infinity;
  for (const start of [...near, [0, 0, 0, 0, 0], [0, 0, 0, 0, -3], [0, 0, 0, 0, 3]]) {
    let q = free.map((j) => start[j]!);
    for (let m = 0; m < 4; m++) {
      const o = optim(q, f, { method: "Nelder-Mead", control: { maxit: 2000, reltol: 1e-13 } });
      q = Array.from(o.par);
      best = Math.min(best, o.value);
    }
  }
  return 2 * (best + logLik);
}

const run = (d: Data, scale: string) => {
  const data = { ...d, y: d.y.map((v) => `L${v}`) } as unknown as DataFrame;
  setWarningHandler(() => {});
  try {
    const fit = clm("y ~ x + g", data, { scale, link: "probit" }), ci = clmConfint(fit);
    const [t1, t2, x, g, z] = Object.values(fit.coefficients).map(Number) as [number, number, number, number, number];
    return { fit, ci, at: [t1, Math.log(t2 - t1), x, g, z] };
  } finally {
    setWarningHandler(null);
  }
};

describe("clmConfint with a scale model: the limits have the statistic of the level (O3)", () => {
  it("the lower limit of x, whose interval holds 0", () => {
    const { fit, ci, at } = run(A, "~ g"), lower = ci.values[0]![0]!;
    expect(lower).toBeCloseTo(-0.58795, 4);
    const near = [at, [-6.6, 1.75, 0, 1.5e7, 17.2], [-8.6, 2.07, 0, 1.6e7, 17.2]];
    expect(statistic(A, A.g, fit.logLik, 2, lower, near)).toBeCloseTo(LEVEL, 2);
    expect(statistic(A, A.g, fit.logLik, 2, 0.0746, near)).toBeLessThan(2.3);
  });
  it("the upper limit of g, on the way from the estimates in short steps", () => {
    const { fit, ci, at } = run(B, "~ x"), upper = ci.values[1]![1]!;
    expect(upper).toBeCloseTo(5.949, 2);
    expect(statistic(B, B.x, fit.logLik, 3, upper, [at, [1.767, 2.0538, 9.5646, 0, -10.5452]])).toBeCloseTo(LEVEL, 1);
    expect(statistic(B, B.x, fit.logLik, 3, 4.04, [at, [1.4607, 1.6242, 6.5359, 0, -8.2888]])).toBeLessThan(2.4);
  });
  it("a group whose scale runs to 0", () => {
    const { ci } = run(C, "~ g");
    expect(ci.values[1]![1]).toBeCloseTo(1.22235, 4);
  });
});

it("no jump is reported where there is none (O4)", () => {
  const { ci } = run(A, "~ g");
  expect(ci.warnings.filter((w) => w.includes("jumps"))).toEqual([]);
  expect(ci.rows[1]).toBe("g");
  expect(ci.values[1]!.every((v) => !Number.isFinite(v))).toBe(true);
});
