// aov of samples (its aovSummary), TukeyHSD and zTest against R (oracle/anova.R; BSDA::z.test)
import { farValue, near } from "./helpers/farData.js";
import { describe, expect, it } from "vitest";
import { anova, aov, aovSummary, lm, TukeyHSD, zTest } from "../src/index.js";
import type { Alternative, AovStrataFit } from "../src/index.js";
import { num } from "./helpers/fixture.js";
import { arg, defined, htestSuite, type HTestArg } from "./helpers/htest.js";

type A = Record<string, HTestArg>;
const groups = (a: A): number[][] => (a.groups as unknown as (string | string[])[]).map((g) => (Array.isArray(g) ? g : [g]).map(num));
/** Group labels of the (y, g) form: numbers when they all parse as numbers (R's numeric factor), strings otherwise */
const labels = (a: A): (number | string)[] => {
  const g = a.g as string[];
  return g.every((v) => !Number.isNaN(Number(v))) ? g.map(num) : g;
};

/**
 * R fits aov through a QR decomposition of the model matrix, which loses digits on data with a large mean and a
 * small spread (1e6 + 1e-3 noise: sums of squares off by 6e-8; the values here agree with 50-digit ones) and leaves
 * rounding residue when all values are equal (F = 1 from 1e-30 / 1e-30; here 0 / 0 = NaN, the residue of the QR of the
 * fit taken as 0)
 */
function qrRounding(a: A): string | undefined {
  const all = a.groups === undefined ? arg.vec(a.y)!.filter((v) => !Number.isNaN(v)) : groups(a).flat();
  const m = all.reduce((s, v) => s + v, 0) / all.length;
  const sd = Math.sqrt(all.reduce((s, v) => s + (v - m) ** 2, 0) / (all.length - 1));
  if (sd === 0) return "all values equal: R's QR leaves rounding residue (F = 1), the exact F is 0/0";
  return sd / Math.abs(m) < 1e-6 ? "large mean and small spread: R's QR loses digits" : undefined;
}

htestSuite({
  name: "aovOneway",
  // aov of samples is the fit of y ~ g; its table is aovSummary
  call: (a) => {
    const t = aovSummary(aov(groups(a))).table;
    return {
      df: [t[0]![0], t[1]![0]],
      sumSq: [t[0]![1], t[1]![1]],
      meanSq: [t[0]![2], t[1]![2]],
      fValue: t[0]![3],
      pValue: t[0]![4],
    };
  },
  tolerance: 1e-12,
  // within-group sums of squares that are 0 here are QR rounding residue in R (F = 5.9e30 instead of Inf); the residue
  // of the QR of the fit here is taken as 0
  floor: { sumSq: 1e-10, meanSq: 1e-10 },
  knownDifference: (a, field, expected, actual) =>
    (field === "fValue" && actual === Infinity && expected > 1e25) || (field === "pValue" && actual === 0 && expected < 1e-25)
      ? "a residual sum of squares of exactly 0 is rounding residue in R"
      : qrRounding(a),
});

htestSuite({
  name: "TukeyHSD",
  call: (a) =>
    a.groups === undefined
      ? TukeyHSD(arg.vec(a.y)!, labels(a), defined({ confLevel: arg.num(a.confLevel) }))
      : TukeyHSD(groups(a), defined({ confLevel: arg.num(a.confLevel) })),
  tolerance: 1e-12,
  // R's ptukey is accurate to about 8 digits and qtukey to about 4 (docs/differences-from-r.md); the values here
  // agree with high-precision references in test/tukey.test.ts
  knownDifference: (a, field, expected, actual) => {
    const qr = qrRounding(a);
    if (qr !== undefined) return qr;
    const rel = Math.abs(actual - expected) / Math.max(Math.abs(expected), 1e-300);
    // (to 3e-6 at df = 5: for two groups the exact value follows from the t distribution, and agrees with ours)
    if (field === "pAdj" && (rel <= 1e-5 || Math.abs(actual - expected) <= 1e-9)) return "R's ptukey is accurate to about 8 digits";
    if ((field === "lwr" || field === "upr") && rel <= 1e-3) return "R's qtukey is accurate to about 4 digits";
    return undefined;
  },
});

