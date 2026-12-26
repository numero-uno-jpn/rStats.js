// TOSTER's t_TOST and tsum_TOST on covering arrays of their options and the input axes (1.35.1 P3v, the tests area's
// group B, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Btt.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Btt.json). TOSTER's messages and the warnings of its call (sorted) are
// compared with rStats.js's warnings. See test/helpers/fuzz.ts.
import { sameShifted } from "./helpers/farData.js";
import { describe, expect, it } from "vitest";
import { tsumTOST, tTOST, type TTOSTResult } from "../src/entries/tests.js";
import { GLASS_REASON, tosterGlassHolds } from "./helpers/tosterGlass.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Btt";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const NAMES: Record<string, string> = {
  low_eqbound: "lowEqbound",
  high_eqbound: "highEqbound",
  eqbound_type: "eqboundType",
  bias_correction: "biasCorrection",
  rm_correction: "rmCorrection",
  smd_ci: "smdCi",
};
/** TOSTER's option names as rStats.js's; eqb as numbers */
function options(o: Any): Any {
  const out: Any = {};
  for (const [k, v] of Object.entries(o)) out[NAMES[k] ?? k] = k === "eqb" ? (nums(v).length === 1 ? nums(v)[0] : nums(v)) : v;
  return out;
}
/** rStats.js's result in the record's fields */
function fields(r: TTOSTResult): Any {
  const row = (t: { t: number; se: number; df: number; pValue: number }): number[] => [t.t, t.se, t.df, t.pValue];
  return {
    test: row(r.tTest),
    lower: row(r.lower),
    upper: row(r.upper),
    eqbRaw: [...r.bounds.raw],
    eqbSmd: [...r.bounds.smd],
    raw: [r.raw.estimate, r.raw.se, ...r.raw.confInt, r.confLevel],
    smd: [r.smd.estimate, r.smd.se, ...r.smd.confInt, r.confLevel],
    smdLabel: r.smd.label,
    smdDf: r.smd.df,
    J: r.smd.J,
    method: r.method,
    hypothesis: r.hypothesis === "EQU" ? "Hypothesis Tested: Equivalence" : "Hypothesis Tested: Minimal Effect",
    messages: [...new Set(r.warnings)].sort(),
    warnings: [],
  };
}
const STATS = ["m1", "sd1", "n1", "m2", "sd2", "n2", "r12"];

/**
 * rStats.js's result in TOSTER's conventions where D0498 says they differ by design: TOSTER's bound tests and raw
 * interval are those of the difference itself (rStats.js's of the difference minus mu), its two-sample standardised
 * difference that of the difference plus mu, its paired one that of the difference, and the "t" and "z" intervals of
 * the one-sample standardised difference are 1 - alpha intervals. tsum_TOST's standardised difference is that of the
 * difference itself in every design (D0499, to extend). Each from rStats.js's call with mu (or alpha) set so.
 */
function inToster(f: (o: Any) => TTOSTResult, o: Any, design: "one" | "two" | "paired", tsum = false): Any {
  const mu: number = o.mu ?? 0;
  const at = (m: number, extra: Any = {}): TTOSTResult => (m === mu && Object.keys(extra).length === 0 ? own : f({ ...o, mu: m, ...extra }));
  const own = f(o);
  const out = fields(own);
  const zero = at(0);
  const z = fields(zero);
  Object.assign(out, { lower: z.lower, upper: z.upper, eqbRaw: z.eqbRaw, eqbSmd: z.eqbSmd });
  out.raw = [own.raw.estimate, own.raw.se, ...zero.raw.confInt, own.confLevel];
  const smdOf = tsum || design === "paired" ? zero : design === "two" ? at(-mu) : own;
  const oneSided = design === "one" && ["t", "z"].includes(o.smdCi);
  const ci = oneSided ? at(tsum ? 0 : mu, { alpha: (o.alpha ?? 0.05) / 2 }).smd.confInt : smdOf.smd.confInt;
  out.smd = [smdOf.smd.estimate, smdOf.smd.se, ...ci, own.confLevel];
  // D0498: TOSTER's MET note compares its own bound tests (of the difference itself) with the test of the difference
  // minus mu (as for wilcoxTOST in test/fuzz1351-tests-toster.test.ts)
  if (mu !== 0) {
    const note = "MET test may have higher error rates than a nil two-tailed test. Consider wider equivalence bounds.";
    const notes = own.warnings.filter((w) => w !== note);
    if (own.hypothesis === "MET" && zero.bounds.raw[0] <= 0 && zero.bounds.raw[1] >= 0 && Math.min(zero.lower.pValue, zero.upper.pValue) <= own.tTest.pValue) notes.push(note);
    out.messages = [...new Set(notes)].sort();
  }
  return out;
}

