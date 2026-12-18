// timeROC's timeROC, SeSpPPVNPV, confint, compare and plotAUCcurve (timeROCAucCurve) on covering arrays of their
// options and input axes (1.35.1 P3u, tests group C, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Ctdroc.R,
// the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-Ctdroc.json). The simulations of confint draw R's stream: the
// seed is set before the call. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { seSpPPVNPV, timeROC, timeROCAucCurve, timeROCCompare, timeROCConfint, type TimeROCResult } from "../src/entries/tests.js";
import { runif, setSeed } from "../src/entries/distributions.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import { compareCall, type Fields, type RCall } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-Ctdroc";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
const n1 = (v: unknown): number => nums(v)[0]!;
const timesOf = (o: Opts): number[] | undefined => (o.times === undefined ? undefined : nums(o.times));

/** R's options (after camelOptions) as rStats.js's: other_markers a column, ROC as roc */
function tdOptions(o: Opts): Opts {
  const { other_markers: otherMarkers, ROC, times, ...rest } = o;
  return {
    ...rest,
    ...(times === undefined ? {} : { times: nums(times) }),
    ...(otherMarkers === undefined ? {} : { otherMarkers: nums(otherMarkers).map((v) => [v]) }),
    ...(ROC === undefined ? {} : { roc: ROC }),
  };
}
/** The fit of confint, compare and plotAUCcurve: marginal weights with iid at three quantiles of the times (as R) */
function iidFit(i: Opts, marker: number[]): TimeROCResult {
  return timeROC(nums(i.T), nums(i.delta), marker, { times: nums(i.fitTimes), iid: true });
}
const statsRow = (s: { cases: number; survivors: number; otherEvents?: number; censored: number }): number[] =>
  [s.cases, s.survivors, ...(s.otherEvents === undefined ? [] : [s.otherEvents]), s.censored];

/**
 * D0787: R adds the time 0 to a single time (NA, or the values at 0, there); rStats.js uses the times as given. R's
 * record without the added time: the first element of every per-time field.
 */
function dropAddedTime(c: FuzzCase): RCall {
  const v = c.r.value as Fields | undefined;
  const t = timesOf(c.opts);
  if (v === undefined) return c.r;
  const out: Fields = {};
  const added = t !== undefined && t.length === 1 && nums(v.times).length === 2;
  for (const [k, x] of Object.entries(v)) {
    // with ROC = FALSE R's TP and FP are a single NA; rStats.js leaves them out (roc: false)
    if (/^(tp|fp|fp1|fp2)$/.test(k) && JSON.stringify(x) === '[["NA"]]') continue;
    out[k] = added && Array.isArray(x) ? (x as unknown[]).slice(1) as Fields[string] : x;
  }
  return { ...c.r, value: out };
}

