// binomTest, poissonTest, varTest, bartlettTest and mcnemarTest against SciPy references
// (scripts/mpmath/htest_scipy.py writes test/fixtures/htest_<name>.scipy.json), and against R once the R fixtures
// (oracle/<name>.R) exist.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { bartlettTest } from "../src/htest/varTest.js";
import { binomTest } from "../src/htest/binomTest.js";
import { mcnemarTest } from "../src/htest/mcnemarTest.js";
import { poissonTest } from "../src/htest/poissonTest.js";
import { varTest } from "../src/htest/varTest.js";
import { onewayTest, shapiroTest } from "../src/htest/onewayTest.js";
import { propTest } from "../src/htest/propTest.js";
import { mantelhaenTest } from "../src/htest/mantelhaenTest.js";
import { ansariTest } from "../src/htest/ansariTest.js";
import { brunnerMunzelTest } from "../src/htest/brunnerMunzelTest.js";
import { ksTest } from "../src/htest/ksTest.js";
import { pairwisePropTest, pairwiseTTest, pairwiseWilcoxTest } from "../src/htest/pairwise.js";
import { pexp, pf, pnorm, punif } from "../src/index.js";
import { mean, variance } from "../src/internal/summary.js";
import { FLIGNER_TIES, flignerSplitTies } from "./helpers/exactRanks.js";
import { flignerTest, friedmanTest, kruskalTest, moodTest, quadeTest } from "../src/htest/rankTests.js";
import type { Alternative } from "../src/htest/types.js";
import { num, relativeError } from "./helpers/fixture.js";
import { arg, defined, htestSuite, type HTestArg } from "./helpers/htest.js";
import "./helpers/ignoreDataUsage.js";

type Args = Record<string, unknown>;
interface RefCase {
  args: Args;
  expected: Record<string, string | string[]>;
}

const nums = (v: unknown): number[] => (v as (string | number)[]).map((e) => (typeof e === "number" ? e : num(e)));
const opt = (a: Args) => ({ alternative: a.alternative as Alternative, confLevel: num(a.confLevel as string) });

const calls: Record<string, [number, (a: Args) => Record<string, unknown>]> = {
  binomTest: [1e-12, (a) => ({ ...binomTest(a.x as number, a.n as number, { p: num(a.p as string), ...opt(a) }) })],
  poissonTest: [
    1e-12,
    (a) => ({ ...poissonTest(a.x as number[], { T: nums(a.T), r: num(a.r as string), ...opt(a) }) }),
  ],
  varTest: [1e-12, (a) => ({ ...varTest(nums(a.x), nums(a.y), { ratio: num(a.ratio as string), ...opt(a) }) })],
  bartlettTest: [1e-12, (a) => ({ ...bartlettTest((a.groups as string[][]).map(nums)) })],
  mcnemarTest: [1e-13, (a) => ({ ...mcnemarTest((a.x as string[][]).map(nums), { correct: a.correct as boolean }) })],
  kruskalTest: [1e-12, (a) => ({ ...kruskalTest((a.groups as string[][]).map(nums)) })],
  friedmanTest: [1e-12, (a) => ({ ...friedmanTest((a.y as string[][]).map(nums)) })],
  quadeTest: [1e-12, (a) => ({ ...quadeTest((a.y as string[][]).map(nums)) })],
  flignerTest: [1e-12, (a) => ({ ...flignerTest((a.groups as string[][]).map(nums)) })],
  moodTest: [1e-12, (a) => ({ ...moodTest(nums(a.x), nums(a.y), { alternative: a.alternative as Alternative }) })],
  onewayTest: [1e-12, (a) => ({ ...onewayTest((a.groups as string[][]).map(nums), { varEqual: a.varEqual as boolean }) })],
  propTest: [
    1e-12,
    (a) => ({
      ...propTest(nums(a.x), nums(a.n), {
        ...(a.p === undefined ? {} : { p: nums(a.p) }),
        correct: a.correct as boolean,
        ...opt(a),
      }),
    }),
  ],
  mantelhaenTest: [
    1e-12,
    (a) => ({
      ...mantelhaenTest((a.x as string[][][]).map((t) => t.map(nums)), {
        ...(a.alternative === undefined ? {} : opt(a)),
        ...(a.exact === undefined ? {} : { exact: a.exact as boolean }),
        ...(a.correct === undefined ? {} : { correct: a.correct as boolean }),
      }),
    }),
  ],
  ansariTest: [
    1e-12,
    (a) => ({
      ...ansariTest(nums(a.x), nums(a.y), { alternative: a.alternative as Alternative, exact: a.exact as boolean }),
    }),
  ],
  ksTest: [
    1e-12,
    (a) => ({
      ...ksTest(
        nums(a.x),
        a.y !== undefined ? nums(a.y) : a.cdf === "norm" ? (q: number) => pnorm(q) : (q: number) => pexp(q),
        { alternative: a.alternative as Alternative },
      ),
    }),
  ],
  pairwise: [
    1e-12,
    (a) => {
      const method = a.pAdjustMethod as string;
      const r =
        a.kind === "prop"
          ? pairwisePropTest(nums(a.x), nums(a.n), { pAdjustMethod: method })
          : pairwiseTTest(nums(a.x), a.g as string[], {
              pAdjustMethod: method,
              alternative: a.alternative as Alternative,
              paired: a.kind === "paired",
              poolSd: a.kind === "pooled",
            });
      return { pValue: r.pValue.flat() };
    },
  ],
  // SciPy evaluates the Shapiro-Wilk p-value less precisely (agreement about 1e-11), hence the wider tolerance
  shapiroTest: [1e-9, (a) => ({ ...shapiroTest(nums(a.x)) })],
};