const CALLS: Record<string, FuzzCall> = {
  t_TOST: {
    call: (i, o) => {
      const x = nums(i.x);
      const y = i.y === undefined ? undefined : nums(i.y);
      const opts = options(o);
      return inToster((op) => tTOST(x, y, op), opts, y === undefined ? "one" : opts.paired === true ? "paired" : "two");
    },
    keepStrings: true,
  },
  tsum_TOST: {
    call: (_i, o) => {
      const opts = options(o);
      const stats: Any = {};
      for (const k of STATS) {
        if (k in opts) stats[k] = nums(opts[k])[0];
        delete opts[k];
      }
      return inToster((op) => tsumTOST(stats, op), opts, stats.m2 === undefined ? "one" : opts.paired === true ? "paired" : "two", true);
    },
    keepStrings: true,
  },
};

// ---- the checks of the known differences ----
const finite = (v: unknown): number[] => nums(v).filter((t) => !Number.isNaN(t));
/** Whether the squares of a sample's deviations overflow or underflow in doubles (R forms them so: D0275) */
function squaresOut(v: readonly number[]): boolean {
  if (v.length < 2) return false;
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  if (!Number.isFinite(m)) return true;
  return v.some((t) => !Number.isFinite((t - m) ** 2) || (t !== m && (t - m) ** 2 < 2 ** -1022));
}
/** The complete pairs of a paired case */
const pairs = (c: FuzzCase): [number[], number[]] => {
  const x = nums(c.input.x);
  const y = nums(c.input.y);
  const keep = x.map((t, i) => !Number.isNaN(t) && !Number.isNaN(y[i]!));
  return [x.filter((_, i) => keep[i]), y.filter((_, i) => keep[i])];
};
/** The samples of a case, and the differences of the pairs */
const samplesOf = (c: FuzzCase): number[][] => {
  if (c.input.y === undefined) return [finite(c.input.x)];
  const [x, y] = pairs(c);
  return [finite(c.input.x), finite(c.input.y), x.map((t, i) => t - y[i]!)];
};
/** rStats.js's fields of a case (the options as checkFuzz passes them) */
const jsOf = (c: FuzzCase): Any => CALLS[c.fn]!.call(c.input, camelOptions(c.opts, true));
/**
 * Values of 1e8 with spreads of 1e-6 (every sample's SD below 1e-12 of its mean): the rounding of the means moves the
 * t statistic in its sixth digit, R's (long double sums) and rStats.js's (double) differently, both off the exact one
 */
const offsetIll = (c: FuzzCase): boolean =>
  samplesOf(c).slice(0, 2).every((v) => {
    const m = v.reduce((x, y) => x + y, 0) / v.length;
    return v.length > 1 && Math.sqrt(v.reduce((x, t) => x + (t - m) ** 2, 0) / (v.length - 1)) < 1e-12 * Math.abs(m);
  });
