// 1.49.2, round 4 O3 to O5: a Set's forEach, and the root of powerPropTest
import { describe, expect, it } from "vitest";
import * as stats from "../src/index.js";
import { powerPropTest, tTest } from "../src/index.js";
import * as htest from "../src/entries/tests.js";
import { isoreg } from "../src/smoothing/ksmooth.js";

const a = [1.2, 3.4, 2.2, 5.1, 4.4, 3.9], b = [2.1, 3.3, 4.7, 1.9, 3.8, 2.6], m = [[8, 2], [3, 9]], k = [[5, 4], [2, 8]];
const all = { ...stats, ...htest, isoreg } as unknown as Record<string, (...z: unknown[]) => unknown>;
const text = (v: unknown): string => JSON.stringify(v, (_, q: unknown) => (typeof q === "number" && !Number.isFinite(q) ? String(q) : q));
const collect = (each: (f: (...z: unknown[]) => void) => void, name: string): string[] => {
  const out: string[] = [];
  each((...z) => out.push(text(all[name]!(...z))));
  return out;
};

describe("a Set's forEach calls f(x, x, set) (O3)", () => {
  it.each([
    ["pnorm", [1, 2]], ["poissonTest", [3, 7]], ["median", [a, b]], ["mean", [a, b]], ["sd", [a, b]], ["variance", [a, b]], ["pnorm", [a, b]],
    ["pAdjust", [[0.01, 0.2], [0.03, 0.5]]], ["bartlettTest", [[a, b], [b, a]]], ["tTest", [a, b]], ["wilcoxTest", [a, b]], ["isoreg", [a, b]],
    ["cor", [m, k]], ["cov", [m, k]], ["friedmanTest", [m, k]], ["mcnemarTest", [m, k]], ["propTest", [m, k]], ["quadeTest", [m, k]], ["chisqTest", [m, k]],
  ] as [string, unknown[]][])("%s gives f(x), as do an array and a Map", (name, values) => {
    const expected = values.map((v) => text(all[name]!(v)));
    expect(collect((f) => new Set(values).forEach(f), name)).toEqual(expected);
    if (name !== "tTest" && name !== "wilcoxTest" && !["chisqTest", "bartlettTest", "cor", "cov", "friedmanTest", "mcnemarTest", "propTest", "quadeTest"].includes(name)) {
      expect(collect((f) => values.forEach(f), name)).toEqual(expected);
    }
  });
  it("no sample is compared with itself, and no key is taken for labels", () => {
    for (const name of ["cohensD", "hedgesG"]) {
      expect(() => new Set([a, b]).forEach((...z) => all[name]!(...z))).toThrow("not a Set");
      expect(() => new Map([["a", a]]).forEach((...z) => all[name]!(...z))).toThrow("must be an array of numbers");
    }
    for (const name of ["kruskalTest", "gamesHowellTest", "dunnTest"]) {
      expect(() => new Set([[a, b]]).forEach((...z) => all[name]!(...z))).toThrow("not a Set");
      expect(() => new Map([["a", [a, b]]]).forEach((...z) => all[name]!(...z))).toThrow("not a string");
    }
    expect(() => tTest(a, b, new Set([1]) as never)).toThrow("not a Set");
  });
});

describe("powerPropTest finds every root in [0, 1] (O4, O5)", () => {
  // the power from the formula of power.prop.test, not strict
  const { pnorm, qnorm } = stats;
  const power = (n: number, p: number, q: number, sig: number, sides: number): number => {
    const z = qnorm(1 - sig / sides) as number;
    return pnorm((Math.sqrt(n) * Math.abs(p - q) - z * Math.sqrt((p + q) * (1 - (p + q) / 2))) / Math.sqrt(p * (1 - p) + q * (1 - q))) as number;
  };
  it("where the search of R finds no sign change", () => {
    const r = powerPropTest({ n: 10, p1: 0.96, power: 0.8 });
    expect(r.p2).toBeCloseTo(0.4124, 2);
    expect(power(10, 0.96, r.p2, 0.05, 2)).toBeCloseTo(0.8, 8);
    expect(r.warnings).toEqual(["No p2 in [p1, 1] can be found to achieve the desired power"]);
    expect(powerPropTest({ n: 100, p2: 0.02, power: 0.3 }).p1).toBeCloseTo(0.06, 1);
    expect(() => powerPropTest({ n: 2, p1: 0.5, power: 0.99 })).toThrow("No p2 in [0, 1] can be found");
  });
  it("is found wherever there is one, with the warning on the other side only", () => {
    for (const n of [3, 10, 40, 100]) for (const known of [0.02, 0.05, 0.3, 0.5, 0.8, 0.95, 0.96, 0.97]) for (const target of [0.3, 0.8, 0.9]) for (const sides of [1, 2]) {
      const at = `${n} ${known} ${target} ${sides}`;
      const roots = (lo: number, hi: number): number => {
        let count = 0, before = NaN;
        for (let i = 0; i <= 2000; i++) {
          const now = Math.sign(power(n, lo + ((hi - lo) * i) / 2000, known, 0.05, sides) - target);
          if (before * now < 0) count++;
          if (!Number.isNaN(now)) before = now;
        }
        return count;
      };
      for (const name of ["p1", "p2"] as const) {
        const [proper, other] = name === "p1" ? [roots(0, known), roots(known, 1)] : [roots(known, 1), roots(0, known)];
        const call = () => powerPropTest({ n, power: target, alternative: sides === 1 ? "one.sided" : "two.sided", ...(name === "p1" ? { p2: known } : { p1: known }) });
        if (proper + other === 0) continue;
        const r = call();
        expect(Math.abs(power(n, r[name], known, 0.05, sides) - target), at).toBeLessThan(0.002);
        expect(name === "p1" ? r.p1 <= known : r.p2 >= known, at).toBe(proper > 0);
        expect(r.warnings.length, at).toBe(proper > 0 ? 0 : 1);
      }
    }
  });
});