// Absolute floors per field: the error is measured relative to max(|expected|, floor)
const floors: Record<string, Record<string, number>> = {
  // the exact two-sided one-sample p-value is 1 - P(D < d) (absolute accuracy only) where 2 P(D+ >= d) >= 1e-2, as in
  // R; below, the upper tail directly (#483), as SciPy's kstwo. Its sensitivity to the last bit of D also reaches 1e-14
  // absolute at n near 100
  ksTest: { pValue: 1e-2 },
};

// Cases the SciPy references no longer cover, with the reason (counted in the log)
const hasTies = (...v: unknown[]): boolean => {
  const z = v.flatMap(nums);
  return new Set(z).size < z.length;
};
const skipped: Record<string, (a: Args) => string | undefined> = {
  // scipy.stats.ansari's normal approximation with ties has the variance of R before 4.6 (from the sum of the squared
  // scores, with the mean of untied scores); R 4.6 takes the mean and variance of the observed scores. Those cases are
  // checked against R (fixture ansariTest)
  ansariTest: (a) => (hasTies(a.x, a.y) ? "ties in the normal approximation (R 4.6's variance)" : undefined),
};

for (const [name, [tolerance, call]] of Object.entries(calls)) {
  const path = fileURLToPath(new URL(`./fixtures/htest_${name}.scipy.json`, import.meta.url));
  const fixture = JSON.parse(readFileSync(path, "utf8")) as { generator: string; cases: RefCase[] };
  describe(name, () => {
    it(`matches the SciPy references (${fixture.generator})`, () => {
      const bad: string[] = [];
      let worst = 0;
      const skips = new Map<string, number>();
      for (const c of fixture.cases) {
        const skip = skipped[name]?.(c.args);
        if (skip !== undefined) {
          skips.set(skip, (skips.get(skip) ?? 0) + 1);
          continue;
        }
        const actual = call(c.args);
        // (SciPy ranks the deviations as computed, as R)
        if (name === "flignerTest" && flignerSplitTies((c.args.groups as string[][]).map(nums), num(c.expected.statistic as string), actual.statistic as number)) {
          skips.set(FLIGNER_TIES, (skips.get(FLIGNER_TIES) ?? 0) + 1);
          continue;
        }
        for (const [field, exp] of Object.entries(c.expected)) {
          const e = Array.isArray(exp) ? exp.map(num) : [num(exp)];
          // SciPy has no expected count: the script that made the fixture took R's formula, with r on the other time
          // base. Checked against that formula, then replaced by the right one (1.49.2, review htest6 H7)
          if (name === "poissonTest" && field === "parameter" && (c.args.x as number[]).length === 2) {
            const [x, T, r] = [c.args.x as number[], nums(c.args.T), num(c.args.r as string)];
            const top = (x[0]! + x[1]!) * r * T[0]!;
            expect(relativeError(e[0]!, top / (T[0]! + r * T[1]!))).toBeLessThan(1e-12);
            e[0] = top / (r * T[0]! + T[1]!);
          }
          const v = actual[field];
          const av = Array.isArray(v) ? (v as number[]) : [v as number];
          e.forEach((ev, i) => {
            // probabilities near the underflow threshold are compared absolutely
            const fl = floors[name]?.[field] ?? 0;
            const err =
              Math.abs(ev) < 1e-300
                ? Math.abs(av[i]! - ev) / 1e-300
                : fl > 0
                  ? Math.abs(av[i]! - ev) / Math.max(Math.abs(ev), fl)
                  : relativeError(av[i]!, ev);
            if (Number.isFinite(err)) worst = Math.max(worst, err);
            if (!(err <= tolerance)) bad.push(`${JSON.stringify(c.args)} ${field}[${i}]: expected ${ev} actual ${av[i]}`);
          });
        }
      }
      console.log(`${name}: ${fixture.cases.length} cases, max relative error ${worst.toExponential(2)}`);
      for (const [reason, k] of skips) console.log(`  ${k} skipped: ${reason}`);
      expect(bad.slice(0, 10), bad.join("\n")).toHaveLength(0);
    });
  });
}