/** The fields of a case that differ from R's (for a known difference confined to some fields) */
function differing(c: FuzzCase): string[] {
  const js = jsOf(c);
  const out: string[] = [];
  for (const [k, v] of Object.entries((c.r.value ?? {}) as Any)) {
    const e = [v].flat();
    const a = [js[k]].flat();
    const same = e.length === a.length && e.every((ei, i) => {
      if (typeof ei === "string" && !/^(NA|NaN|-?Inf|[-+0-9.eE]+)$/.test(ei)) return ei === a[i];
      const en = nums(ei)[0]!;
      const an = Number(a[i]);
      return Number.isNaN(en) ? Number.isNaN(an) : en === an || Math.abs(an - en) <= 1e-6 * Math.max(1, Math.abs(en));
    });
    if (!same) out.push(k);
  }
  return out;
}
const only = (c: FuzzCase, fields: readonly string[]): boolean => {
  const d = differing(c);
  return d.length > 0 && d.every((f) => fields.includes(f));
};
/** A check that fails (false) where its own computation throws */
const safe = (f: (c: FuzzCase) => boolean) => (c: FuzzCase): boolean => {
  try {
    return f(c);
  } catch (e) {
    if (process.env.P3V_DEBUG) console.log("check threw", c.fn, String(e).slice(0, 200));
    return false;
  }
};

/** Glass's delta with the nct or goulet interval: only the SMD fields differ, and R's limits are those of its formula */
const glassCi = (c: FuzzCase): boolean => {
  const o = options(c.opts);
  const smdCi = o.smdCi ?? "nct";
  if (o.glass === undefined || !["nct", "goulet"].includes(smdCi) || !only(c, ["smd", "smdDf", "J"])) return false;
  const paired = o.paired === true;
  const sd = (v: readonly number[]): number => {
    const m = v.reduce((a, b) => a + b, 0) / v.length;
    return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1));
  };
  let [n1, n2, s1, s2, sdif, r]: (number | undefined)[] = [];
  if (c.fn === "tsum_TOST") {
    [n1, n2, s1, s2, r] = [o.n1, o.n2, o.sd1, o.sd2, o.r12 ?? 0].map((v) => nums(v)[0]!);
    sdif = Math.sqrt(s1! ** 2 + s2! ** 2 - 2 * r! * s1! * s2!);
  } else {
    const [x, y] = paired ? pairs(c) : samplesOf(c);
    [n1, n2, s1, s2] = [x!.length, y!.length, sd(x!), sd(y!)];
    if (paired) sdif = sd(x!.map((v, i) => v - y![i]!));
    if (paired) r = (s1 ** 2 + s2 ** 2 - sdif! ** 2) / (2 * s1 * s2);
  }
  const v = c.r.value as Any;
  const [est, , lo, hi] = nums(v.smd);
  const first = o.glass === "glass1";
  const s = { sG: (first ? s1 : s2)!, nG: (first ? n1 : n2)!, sO: (first ? s2 : s1)!, nO: (first ? n2 : n1)!, ...(paired ? { sdif: sdif!, r: r! } : {}) };
  return tosterGlassHolds(s, smdCi, o.biasCorrection ?? true, o.alpha ?? 0.05, est!, lo!, hi!);
};

