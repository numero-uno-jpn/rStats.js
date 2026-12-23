// free1way, free1waySummary, free1wayConfint and rfree1way on covering arrays of their options and the input axes
// (1.35.1 P3s, the rest of the tests area's group A, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-htestA2fw.R,
// the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-htestA2fw.json): R 4.6's stats::free1way, its summary and
// confint, and rfree1way (after the row's set.seed; x86_64 R). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { free1way, free1wayConfint, free1waySummary, rfree1way } from "../src/entries/tests.js";
import { qnorm } from "../src/index.js";
import { setSeed, setWarningHandler } from "../src/index.js";
import { compareCall, type Fields, type RCall } from "./helpers/degenerate.js";
import { checkFuzz, nums, onceEach, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-htestA2fw";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const strs = (v: unknown): string[] => [v].flat() as string[];

/**
 * The fit of a case: y, the groups, and blocks, event and weights from the input or the options; one fit per data and
 * options (the largeN cases of free1way, its summary and its confint share theirs: 20 s each)
 */
const fits = new Map<string, ReturnType<typeof free1way>>();
function fitOf(i: Any, o: Any): ReturnType<typeof free1way> {
  const key = JSON.stringify([i.y, i.g, i.blocks, i.weights, o]);
  let f = fits.get(key);
  if (f === undefined) {
    f = fitNew(i, o);
    fits.set(key, f);
  }
  return f;
}
function fitNew(i: Any, o: Any): ReturnType<typeof free1way> {
  const opts: Any = {};
  const blocks = i.blocks ?? o.blocks;
  if (blocks !== undefined) opts.blocks = strs(blocks);
  if (o.event !== undefined) opts.event = [o.event].flat();
  const w = i.weights ?? o.weights;
  if (w !== undefined) opts.weights = nums(w);
  for (const k of ["link", "exact", "nbins", "MPL_Jeffreys", "B"]) if (o[k] !== undefined) opts[k] = o[k];
  if (o.mu !== undefined) opts.mu = nums(o.mu);
  return free1way(nums(i.y), strs(i.g), opts);
}

const CALLS: Record<string, FuzzCall> = onceEach({
  free1way: {
    call: (i, o) => {
      const f = fitOf(i, o);
      // with exact, R's record is summary(f, test = "Permutation")$p.value (an error for a fit with MPL_Jeffreys)
      return { coef: f.coefficients, logLik: f.logLik, vcov: f.vcov.flat(), ...(o.exact === true ? { pExact: free1waySummary(f, { test: "Permutation" }).test!.pValue } : {}), warnings: f.warnings };
    },
    keepStrings: true,
  },
  "summary.free1way": {
    call: (i, o) => {
      // (the experiment's own error for an alternative without a test, a row of the array that R's summary ignores)
      if (o.test === undefined && o.alternative !== undefined) throw new Error("alternative without test");
      const s = free1waySummary(fitOf(i, {}), o as Any);
      if (s.test === undefined) return { estimate: s.coefficients.map((c) => c.estimate), se: s.coefficients.map((c) => c.se), z: s.coefficients.map((c) => c.z), p: s.coefficients.map((c) => c.pValue), warnings: s.warnings };
      return { statistic: s.test.statistic, p: s.test.pValue, ...(s.test.df === undefined ? {} : { df: s.test.df }), warnings: s.warnings };
    },
    keepStrings: true,
  },
  "confint.free1way": {
    call: (i, o) => {
      const f = fitOf(i, {});
      // R's record has the fit's warnings and confint's (which free1wayConfint passes to the handler)
      const seen: string[] = [];
      const prev = setWarningHandler((m) => void seen.push(m));
      try {
        return { ci: free1wayConfint(f, o as Any).flat(), warnings: [...f.warnings, ...seen] };
      } finally {
        setWarningHandler(prev);
      }
    },
    keepStrings: true,
  },
});
// rfree1way draws from the stream: not cached (onceEach), its seed set first
CALLS.rfree1way = {
  call: () => {
    throw new Error("set by the test (the case's seed)");
  },
};

const SEPARATED = "the estimate is not finite (the groups are separated)";
/** The fit of a case of free1way (its own options) or of summary and confint (the fit's data only) */
const fitOfCase = (c: FuzzCase): ReturnType<typeof free1way> => fitOf(c.input, c.fn === "free1way" ? c.opts : {});
const tryFit = (c: FuzzCase): ReturnType<typeof free1way> | undefined => {
  try {
    return fitOfCase(c);
  } catch {
    return undefined;
  }
};
/** The groups are separated in rStats.js's fit (its warning: an infinite estimate, D0993) */
const separated = (c: FuzzCase): boolean => tryFit(c)?.warnings.includes(SEPARATED) === true;
// R's optimiser's warnings (its trial points outside the domain, or its own convergence test)
const R_OPTIMISER = /^(NA\/NaN function evaluation|unsuccessful optimisation in free1way: .*)$/;
/**
 * The case agrees once R's optimiser's warnings are left out of R's record and the separation warning out of
 * rStats.js's (the values compared as checkFuzz does)
 */
const agreesBut = (c: FuzzCase): boolean => {
  if (c.r.error !== undefined || !c.r.warnings.some((w) => R_OPTIMISER.test(w))) return false;
  const r: RCall = { ...c.r, warnings: c.r.warnings.filter((w) => !R_OPTIMISER.test(w)) };
  const f = CALLS[c.fn]!;
  return compareCall(r, () => {
    // (the options as checkFuzz passes them: camelOptions leaves these names and, with keepStrings, the values)
    const v = f.call(c.input, c.opts);
    return { ...v, warnings: (v.warnings as string[]).filter((w) => w !== SEPARATED) } as Fields;
  }).length === 0;
};
const RNUM = (v: unknown): number[] => nums(v);

const KNOWN: KnownFuzz[] = [
  { fn: "confint.free1way", when: (c) => (c.opts.test === undefined || c.opts.test === "Permutation") && c.r.error === undefined && !separated(c), reason: "D0942: the permutation interval inverts the permutation test at mu other than 0, whose statistic differs from R's (case 266: rStats.js's Perm Z at R's upper limit 3.746 is -1.11, p 0.27)" },
  // the exact p-value is not available there (three groups, censoring) and summary's permutation p-value with mu other
  // than 0 is R's other statistic
  { fn: "free1way", when: (c) => c.opts.exact === true && nums(c.opts.mu).some((v) => v !== 0) && c.r.error === undefined && compareCall({ ...c.r, value: { ...(c.r.value as object), pExact: undefined } }, () => { const v = CALLS.free1way!.call(c.input, c.opts); return { ...v, pExact: undefined }; }).every((d) => d.startsWith("pExact")), reason: "D0942: the permutation statistic at mu other than 0 differs from R's (the fit agrees; only summary's permutation p-value differs)" },
  // (1.49.2) mu other than 0: the residuals are not exchangeable, so no exact or Monte Carlo p-value
  { fn: "free1way", when: (c) => nums(c.opts.mu).some((v) => v !== 0) && c.r.error === undefined && (tryFit(c)?.warnings.some((w) => /not exchangeable/.test(w)) ?? false) && compareCall({ ...c.r, warnings: c.r.warnings.filter((w) => !/optimisation|NA\/NaN/.test(w)) }, () => { const v = CALLS.free1way!.call(c.input, c.opts); return { ...v, pExact: (c.r.value as Any).pExact, warnings: (v.warnings as string[]).filter((w) => !/not exchangeable/.test(w)) }; }).length === 0, reason: "D0942: at mu other than 0 rStats.js computes no permutation p-value (the residuals are not exchangeable) and warns" },
  // Jeffreys's penalty: rStats.js's penalised log-likelihood is higher than R's (R stopped below the maximum)
  {
    fn: "free1way",
    when: (c) => {
      if (c.opts.MPL_Jeffreys === undefined || c.opts.MPL_Jeffreys === false || c.opts.MPL_Jeffreys === 0) return false;
      // R fails on the determinant where it is unbounded
      if (c.r.error !== undefined && c.r.error !== "error computing the Hessian determinant in free1way") return false;
      let f: ReturnType<typeof free1way>;
      try {
        f = fitOfCase(c);
      } catch (e) {
        return /unbounded/.test((e as Error).message);
      }
      if (f.warnings.some((w) => /flat or unbounded/.test(w))) return true;
      if (c.r.error !== undefined) return false;
      const rLL = RNUM((c.r.value as Any).logLik)[0]!;
      // a higher penalised log-likelihood, or the same to 1e-8 relative at another estimate (flat there)
      return f.logLik > rLL || Math.abs(f.logLik - rLL) <= 1e-8 * Math.abs(rLL);
    },
    reason: "D0948: where classes hold few observations the penalised likelihood is flat or unbounded as two steps meet, and R's estimate is where its optimiser stops (check: rStats.js's fit finds steps that meet (R may fail there: \"error computing the Hessian determinant in free1way\"), fails as unbounded, has a higher penalised log-likelihood than R's (also with c < 1, where R's optimiser stops short by 1e-11 in the log-likelihood and 2e-6 in the shifts), or the same to 1e-8 relative at shifts 2e-4 apart (c = 1 with a weight of 1e8: flat))",
  },
  // separated groups: an infinite estimate (each group one observation, or no overlap)
  { fn: "free1way", when: (c) => separated(c) && !agreesBut(c), reason: "D0993: separated groups (rStats.js's fit warns): the estimate is infinite; R stops at another large value, fails (\"NA/NaN gradient evaluation\", \"NA/NaN Hessian evaluation\") or reports a failed Newton update" },
  { fn: "summary.free1way", when: (c) => separated(c) && !agreesBut(c), reason: "D0993: separated groups (rStats.js's fit warns): R's Hessian is singular (\"system is exactly singular\") or its huge estimate differs" },
  { fn: "confint.free1way", when: (c) => separated(c) && !agreesBut(c), reason: "D0993: separated groups (rStats.js's fit warns): R's interval of its huge estimate, NA, or a singular Hessian" },
  // R's optimiser stops at its start or short of the maximum (a weight of 1e8): rStats.js's likelihood is higher
  {
    fn: "free1way",
    when: (c) => c.r.error === undefined && c.r.warnings.some((w) => /^unsuccessful optimisation in free1way/.test(w)) && (tryFit(c)?.logLik ?? -Infinity) > RNUM((c.r.value as Any).logLik)[0]! + 1e-6,
    reason: "D1321 (NEW-fw-4): R's Newton iterations fail (\"unsuccessful optimisation in free1way: step size ... has reduced below minstepsize\") and stop below the maximum, at the start (coefficients 0) with a weight of 1e8 (check: rStats.js's log-likelihood is higher than R's)",
  },
  // the exact test with censored responses: R fails where rStats.js gives the asymptotic one with R's own warning
  {
    fn: "free1way",
    when: (c) => c.opts.exact === true && c.r.error === "invalid 'times' argument" && [c.opts.event].flat().some((e) => e === false) && tryFit(c)?.warnings.includes("cannot compute exact permutation distribution in free1way") === true,
    reason: "D1321 (NEW-fw-3): exact = TRUE with censored responses: R stops (\"invalid 'times' argument\", experiments/check1351-p3t-fwtimes1.txt) where the exact distribution is not available; rStats.js warns \"cannot compute exact permutation distribution in free1way\" (as R for three groups) and uses the asymptotic one (check: rStats.js's warning)",
  },
  // a block without steps (one class of events, censored times before it): R fails, rStats.js leaves the block out
  {
    fn: "free1way",
    when: (c) => {
      if (c.r.error !== "argument must be coercible to non-negative integer") return false;
      const f = tryFit(c);
      if (f === undefined) return false;
      const y = nums(c.input.y), w = c.opts.weights === undefined ? y.map(() => 1) : nums(c.opts.weights);
      const b = strs(c.input.blocks ?? c.opts.blocks);
      return f.nBlocks < new Set(b.filter((_, i) => !Number.isNaN(y[i]!) && w[i]! > 0)).size;
    },
    reason: "D1321 (NEW-fw-5): blocks of which one has no steps (its events in one class, censored times only before them): R stops (\"argument must be coercible to non-negative integer\", warning \"first element used of 'length.out' argument\"); rStats.js leaves the block out, as it carries no information on the shifts (check: rStats.js's fit has fewer blocks than the data)",
  },
  // fractional weights: R's Monte Carlo permutations need integer counts
  {
    fn: "free1way",
    when: (c) => (c.opts.B as number | undefined ?? 0) > 0 && c.r.error === "arguments 'r' and 'c' must have the same sums" && nums(c.opts.weights).some((v) => !Number.isInteger(v)),
    reason: "D0941: fractional weights work in rStats.js; R's Monte Carlo permutation p-value (B > 0) fails on them (\"arguments 'r' and 'c' must have the same sums\"; check: a weight is not an integer)",
  },
  // R's optimiser warns at an estimate that agrees with rStats.js's
  { fn: "free1way", when: agreesBut, reason: "D1322 (NEW-fw-1): R's optimiser warns (\"NA/NaN function evaluation\", \"unsuccessful optimisation in free1way: ...\") at an estimate that agrees with rStats.js's (check: the case agrees without those warnings)" },
  { fn: "summary.free1way", when: agreesBut, reason: "D1322 (NEW-fw-1): R's optimiser warns at an estimate that agrees with rStats.js's (check: the case agrees without those warnings)" },
  { fn: "confint.free1way", when: agreesBut, reason: "D1322 (NEW-fw-1): R's optimiser warns at an estimate that agrees with rStats.js's (check: the case agrees without those warnings)" },
  // the likelihood ratio and Rao intervals: R's root finder stops earlier
  {
    fn: "confint.free1way",
    when: (c) => {
      if ((c.opts.test !== "LRT" && c.opts.test !== "Rao") || c.r.error !== undefined || c.r.warnings.length > 0) return false;
      const f = fitOfCase(c);
      const js = free1wayConfint(f, c.opts as Any);
      const r = RNUM((c.r.value as Any).ci);
      if (!js.flat().every((v, k) => Math.abs(v - r[k]!) <= 1e-4)) return false;
      if ((c.opts.what ?? "shift") !== "shift") return true;
      // on the shift scale: rStats.js's limits are closer to the roots than R's
      const q2 = qnorm(1 - (1 - ((c.opts.level as number | undefined) ?? 0.95)) / 2) ** 2;
      const K1 = f.coefficients.length;
      const g = (i: number, m: number): number => {
        const mu = f.coefficients.map((v, k) => (k === i ? m : v) + f.mu[k]!);
        const at = f.fitAt(mu, K1 > 1 ? i : undefined);
        return (c.opts.test === "LRT" ? 2 * (f.logLik - at.logLik) : at.rao) - q2;
      };
      return js.every((lim, i) => lim.every((v, s) => Math.abs(g(i, v)) <= Math.abs(g(i, r[2 * i + s]!))));
    },
    reason: "D1322 (NEW-fw-2): the likelihood ratio and Rao intervals: R's limits are about 1e-6 from rStats.js's, which are closer to the roots (check: the statistic less the quantile is smaller at rStats.js's limits)",
  },
];

describe("fuzz1351-tests-htestA2fw: free1way and its methods on covering arrays", () => {
  it("matches R except the known differences", () => {
    const calls: Record<string, FuzzCall> = { ...CALLS };
    // the seed of the case being compared: the call of rfree1way needs it, and checkFuzz passes only input and options
    calls.rfree1way = {
      call: (i, o: Any) => {
        setSeed((i as Any).seed);
        const op: Any = {};
        if (o.prob !== undefined) op.prob = nums(o.prob);
        if (o.alloc_ratio !== undefined) op.allocRatio = nums(o.alloc_ratio);
        if (o.blocks !== undefined) op.blocks = o.blocks;
        if (o.strata_ratio !== undefined) op.strataRatio = nums(o.strata_ratio);
        if (o.delta !== undefined) op.delta = nums(o.delta);
        if (o.link !== undefined) op.link = o.link;
        const z = rfree1way(nums((i as Any).n)[0]!, op);
        return { y: z.y, groups: z.groups, ...(z.blocks === undefined ? {} : { blocks: z.blocks }) };
      },
      keepStrings: true,
      options: { warnings: false },
    };
    const counts = checkFuzz(EXP, calls, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