describe("input handling", () => {
  it("binomTest takes [successes, failures]", () => {
    expect(binomTest([7, 3])).toEqual(binomTest(7, 10));
    expect(binomTest([7, 3], { p: 0.3 }).pValue).toBe(binomTest(7, 10, { p: 0.3 }).pValue);
  });
  it("binomTest rejects invalid counts", () => {
    expect(() => binomTest(11, 10)).toThrow();
    expect(() => binomTest(2.5, 10)).toThrow();
    expect(() => binomTest(3, 10, { p: 1.5 })).toThrow();
  });
  it("mcnemarTest cross-tabulates paired codes", () => {
    const x = ["a", "a", "b", "b", "a", "b", "a", "b", "b"];
    const y = ["a", "b", "b", "a", "b", "b", "b", "a", "b"];
    expect(mcnemarTest(x, y)).toEqual(mcnemarTest([[1, 3], [2, 3]]));
  });
  it("tests without an alternative report none", () => {
    expect("alternative" in mcnemarTest([[3, 5], [2, 4]])).toBe(false);
    expect("alternative" in bartlettTest([[1, 2, 4], [2, 5, 9]])).toBe(false);
  });
});

// R fixtures (generated on the R side from oracle/<name>.R)
const vecOrNum = (a: HTestArg | undefined): number | number[] | undefined => {
  const v = arg.vec(a);
  return v === undefined ? undefined : v.length === 1 ? v[0] : v;
};
const rAlt = (a: Record<string, HTestArg>) =>
  defined({ alternative: arg.str<Alternative>(a.alternative), confLevel: arg.num(a.confLevel) });

