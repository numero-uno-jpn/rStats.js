// Missing values in the data and the group labels of the k-sample tests, the post hoc tests, the block designs and the
// formula forms of the tests with naAction against R (1.43.0 stage 3, briefs/na-143.ja.md section 3,
// experiments/fuzz1351-na-group.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-na-group.json). R's missing label is
// NA; rStats.js's is null, NaN or undefined (the case's naKind), in the (x, g) forms and in the data frames of the
// formula forms. Each field within 1e-6 (relative above 1); R's warnings are not compared (design rule 1).
import { FLIGNER_TIES, flignerSplitTies, groupsOf } from "./helpers/exactRanks.js";
import { describe, expect, it } from "vitest";
import * as R from "../src/api-reference.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { CompareOptions, Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-na-group";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type In = Record<string, unknown>;
const OPT: CompareOptions = { tol: 1e-6, warnings: false };
const H = (t: Any): Fields => ({ statistic: t.statistic, p: t.pValue });
const byCols = (m: readonly (readonly number[])[]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));
const PM = (t: Any): Fields => ({ statistic: byCols(t.statistic), p: byCols(t.pValue) });

/** The case's data: x, the labels with rStats.js's missing value of the case's kind, blocks, time and status */
interface Data { x: number[]; g: Any[]; b: Any[]; h: Any[]; h2: Any[]; time: number[]; status: number[]; formula: boolean }
function data(i: In): Data {
  const miss = i.naKind === "NaN" ? NaN : i.naKind === "undefined" ? undefined : null;
  const labels = (v: unknown): Any[] => (v === undefined ? [] : [v].flat().map((l) => (l === "NA" ? miss : l)));
  return { x: nums(i.x), g: labels(i.g), b: labels(i.b), h: labels(i.h), h2: labels(i.h2), time: nums(i.time), status: nums(i.status), formula: i.form === "formula" };
}
const c = (f: (d: Data, o: Any) => Fields, options: CompareOptions = OPT): FuzzCall => ({ call: (i, o) => f(data(i), o), options });
/** The options of a formula form: naAction ("omit" or "fail") */
const act = (o: Any): Any => (o.naAction === undefined ? {} : { naAction: o.naAction });
const frame = (d: Data): Any => ({ y: d.x, g: d.g });
/** Groups a and b (the rows of c left out; a missing label kept) */
const two = (d: Data): Any => {
  const k = d.g.map((l) => l !== "c");
  return { y: d.x.filter((_, r) => k[r]), g: d.g.filter((_, r) => k[r]) };
};
const block = (d: Data): Any => ({ y: d.x, w: d.g, b: d.b });