const KNOWN: KnownFuzz[] = ([
  ...["t_TOST", "tsum_TOST"].flatMap((fn): KnownFuzz[] => [
    { fn, when: (c) => { const o = options(c.opts); return o.eqb === undefined && o.lowEqbound > o.highEqbound; }, reason: "D0498: bounds in the wrong order are an error; TOSTER tests with them (check: lowEqbound > highEqbound without eqb)" },
  ]),
  { fn: "t_TOST", when: (c) => samplesOf(c).some(squaresOut), reason: "D0275: TOSTER's t_TOST on data around 1e±150 and beyond: its variances underflow (\"data are essentially constant\") or their squares overflow (t 0, SE Inf); rStats.js scales (check: the squares of a sample's deviations leave the doubles)" },
  {
    fn: "t_TOST",
    when: safe((c) => c.input.y !== undefined && c.r.error === undefined &&
      sameShifted(nums(c.input.x), nums(c.input.y), (x, y) => CALLS[c.fn]!.call({ ...c.input, x, y }, camelOptions(c.opts, true)) as Any, ["test", "smd"], 1e-8)),
    reason: "D1710: two samples (or pairs) far from 0 against their spread: TOSTER rounds the two means before it subtracts them; rStats.js's t and standardised difference are those of the same data less one of their values, an exact shift (check: that)",
  },
  { fn: "t_TOST", when: offsetIll, reason: "D1308 (NEW-Btt-1, ill-conditioned, both inexact): values of 1e8 with spreads of 1e-6: the rounding of the means moves t in its sixth digit, R's (long double sums) and rStats.js's differently (case 379: exact -0.48245, both -0.49908) (check: every sample's SD below 1e-12 of its mean)" },
  {
    fn: "t_TOST",
    when: (c) => c.r.error === undefined && (c.opts.paired === true ? [samplesOf(c)[2]!] : samplesOf(c).slice(0, 2)).every((v) => v.every((t) => t === v[0])),
    reason: "D1316 (NEW-Btt-2, deliberate, design rule 1): constant data (no variance, or constant differences of pairs) are an error (\"data are essentially constant\", as t.test); TOSTER gives infinite or NaN statistics (check: every sample constant)",
  },
  { fn: "tsum_TOST", when: (c) => c.opts.smd_ci === "goulet" && c.opts.m1 === c.opts.m2 && only(c, ["smd"]), reason: "D0498: with smd_ci goulet and a difference of exactly 0 the limits are the continuous limit of the formula; TOSTER uses another expression there (check: goulet, m1 equal to m2, only the smd differs)" },


  { fn: "tsum_TOST", when: (c) => c.opts.m2 === undefined && (c.opts.n2 !== undefined || c.opts.sd2 !== undefined || c.opts.paired === true), reason: "D1316 (NEW-Btt-6, deliberate): n2 or sd2 without m2, or paired without m2, is an error; TOSTER ignores them and tests one sample (check: m2 absent, n2, sd2 or paired given)" },
  { fn: "tsum_TOST", when: (c) => c.opts.paired === true && c.opts.n1 !== c.opts.n2 && only(c, ["smd", "smdDf", "J", "messages"]), reason: "D1317 (NEW-Btt-7, r-inaccurate): paired statistics with n1 != n2: TOSTER's t test uses the smaller n (with its message \"Unequal number of pairs; using smallest n\") but its standardised difference n1 (df 39 against the t test's 19; its MET note then from those); rStats.js uses the smaller n throughout (check: n1 != n2, only the SMD, its df, J and the notes differ)" },
  { fn: "tsum_TOST", when: (c) => ((c.opts.mu as number | undefined) ?? 0) !== 0 && ["nct", "goulet"].includes((c.opts.smd_ci as string | undefined) ?? "nct") && only(c, ["smd"]), reason: "D0499 (to extend): tsum_TOST's standardised difference is that of the difference itself, but its nct and goulet limits come from the t statistic of the difference minus mu; rStats.js's limits are those of its estimate (check: mu not 0, nct or goulet, only the smd differs)" },
  ...["t_TOST", "tsum_TOST"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => {
      const o = options(c.opts);
      const v = c.r.value as Any;
      const t = Math.abs(nums(v.test)[0]!);
      const [est, , lo, hi] = nums(v.smd);
      // the noncentralities of R's limits (the limits over the SMD per unit of t) and the observed one
      const ncp = Math.max(t, (Math.max(Math.abs(lo!), Math.abs(hi!)) * t) / Math.abs(est!));
      return ["nct", "goulet"].includes(o.smdCi ?? "nct") && ncp > 37.62 && only(c, ["smd"]);
    },
    reason: "D0132: TOSTER's noncentral-t limits of the standardised difference (nct by an optimiser, goulet from qt at the observed noncentrality) are off where a noncentrality is above 37.62 and R's pt and qt use a normal approximation (up to 4e-3 relative: 14.0704 against rStats.js's root 14.1287 for t 32.3); rStats.js's are the roots (check: nct or goulet, a noncentrality above 37.62, only the smd differs)",
  })),
  ...["t_TOST", "tsum_TOST"].map((fn): KnownFuzz => ({ fn, when: glassCi, reason: GLASS_REASON })),
] as KnownFuzz[]).map((k) => ({ ...k, when: safe(k.when) }));

describe("fuzz1351-tests-Btt: TOSTER's t_TOST and tsum_TOST on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