htestSuite({
  name: "binomTest",
  call: (a) => {
    const x = vecOrNum(a.x)!;
    const o = defined({ p: arg.num(a.p), ...rAlt(a) });
    return typeof x === "number" ? binomTest(x, arg.num(a.n)!, o) : binomTest(x as [number, number], o);
  },
  tolerance: 1e-12,
  // no trials defines no test: an error, as binomTest(0, 0) (R returns a p-value of 1 for c(0, 0); review 48)
  substitute: (c) =>
    JSON.stringify(c.args.x) === '["0","0"]'
      ? { expected: { error: "'n' must be a positive integer >= 'x'" }, reason: "binom.test(c(0, 0)): R returns p = 1" }
      : undefined,
  // (claude-code-work #260) the outcome 499,800 is 7.9e-8 more likely than the observed 500,000; the value of 60 digits
  knownDifference: (a, field, _r, actual) =>
    field === "pValue" && a.x === "500000" && a.p === "0.49990000000000001" && relativeError(0.8414806686844397, actual) < 1e-12
      ? "R's relative tolerance of 1e-7 for ties"
      : undefined,
});
htestSuite({
  name: "poissonTest",
  call: (a) => poissonTest(arg.vec(a.x)!, defined({ T: arg.vec(a.T), r: arg.num(a.r), ...rAlt(a) })),
  tolerance: 1e-12,
  // a time base of 0 defines no rate: an error (R returns NaN or Infinity for the estimate and the interval; review 57)
  substitute: (c) =>
    ([] as unknown[]).concat(c.args.T).includes("0")
      ? { expected: { error: "'T' must be positive" }, reason: "poisson.test with T = 0: R returns NaN or Infinity" }
      : undefined,
  // 1.49.2 (review htest6 H7): two counts, the expected first count n r T1 / (r T1 + T2); R: n r T1 / (T1 + r T2)
  knownDifference: (a, field, expected, actual) => {
    const x = arg.vec(a.x)!, T = arg.vec(a.T) ?? [1, 1], r = arg.num(a.r) ?? 1;
    if (field !== "parameter" || x.length !== 2 || r === 1 || T[0] === T[1]) return undefined;
    const top = (x[0]! + x[1]!) * r * T[0]!;
    return relativeError(expected, top / (T[0]! + r * T[1]!)) <= 1e-12 && relativeError(actual, top / (r * T[0]! + T[1]!)) <= 1e-12
      ? "poisson.test with two counts and a ratio r other than 1: R's expected count1 has r on the other time base"
      : undefined;
  },
});
htestSuite({
  name: "varTest",
  call: (a) => varTest(arg.vec(a.x)!, arg.vec(a.y)!, defined({ ratio: arg.num(a.ratio), ...rAlt(a) })),
  tolerance: 1e-12,
  knownDifference: (a, field, expected, actual) => {
    // data with a large mean and a small spread (1e8 + 1e-3 noise): R's var is off by about 1e-11 there, where
    // the variances here agree with 50-digit values
    const x = arg.vec(a.x)!.filter(Number.isFinite);
    const cv = Math.sqrt(variance(x)) / Math.abs(mean(x));
    if (cv < 1e-6 && Math.abs(actual - expected) <= 1e-9 * Math.abs(expected))
      return "R's variance of data with a large mean and a small spread is off by about 1e-11";
    if (field !== "pValue") return undefined;
    // R forms the upper tail as 1 - pf(F): reproduce that and accept R's value when it is what R computed
    const r = varTest(arg.vec(a.x)!, arg.vec(a.y)!, defined({ ratio: arg.num(a.ratio), ...rAlt(a) }));
    const [d1, d2] = r.parameter;
    const lower = pf(r.statistic, d1, d2);
    const alt = r.alternative;
    const rway = alt === "less" ? lower : alt === "greater" ? 1 - lower : 2 * Math.min(lower, 1 - lower);
    // 1 - P with P near 1 has an absolute error of about 1e-16 in R as in the reproduction
    return Math.abs(rway - expected) <= 1e-15
      ? "R takes the upper tail as 1 - P, losing small p-values"
      : undefined;
  },
});
htestSuite({
  name: "bartlettTest",
  call: (a) => bartlettTest((a.groups as unknown as string[][]).map((g) => (Array.isArray(g) ? g : [g]).map(num))),
  tolerance: 1e-12,
});
htestSuite({
  name: "mcnemarTest",
  call: (a) =>
    a.y === undefined
      ? mcnemarTest(arg.mat(a.x)!, defined({ correct: arg.bool(a.correct) }))
      : mcnemarTest(arg.vec(a.x)!, arg.vec(a.y)!, defined({ correct: arg.bool(a.correct) })),
  tolerance: 1e-13,
});

const rGroups = (a: Record<string, HTestArg>): number[][] =>
  (a.groups as unknown as (string | string[])[]).map((g) => (Array.isArray(g) ? g : [g]).map(num));