const CALLS: Record<string, FuzzCall> = {
  "kruskal.test": c((d, o) => H(d.formula ? A.kruskalTest("y ~ g", frame(d), act(o)) : A.kruskalTest(d.x, d.g))),
  "fligner.test": c((d, o) => H(d.formula ? A.flignerTest("y ~ g", frame(d), act(o)) : A.flignerTest(d.x, d.g))),
  "oneway.test": c((d, o) => H(d.formula ? A.onewayTest("y ~ g", frame(d), act(o)) : A.onewayTest(d.x, d.g))),
  "bartlett.test": c((d, o) => H(A.bartlettTest("y ~ g", frame(d), act(o)))),
  aov: c((d) => {
    const t = A.aovSummary(A.aov(d.x, d.g)).table[0];
    return { F: t[3], p: t[4] };
  }),
  TukeyHSD: c((d) => {
    const t = A.TukeyHSD(d.x, d.g);
    return { diff: t.diff, p: t.pAdj };
  }),
  "pairwise.t.test": c((d) => ({ p: byCols(A.pairwiseTTest(d.x, d.g).pValue) })),
  "pairwise.wilcox.test": c((d) => ({ p: byCols(A.pairwiseWilcoxTest(d.x, d.g, { exact: false }).pValue) })),
  leveneTest: c((d) => {
    const t = A.leveneTest(d.x, d.g).table[0];
    return { F: t[1], p: t[2] };
  }),
  "dunn.test": c((d) => {
    const t = A.dunnTest(d.x, d.g);
    return { Z: t.Z, P: t.P };
  }),
  kwAllPairsDunnTest: c((d) => PM(A.kwAllPairsDunnTest(d.x, d.g))),
  kwManyOneDunnTest: c((d) => PM(A.kwManyOneDunnTest(d.x, d.g))),
  // (the p-values from mvtnorm's randomized integration)
  dunnettTest: c((d) => PM(A.dunnettTest(d.x, d.g)), { ...OPT, fieldTol: { p: 1e-3 } }),
  gamesHowellTest: c((d) => PM(A.gamesHowellTest(d.x, d.g))),
  tukeyTest: c((d) => PM(A.tukeyTest(d.x, d.g))),
  manyOneUTest: c((d) => PM(A.manyOneUTest(d.x, d.g))),
  kwAllPairsConoverTest: c((d) => PM(A.kwAllPairsConoverTest(d.x, d.g))),
  kwManyOneConoverTest: c((d) => PM(A.kwManyOneConoverTest(d.x, d.g))),
  kwAllPairsNemenyiTest: c((d) => PM(A.kwAllPairsNemenyiTest(d.x, d.g))),
  williamsTest: c((d) => ({ statistic: A.williamsTest(d.x, d.g).statistic })),
  shirleyWilliamsTest: c((d) => ({ statistic: A.shirleyWilliamsTest(d.x, d.g, { alternative: "greater" }).statistic })),
  scheffeTest: c((d) => PM(A.scheffeTest(d.x, d.g))),
  ScheffeTest: c((d) => {
    const t = A.scheffePostHoc(d.x, d.g);
    return { diff: t.diff, p: t.pValue };
  }),
  dscfAllPairsTest: c((d) => PM(A.dscfAllPairsTest(d.x, d.g))),
  tamhaneT2Test: c((d) => PM(A.tamhaneT2Test(d.x, d.g))),
  JonckheereTerpstraTest: c((d) => H(A.jonckheereTest(d.x, d.g))),
  tapply: c((d) => ({ v: A.tapply(d.x, d.g, (v: number[]) => v.reduce((a, b) => a + b, 0)).values })),
  survdiff: c((d) => {
    const s = A.survdiff(d.time, d.status, d.g);
    return { chisq: s.chisq, obs: s.obs, exp: s.exp };
  }),
  "t.test": c((d, o) => H(A.tTest("y ~ g", two(d), act(o)))),
  "wilcox.test": c((d, o) => H(A.wilcoxTest("y ~ g", two(d), { exact: false, ...act(o) }))),
  "var.test": c((d, o) => H(A.varTest("y ~ g", two(d), act(o)))),
  "ansari.test": c((d, o) => H(A.ansariTest("y ~ g", two(d), { exact: false, ...act(o) }))),
  "mood.test": c((d, o) => H(A.moodTest("y ~ g", two(d), act(o)))),
  "ks.test": c((d, o) => H(A.ksTest("y ~ g", two(d), act(o)))),
  "friedman.test": c((d, o) => H(A.friedmanTest("y ~ w | b", block(d), act(o)))),
  "quade.test": c((d, o) => H(A.quadeTest("y ~ w | b", block(d), act(o)))),
  frdAllPairsConoverTest: c((d) => PM(A.frdAllPairsConoverTest(d.x, d.g, d.b))),
  frdAllPairsNemenyiTest: c((d) => PM(A.frdAllPairsNemenyiTest(d.x, d.g, d.b))),
  frdManyOneNemenyiTest: c((d) => PM(A.frdManyOneNemenyiTest(d.x, d.g, d.b))),
  pageTest: c((d) => H(A.pageTest(d.x, d.g, d.b))),
  "chisq.test": c((d) => H(A.chisqTest(d.h, d.h2))),
  "mcnemar.test": c((d) => H(A.mcnemarTest(d.h, d.h2))),
};

