// The edge check of silhouette, ckmeans, classIntervals, naiveBayes and naiveBayesPredict (1.38.0) after 1.40.1:
// scales 1e±150 and 1e±300, a common part of 1e8 or 1e15, small and large samples, a missing point for silhouette,
// far new values and many predictors for predict (experiments/fuzz1351-multivariate-clusteredge.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-multivariate-clusteredge.json). A case keeps its data before the shift and the
// scale (raw) with the numbers shift and scale; the data are made here as R made them, (raw + shift) * scale, which
// gives the same doubles. Two checks:
// - every case agrees with R or is a known difference (the calls of test/helpers/cluster138.ts);
// - invariance: every scaled case (without a common part, or scaled by a power of 2: the scaled data are then the
//   unscaled ones exactly, times the scale) gives rStats.js's answer for the unscaled data (raw + shift), scaled: the same
//   clusters, widths and probabilities, breaks and centres times the scale, sums of squares times its square. This
//   holds where R breaks down too (its sums of squares overflow), so it shows that rStats.js is right there.
import { describe, expect, it } from "vitest";
import { CALLS, D_FIXED, D_UNDERFLOW, D_WHOLE, TOL, arr, byThreshold, fixedKept, num, wholeNp, type Fields, type In } from "./helpers/cluster138.js";
import { checkFuzz, fuzzCases, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import { setWarningHandler } from "../src/index.js";

const EXP = "fuzz1351-multivariate-clusteredge";

// ---- the data from raw, shift and scale (R's tokens: numbers as text, NA and NaN kept)
const NUMERIC = /^[-+]?(\d|\.\d|Inf$)/;
const isNumericColumn = (v: unknown[]): boolean =>
  v.some((x) => typeof x === "string" && NUMERIC.test(x)) && v.every((x) => typeof x === "string" && (x === "NA" || x === "NaN" || NUMERIC.test(x)));
const token = (v: number): string => (Number.isNaN(v) ? "NaN" : v === Infinity ? "Inf" : v === -Infinity ? "-Inf" : String(v));
const make = (v: unknown, shift: number, scale: number, back: number): string =>
  v === "NA" || v === "NaN" || v === null ? String(v ?? "NA") : token((num(v) + shift) * scale - back);
const column = (v: unknown, shift: number, scale: number, back: number): string[] => arr(v).map((x) => make(x, shift, scale, back));
function frameOf(cols: unknown, shift: number, scale: number, back: number): Record<string, unknown> {
  return Object.fromEntries(Object.entries((cols ?? {}) as Record<string, unknown>).map(([k, c]) => [k, isNumericColumn(arr(c)) ? column(c, shift, scale, back) : c]));
}
/**
 * The input of the shared calls: the data (raw + shift) * scale at the given scale (the case's own by default), less
 * `back` (the translation check takes back shift * scale, exactly: the data are on its grid)
 */
function expand(i: In, scale = num(i.scale), back = 0): In {
  const shift = num(i.shift);
  const out: In = { ...i };
  if (i.raw !== undefined) out.x = column(i.raw, shift, scale, back);
  if (i.data !== undefined) out.data = frameOf(i.data, shift, scale, back);
  if (i.newdata !== undefined) out.newdata = frameOf(i.newdata, shift, scale, back);
  return out;
}
const edgeCall = (fn: string): FuzzCall => ({ ...CALLS[fn]!, call: (i, o) => CALLS[fn]!.call(expand(i), o) });
const EDGE_CALLS: Record<string, FuzzCall> = Object.fromEntries(Object.keys(CALLS).map((fn) => [fn, edgeCall(fn)]));

const has = (c: FuzzCase, axis: string): boolean => (c.axes ?? []).includes(axis);
const scaled = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny");
const rv = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const styleOf = (c: FuzzCase): string => String(c.opts.style ?? "quantile");
const rError = (c: FuzzCase, re: RegExp): boolean => re.test(c.r.error ?? "");
/** The data R was given, as numbers (NA as NaN) */
const dataOf = (c: FuzzCase): number[] => column(c.input.raw, num(c.input.shift), num(c.input.scale), 0).map(num);
const ci = (c: FuzzCase): boolean => c.fn.startsWith("classIntervals");

/** Whether rStats.js's posteriors of some new row have an exact tie for the largest (e1071 then decides by rounding) */
function exactTie(c: FuzzCase): boolean {
  const r = CALLS["predict.naiveBayes"]!.call(expand(c.input), { ...c.opts, type: "raw" });
  const p = arr(r.raw).map(num), k = num(r.ncol);
  for (let i = 0; i < p.length / k; i++) {
    const row = p.slice(i * k, (i + 1) * k).sort((a, b) => b - a);
    if (row[0] === row[1]) return true;
  }
  return false;
}

// a rule for several functions (classIntervals' shared array and the style families): fn "*" with their names
type KnownRule = KnownFuzz & { fns?: readonly string[] };
const KNOWN_ALL: KnownRule[] = [
  { fn: "classIntervals.quantile", when: (c) => wholeNp(c, expand(c.input)), reason: D_WHOLE },
  { fn: "*", fns: ["classIntervals", "classIntervals.fixed"], when: (c) => fixedKept(c, expand(c.input)), reason: D_FIXED },
  { fn: "predict.naiveBayes", when: (c) => byThreshold(c, expand(c.input)), reason: D_UNDERFLOW },
  {
    fn: "Ckmeans.1d.dp",
    when: (c) => arr(c.input.raw).includes("NA") && c.r.error === undefined,
    reason: "D1389 (r-fails): Ckmeans.1d.dp does not check for NA and returns NA centers, sums of squares and BIC; rStats.js refuses missing values",
  },
  {
    fn: "Ckmeans.1d.dp",
    when: (c) => new Set(arr(c.input.raw)).size === 1 && Array.isArray(c.opts.y) && new Set(c.opts.y).size > 1,
    reason: "D1390 (r-bug): all values equal with unequal weights: Ckmeans.1d.dp's size is n times the first weight; rStats.js gives the sum of the weights",
  },
  {
    fn: "Ckmeans.1d.dp",
    when: (c) => has(c, "offset"),
    reason: "D1395 (r-inaccurate): a large common part (1e8, 1e15): Ckmeans.1d.dp's sums of squares and BIC are taken about centres rounded to the data's grid; rStats.js's are those of the data (the invariance under the common part)",
  },
  {
    fn: "Ckmeans.1d.dp",
    when: (c) => scaled(c),
    reason: "D1396 (r-fails): values near 1e300 or 1e-300: Ckmeans.1d.dp's BIC is NaN or infinite and near 1e300 it chooses one cluster; rStats.js's BIC is finite and its choice that of the unscaled data (the invariance under the scale)",
  },
  {
    fn: "silhouette",
    when: (c) => scaled(c),
    reason: "D0684 (design): points at 1e300 or 1e-300: R's dist overflows to Inf (silhouette stops) or underflows to 0 (widths 0); rStats.js's distances are finite",
  },
  {
    fn: "*",
    fns: ["classIntervals.hclust"],
    when: (c) => ci(c) && styleOf(c) === "hclust" && has(c, "scaleHuge") && rError(c, /NA\/NaN\/Inf in foreign function call/),
    reason: "D0684 (design): style hclust at 1e300: R's dist overflows to Inf and hclust stops; rStats.js clusters the finite distances",
  },
  {
    fn: "*",
    fns: ["classIntervals.kmeans"],
    when: (c) => ci(c) && styleOf(c) === "kmeans" && has(c, "scaleHuge"),
    reason: "D1200 (r-fails): style kmeans near 1e300: R's squared distances overflow, so its clusters differ; rStats.js normalizes for the calculation",
  },
  {
    fn: "*",
    fns: ["classIntervals", "classIntervals.sd"],
    when: (c) => ci(c) && styleOf(c) === "sd" && scaled(c),
    reason: "D0305 (r-fails): style sd at 1e300 or 1e-300: R's standard deviation overflows to Inf or underflows to 0 and its breaks collapse; rStats.js's is finite",
  },
  {
    fn: "*",
    fns: ["classIntervals.fisher"],
    when: (c) => ci(c) && styleOf(c) === "jenks" && has(c, "offset") && has(c, "pow2"),
    reason: "D1392 (r-inaccurate): jenks on values with a large common part (95.367 with differences near 1e-6): classInt loses the digits of its sums of squares and misses the optimum; rStats.js finds it",
  },
  {
    fn: "*",
    fns: ["classIntervals.fisher"],
    when: (c) => {
      if (!ci(c) || !["fisher", "jenks"].includes(styleOf(c))) return false;
      const b = arr(rv(c).brks).map(num), x = dataOf(c).filter((v) => !Number.isNaN(v));
      return b.some((v, i) => (i > 0 && v < b[i - 1]!) || v > Math.max(...x) || v < Math.min(...x));
    },
    reason: "D1393 (r-bug): classInt's fisher returned breaks out of order and far outside the data (±5e30); rStats.js returns the optimal breaks",
  },
  {
    fn: "*",
    fns: ["classIntervals"],
    when: (c) => ci(c) && styleOf(c) === "jenks" && rError(c, /missing value where TRUE\/FALSE needed/) && Math.max(...dataOf(c).filter((v) => !Number.isNaN(v)).map(Math.abs)) > 1e154,
    reason: "D1397 (r-fails): jenks on values beyond 1e154: classInt's squares overflow and it stops (\"missing value where TRUE/FALSE needed\"); rStats.js returns the breaks",
  },
  {
    fn: "*",
    fns: ["classIntervals", "classIntervals.dpih"],
    when: (c) => ci(c) && ["dpih", "headtails"].includes(styleOf(c)) && has(c, "offset") && !has(c, "scaleTiny"),
    reason: "D1398 (r-inaccurate): styles dpih and headtails on values with a large common part (1e15): classInt's dpih gives one break (seq returns from alone when the range is below 100 eps of the values) or a bandwidth off by the rounding of its mean, its headtails a head misplaced by the mean's rounding; rStats.js's are those of the data less the common part",
  },
  {
    fn: "*",
    fns: ["classIntervals", "classIntervals.dpih"],
    when: (c) => ci(c) && styleOf(c) === "dpih" && ((has(c, "scaleTiny") && rError(c, /scale estimate is zero/)) || has(c, "scaleHuge")),
    reason: "D1399 (r-fails): style dpih at 1e-300 (KernSmooth's scale estimate underflows to 0: \"scale estimate is zero for input data\") or near 1e300 (another bandwidth); rStats.js's is that of the unscaled data, scaled",
  },
  {
    fn: "*",
    fns: ["classIntervals", "classIntervals.bclust"],
    when: (c) => ci(c) && styleOf(c) === "bclust" && (rError(c, /R not run: classInt's bclust style on values near 1e300/) || (has(c, "scaleTiny") && rError(c, /bclust failed after jittering/))),
    reason: "D1400 (r-bug): style bclust near 1e300 corrupts R's memory (a later gc() aborts R; not run) and at 1e-300 fails (\"bclust failed after jittering\": the distances underflow); rStats.js returns the breaks",
  },
  {
    fn: "*",
    fns: ["classIntervals", "classIntervals.bclust"],
    when: (c) => ci(c) && styleOf(c) === "bclust" && arr(c.r.warnings).some((w) => /Quick-TRANSfer stage steps exceeded/.test(String(w))),
    reason: "D1401 (matched): a k-means of bclust whose quick-transfer stage does not settle (values 1e-14 apart): rStats.js stops after 50 n steps as R does, but where it stops in the cycle depends on the last bits, so the bootstrap centres and the random state after differ",
  },
  {
    fn: "naiveBayes",
    when: (c) => has(c, "scaleHuge") && Object.entries(rv(c)).some(([k, v]) => k.startsWith("t_") && arr(v).includes("Inf")),
    reason: "D0305 (r-fails): predictors near 1e300: R's sd overflows to Inf (its squares overflow); rStats.js's standard deviation is finite",
  },
  {
    fn: "naiveBayes",
    when: (c) => has(c, "offset") && !scaled(c),
    reason: "D1403 (r-inaccurate): a predictor with a common part near 1e15: R's sd and var lose digits (var 5.0546875 for 5.0538194...: experiments/clusteredge-probe9), so e1071's tables do; rStats.js's standard deviation is that of the data less the common part",
  },
  {
    fn: "predict.naiveBayes",
    when: (c) => scaled(c),
    reason: "D0305 (r-fails): data at 1e300 or 1e-300: R's sd overflows to Inf or underflows to 0 (then threshold), so e1071's densities and classes follow from no spread; rStats.js's standard deviations are finite",
  },
  {
    fn: "predict.naiveBayes",
    when: (c) => !scaled(c) && exactTie(c),
    reason: "D1402 (design-choice): an exact tie of two classes' posteriors: e1071 picks by the rounding of its log posteriors; rStats.js takes the first class",
  },
];

// a rule for several functions stands for one entry per function (each reported as stale when no case needs it)
function expandKnown(known: readonly KnownRule[]): KnownFuzz[] {
  return known.flatMap(({ fns, ...k }) => (k.fn !== "*" ? [k] : (fns ?? []).map((fn) => ({ ...k, fn }))));
}

describe(EXP, () => {
  it("every case agrees with R or is a known difference", () => {
    setWarningHandler(() => undefined);
    const counts = checkFuzz(EXP, EDGE_CALLS, expandKnown(KNOWN_ALL));
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});

// ---- invariance
type Rule = "same" | "scale" | "square";
/** How each field of an answer follows the scale of the data */
const RULES: Record<string, Record<string, Rule>> = {
  silhouette: { cluster: "same", neighbor: "same", width: "same", avg: "same", clusters: "same", clusAvg: "same", sizes: "same", summary: "same", na: "same" },
  "Ckmeans.1d.dp": { cluster: "same", centers: "scale", withinss: "square", size: "same", totss: "square", totWithinss: "square", betweenss: "square" },
  classIntervals: { brks: "scale", nobs: "same", closure: "same", nextRunif: "same" },
};
const rulesOf = (fn: string): Record<string, Rule> | undefined => (fn.startsWith("classIntervals") ? RULES.classIntervals : RULES[fn]);

/** Whether a scaled value b is the unscaled a scaled by s (or s^2): relative TOL, and the honest overflow or underflow */
function follows(a: number, b: number, s: number, rule: Rule): boolean {
  if (rule === "same" || Number.isNaN(a)) return Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b)) || Math.abs(a - b) <= TOL * Math.max(1, Math.abs(a));
  if (!Number.isFinite(a)) return a === b;
  // the expected value; out of the double range it is the honest overflow (1e300 squared) or underflow
  const e = rule === "square" ? a * s * s : a * s;
  if (!Number.isFinite(e) || e === 0) return Object.is(b, e) || (e === 0 && b === 0);
  // subnormal numbers carry fewer digits
  const tol = Math.abs(e) < 2.2250738585072014e-308 ? 1e-3 : TOL;
  return Math.abs(b - e) <= tol * Math.abs(e);
}

/** Why a case is not checked for invariance, or undefined */
function skipInvariance(c: FuzzCase): string | undefined {
  const s = num(c.input.scale);
  if (s === 1) return "unscaled";
  // a common part times a scale that is not a power of 2 rounds every value by an ulp of its size, which is not small
  // against the differences between the values (1e15 + 10 times 1e150): the data themselves change
  if (num(c.input.shift) !== 0 && Math.log2(s) !== Math.round(Math.log2(s))) return "shifted data scaled with rounding";
  if (c.fn === "predict.naiveBayes") return "predict: threshold and eps compare densities with absolute bounds (e1071's rule), which are not scale-free";
  if (c.opts.fixedBreaks !== undefined || c.opts["range.x"] !== undefined) return "breaks or a range given in the units of the scaled data";
  const style = String(c.opts.style ?? "quantile");
  if (style === "bclust") return "bclust: classInt's jitter rounds to decimal digits (agrees with R at a scale of 2^-20, not with itself)";
  if (style === "pretty" || style === "fixed") return "pretty breaks are round numbers in base 10, not scaled ones";
  return undefined;
}

function answer(fn: string, i: In, o: Record<string, unknown>, scale?: number, back = 0): Fields | { error: string } {
  try {
    return CALLS[fn]!.call(expand(i, scale, back), o);
  } catch (e) {
    return { error: (e as Error).message };
  }
}

function invarianceProblems(c: FuzzCase): string[] {
  const s = num(c.input.scale);
  const scaled = answer(c.fn, c.input, c.opts);
  const base = answer(c.fn, c.input, c.opts, 1);
  if ("error" in base || "error" in scaled) {
    return "error" in base && "error" in scaled ? [] : [`error at one scale only: unscaled ${JSON.stringify((base as { error?: string }).error)}, scaled ${JSON.stringify((scaled as { error?: string }).error)}`];
  }
  if (c.fn === "naiveBayes") return nbProblems(c, base, scaled, s);
  const rules = rulesOf(c.fn)!;
  const out: string[] = [];
  for (const [k, rule] of Object.entries(rules)) {
    const a = arr(base[k]).map(num);
    const b = arr(scaled[k]).map(num);
    if (k === "closure") {
      if (base[k] !== scaled[k]) out.push(`${k}: ${String(base[k])} vs ${String(scaled[k])}`);
      continue;
    }
    if (a.length !== b.length) { out.push(`${k}: lengths ${a.length} and ${b.length}`); continue; }
    const bad = a.findIndex((v, j) => !follows(v, b[j]!, s, rule));
    if (bad >= 0) out.push(`${k}[${bad}]: unscaled ${a[bad]}, scaled ${b[bad]} (scale ${s}, ${rule})`);
  }
  return out;
}

/** naiveBayes: the priors the same, a numeric predictor's means and standard deviations scaled, a factor's the same */
function nbProblems(c: FuzzCase, base: Fields, scaled: Fields, s: number): string[] {
  const out: string[] = [];
  const cols = (c.input.data ?? {}) as Record<string, unknown>;
  const fields: [string, Rule][] = [["apriori", "same"], ...arr(base.predictors).map((p): [string, Rule] => [`t_${String(p)}`, isNumericColumn(arr(cols[String(p)])) ? "scale" : "same"])];
  for (const [k, rule] of fields) {
    const a = arr(base[k]).map(num);
    const b = arr(scaled[k]).map(num);
    if (a.length !== b.length) { out.push(`${k}: lengths ${a.length} and ${b.length}`); continue; }
    const bad = a.findIndex((v, j) => !follows(v, b[j]!, s, rule));
    if (bad >= 0) out.push(`${k}[${bad}]: unscaled ${a[bad]}, scaled ${b[bad]} (scale ${s}, ${rule})`);
  }
  return out;
}

describe(`${EXP}: invariance under the scale`, () => {
  it("every scaled case gives the unscaled answer, scaled", () => {
    setWarningHandler(() => undefined);
    const problems: string[] = [];
    let checked = 0;
    fuzzCases(EXP).forEach((c, idx) => {
      if (skipInvariance(c) !== undefined) return;
      checked++;
      for (const p of invarianceProblems(c)) problems.push(`${c.fn}#${idx} ${JSON.stringify(c.opts)} ${c.input.scale}: ${p}`);
    });
    expect(problems).toEqual([]);
    expect(checked).toBeGreaterThan(100);
  });
});

// ---- invariance under the common part: the data less shift * scale are exact (the data lie on its grid where the
// scale is 1 or a power of 2), and the answers on them are the same, the locations (breaks, centres, means) less it.
// Where R loses the digits of a large common part (1e8, 1e15), this shows rStats.js's answer is that of the data.
type Move = "same" | "location";
const ulp = (v: number): number => (v === 0 ? Number.MIN_VALUE : 2 ** (Math.floor(Math.log2(Math.abs(v))) - 52));
function moves(a: number, b: number, t: number, rule: Move): boolean {
  if (rule === "same" || !Number.isFinite(a)) return follows(a, b, 1, "same");
  return Math.abs(b - t - a) <= Math.max(TOL * Math.max(1, Math.abs(a)), 4 * ulp(b));
}
const MOVES: Record<string, Record<string, Move>> = {
  silhouette: Object.fromEntries(Object.keys(RULES.silhouette!).map((k) => [k, "same" as Move])),
  "Ckmeans.1d.dp": { cluster: "same", centers: "location", withinss: "same", size: "same", totss: "same", totWithinss: "same", betweenss: "same", bic: "same" },
  classIntervals: { brks: "location", nobs: "same", closure: "same", nextRunif: "same" },
};
function skipTranslation(c: FuzzCase): string | undefined {
  const s = num(c.input.scale), t = num(c.input.shift);
  if (t === 0) return "no common part";
  if (Math.log2(s) !== Math.round(Math.log2(s))) return "scaled with rounding";
  if (c.fn === "predict.naiveBayes") return "predict: the model keeps its means as doubles, rounded on the grid of the common part";
  if (c.input.method === "canberra") return "canberra distances, |x - y| / (|x| + |y|), are not those of the data less a common part";
  if (c.opts.fixedBreaks !== undefined || c.opts["range.x"] !== undefined || c.opts.sd_m !== undefined) return "options in the units of the data";
  const style = String(c.opts.style ?? "quantile");
  if (style === "pretty" || style === "fixed" || style === "bclust") return "round numbers in base 10";
  return undefined;
}
function translationProblems(c: FuzzCase): string[] {
  const t = num(c.input.shift) * num(c.input.scale);
  const on = answer(c.fn, c.input, c.opts);
  const off = answer(c.fn, c.input, c.opts, undefined, t);
  if ("error" in on || "error" in off) {
    return "error" in on && "error" in off ? [] : [`error on one side only: ${JSON.stringify((on as { error?: string }).error)}, less the common part ${JSON.stringify((off as { error?: string }).error)}`];
  }
  const out: string[] = [];
  const check = (k: string, rule: Move, a: number[], b: number[]): void => {
    if (a.length !== b.length) { out.push(`${k}: lengths ${a.length} and ${b.length}`); return; }
    const bad = a.findIndex((v, j) => !moves(v, b[j]!, t, rule));
    if (bad >= 0) out.push(`${k}[${bad}]: less the common part ${a[bad]}, with it ${b[bad]} (${t}, ${rule})`);
  };
  if (c.fn === "naiveBayes") {
    const cols = (c.input.data ?? {}) as Record<string, unknown>;
    check("apriori", "same", arr(off.apriori).map(num), arr(on.apriori).map(num));
    for (const p of arr(off.predictors).map(String)) {
      const a = arr(off[`t_${p}`]).map(num), b = arr(on[`t_${p}`]).map(num);
      if (!isNumericColumn(arr(cols[p]))) { check(`t_${p}`, "same", a, b); continue; }
      const h = a.length / 2;
      check(`t_${p} means`, "location", a.slice(0, h), b.slice(0, h));
      check(`t_${p} sds`, "same", a.slice(h), b.slice(h));
    }
    return out;
  }
  const rules = c.fn.startsWith("classIntervals") ? MOVES.classIntervals! : MOVES[c.fn]!;
  for (const [k, rule] of Object.entries(rules)) {
    if (k === "closure") { if (on[k] !== off[k]) out.push(`${k}: ${String(off[k])} vs ${String(on[k])}`); continue; }
    check(k, rule, arr(off[k]).map(num), arr(on[k]).map(num));
  }
  return out;
}

describe(`${EXP}: invariance under the common part`, () => {
  it("every case with a common part gives the answer of the data less it", () => {
    setWarningHandler(() => undefined);
    const problems: string[] = [];
    let checked = 0;
    fuzzCases(EXP).forEach((c, idx) => {
      if (skipTranslation(c) !== undefined) return;
      checked++;
      for (const p of translationProblems(c)) problems.push(`${c.fn}#${idx} ${JSON.stringify(c.opts).slice(0, 80)}: ${p}`);
    });
    expect(problems).toEqual([]);
    expect(checked).toBeGreaterThan(50);
  });
});