const rSuites: [string, (a: Record<string, HTestArg>) => object, number][] = [
  ["kruskalTest", (a) => kruskalTest(rGroups(a)), 1e-12],
  ["friedmanTest", (a) => friedmanTest(arg.mat(a.y)!), 1e-12],
];
for (const [name, call, tolerance] of rSuites) htestSuite({ name, call, tolerance });
htestSuite({
  name: "onewayTest",
  call: (a) => onewayTest(rGroups(a), defined({ varEqual: arg.bool(a.varEqual) })),
  tolerance: 1e-12,
  // R's Welch test is NaN with a constant group; rStats.js gives the limit as its variance tends to 0 (#313)
  knownDifference: (a, field, expected, actual) =>
    a.varEqual === undefined && Number.isNaN(expected) && Number.isFinite(actual) && (field === "statistic" || field === "parameter" || field === "pValue")
      ? "Welch's test with one constant group: the limit (R NaN)"
      : undefined,
});
// R's quade.test counts the blocks dropped for a missing value in b (a bug: the result then differs from that for the
// data without those blocks). rStats.js uses the complete blocks, so these cases are compared with the result for the
// matrix of complete rows, which R's answer for that matrix matches
htestSuite({
  name: "quadeTest",
  call: (a) => quadeTest(arg.mat(a.y)!),
  tolerance: 1e-12,
  substitute: (c) => {
    const y = arg.mat(c.args.y)!;
    const complete = y.filter((r) => r.every((v) => !Number.isNaN(v)));
    if (complete.length === y.length || complete.length < 2) return undefined;
    const r = quadeTest(complete);
    return {
      expected: {
        ...c.expected,
        statistic: String(r.statistic),
        parameter: r.parameter.map(String),
        pValue: String(r.pValue),
      },
      reason: "R's quade.test counts the dropped incomplete blocks (compared with the complete rows alone)",
    };
  },
  // 1.49.2 (review htest-6 F3): every block with all its values tied: nothing to test (R: (k!)^(1 - b))
  knownDifference: (a, field, _r, actual) =>
    field === "pValue" && Number.isNaN(actual) && arg.mat(a.y)!.every((r) => r.every((v) => v === r[0]))
      ? "every block tied: R's quade.test gives (k!)^(1 - b), rStats.js NaN"
      : undefined,
});
htestSuite({
  name: "shapiroTest",
  call: (a) => shapiroTest(arg.vec(a.x)!),
  tolerance: 1e-12,
  // at n = 5000 the p-value follows log(1 - W) with 1 - W near 3e-4, which the rounding of the sums of 5000 terms
  // leaves good to about 1e-12 (in R as here)
  fieldTolerance: { pValue: 3e-12 },
  // values of 1e10 with a spread of 1: R divides them by their range before centring them and keeps about 8 digits of W;
  // rStats.js's W is that of the values less 1e10 (checked here)
  knownDifference: (a, field, _e, actual) => {
    const x = arg.vec(a.x)!;
    if (!x.every((v) => v > 9.9e9)) return undefined;
    const own = shapiroTest(x.map((v) => v - 1e10)) as unknown as Record<string, number>;
    return Math.abs(own[field]! / actual - 1) < 1e-12 ? "shapiroTest far from the origin: R loses digits of W (1.49.2, review htest2 H2-8)" : undefined;
  },
});
htestSuite({
  name: "flignerTest",
  call: (a) => flignerTest(rGroups(a)),
  tolerance: 1e-12,
  // a statistic that is exactly 0 here is rounding residue (1e-31) in R, which subtracts sum S^2 / n - n mean(a)^2
  floor: { statistic: 1e-10 },
  // (a p-value is known where its case's statistic is)
  knownDifference: (() => {
    let known = "";
    return (a, field, expected, actual) => {
      const key = JSON.stringify(a);
      if (field === "statistic" && flignerSplitTies(rGroups(a), expected, actual)) known = key;
      return known === key ? FLIGNER_TIES : undefined;
    };
  })(),
});
htestSuite({
  name: "propTest",
  call: (a) =>
    propTest(arg.vec(a.x)!, arg.vec(a.n)!, defined({ p: arg.vec(a.p), correct: arg.bool(a.correct), ...rAlt(a) })),
  tolerance: 1e-12,
  // a continuity correction reduced to |O - E| gives exactly 0 here and rounding residue in R
  floor: { statistic: 1e-3 },
  // two groups with p given, a count less than 0.5 from its expectation: R subtracts the whole 0.5 there, against its
  // help page ("Continuity correction is used only if it does not exceed the difference between sample and null
  // proportions in absolute value"). R's statistic is checked to be that
  knownDifference: (a, field) => {
    const [x, n, p] = [arg.vec(a.x)!, arg.vec(a.n)!, arg.vec(a.p)];
    if (p === undefined || arg.bool(a.correct) === false || !["statistic", "pValue"].includes(field)) return undefined;
    const kept = x.map((_, i) => i).filter((i) => !Number.isNaN(x[i]! + n[i]! + p[i]!));
    const short = kept.length === 2 && kept.some((i) => Math.abs(x[i]! - n[i]! * p[i]!) < 0.5);
    return short ? "propTest, two groups with p given: R's continuity correction exceeds the distance |O - E| (1.49.2, review htest6 H10)" : undefined;
  },
});
htestSuite({
  name: "mantelhaenTest",
  call: (a) =>
    mantelhaenTest(
      (a.x as unknown as string[][][]).map((t) => t.map((r) => (Array.isArray(r) ? r : [r]).map(num))),
      defined({ correct: arg.bool(a.correct), exact: arg.bool(a.exact), ...rAlt(a) }),
    ),
  tolerance: 1e-12,
  // the exact test's estimate and limits: R's stop where uniroot's absolute tolerance eps^0.25 does (1e-6 to several
  // percent off); the roots here are to the precision of the doubles (review 58). The asymptotic test as R
  knownDifference: (a, field) =>
    a.exact === true && (field === "estimate" || field === "confInt") ? "R's uniroot tolerance on the exact estimate and limits" : undefined,
});
/** A p-value R forms as 1 - P (P near 1) is good to about 1e-16 absolutely; within 1e-15 the difference is R's */
const oneMinusP = (_a: unknown, field: string, expected: number, actual: number): string | undefined =>
  field === "pValue" && Math.abs(actual - expected) <= 1e-15 ? "R forms the p-value as 1 - P, losing small values" : undefined;

