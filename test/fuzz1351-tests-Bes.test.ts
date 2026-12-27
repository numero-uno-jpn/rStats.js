// effectsize's cohens_d, hedges_g, eta_squared, omega_squared and epsilon_squared and equivalence's tost on covering
// arrays of their options and the input axes (1.35.1 P3v, the tests area's group B, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-tests-Bes.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-Bes.json). effectsize's
// messages and warnings are compared with rStats.js's warnings. The ANOVA effect sizes take the model the case names
// (input.model): anova(lm) of two crossed factors, of one factor, the lm fit itself, car's Anova of type 2 or 3 with sum
// contrasts, or aov with Error(id/W). See test/helpers/fuzz.ts.
import { sameShifted } from "./helpers/farData.js";
import { describe, expect, it } from "vitest";
import { pf, pt } from "../src/entries/distributions.js";
import { hedgesJ } from "../src/htest/effectSize.js";
import { Anova, anova, aov, aovSummary, cohensD, epsilonSquared, etaSquared, hedgesG, lm, omegaSquared, tost, tTest } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Bes";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/**
 * effectsize's option names as rStats.js's (pooled_sd), the interval left out where the case has none, and generalized
 * as given (a single observed factor is recorded as a string: R's character vector of length 1)
 */
function esOptions(i: Any, o: Any): Any {
  const { pooled_sd: pooledSd, generalized, ...rest } = o;
  return {
    ...rest,
    ...(pooledSd === undefined ? {} : { pooledSd }),
    ...(generalized === undefined ? {} : { generalized: typeof generalized === "string" ? [generalized] : generalized }),
    ...(i.noci === true ? { ci: null } : {}),
  };
}
// effectsize's messages (message(): "For paired samples, 'repeated_measures_d()' provides more options.", "For one-way
// between subjects designs, partial eta squared is equivalent to eta squared. ...") are recorded but not compared:
// rStats.js returns the warnings only
const SKIP = { skip: ["messages"] };

const dCall = (f: typeof cohensD): FuzzCall => ({
  call: (i, o) => {
    const r = f(nums(i.x), i.y === undefined ? undefined : nums(i.y), esOptions(i, o));
    return { name: r.name, value: r.value, ci: r.ci, ciLow: r.ciLow, ciHigh: r.ciHigh, warnings: r.warnings };
  },
  options: SKIP,
});

/** The model of a case of the ANOVA effect sizes */
function model(i: Any): Any {
  const d = i.data;
  const data: Any = { y: nums(d.y), a: [d.a].flat() };
  for (const k of ["b", "W", "id"]) if (d[k] !== undefined) data[k] = [d[k]].flat();
  switch (i.model) {
    case "strata":
      return aov("y ~ a * W + Error(id/W)", data);
    case "single":
      return anova(lm("y ~ a", data));
    case "fit":
      return lm("y ~ a * b", data);
    case "Anova2":
    case "Anova3":
      return Anova(lm("y ~ a * b", data, { contrasts: { a: "contr.sum", b: "contr.sum" } }), { type: i.model === "Anova2" ? 2 : 3 });
    default:
      return anova(lm("y ~ a * b", data));
  }
}
const esCall = (f: typeof etaSquared): FuzzCall => ({
  call: (i, o) => {
    const r = f(model(i), esOptions(i, o));
    return { colNames: r.colNames, rowNames: r.rowNames, table: r.table.flat(), ...(r.groups === undefined ? {} : { groups: r.groups }), warnings: r.warnings };
  },
  keepStrings: true,
  options: SKIP,
});

const CALLS: Record<string, FuzzCall> = {
  cohens_d: dCall(cohensD),
  hedges_g: dCall(hedgesG),
  tost: {
    call: (i, o) => {
      const r = tost(nums(i.x), nums(i.y), o);
      return {
        parameter: r.parameter, pValue: r.pValue, result: r.result, confInt: r.confInt, confLevel: r.confLevel,
        estimate: r.estimate, epsilon: r.epsilon, seDiff: r.seDiff, method: r.method, warnings: r.warnings,
      };
    },
    options: SKIP,
  },
  eta_squared: esCall(etaSquared),
  omega_squared: esCall(omegaSquared),
  epsilon_squared: esCall(epsilonSquared),
};

// ---- the checks of the known differences ----
const finite = (v: unknown): number[] => nums(v).filter((t) => !Number.isNaN(t));
/** Whether the squares of a sample's deviations overflow or underflow in doubles (R forms them so: D0275, D0343) */
function squaresOut(v: readonly number[]): boolean {
  if (v.length < 2) return false;
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  if (!Number.isFinite(m)) return true;
  return v.some((t) => !Number.isFinite((t - m) ** 2) || (t !== m && (t - m) ** 2 < 2 ** -1022));
}
/** The samples of a two-sample case: x, y and (paired) their differences */
const samplesOf = (c: FuzzCase): number[][] => {
  const x = nums(c.input.x);
  if (c.input.y === undefined) return [finite(x)];
  const y = nums(c.input.y);
  return [finite(x), finite(y), x.map((t, i) => t - y[i]!).filter((t) => !Number.isNaN(t))];
};
/** Fewer than 2 observations (in a group, or complete pairs) and R's NA */
function tooFew(c: FuzzCase): boolean {
  const x = nums(c.input.x);
  const y = c.input.y === undefined ? undefined : nums(c.input.y);
  const n = y === undefined ? finite(x).length : c.opts.paired === true ? x.filter((t, i) => !Number.isNaN(t) && !Number.isNaN(y[i]!)).length : Math.min(finite(x).length, finite(y).length);
  return n < 2 && c.r.error === undefined && Number.isNaN(nums((c.r.value as Any).value)[0]);
}
/** The exact mean and standard deviation of doubles (BigInt sums; the result rounded once to a double) */
function exactMoments(v: readonly number[]): { mean: number; sd: number } {
  const parts = v.map((t) => {
    const dv = new DataView(new ArrayBuffer(8));
    dv.setFloat64(0, t);
    const bits = dv.getBigUint64(0);
    const e = Number((bits >> 52n) & 0x7ffn);
    let m = bits & ((1n << 52n) - 1n);
    if (e !== 0) m |= 1n << 52n;
    return { m: t < 0 ? -m : m, e: (e === 0 ? 1 : e) - 1075 };
  });
  const emin = Math.min(...parts.map((p) => p.e));
  const xs = parts.map((p) => p.m << BigInt(p.e - emin));
  const n = BigInt(v.length);
  const sum = xs.reduce((a, b) => a + b, 0n);
  const num = n * xs.reduce((a, b) => a + b * b, 0n) - sum * sum;
  const toDouble = (b: bigint, e: number): number => {
    const shift = Math.max(0, b.toString(2).length - 60);
    return Number(b >> BigInt(shift)) * 2 ** (e + shift);
  };
  return { mean: toDouble(sum, emin) / v.length, sd: Math.sqrt(toDouble(num, 2 * emin) / (v.length * (v.length - 1))) };
}
const rValue = (c: FuzzCase, k: string): number[] => nums((c.r.value as Any)?.[k]);
/**
 * effectsize's limit of an interval where rStats.js's is the root (D0126): the noncentrality of each limit (the limit
 * divided by d / t, the ratio of the standard error to the standard deviation times J) put into pt(t, df, ncp); rStats.js's
 * nearer the level's probability than R's
 */
function nearerRoot(c: FuzzCase): boolean {
  if (c.r.error !== undefined || c.input.noci === true) return false;
  const x = nums(c.input.x);
  const y = c.input.y === undefined ? undefined : nums(c.input.y);
  const o = esOptions(c.input, c.opts);
  const t = y === undefined ? tTest(x, { mu: o.mu ?? 0 }) : tTest(x, y, { mu: o.mu ?? 0, paired: o.paired ?? false, varEqual: o.pooledSd ?? true });
  const r = CALLS[c.fn]!.call(c.input, c.opts) as Any;
  const scale = r.value / (t.statistic as number);
  const ci = o.ci ?? 0.95;
  const level = (o.alternative ?? "two.sided") === "two.sided" ? ci : 2 * ci - 1;
  const miss = (lim: number, p: number): number => Math.abs((pt(t.statistic as number, t.parameter as number, { ncp: lim / scale }) as number) - p);
  let differs = false;
  for (const [k, p] of [["ciLow", (1 + level) / 2], ["ciHigh", (1 - level) / 2]] as const) {
    const a = r[k] as number;
    const e = rValue(c, k)[0]!;
    if (!Number.isFinite(a) || !Number.isFinite(e) || Math.abs(a - e) <= 1e-6 * Math.max(1, Math.abs(e))) continue;
    if (!(miss(a, p) < miss(e, p))) return false;
    differs = true;
  }
  return differs && Math.abs(r.value - rValue(c, "value")[0]!) <= 1e-9 * Math.abs(r.value);
}

/** |t| above 37.62 (R's pt a normal approximation there) and only the limits differ from R's */
function hugeT(c: FuzzCase): boolean {
  if (c.r.error !== undefined || c.input.noci === true) return false;
  const x = nums(c.input.x);
  const y = c.input.y === undefined ? undefined : nums(c.input.y);
  const o = esOptions(c.input, c.opts);
  const t = y === undefined ? tTest(x, { mu: o.mu ?? 0 }) : tTest(x, y, { mu: o.mu ?? 0, paired: o.paired ?? false, varEqual: o.pooledSd ?? true });
  const r = CALLS[c.fn]!.call(c.input, c.opts) as Any;
  return Math.abs(t.statistic as number) > 37.62 && Math.abs(r.value - rValue(c, "value")[0]!) <= 1e-9 * Math.abs(r.value);
}

/** The data of an ANOVA case: the response (NaN dropped) and the cells of its model */
function anovaY(c: FuzzCase): { y: number[]; cells: string[] } {
  const d = c.input.data;
  const y = nums(d.y);
  const a = [d.a].flat() as string[];
  const other = ([d.W ?? d.b].flat() as string[]) ?? [];
  const cells = y.map((_, i) => (c.input.model === "single" ? a[i]! : `${a[i]}|${other[i]}`));
  const keep = y.map((t) => !Number.isNaN(t));
  return { y: y.filter((_, i) => keep[i]), cells: cells.filter((_, i) => keep[i]) };
}
/** The variation of the response below 1e-12 of its size: rStats.js takes the residual sum of squares as 0 (D0119) */
function roundingLevel(c: FuzzCase): boolean {
  const { y } = anovaY(c);
  const m = y.reduce((a, b) => a + b, 0) / y.length;
  return y.reduce((a, t) => a + (t - m) ** 2, 0) < 1e-24 * y.reduce((a, t) => a + t * t, 0);
}
/** The response constant within each cell of the model: an exact fit (D0119, D0975) */
function cellConstant(c: FuzzCase): boolean {
  const { y, cells } = anovaY(c);
  const first = new Map<string, number>();
  return y.every((t, i) => (first.has(cells[i]!) ? first.get(cells[i]!) === t : (first.set(cells[i]!, t), true)));
}
/** car's error at a residual sum of squares below sqrt(eps) in the units of the data (D0458) */
function carRounding(c: FuzzCase): boolean {
  if (!/^residual sum of squares is 0/.test(c.r.error ?? "") || !String(c.input.model).startsWith("Anova")) return false;
  const d = c.input.data;
  const fit = lm("y ~ a * b", { y: nums(d.y), a: [d.a].flat(), b: [d.b].flat() });
  return fit.rss < Math.sqrt(Number.EPSILON);
}
const ANOVA = ["eta_squared", "omega_squared", "epsilon_squared"];

/**
 * effectsize's limits of the ANOVA effect sizes where rStats.js's are the roots (D0126): each limit's noncentrality
 * lim dfe / (1 - lim) put into pf(F, df, dfe, ncp), F the one the effect size implies on its row's df and the residual
 * df of its table (or stratum); rStats.js's nearer the level's probability than R's, the effect sizes the same
 */
function anovaNearerRoot(c: FuzzCase): boolean {
  if (c.r.error !== undefined || c.input.noci === true) return false;
  const r = CALLS[c.fn]!.call(c.input, c.opts) as Any;
  const e = nums((c.r.value as Any).table);
  const m = model(c.input);
  // the df of each row and of its residual
  const dfs: [number, number][] = [];
  if (c.input.model === "strata") {
    const s = aovSummary(m) as Any;
    (r.rowNames as string[]).forEach((name, i) => {
      const st = s.strata.find((x: Any) => x.stratum === `Error: ${r.groups[i]}`);
      const iDf = st.colNames.indexOf("Df");
      dfs.push([st.table[st.rowNames.indexOf(name)][iDf], st.table[st.rowNames.indexOf("Residuals")][iDf]]);
    });
  } else {
    const t = c.input.model === "fit" ? anova(m) : m;
    const iDf = t.colNames.indexOf("Df");
    const res = t.table[t.rowNames.indexOf("Residuals")][iDf];
    for (const name of r.rowNames as string[]) dfs.push([t.table[t.rowNames.indexOf(name)][iDf], res]);
  }
  const ci = (c.opts.ci as number | undefined) ?? 0.95;
  const alt = (c.opts.alternative as string | undefined) ?? "greater";
  const level = alt === "two.sided" ? ci : 2 * ci - 1;
  let differs = false;
  for (let i = 0; i < dfs.length; i++) {
    const [df, dfe] = dfs[i]!;
    const es = Math.max(0, r.table[4 * i] as number);
    if (Math.abs(es - e[4 * i]!) > 1e-9) return false;
    const f = es / df / ((1 - es) / dfe);
    for (const [j, p] of [[2, (1 + level) / 2], [3, (1 - level) / 2]] as const) {
      const a = r.table[4 * i + j] as number;
      const b = e[4 * i + j]!;
      if (Math.abs(a - b) <= 1e-6) continue;
      const miss = (lim: number): number => Math.abs((pf(f, df, dfe, { ncp: (lim * dfe) / (1 - lim) }) as number) - p);
      if (!(miss(a) < miss(b))) return false;
      differs = true;
    }
  }
  return differs;
}

/** A check that fails (false) where its own computation throws */
const safe = (f: (c: FuzzCase) => boolean) => (c: FuzzCase): boolean => {
  try {
    return f(c);
  } catch {
    return false;
  }
};

const KNOWN: KnownFuzz[] = ([
  ...["cohens_d", "hedges_g"].flatMap((fn): KnownFuzz[] => [
    { fn, when: tooFew, reason: "D0403 (to extend): fewer than 2 observations (in a group, or complete pairs) are an error; effectsize gives NA (check: the count and R's NA)" },
    { fn, when: (c) => c.opts.ci === 0, reason: "D0465 (to extend): ci = 0 is an error, as effectsize's own message says (\"between (0, 1)\"); effectsize lets 0 through and gives a zero-width interval (check: ci is 0)" },
    { fn, when: (c) => samplesOf(c).some(squaresOut), reason: "D0275: the squares of the deviations overflow or underflow in R (data around 1e±150 and beyond): d 0, ±Inf or NaN; rStats.js scales by a power of 2 (check: the squares of a sample's deviations leave the doubles)" },
  ]),
  ...["cohens_d", "hedges_g"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => {
      const v = samplesOf(c);
      const s = c.input.y === undefined ? v[0]! : c.opts.paired === true ? v[2]! : undefined;
      if (s === undefined || c.r.error !== undefined) return false;
      const { mean, sd } = exactMoments(s);
      const mu = (c.opts.mu as number | undefined) ?? 0;
      // the exact d (times J for g, J from the df alone), rStats.js's to 1e-12 and R's off by more than 1e-9
      const exact = ((mean - mu) / sd) * (c.fn === "hedges_g" || c.opts.adjust === true ? hedgesJ(s.length - 1) : 1);
      const js = (CALLS[c.fn]!.call(c.input, c.opts) as Any).value as number;
      return Number.isFinite(exact) && Math.abs(js - exact) <= 1e-12 * Math.abs(exact) && Math.abs(rValue(c, "value")[0]! - exact) > 1e-9 * Math.abs(exact);
    },
    reason: "D1306 (NEW-Bes-1, r-inaccurate): data with a large common offset (1e8 plus values of 1e-5): R's d is up to 1.5e-5 relative off; rStats.js's is the exact d (check: the exact mean and standard deviation by BigInt sums)",
  })),
  ...["cohens_d", "hedges_g"].map((fn): KnownFuzz => ({ fn, when: (c) => nearerRoot(c) || hugeT(c), reason: "D0126, D0132: effectsize's limits from optim are off (up to 2% at |t| above 1e5, where R's own pt is a normal approximation above a noncentrality of 37.62); rStats.js's are the roots (check: pt(t, df, ncp) at each limit is nearer the level's probability, or |t| above 37.62 with only the limits differing)" })),
  {
    fn: "cohens_d",
    when: (c) => c.input.y !== undefined && c.r.error === undefined &&
      sameShifted(nums(c.input.x), nums(c.input.y), (x, y) => CALLS[c.fn]!.call({ ...c.input, x, y }, c.opts) as Any, ["value", "ciLow", "ciHigh"]),
    reason: "D1710: two samples far from 0 against their spread (1e8 plus values of 1e-5): R rounds the two means before it subtracts them (d 0 here); rStats.js's d and limits are those of the same data less one of their values, an exact shift (check: that)",
  },
  ...["cohens_d", "hedges_g"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => {
      if (c.r.error !== undefined || !(c.fn === "hedges_g" || c.opts.adjust === true)) return false;
      const r = CALLS[c.fn]!.call(c.input, c.opts) as Any;
      const open = c.opts.alternative === "less" ? "ciLow" : c.opts.alternative === "greater" ? "ciHigh" : undefined;
      return open !== undefined && Number.isNaN(rValue(c, open)[0]!) && Math.abs(r[open]) === Infinity && (r.value === 0 || Number.isNaN(r.value) || Number.isNaN(rValue(c, "value")[0]!));
    },
    reason: "D1307 (NEW-Bes-2, r-inaccurate): Hedges' J of 1 degree of freedom is 0 (and NaN where the df are not defined): R's open side of a one-sided interval is J times an infinity, NaN; rStats.js keeps it ±Inf (check: g, a one-sided interval, R's open side NaN where g is 0 or NaN)",
  })),

  { fn: "tost", when: (c) => ["epsilon", "alpha", "conf.level"].some((k) => k in c.opts) && !(((c.opts.epsilon as number | undefined) ?? 1) > 0 && ((c.opts.alpha as number | undefined) ?? 0.05) > 0 && ((c.opts.alpha as number | undefined) ?? 0.05) < 0.5 && ((c.opts["conf.level"] as number | undefined) ?? 0.95) > 0.5), reason: "D0496 (to extend: alpha 0): an epsilon that is not positive, an alpha outside (0, 0.5) and a conf.level of 0.5 or less are errors; R tests with them (check: the options)" },
  { fn: "tost", when: (c) => samplesOf(c).some(squaresOut), reason: "D0266 (to extend to tost): t.test on data around 1e±150 and beyond: R's variances underflow (\"data are essentially constant\") or their squares overflow (p 0.5, interval ±Inf); rStats.js scales (check: the squares of a sample's deviations leave the doubles)" },
  ...ANOVA.flatMap((fn): KnownFuzz[] => [
    { fn, when: (c) => squaresOut(anovaY(c).y), reason: "D0343, D0275: the sums of squares overflow or underflow in R (a response around 1e±150 and beyond): NaN, 0 or car's \"residual sum of squares is 0\"; rStats.js's are those of the response scaled by a power of 2 (check: the squares of the response's deviations leave the doubles)" },
    { fn, when: roundingLevel, reason: "D0119: a response whose variation is below 1e-12 of its size (constant, or 1e8 plus 1e-5): rStats.js takes the residual sum of squares as 0 (NaN effect sizes, the perfect-fit warnings); R's are ratios of rounding residue (check: the centred sum of squares below 1e-24 of the uncentred)" },
    { fn, when: cellConstant, reason: "D0119, D0975: an exact fit (the response constant in each cell): rStats.js's residual sum of squares is 0 and the terms at the rounding level NaN, with lm's and anova's perfect-fit warnings; R's are rounding residue with summary.aov's warning (check: the response is constant within each cell)" },
    { fn, when: carRounding, reason: "D0458: car's Anova compares the residual sum of squares with sqrt(eps) in the units of the data (\"residual sum of squares is 0\" for a response of 1e-5); rStats.js judges it relative to the response (check: the fit's rss below sqrt(eps))" },
  ]),
  {
      fn: "eta_squared",
      when: (c) => {
        if (!(c.r.warnings.some((w) => w.startsWith("Some CIs could not be estimated")) && c.input.noci !== true)) return false;
        const r = CALLS[c.fn]!.call(c.input, c.opts) as Any;
        const e = nums((c.r.value as Any).table);
        // every row whose limits R left NA has the effect size 1 (a residual sum of squares of 0: F infinite) here
        const rows = (r.table as number[]).length / 4;
        let some = false;
        for (let i = 0; i < rows; i++) {
          if (!Number.isNaN(e[4 * i + 2]!)) continue;
          if (r.table[4 * i] !== 1 || r.table[4 * i + 2] !== 1) return false;
          some = true;
        }
        return some;
      },
      reason: "D1307 (NEW-Bes-3, deliberate): a term whose stratum has a residual sum of squares of 0 (F infinite): rStats.js's limits are those as F grows (1), effectsize's NA with \"Some CIs could not be estimated due to non-finite F, df, or df_error values.\" (check: those rows have the effect size 1)",
    },
  { fn: "eta_squared", when: anovaNearerRoot, reason: "D0126: effectsize's limits from optim are off (up to 2e-3 here); rStats.js's are the roots (check: pf(F, df, dfe, ncp) at each limit is nearer the level's probability)" },
  { fn: "omega_squared", when: anovaNearerRoot, reason: "D0126: effectsize's limits from optim are off (up to 2e-3 here); rStats.js's are the roots (check: pf(F, df, dfe, ncp) at each limit is nearer the level's probability)" },
] as KnownFuzz[]).map((k) => ({ ...k, when: safe(k.when) }));

describe("fuzz1351-tests-Bes: effectsize's effect sizes and equivalence's tost on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