const CALLS: Record<string, FuzzCall> = {
  timeROC: {
    call: (i, o) => {
      const f = timeROC(nums(i.T), nums(i.delta), nums(i.marker), tdOptions(o));
      const out: Fields = { times: f.times, cumInc: f.cumulativeIncidence, survProb: f.survProb, stats: f.stats.map(statsRow), warnings: f.warnings };
      if (f.competingRisks) {
        Object.assign(out, { auc1: f.auc1, auc2: f.auc2 });
        if (f.tp !== undefined) Object.assign(out, { tp: f.tp, fp1: f.fp1!, fp2: f.fp2! });
        if (f.inference !== undefined) Object.assign(out, { sd1: f.inference.sd1, sd2: f.inference.sd2 });
      } else {
        out.auc = f.auc;
        if (f.tp !== undefined) Object.assign(out, { tp: f.tp, fp: f.fp! });
        if (f.inference !== undefined) out.sd1 = f.inference.sd;
      }
      return out;
    },
    prepareR: dropAddedTime,
  },
  SeSpPPVNPV: {
    call: (i, o) => {
      const s = seSpPPVNPV(n1(i.cutpoint), nums(i.T), nums(i.delta), nums(i.marker), tdOptions(o));
      const out: Fields = {
        TP: s.tp, PPV: s.ppv, times: s.times, warnings: s.warnings,
        stats: s.stats.map((r) => [...statsRow(r), r.positive, r.negative]),
        ...(s.fp === undefined ? {} : { FP: s.fp }), ...(s.fp1 === undefined ? {} : { FP_1: s.fp1, FP_2: s.fp2! }),
        ...(s.npv === undefined ? {} : { NPV: s.npv }), ...(s.npv1 === undefined ? {} : { NPV_1: s.npv1, NPV_2: s.npv2! }),
      };
      if (s.inference !== undefined) {
        const e = s.inference.se;
        Object.assign(out, { vect_se_Se: e.se, vect_se_Sp1: e.sp1, vect_se_Sp2: e.sp2, vect_se_PPV: e.ppv, vect_se_NPV1: e.npv1, vect_se_NPV2: e.npv2 });
      }
      return out;
    },
    prepareR: dropAddedTime,
  },
  "confint.timeROC": {
    call: (i, o) => {
      const x = iidFit(i, nums(i.marker));
      setSeed(n1(i.seed));
      const ci = timeROCConfint(x, o);
      const next = runif(1)[0]!;
      const out: Fields = { next, warnings: ci.warnings };
      for (const [k, s] of [["auc", ""], ["auc1", "_1"], ["auc2", "_2"]] as const) {
        const v = ci[k];
        if (v === undefined) continue;
        out[`CI_AUC${s}`] = v.ci;
        out[`CB_AUC${s}`] = v.band;
        out[s === "" ? "C.alpha" : `C.alpha.${s.slice(1)}`] = v.cAlpha;
      }
      return out;
    },
    // R rounds the limits to 2 decimals (percent): compared so
    map: Object.fromEntries(["CI_AUC", "CB_AUC", "CI_AUC_1", "CB_AUC_1", "CI_AUC_2", "CB_AUC_2"].map((k) => [k, (v: number) => Math.round(v * 100) / 100])),
  },
  "compare.timeROC": {
    call: (i, o) => {
      const c = timeROCCompare(iidFit(i, nums(i.marker)), iidFit(i, nums(i.other)), o);
      const out: Fields = { warnings: c.warnings };
      const cors: number[][][] = [];
      for (const [k, s] of [["auc", ""], ["auc1", "_1"], ["auc2", "_2"]] as const) {
        const v = c[k];
        if (v === undefined) continue;
        out[`p_values_AUC${s}`] = v.pValues;
        if (v.adjusted !== undefined) out[`p_values_AUC${s}.adjusted`] = v.adjusted;
        if (v.cor !== undefined) cors.push(v.cor);
      }
      if (cors.length > 0) out.Cor = cors.length === 1 ? cors[0]! : cors;
      return out;
    },
    // the adjusted p-values: R's from mvtnorm's randomized integration (test/timeROC.test.ts: 1e-4)
    options: { fieldTol: { "p_values_AUC.adjusted": 1e-4, "p_values_AUC_1.adjusted": 1e-4, "p_values_AUC_2.adjusted": 1e-4 } },
  },
  plotAUCcurve: {
    call: (i, o) => {
      const x = iidFit(i, nums(i.marker));
      setSeed(n1(i.seed));
      const { FP, ...rest } = o;
      // (R's FP is recorded as the string of its level, "1" or "2")
      const a = timeROCAucCurve(x, { ...rest, ...(FP === undefined ? {} : { fp: Number(FP) as 1 | 2 }) });
      return { auc: a.auc, ci: a.lower.map((v, j) => [v, a.upper[j]!]), band: a.bandLower.map((v, j) => [v, a.bandUpper[j]!]), warnings: a.warnings };
    },
    // R's confint rounds the limits to 2 decimals of a percent (src/htest/timeROC.ts, timeROCConfint): compared so
    map: { ci: (v) => Math.round(v * 1e4) / 1e4, band: (v) => Math.round(v * 1e4) / 1e4 },
  },
};

// ---- the checks of the known differences ----
const ALL_FNS = ["timeROC", "SeSpPPVNPV", "confint.timeROC", "plotAUCcurve"];
function js(c: FuzzCase): Fields | string {
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
  } catch (e) {
    return (e as Error).message;
  }
}
const throwsWith = (c: FuzzCase, re: RegExp): boolean => { const v = js(c); return typeof v === "string" && re.test(v); };
const rError = (c: FuzzCase, re: RegExp): boolean => c.r.error !== undefined && re.test(c.r.error);
/** Tied event times (the iid representation is R's only without them: D0788) */
const tiedTimes = (c: FuzzCase): boolean => { const t = nums(c.input.T); return new Set(t).size < t.length; };
/** The marker has one finite value (an offset of 1e8 on values of 1e-300 is one too) */
const constantMarker = (c: FuzzCase): boolean => new Set(nums(c.input.marker).filter(Number.isFinite)).size <= 1;
const weighted = (c: FuzzCase): boolean => c.opts.weighting === "aalen" || c.opts.weighting === "cox";
const extremeMarker = (c: FuzzCase): boolean => constantMarker(c) || ["@scaleHuge", "@scaleTiny", "@offset", "@pow2", "@outlier"].some((k) => c.factors?.[k] === "yes");
const IID_FIELDS = /^(sd1|sd2|vect_se_|CI_AUC|CB_AUC|C\.alpha|p_values|Cor|ci|band)/;
/** The fields of the case that differ from R's (the call compared field by field, R's record as prepared) */
function differing(c: FuzzCase): string[] | undefined {
  const v = js(c);
  if (typeof v === "string" || c.r.value === undefined) return undefined;
  const r = (CALLS[c.fn]!.prepareR?.(c) ?? c.r).value as Fields;
  return Object.keys(r).filter((k) => JSON.stringify(nums(r[k]).map((x) => +x.toPrecision(5))) !== JSON.stringify(nums(v[k]).map((x) => +x.toPrecision(5))));
}