htestSuite({
  knownDifference: (a, field, expected, actual) => {
    const r = oneMinusP(a, field, expected, actual);
    if (r !== undefined || field !== "pValue") return r;
    // the exact distribution here agrees with exact subset counts (htest_ansariTest.scipy.json); R's sums of
    // probabilities carry rounding of up to about 1e-9 relative in small p-values
    const x = arg.vec(a.x) ?? [];
    const y = arg.vec(a.y)!;
    const z = [...x, ...y];
    const exact = (arg.bool(a.exact) ?? (x.length < 50 && y.length < 50)) && new Set(z).size === z.length;
    return exact && Math.abs(actual - expected) <= 1e-9 * expected
      ? "R's exact Ansari-Bradley probabilities carry rounding (the values here agree with exact counts)"
      : undefined;
  },
  name: "ansariTest",
  call: (a) =>
    ansariTest(
      arg.vec(a.x) ?? [],
      arg.vec(a.y)!,
      defined({ alternative: arg.str<Alternative>(a.alternative), exact: arg.bool(a.exact) }),
    ),
  tolerance: 1e-12,
});
// against lawstat::brunner.munzel.test (oracle/brunnermunzel.R); small p-values, which lawstat forms as 1 - pt,
// are compared with the upper tail computed directly (the reference)
htestSuite({
  name: "brunnerMunzelTest",
  call: (a) =>
    brunnerMunzelTest(
      arg.vec(a.x)!,
      arg.vec(a.y)!,
      defined({ alternative: arg.str<Alternative>(a.alternative), confLevel: arg.num(a.confLevel) }),
    ),
  tolerance: 1e-12,
  // #320: a sample of one value is an error (the variance estimate divides by n - 1 = 0)
  substitute: (c) => {
    const size = (v: HTestArg): number => arg.vec(v)!.filter((e) => !Number.isNaN(e)).length;
    const x = size(c.args.x!);
    if (x !== 1 && size(c.args.y!) !== 1) return undefined;
    return {
      expected: { error: `not enough '${x === 1 ? "x" : "y"}' observations` },
      reason: "lawstat returns NaN for a sample of one value",
    };
  },
});
/** Arguments without the empty lists that R's NULL becomes in the repeated cases of oracle/ansariconf.R */
/** Whether R's estimate of ansari.test is an end of the range of its search (positive data) */
const ansariAtEnd = (x: number[], y: number[], estimate: number): boolean =>
  [Math.min(...x) / Math.max(...y), Math.max(...x) / Math.min(...y)].some((end) => Math.abs(estimate - end) <= 1e-12 * end);
const present = (args: Record<string, HTestArg>): Record<string, HTestArg> =>
  Object.fromEntries(Object.entries(args).filter(([, v]) => !(Array.isArray(v) && v.length === 0)));