const place = (c: FuzzCase): string => c.factors?.naPlace ?? "";
const throwsWith = (c: FuzzCase, re: RegExp): boolean => {
  try {
    CALLS[c.fn]!.call(c.input, {});
    return false;
  } catch (e) {
    return re.test((e as Error).message);
  }
};
/** The case's input without the rows where x or the label is missing */
const complete = (c: FuzzCase): In => {
  const x = nums(c.input.x);
  const g = [c.input.g].flat() as string[];
  const k = x.map((v, r) => !Number.isNaN(v) && g[r] !== "NA");
  return { ...c.input, x: x.filter((_, r) => k[r]).map(String), g: g.filter((_, r) => k[r]) };
};
const same = (a: Fields, b: Fields): boolean => JSON.stringify(a) === JSON.stringify(b);
const allMissing = (c: FuzzCase): boolean => c.r.error !== undefined || nums((c.r.value as Any)?.p).every(Number.isNaN);
/**
 * 1.49.2: R's two-sided p is min(1, 2 P(max T >= |t|)) (PMCMRplus); rStats.js gives P(max |T| >= |t|). Holds where the
 * statistics agree, R's p is twice rStats.js's one-sided p in t's direction and rStats.js's two-sided p is not above it
 */
const dunnettTwice = (c: FuzzCase): boolean => {
  const v = c.r.value as Any;
  if (v === undefined) return false;
  const d = data(c.input);
  const run = (alternative?: string): Fields => PM(A.dunnettTest(d.x, d.g, alternative === undefined ? {} : { alternative }));
  const two = run(), greater = run("greater"), less = run("less");
  const t = two.statistic as number[], rt = nums(v.statistic), rp = nums(v.p);
  return t.length === rt.length && t.every((u, k) => {
    if (Number.isNaN(u)) return Number.isNaN(rt[k]!);
    const twice = Math.min(1, 2 * ((u >= 0 ? greater : less).p as number[])[k]!);
    return Math.abs(u - rt[k]!) < 1e-6 && Math.abs(twice - rp[k]!) < 1e-3 && (two.p as number[])[k]! <= twice + 1e-3;
  });
};
const KNOWN: KnownFuzz[] = [
  {
    fn: "fligner.test",
    when: (c) => {
      const d = data(c.input);
      return flignerSplitTies(groupsOf(d.x, d.g), nums((c.r.value as Any)?.statistic)[0]!, A.flignerTest(d.x, d.g).statistic);
    },
    reason: FLIGNER_TIES,
  },
  { fn: "dunnettTest", when: dunnettTwice, reason: "1.49.2 (review r3 F1, r-bug): PMCMRplus' two-sided p-values are min(1, 2 P(max T >= |t|)); rStats.js's are P(max |T| >= |t|), as multcomp (experiments/fix1492/I/dunnett.out)" },
  {
    fn: "JonckheereTerpstraTest",
    // the criterion: R's p-value below 0, and rStats.js's result that of the complete pairs
    when: (c) => nums((c.r.value as Any)?.p)[0]! < 0 && same(CALLS[c.fn]!.call(c.input, {}), CALLS[c.fn]!.call(complete(c), {})),
    reason: "D1431 (r-bug, suspected): DescTools' JonckheereTerpstraTest gives a negative p-value with a missing value; rStats.js leaves the incomplete pairs out",
  },
  ...["pairwise.t.test", "pairwise.wilcox.test"].map((fn): KnownFuzz => ({
    fn, when: (c) => place(c) === "onegroup" && throwsWith(c, /at least two groups/), reason: "D1423: one group left: R returns an empty table; rStats.js stops",
  })),
  ...["pairwise.t.test", "pairwise.wilcox.test", "kwManyOneDunnTest", "dunnettTest", "kwManyOneConoverTest", "williamsTest", "shirleyWilliamsTest"].map((fn): KnownFuzz => ({
    fn, when: (c) => place(c) === "group" && allMissing(c), reason: "D1430 (r-fails): a group whose values are all missing: R keeps its level (NA p-values or an error); rStats.js leaves the group out",
  })),
];

describe("missing values in the data and the group labels against R (fuzz1351-na-group)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});

