// The multiple comparisons on covering arrays of their options and the input axes (1.35.1 P3n, the tests area's group
// A, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-htestAmc.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-htestAmc.json): PMCMRplus's Kruskal-Wallis family, Dunnett, Tukey,
// Games-Howell, Tamhane, Scheffe, Williams and Shirley-Williams, dunn.test, multcomp's Dunnett contrasts, DescTools'
// ScheffeTest and p.adjust (the Friedman family and Page: test/fuzz1351-tests-htestAfrd.test.ts). The permutations of Shirley-Williams' "boot" run on R's stream from the case's
// rseed. See test/helpers/fuzz.ts. The calls and known differences of the two test files of the experiment
// (fuzz1351-tests-htestAmc.test.ts and its parts -exact (PMCMRplus' Dunnett and the single-step Conover test) and -glht
// (multcomp's Dunnett), their exact multivariate probabilities, and -swt, the Shirley-Williams permutations, kept apart for the time).
import {
  dscfAllPairsTest, dunnettTest, dunnTest, gamesHowellTest,
  glhtDunnett, kwAllPairsConoverTest, kwAllPairsDunnTest, kwAllPairsNemenyiTest, kwManyOneConoverTest, kwManyOneDunnTest,
  manyOneUTest, pAdjust, scheffePostHoc, scheffeTest, shirleyWilliamsTest, tamhaneT2Test, tukeyTest, williamsTest,
  type PMCMRResult,
} from "../src/entries/tests.js";
import { setSeed } from "../src/entries/distributions.js";
import { upwardTest } from "./helpers/shirleyUpward.js";
import { camelOptions, checkFuzzPart, nums, onceEach, type FuzzCall, type FuzzCase, type FuzzPart, type KnownFuzz } from "./helpers/fuzz.js";

export const EXP = "fuzz1351-tests-htestAmc";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const pm = (t: PMCMRResult) => ({ statistic: t.statistic.flat(), p: t.pValue.flat(), warnings: t.warnings });
const oneway = (f: (x: number[], g: string[], o: Any) => PMCMRResult): FuzzCall => ({
  call: (i, o) => {
    setSeed(nums(i.rseed)[0]!);
    return pm(f(nums(i.x), [i.g].flat() as string[], o));
  },
});
const williams = (f: (x: number[], g: string[], o: Any) => Any): FuzzCall => ({
  call: (i, o) => {
    setSeed(nums(i.rseed)[0]!);
    const t = f(nums(i.x), [i.g].flat() as string[], o);
    return { statistic: t.statistic, ...(t.critValue === null ? {} : { crit: t.critValue }), ...(t.pValue === null ? {} : { p: t.pValue }), warnings: t.warnings };
  },
});

// (each case computed once: the known differences of the Dunnett-type p-values compute it again, onlyP below)
export const CALLS: Record<string, FuzzCall> = onceEach({
  dscfAllPairsTest: oneway((x, g) => dscfAllPairsTest(x, g)),
  dunnettTest: oneway(dunnettTest),
  gamesHowellTest: oneway((x, g) => gamesHowellTest(x, g)),
  kwAllPairsConoverTest: oneway(kwAllPairsConoverTest),
  kwAllPairsDunnTest: oneway(kwAllPairsDunnTest),
  kwAllPairsNemenyiTest: oneway(kwAllPairsNemenyiTest),
  kwManyOneConoverTest: oneway(kwManyOneConoverTest),
  kwManyOneDunnTest: oneway(kwManyOneDunnTest),
  manyOneUTest: oneway(manyOneUTest),
  scheffeTest: oneway((x, g) => scheffeTest(x, g)),
  tamhaneT2Test: oneway((x, g, o) => tamhaneT2Test(x, g, o)),
  tukeyTest: oneway((x, g) => tukeyTest(x, g)),
  williamsTest: williams(williamsTest),
  shirleyWilliamsTest: williams(shirleyWilliamsTest),
  "dunn.test": {
    call: (i, o) => {
      const t = dunnTest(nums(i.x), [i.g].flat() as string[], o as Any);
      return { Z: t.Z, P: t.P, "P.adjusted": t.PAdjusted, comparisons: t.comparisons, warnings: t.warnings };
    },
    // (dunn.test's chi2, the Kruskal-Wallis statistic, is not in rStats.js's result: kruskalTest gives it)
    options: { skip: ["chi2"] },
  },
  "glht.Dunnett": {
    call: (i, o) => {
      const t = glhtDunnett(nums(i.x), [i.g].flat() as string[], o as Any);
      return { estimate: t.estimate, se: t.se, t: t.t, p: t.p, df: t.df, warnings: t.warnings };
    },
  },
  ScheffeTest: {
    call: (i, o) => {
      const opts: Any = { ...o };
      if (o.contrasts !== undefined) opts.contrasts = (o.contrasts as unknown[]).map((r) => nums(r));
      const t = scheffePostHoc(nums(i.x), [i.g].flat() as string[], opts);
      return { diff: t.diff, p: t.pValue, ...(t.confLevel === null ? {} : { lower: t.lower, upper: t.upper }), warnings: t.warnings };
    },
  },
  "p.adjust": { call: (i, o) => ({ p: pAdjust(nums(i.p), o as Any) }) },
});