htestSuite({
  name: "ansariTestConfInt",
  call: (args) => {
    const a = present(args);
    return ansariTest(
      arg.vec(a.x) ?? [],
      arg.vec(a.y)!,
      defined({
        alternative: arg.str<Alternative>(a.alternative),
        exact: arg.bool(a.exact),
        confInt: arg.bool(a.confInt),
        confLevel: arg.num(a.confLevel),
      }),
    );
  },
  tolerance: 1e-12,
  // the normal-approximation limits and estimate are roots found by uniroot (tolerance 1e-4), in R as here
  fieldTolerance: { estimate: 1e-4, confInt: 1e-4 },
  knownDifference: (a, field, expected, actual) => {
    const r = oneMinusP(a, field, expected, actual);
    if (r === undefined && field === "estimate" && ansariAtEnd(arg.vec(a.x) ?? [], arg.vec(a.y)!, expected)) {
      return "1.49.2 (review4 R4): R's estimate is an end of its search range; rStats.js gives the crossing of the mean inside it";
    }
    if (r !== undefined || field !== "pValue") return r;
    const x = arg.vec(a.x) ?? [];
    const y = arg.vec(a.y)!;
    const z = [...x, ...y].filter((v) => !Number.isNaN(v));
    const exact = (arg.bool(a.exact) ?? (x.length < 50 && y.length < 50)) && new Set(z).size === z.length;
    // up to 8.8e-9 for m = 60, n = 70 with exact = TRUE (exact count: 1.7603147168435401e-6; R 1.7603147013e-6)
    return exact && Math.abs(actual - expected) <= 1e-8 * expected
      ? "R's exact Ansari-Bradley probabilities carry rounding (the values here agree with exact counts)"
      : undefined;
  },
  // R fails with "object 'cint' not found" when exact is left at its default and there are ties (it falls back to
  // the normal approximation but skips its interval); the oracle repeats each such case with exact = FALSE
  substitute: (c, cases) => {
    if (c.expected.error !== "object 'cint' not found") return undefined;
    const key = (args: Record<string, HTestArg>): string => {
      const a = present(args);
      return JSON.stringify(Object.keys(a).filter((k) => k !== "exact").sort().map((k) => [k, a[k]]));
    };
    const twin = cases.find((d) => d.args.exact === false && key(d.args) === key(c.args));
    if (twin === undefined) throw new Error("no exact = FALSE case for an R 'cint' error");
    // the warnings are those R gives before it stops (its exact method cannot be used), not those of the twin's interval
    const warnings = ["cannot compute exact p-value with ties", "cannot compute exact confidence interval with ties"];
    return {
      expected: { ...twin.expected, warnings },
      reason: "R's 'cint' error with ties: compared with exact = FALSE (docs/differences-from-r.md), with R's warnings before it stops",
    };
  },
});
const ksCall = (a: Record<string, HTestArg>) => {
  const cdf = arg.str(a.cdf);
  const y =
    cdf === undefined
      ? (arg.vec(a.y) ?? [])
      : cdf === "pnorm"
        ? (q: number) => pnorm(q)
        : cdf === "pexp"
          ? (q: number) => pexp(q)
          : (q: number) => punif(q);
  return ksTest(arg.vec(a.x) ?? [], y, defined({ alternative: arg.str<Alternative>(a.alternative), exact: arg.bool(a.exact) }));
};
htestSuite({
  name: "ksTest",
  call: ksCall,
  tolerance: 1e-12,
  // p-values formed as 1 - P(D < d) have absolute accuracy only: the asymptotic ones and R's exact two-sided
  // one-sample ones (off by 1e-15 absolute at n = 80 and 90; here those with 2 P(D+ >= d) < 1e-2 are formed as the
  // upper tail directly, #483, and differ from R's by 8e-13 to 1.6e-11 relative in 5 cases). The other exact
  // p-values are compared relatively. Statistics near 0 are rounding residue of R's cumulative sums of 1/m and -1/n (here the
  // differences of the empirical distribution functions are formed directly)
  floor: {
    pValue: (c) => {
      const method = String(c.expected.method ?? "");
      const oneSampleTwoSided = method === "Exact one-sample Kolmogorov-Smirnov test" && c.expected.alternative === "two-sided";
      return method.startsWith("Asymptotic") || oneSampleTwoSided ? 1e-2 : 0;
    },
    statistic: 1e-3,
  },
  knownDifference: (a, field, expected, actual) => {
    // R sums Kolmogorov's limiting series to a tolerance of 1e-6 (the values here agree with
    // scipy.special.kolmogorov, htest_ksTest.scipy.json); the exact p-values are not exempted
    const two = (arg.str(a.alternative) ?? "two.sided") === "two.sided";
    return field === "pValue" &&
      two &&
      Math.abs(actual - expected) <= 1e-4 &&
      ksCall(a).method.startsWith("Asymptotic")
      ? "R sums the limiting Kolmogorov series only to a tolerance of 1e-6"
      : undefined;
  },
});
htestSuite({
  name: "pairwise",
  call: (a) => {
    const kind = arg.str(a.kind);
    const o = defined({ pAdjustMethod: arg.str(a.pAdjustMethod), alternative: arg.str<Alternative>(a.alternative) });
    if (kind === "prop") return pairwisePropTest(arg.vec(a.x)!, arg.vec(a.n)!, defined({ pAdjustMethod: o.pAdjustMethod }));
    const x = arg.vec(a.x)!;
    const g = a.g as string[];
    if (kind === "wilcox" || kind === "wilcoxPaired") return pairwiseWilcoxTest(x, g, { ...o, paired: kind === "wilcoxPaired" });
    return pairwiseTTest(x, g, { ...o, paired: kind === "paired", poolSd: kind === "pooled" });
  },
  tolerance: 1e-12,
});
htestSuite({
  name: "moodTest",
  call: (a) => moodTest(arg.vec(a.x)!, arg.vec(a.y)!, defined({ alternative: arg.str<Alternative>(a.alternative) })),
  tolerance: 1e-12,
  // with ties, R 4.6 (Mielke's correction, (N - 2 cumsum(t) + t)^2) gives the exact permutation variance of the
  // averaged scores, as here; R 4.5.2 had (N - t)^2 and was excused here until the fixtures came from R 4.6
});