/**
 * Whether rStats.js's fields, changed by `patch` (given R's record as prepared; undefined: not this kind), agree with
 * R's record in every field (and warning)
 */
function samePatched(c: FuzzCase, patch: (v: Fields, r: Fields) => Fields | undefined, fieldTol: Record<string, number> = {}): boolean {
  const v = js(c);
  if (typeof v === "string" || c.r.value === undefined) return false;
  const prepared = CALLS[c.fn]!.prepareR?.(c) ?? c.r;
  const p = patch(v, prepared.value as Fields);
  return p !== undefined && compareCall(prepared, () => p, { fieldTol }).length === 0;
}

/** A fit time whose AUC is 0 or 1 (the marker separates the cases from the controls) with a standard error of 0 up to rounding */
function perfectAt(c: FuzzCase): boolean {
  try {
    const x = iidFit(c.input, nums(c.input.marker));
    if (x.competingRisks || x.inference === undefined) return false;
    const { auc } = x;
    return x.inference.sd.some((s, k) => s <= 1e-12 && Math.min(Math.abs(auc[k]!), Math.abs(1 - auc[k]!)) <= 1e-12);
  } catch {
    return false;
  }
}

/** Only the band and its quantile differ (R's intervals in per cent to 2 decimals, as the comparison maps them) */
function bandOnly(c: FuzzCase): boolean {
  const v = js(c);
  if (typeof v === "string" || v === undefined || c.r.value === undefined) return false;
  const r = c.r.value as Fields;
  const two = (x: unknown): string => JSON.stringify(nums(x).map((y) => Math.round(y * 100) / 100));
  const keys = (differing(c) ?? []).filter((k) => !(/^CI_AUC/.test(k) && two(r[k]) === two(v[k])));
  return keys.length > 0 && keys.every((k) => /^(CB_AUC|C\.alpha|band)/.test(k));
}