const ax = (c: FuzzCase, a: string): boolean => (c.axes ?? []).includes(a);
const scaled = (c: FuzzCase): boolean => ax(c, "scaleHuge") || ax(c, "scaleTiny");
const rErr = (c: FuzzCase, re: RegExp): boolean => c.r.error !== undefined && re.test(c.r.error);
const rWarned = (c: FuzzCase, re: RegExp): boolean => (c.r.warnings ?? []).some((w) => re.test(w));
const hasNa = (c: FuzzCase): boolean => nums(c.input.x).some(Number.isNaN);
/** The groups (values not missing) */
const groupsOf = (c: FuzzCase): number[][] => {
  const x = nums(c.input.x), g = [c.input.g].flat() as string[];
  const m = new Map<string, number[]>();
  x.forEach((v, i) => { if (!Number.isNaN(v)) m.set(g[i]!, [...(m.get(g[i]!) ?? []), v]); });
  return [...m.values()];
};
/** Every group constant (the pooled within-group variance 0), or a group of one value */
const flatGroups = (c: FuzzCase): boolean => groupsOf(c).every((v) => v.every((u) => u === v[0]));
const oneValueGroup = (c: FuzzCase): boolean => groupsOf(c).some((v) => v.length < 2);
/**
 * The case differs from R in its p-values only, each within `tol` (absolute), the statistics within 1e-6 (the comparison's own tolerance):
 * for R's p-values from a random integration (D0127, D0885), so that the rest of the case is still compared
 */
const onlyP = (c: FuzzCase, tol: number): boolean => {
  const v = c.r.value as Any;
  if (v === undefined) return false;
  let t: Any;
  try {
    t = CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
  } catch {
    return false;
  }
  const flat = (u: unknown): number[] => [u].flat(Infinity) as number[];
  const same = (a: number[], b: number[], ok: (x: number, y: number) => boolean): boolean =>
    a.length === b.length && a.every((x, k) => (Number.isNaN(x) && Number.isNaN(b[k]!)) || ok(x, b[k]!));
  const stat = c.fn === "glht.Dunnett" ? "t" : "statistic";
  return same(flat(t[stat]), nums(v[stat]), (x, y) => Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y)))
    && same(flat(t.p), nums(v.p), (x, y) => Math.abs(x - y) <= tol);
};
/**
 * dunnettTest two-sided, 1.49.2 (review r3 F1): PMCMRplus' p is min(1, 2 P(max T >= |t|)), rStats.js's the two-sided
 * probability P(max |T| >= |t|), never above it. Known where the statistics agree, R's p is that formula of the one-sided
 * probabilities (within mvtnorm's 1e-3) and rStats.js's p is not above it
 */
const dunnettTwice = (c: FuzzCase): boolean => {
  const v = c.r.value as Any;
  if (v === undefined || c.fn !== "dunnettTest" || (c.opts.alternative ?? "two.sided") !== "two.sided") return false;
  // (CALLS takes no options for dunnettTest)
  const run = (alternative: string): Any => dunnettTest(nums(c.input.x), [c.input.g].flat() as string[], { ...camelOptions(c.opts), alternative } as Any);
  const two = run("two.sided"), greater = run("greater"), less = run("less");
  const flat = (u: unknown): number[] => [u].flat(Infinity) as number[];
  const t = flat(two.statistic), rt = nums(v.statistic), rp = nums(v.p);
  if (t.length !== rt.length) return false;
  return t.every((u, k) => {
    if (Number.isNaN(u)) return Number.isNaN(rt[k]!);
    const twice = Math.min(1, 2 * flat(u >= 0 ? greater.pValue : less.pValue)[k]!);
    const p = flat(two.pValue)[k]!;
    return Math.abs(u - rt[k]!) <= 1e-6 * Math.max(1, Math.abs(u)) && Math.abs(twice - rp[k]!) <= 1e-3 && p <= twice + 1e-12;
  });
};
/** Two p-values equal or within 1e-12 relative */
const nearTies = (p: number[]): boolean => p.some((x, i) => p.some((y, j) => j > i && Math.abs(x - y) <= 1e-12 * Math.max(x, y)));
const singleStep = (c: FuzzCase): boolean => (c.opts["p.adjust.method"] ?? "single-step") === "single-step";
/**
 * manyOneUTest where PMCMRplus takes the sign of z from the rank sums (1.49.2): |z| as R, every sign that of the
 * difference of the mean ranks, and the two-sided p-values as R (exact single-step: within pmvnorm's 1e-3)
 */