// With ties the R fixture cannot be the reference (above), so the statistic is checked against its definition: the
// sum of the averaged scores over the first sample, standardised with the mean and variance of that sum over all
// C(N, m) ways of choosing the first sample from the pooled values (enumerated here)
describe("moodTest with ties", () => {
  /** Scores (i - (N + 1) / 2)^2 by sorted position i, averaged over the positions of each tied value */
  const scores = (z: number[]): number[] => {
    const N = z.length;
    const sorted = [...z].sort((a, b) => a - b);
    return z.map((v) => {
      let s = 0;
      let c = 0;
      sorted.forEach((w, i) => {
        if (w === v) {
          s += (i + 1 - (N + 1) / 2) ** 2;
          c++;
        }
      });
      return s / c;
    });
  };
  const permutationZ = (x: number[], y: number[]): number => {
    const z = [...x, ...y];
    const a = scores(z);
    const N = z.length;
    const m = x.length;
    const sums: number[] = [];
    const choose = (start: number, left: number, acc: number): void => {
      if (left === 0) {
        sums.push(acc);
        return;
      }
      for (let i = start; i <= N - left; i++) choose(i + 1, left - 1, acc + a[i]!);
    };
    choose(0, m, 0);
    const E = sums.reduce((s, v) => s + v, 0) / sums.length;
    const V = sums.reduce((s, v) => s + (v - E) ** 2, 0) / sums.length;
    let T = 0;
    for (let i = 0; i < m; i++) T += a[i]!;
    return (T - E) / Math.sqrt(V);
  };
  // small samples of small integers (many ties) from a fixed linear congruential sequence
  let seed = 20261024;
  const next = (k: number): number => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return Math.floor((seed / 2147483648) * k);
  };
  const cases: [number[], number[]][] = [
    [[1, 2, 2, 3], [2, 3, 3, 4, 5]],
    [[0, 0, 1, 1, 1], [1, 2, 2]],
    [[5, 5, 5, 1], [5, 2, 2, 9, 9, 9]],
    [[1, 1, 1], [1, 1, 2, 2]],
  ];
  for (let i = 0; i < 30; i++) {
    const m = 2 + next(5);
    const n = 2 + next(6);
    const k = 2 + next(5);
    cases.push([Array.from({ length: m }, () => next(k)), Array.from({ length: n }, () => next(k))]);
  }
  it("agrees with the exact permutation mean and variance of the averaged scores", () => {
    let checked = 0;
    for (const [x, y] of cases) {
      const z = [...x, ...y];
      // ties needed; with all scores equal (e.g. two values in mirrored positions) the variance is 0
      if (new Set(z).size === z.length || new Set(scores(z)).size === 1) continue;
      const expected = permutationZ(x, y);
      for (const alternative of ["two.sided", "less", "greater"] as const) {
        const r = moodTest(x, y, { alternative });
        // (relative to max(|z|, 1): a z of exactly 0 here is rounding residue in the enumeration)
        expect(Math.abs(r.statistic - expected) / Math.max(Math.abs(expected), 1), `${JSON.stringify([x, y])}`).toBeLessThanOrEqual(1e-12);
        const p =
          alternative === "less"
            ? pnorm(expected)
            : alternative === "greater"
              ? pnorm(expected, { lowerTail: false })
              : 2 * pnorm(-Math.abs(expected));
        expect(relativeError(r.pValue, p), `${JSON.stringify([x, y])} ${alternative}`).toBeLessThanOrEqual(1e-12);
      }
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(25);
  });
});

describe("quadeTest with an incomplete block", () => {
  // R 4.5.2: quade.test(y[-3, ]) gives F = 25, df (2, 6), p = 0.001229956; quade.test(y) gives F = 10, df (2, 8),
  // p = 0.00666389, as it counts the dropped block in b
  const y = [[10, 12, 15], [11, 14, 16], [12, NaN, 17], [13, 15, 18], [14, 16, 20]];
  it("equals the test on the complete blocks", () => {
    const r = quadeTest(y);
    expect(r.statistic).toBeCloseTo(25, 12);
    expect(r.parameter).toEqual([2, 6]);
    expect(r.pValue).toBeCloseTo(0.001229956, 9);
    expect(r).toEqual(quadeTest(y.filter((_, i) => i !== 2)));
  });
});