const KNOWN: KnownFuzz[] = [
  ...(["confint.timeROC", "plotAUCcurve"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => perfectAt(c) && (rError(c, /missing values and NaN's not allowed if 'na.rm' is FALSE/) || bandOnly(c)),
    reason: "D1362's kind (NEW-Ctd-4) (degenerate): a time where the marker separates the cases from the controls (AUC 1 or 0) has a standard error of 0 up to rounding, so the band's quantile C.alpha takes a ratio 0/0: rounding noise in both (C.alpha 2.84 in R, 7.32 in rStats.js, case 351), or R stops where every standard error is exactly 0 (\"missing values and NaN's not allowed if 'na.rm' is FALSE\" in confint and plotAUCcurve with conf.int: experiments/check1351-ctd-probe1.txt, 5 subjects with AUC 0 at every time); the intervals agree",
  })),
  ...(["timeROC", "SeSpPPVNPV"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => throwsWith(c, /'otherMarkers' is used by the cox and aalen weights only/),
    reason: "D0401 (NEW-Ctd-3, design, D0401's rule): otherMarkers with the marginal weights (the default) is an error in rStats.js; timeROC ignores it",
  })),
  ...(["confint.timeROC", "plotAUCcurve"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => throwsWith(c, /'nSim' must be a positive integer/),
    reason: "D0401 (NEW-Ctd-3, design, D0401's rule): nSim of 0 or below is an error in rStats.js; timeROC's confint gives a band from no simulation",
  })),
  ...(["timeROC", "confint.timeROC", "compare.timeROC", "plotAUCcurve"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => rError(c, /incorrect number of dimensions/),
    reason: "D0793: R's competing-risks iid fails (\"incorrect number of dimensions\") at a time with a single survivor; rStats.js computes",
  })),
  ...(["timeROC", "SeSpPPVNPV"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => weighted(c) && extremeMarker(c),
    reason: "D1527 (r-fails; was UNRESOLVED-Ctd-1): the Cox and Aalen censoring weights of a marker that is constant, of 1e+-300, offset by 1e8 or with an outlier: R's fits stop (\"invalid formula NULL: not a call\", \"missing value where TRUE/FALSE needed\"), warn (\"Loglik converged before variable 1\") or give weights of 1 (its survival the raw proportion: case 5, 0.4915 = 29/59); on the markers times 2^k R gives rStats.js's values (cases 41, 45: experiments/w147/w3/29-timeroc-units.R); D0793 for the Cox weights",
  })),
  ...(["SeSpPPVNPV", "confint.timeROC", "compare.timeROC", "plotAUCcurve"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => tiedTimes(c) && (differing(c) ?? ["x"]).every((k) => IID_FIELDS.test(k)) && (differing(c) ?? []).length > 0,
    reason: "D0788: with tied times the iid representation (standard errors, confint, compare, the band) is the tie-correct one; R's depends on the order within ties",
  })),
  ...(["confint.timeROC", "plotAUCcurve", "compare.timeROC"] as const).map((fn) => ({
    fn,
    when: (c: FuzzCase) => constantMarker(c),
    reason: "D1362 (NEW-Ctd-4, R inaccurate, degenerate): a constant marker gives AUCs of 0.5 with standard errors of 0 up to rounding, so the band's quantile C.alpha (a maximum of 0/0 ratios) and the intervals are rounding noise in R and in rStats.js",
  })),
  {
    fn: "SeSpPPVNPV",
    // checked: rStats.js with its PPV made NA where R's TP is NA agrees with R in every field
    when: (c) => samePatched(c, (v, r) => {
      const tp = nums(r.TP), ppv = (v.PPV as number[]).map((x, k) => (Number.isNaN(tp[k]!) ? NaN : x));
      return (v.PPV as number[]).some((x, k) => x === 0 && Number.isNaN(tp[k]!)) ? { ...v, PPV: ppv } : undefined;
    }),
    reason: "D1530 (design; UNRESOLVED-Ctd-2 until 1.47.0): at a time without a case R's PPV is NA (its TP is NA) where rStats.js's is the weighted share of cases among the positive subjects, 0 (case 97)",
  },
  {
    fn: "SeSpPPVNPV",
    // checked: rStats.js's competing-risks fields where FP_1 = FP_2 and NPV_1 = NPV_2, as R's form without them
    when: (c) => samePatched(c, (v, r) => {
      if (r.FP_1 !== undefined || v.FP_1 === undefined) return undefined;
      const same = (a: unknown, b: unknown): boolean => nums(a).every((x, k) => Math.abs(x - nums(b)[k]!) <= 1e-12 || (Number.isNaN(x) && Number.isNaN(nums(b)[k]!)));
      if (!same(v.FP_1, v.FP_2) || !same(v.NPV_1, v.NPV_2)) return undefined;
      const { FP_1, FP_2, NPV_1, NPV_2, ...rest } = v;
      void FP_2; void NPV_2;
      return { ...rest, FP: FP_1, NPV: NPV_1, stats: (v.stats as number[][]).map((row) => [...row.slice(0, 2), ...row.slice(3)]) };
    }),
    reason: "D1531 (design; UNRESOLVED-Ctd-2 until 1.47.0): R takes competing risks only from an event of another cause strictly before the largest time (case 120: a cause-2 event after the time, so R's form has FP, NPV and Stats without the other events); rStats.js takes them from the data, its FP_1 = FP_2 and NPV_1 = NPV_2 being R's FP and NPV (experiments/w147/w3/31-timeroc-small.R)",
  },
  ...(["confint.timeROC", "plotAUCcurve"] as const).map((fn) => ({
    fn,
    // checked: rStats.js's rows of the times whose AUC is NaN left out (and, with none left, R's warning) agree with R
    when: (c: FuzzCase) => samePatched(c, (v) => {
      const keys = Object.keys(v).filter((k) => /^(CI_AUC|CB_AUC|ci$|band$)/.test(k));
      if (!keys.some((k) => (v[k] as number[][]).some((row) => row.some(Number.isNaN)))) return undefined;
      const out: Fields = { ...v };
      for (const k of keys) out[k] = (v[k] as number[][]).filter((row) => !row.some(Number.isNaN));
      if (keys.every((k) => (out[k] as number[][]).length === 0)) out.warnings = [...(v.warnings as string[]), "no non-missing arguments to max; returning -Inf"];
      return out;
    }, { CI_AUC: 1e-3, CB_AUC: 1e-3, CI_AUC_1: 1e-3, CB_AUC_1: 1e-3, CI_AUC_2: 1e-3, CB_AUC_2: 1e-3, ci: 1e-3, band: 1e-3 }),
    reason: "D1532 (design; UNRESOLVED-Ctd-2 until 1.47.0): R's confint and plotAUCcurve leave the times whose AUC is NA out of the intervals and the band (and with none left warn \"no non-missing arguments to max\", C.alpha -Inf); rStats.js keeps a row per time, NaN there (cases 198, 286)",
  })),
];

describe("fuzz1351-tests-Ctdroc: timeROC, SeSpPPVNPV, confint, compare and plotAUCcurve on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