const rankSumSign = (c: FuzzCase): boolean => {
  const v = c.r.value as Any;
  if (v === undefined) return false;
  const t = CALLS[c.fn]!.call(c.input, camelOptions(c.opts)) as Any;
  const z = [t.statistic].flat(Infinity) as number[], p = [t.p].flat(Infinity) as number[];
  const rz = nums(v.statistic), rp = nums(v.p);
  const x = nums(c.input.x), g = [c.input.g].flat() as string[];
  const kept = x.map((value, i) => ({ value, group: g[i]! })).filter((o) => !Number.isNaN(o.value));
  const levels = [...new Set(kept.map((o) => o.group))].sort();
  const higher = (name: string): number => {
    const a = kept.filter((o) => o.group === levels[0]).map((o) => o.value);
    const b = kept.filter((o) => o.group === name).map((o) => o.value);
    return Math.sign(b.reduce((s, y) => s + a.reduce((u, w) => u + Math.sign(y - w), 0), 0));
  };
  if (z.length !== rz.length || z.length !== levels.length - 1) return false;
  if (!z.every((u, k) => (Number.isNaN(u) && Number.isNaN(rz[k]!)) || Math.abs(Math.abs(u) - Math.abs(rz[k]!)) <= 1e-6 * Math.max(1, Math.abs(u)) && Math.sign(u) === higher(levels[k + 1]!))) return false;
  if ((c.opts.alternative ?? "two.sided") !== "two.sided") return true;
  return p.every((u, k) => (Number.isNaN(u) && Number.isNaN(rp[k]!)) || Math.abs(u - rp[k]!) <= (singleStep(c) ? 1e-3 : 1e-9));
};
const PARAMETRIC = ["dunnettTest", "gamesHowellTest", "tamhaneT2Test", "tukeyTest", "scheffeTest", "williamsTest", "ScheffeTest", "glht.Dunnett"];