htestSuite({
  name: "zTest",
  call: (a) =>
    zTest(
      arg.vec(a.x)!,
      arg.vec(a.y),
      defined({
        sigmaX: arg.num(a.sigmaX),
        sigmaY: arg.num(a.sigmaY),
        mu: arg.num(a.mu),
        alternative: arg.str<Alternative>(a.alternative),
        confLevel: arg.num(a.confLevel),
      }),
    ),
  tolerance: 1e-12,
  floor: { confInt: 1 },
  // A known standard deviation must be positive: BSDA accepts sigma <= 0 (and returns a reversed interval)
  substitute: (c) =>
    [c.args.sigmaX, c.args.sigmaY].some((v) => v !== undefined && !(Number(v) > 0))
      ? { expected: { error: "sigmaX and sigmaY must be positive finite numbers" }, reason: "BSDA accepts a known standard deviation <= 0" }
      : undefined,
  knownDifference: (a, field, expected, actual) => {
    if (field === "confInt" && Number.isNaN(expected) && !Number.isFinite(actual)) return "BSDA reports NA for the open end of a one-sided interval";
    if (field === "pValue" && Math.abs(actual - expected) <= 1e-15) return "BSDA forms the upper tail as 1 - pnorm(z)";
    // data of 1e8 and spreads of 1e-3: the same data less their first value (exact) give the true z, p and interval
    const x = arg.vec(a.x)!, y = arg.vec(a.y), mu = arg.num(a.mu) ?? 0;
    const o = farValue(y === undefined ? [x, [mu]] : [x, y]);
    if (o === undefined || !["statistic", "pValue", "confInt"].includes(field)) return undefined;
    const r = zTest(x.map((v) => v - o), y?.map((v) => v - o), defined({
      sigmaX: arg.num(a.sigmaX), sigmaY: arg.num(a.sigmaY), mu: y === undefined ? mu - o : mu, alternative: arg.str<Alternative>(a.alternative), confLevel: arg.num(a.confLevel),
    }));
    const back = y === undefined ? o : 0;
    const right = ([r[field as "statistic" | "pValue" | "confInt"]].flat() as number[]).map((v) => (field === "confInt" ? v + back : v));
    return right.some((v) => near(actual, v) && !near(expected, v, 1e-13)) ? "BSDA rounds the means of data far from 0 before it subtracts them (D1710)" : undefined;
  },
});

// A residual sum of squares at the level of rounding (the residue of the QR of an exact fit) is taken as 0: F = Inf, and
// 0 / 0 = NaN where the sum of squares of the term is at that level too (R: F = 3.4e64 and 0.6 from the residue)
describe("aovSummary and anova on exact fits", () => {
  it("gives F = Inf and p = 0 for groups without spread", () => {
    const s = aovSummary(aov([[1, 1], [2, 2]]));
    const a = anova(lm("y ~ g", { y: [1, 1, 2, 2], g: ["a", "a", "b", "b"] }));
    for (const t of [s, a]) {
      expect(t.table[0]).toEqual([1, 1, 1, Infinity, 0]);
      expect(t.table[1]!.slice(0, 3)).toEqual([2, 0, 0]);
    }
    expect(a.warnings).toContain("ANOVA F-tests on an essentially perfect fit are unreliable");
    // R's summary.aov gives only its own warning, not anova.lm's (1.35.1: experiments/fuzz1351-tests-Banova.json,
    // summary.aov cases 94, 97 and 98)
    expect(s.warnings).not.toContain("ANOVA F-tests on an essentially perfect fit are unreliable");
    expect(aovSummary(aov([[1e6, 1e6], [1e6 + 1, 1e6 + 1]])).table[0]!.slice(3)).toEqual([Infinity, 0]);
  });
  it("gives F = NaN for data all equal", () => {
    const t = aovSummary(aov([[0.1, 0.1, 0.1], [0.1, 0.1]])).table;
    expect(t[0]).toEqual([1, 0, 0, NaN, NaN]);
    expect(t[1]!.slice(0, 3)).toEqual([3, 0, 0]);
  });
  it("gives F = Inf and NaN in the strata of aov with Error()", () => {
    const d = {
      y: [1, 1, 2, 2, 1.1, 1.1, 2.1, 2.1, 0.9, 0.9, 1.9, 1.9],
      g: ["a", "a", "b", "b", "a", "a", "b", "b", "a", "a", "b", "b"],
      id: ["1", "1", "1", "1", "2", "2", "2", "2", "3", "3", "3", "3"],
    };
    const within = (y: number[]) => aovSummary(aov("y ~ g + Error(id)", { ...d, y }) as AovStrataFit).strata.find((s) => s.stratum === "Error: Within")!;
    const w = within(d.y);
    expect(w.table[0]!.slice(3)).toEqual([Infinity, 0]);
    expect(w.table[1]!.slice(0, 3)).toEqual([8, 0, 0]);
    expect(within(d.y.map(() => 0.1)).table[0]).toEqual([1, 0, 0, NaN, NaN]);
  });
  it("keeps the table of other data", () => {
    const t = aovSummary(lm("y ~ g", { y: [0.1, 0.1, 0.3, 0.3, 0.7], g: ["a", "a", "b", "b", "b"] })).table;
    expect(t[0]![3]).toBeCloseTo(3.75, 12);
    expect(t[1]![1]).toBeCloseTo(0.32 / 3, 14);
  });
});