export const KNOWN: KnownFuzz[] = [
  ...PARAMETRIC.map((fn) => ({ fn, when: scaled, reason: "D0266 and D0275: data near 1e+-300: PMCMRplus', multcomp's and DescTools' variances underflow to 0 or overflow (statistics 0, Inf or NaN; R's errors \"dimensions of coefficients and covariance matrix don't match\", \"NA/NaN/Inf in foreign function call\"); rStats.js rescales by powers of 2" })),
  ...["tukeyTest", "scheffeTest", "williamsTest", "ScheffeTest", "glht.Dunnett"].map((fn) => ({ fn, when: (c: FuzzCase) => flatGroups(c), reason: "D0979: a pooled within-group variance of 0 (every group constant) is an error in rStats.js (\"the pooled within-group variance is 0\"); R returns NaN or Inf, or stops (\"missing value where TRUE/FALSE needed\")" })),
  ...["dunnettTest", "kwManyOneDunnTest", "manyOneUTest", "kwManyOneConoverTest"].map((fn) => ({ fn, when: (c: FuzzCase) => rErr(c, /not specified or contains NA/), reason: "D1326 (NEW-htestA-11, r-fails): mvtnorm stops (\"'upper' (or 'lower') not specified or contains NA\") where a statistic is NaN (a group of one value, constant data); rStats.js returns its NaN" })),
  ...["dunnettTest", "glht.Dunnett"].map((fn) => ({ fn, when: (c: FuzzCase) => onlyP(c, 1e-3), reason: "D0127: Dunnett's p-values are exact in rStats.js, R's from mvtnorm's randomised integration (about 1e-3 absolute). Known only where the statistics agree to 1e-6 and the p-values to 1e-3" })),
  ...["kwManyOneDunnTest", "manyOneUTest", "kwManyOneConoverTest"].map((fn) => ({ fn, when: (c: FuzzCase) => singleStep(c) && onlyP(c, 1e-3), reason: "D0127 and D0885: the single-step many-to-one p-values are exact in rStats.js, R's from mvtnorm's randomised integration (about 1e-3 absolute). Known only where the statistics agree to 1e-6 and the p-values to 1e-3" })),
  ...["williamsTest", "tukeyTest"].map((fn) => ({ fn, when: (c: FuzzCase) => hasNa(c) && nums((c.r.value as Any)?.statistic).some(Number.isNaN), reason: "D1327 (NEW-htestA-10, R's value has no meaning): PMCMRplus' williamsTest and tukeyTest do not drop a missing value: the statistics of its group (williamsTest: all) are NA; rStats.js drops it, as the other tests" })),
  { fn: "gamesHowellTest", when: (c) => rWarned(c, /NaNs produced/) && nums((c.r.value as Any)?.p).some(Number.isNaN), reason: "D1326 (NEW-htestA-13, r-fails): Welch degrees of freedom below 2 (groups of two values, or a group without variance): PMCMRplus' studentized-range p-values are NaN (\"NaNs produced\"); rStats.js's ptukey gives them" },
  { fn: "tukeyTest", when: (c) => oneValueGroup(c) && nums((c.r.value as Any)?.statistic).every(Number.isNaN), reason: "D1326 (NEW-htestA-16, r-fails): a group of one value: PMCMRplus' tukeyTest gives NA everywhere; rStats.js pools the variance of the other groups (the group adds no degrees of freedom)" },
  {
    fn: "shirleyWilliamsTest",
    when: (c) => { const v = c.r.value as Any; return v !== undefined && [v.p].flat()[0] === "1" && nums(v.statistic)[0]! < 0; },
    reason: "D1328 (NEW-htestA-12, r-bug, for the owner): the permutation method's p-value of the first dose: PMCMRplus takes min(1, 2 P(Z >= z)), 1 for every negative statistic, whatever the alternative (78 cases: 2 Phi(-|z|) where z >= 0, 1 where z < 0; independent of the scale, experiments/check1351-p3n-swt1.txt); rStats.js the two-sided normal p-value 2 Phi(-|z|) (documented)",
  },
  {
    fn: "shirleyWilliamsTest",
    when: (c) => {
      const v = c.r.value as Any;
      const js = CALLS.shirleyWilliamsTest!.call(c.input, camelOptions(c.opts, true)) as Any;
      const [p, own] = [nums(v.p), nums(js.p)];
      const same = nums(v.statistic).every((t, i) => Math.abs(t - nums(js.statistic)[i]!) <= 1e-12 * Math.max(1, Math.abs(t)));
      return same && p.slice(1).some((q, i) => own[i + 1]! > q) && p.slice(1).every((q, i) => own[i + 1]! - q >= 0 && own[i + 1]! - q <= 0.01);
    },
    reason: "1.49.2 (review htest6 H4, r-bug): permutations whose statistic equals the observed one but for the rounding of the mean ranks: rStats.js counts them, R only those not rounded below it (check: the same statistics, p-values larger by at most 0.01, as the enumeration of test/fix1492-review-htest2.test.ts)",
  },
  {
    fn: "shirleyWilliamsTest",
    when: (c) => {
      const v = c.r.value as Any;
      if (v === undefined || v.p === undefined || v.p === null) return false;
      const own = CALLS.shirleyWilliamsTest!.call(c.input, camelOptions(c.opts, true)) as Any;
      setSeed(nums(c.input.rseed)[0]!);
      const x = nums(c.input.x), g = [c.input.g].flat() as string[];
      const groups = [...new Set(g)].sort().map((name) => x.filter((u, i) => g[i] === name && !Number.isNaN(u))).filter((u) => u.length > 0);
      const up = upwardTest(groups.flat(), groups.map((u) => u.length), (c.opts.nperm as number | undefined) ?? 10000);
      const rt = nums(v.statistic), t = nums(own.statistic);
      return up.statistic.every((u, k) => Math.abs(u - rt[k]!) <= 1e-9 * Math.max(1, Math.abs(u)))
        && up.p.every((q, k) => q - nums(v.p)[k + 1]! >= -1e-12 && q - nums(v.p)[k + 1]! <= 0.01)
        && t.every((u, k) => Math.abs(u) >= Math.abs(rt[k]!) - 1e-9);
    },
    reason: "1.49.2 (review htest6 H5, r-bug): PMCMRplus' two-sided permutation test uses the statistic of an increasing trend whatever the direction, so that x and -x have different p-values; rStats.js takes the larger of the upward and the downward statistic, in the data and in the permutations. Known where R's statistics and p-values are those of the upward statistic (test/helpers/shirleyUpward.ts, on the same stream; p to 0.01 for permutations equal but for rounding)",
  },
  { fn: "dunn.test", when: (c) => rErr(c, /missing value where TRUE\/FALSE needed/) && new Set(groupsOf(c).flat()).size === 1, reason: "D1326 (NEW-htestA-15, r-fails): all values equal: dunn.test stops (\"missing value where TRUE/FALSE needed\"); rStats.js returns its NaN statistics" },
  {
    fn: "dunn.test",
    when: (c) => ["holm", "hs", "hochberg", "bh", "by"].includes(c.opts.method as string) && nearTies(nums((c.r.value as Any)?.P)),
    reason: "D1329 (NEW-htestA-14, design, documented in src/htest/multipleComparisons.ts dunnAdjust): dunn.test's step-down and step-up adjustments rank equal p-values in the order of the comparisons, so they get different adjusted values (0.7327 and 1 for two p-values 0.3663 with hochberg); rStats.js gives a run of equal p-values its first rank. P-values equal to a few ulps (Z of +-0.2657 that differ in the last digit) are ranked by those ulps in both, in either order",
  },
  { fn: "tamhaneT2Test", when: (c) => c.opts.welch === false && rWarned(c, /not balanced/), reason: "UNRESOLVED-htestA-9 (was NEW-htestA-9; R's warning; narrowed in 1.47.0, experiments/w147/w3/14-t2-warning.R): PMCMRplus' T2' (welch false) warns \"Sample sizes or standard errors are not balanced. T2 test is recommended.\"; rStats.js has no such warning. Its rule, from groups of exact sizes and SDs: never with equal sizes (whatever the SDs) nor with equal standard errors (whatever the sizes); otherwise by the ratio of the largest to the smallest standard error, but at a threshold that moves with the sizes (6, 6, 24: 1.05 no, 1.1 yes; 6, 6, 8 at 1.155 no; 10, 10, 14 at 1.183 yes): not determined, so not imitated" },
  { fn: "dunnettTest", when: dunnettTwice, reason: "1.49.2 (review r3 F1, r-bug): PMCMRplus' two-sided p-values are min(1, 2 P(max T >= |t|)); rStats.js's are P(max |T| >= |t|), as multcomp (experiments/fix1492/I/dunnett.out)" },
  { fn: "manyOneUTest", when: (c) => rankSumSign(c), reason: "1.49.2 (review htest-6 F1, r-bug): PMCMRplus takes the sign of z from the rank sums, which also depend on the group sizes: with unequal sizes a higher group can get a negative z (and the one-sided p-values of the other direction); rStats.js takes the sign of U - n1 nj / 2" },
];


/** The parts of the comparison (each test file under the test timeout; 1.35.1 P3q: each under 40 s alone) */
const SWT = ["shirleyWilliamsTest"];
/** The calls with an exact multivariate t or normal probability (rStats.js integrates them; the slow ones) */
const EXACT = ["dunnettTest", "kwManyOneConoverTest"];
const GLHT = ["glht.Dunnett"];
/** multcomp's Dunnett on the arrays of the seeds 1351043 and 1351044 (the other seeds and the cases outside: glht) */
const glhtLater = (c: FuzzCase): boolean => c.set === 1351043 || c.set === 1351044;
export const PARTS: FuzzPart[] = [
  { name: "main", fns: Object.keys(CALLS).filter((fn) => ![...SWT, ...EXACT, ...GLHT].includes(fn)), select: () => true },
  { name: "exact", fns: ["dunnettTest"], select: () => true },
  { name: "exact-conover", fns: ["kwManyOneConoverTest"], select: () => true },
  { name: "glht", fns: GLHT, select: (c) => !glhtLater(c) },
  { name: "glht-1351043-1351044", fns: GLHT, select: glhtLater },
  { name: "swt", fns: SWT, select: () => true },
];
export const ownerOf = (k: KnownFuzz): string =>
  SWT.includes(k.fn) ? "swt" : k.fn === "dunnettTest" ? "exact" : k.fn === "kwManyOneConoverTest" ? "exact-conover" : GLHT.includes(k.fn) ? "glht" : "main";
export const checkPart = (name: string): Record<string, number> => checkFuzzPart(EXP, CALLS, KNOWN, PARTS, name, ownerOf);
