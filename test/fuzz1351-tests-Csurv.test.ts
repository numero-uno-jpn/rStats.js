// survival's clogit, survSplit and tmerge, cmprsk's cuminc, timepoints and predict.crr and BlandAltmanLeh's
// bland.altman.stats on covering arrays of their options and input axes (1.35.1 P3u, tests group C,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Csurv.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-Csurv.json).
// See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { blandAltman, clogit, crr, cuminc, predictCrr, survSplit, timepoints, tmerge } from "../src/index.js";
import { mergeTiedTimes } from "../src/models/tiedTimes.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import { compareCall, type Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-Csurv";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
const strs = (v: unknown): string[] => [v].flat() as string[];
const rowsOf = (v: unknown): number[][] => (v as unknown[]).map(nums);
/** A data frame recorded by columns (df_out) as rStats.js's object of columns */
function frame(d: Opts): Record<string, (number | string | null)[]> {
  const out: Record<string, (number | string | null)[]> = {};
  for (const name of strs(d.names)) {
    const col = [d.cols[name]].flat() as string[];
    out[name] = col.every((v) => /^(NA|NaN|-?Inf|[-+0-9.eE]+)$/.test(v)) ? nums(col) : col;
  }
  return out;
}
/** rStats.js's data frame as R's record: the names in order and the columns */
function frameOut(d: Record<string, unknown[]>): Fields {
  const names = Object.keys(d);
  return { names, ...Object.fromEntries(names.map((n) => [`cols.${n}`, d[n]!.map((v) => (v === null ? NaN : v)) as number[]])) };
}
/** R's data frame record flattened as frameOut */
const flatFrame = (v: Opts): Fields => ({ names: strs(v.names), ...Object.fromEntries(strs(v.names).map((n) => [`cols.${n}`, v.cols[n]])) });

const CALLS: Record<string, FuzzCall> = {
  clogit: {
    // (R's summary rounds the Wald statistic to 2 decimals, its p-value is that of the statistic unrounded: rounded
    // here, the unrounded one is compared in wald)
    call: (i, o) => {
      const { control, ...rest } = o as Opts;
      const x1 = nums(i.x1);
      const x2 = nums(i.x2);
      const f = clogit(nums(i.y), x1.map((v, j) => [v, x2[j]!]), nums(i.strata), {
        ...rest, ...(control === undefined ? {} : { control: { ...(control.eps === undefined ? {} : { eps: control.eps }), ...(control["iter.max"] === undefined ? {} : { iterMax: control["iter.max"] }) } }),
      });
      return {
        coef: f.coefficients, var: f.var.flat(), loglik: f.loglik, score: f.score, wald: f.wald, n: f.n, nevent: f.nevent, iter: f.iter,
        se: f.se, z: f.z, p: f.p, lower: f.lower, upper: f.upper,
        logtest: [f.logtest.statistic, f.logtest.df, f.logtest.pValue], waldtest: [Math.round(f.waldtest.statistic * 100) / 100, f.waldtest.df, f.waldtest.pValue],
        sctest: [f.sctest.statistic, f.sctest.df, f.sctest.pValue], warnings: f.warnings,
      } as unknown as Fields;
    },
  },
  cuminc: {
    call: (i, o) => {
      const status = typeof [i.fstatus].flat()[0] === "string" && Number.isNaN(Number([i.fstatus].flat()[0])) ? strs(i.fstatus) : nums(i.fstatus);
      const r = cuminc(nums(i.ftime), status, { ...o, ...(o.group === undefined ? {} : { group: strs(o.group) }), ...(o.strata === undefined ? {} : { strata: nums(o.strata) }) });
      const out: Fields = { warnings: r.warnings };
      r.curves.forEach((c, j) => Object.assign(out, { [`curves.${j}.name`]: c.name, [`curves.${j}.time`]: c.time, [`curves.${j}.est`]: c.est, [`curves.${j}.var`]: c.var }));
      if (r.tests !== undefined) Object.assign(out, { "tests.cause": r.tests.map((t) => t.cause), "tests.stat": r.tests.map((t) => t.stat), "tests.pv": r.tests.map((t) => t.pValue), "tests.df": r.tests.map((t) => t.df) });
      return out;
    },
    // (the group labels are strings)
    keepStrings: true,
    // R's record flattened as the call's (curves by position, the tests by column); what cmprsk prints ("<k> cases
    // omitted due to missing values") is a warning of rStats.js's
    prepareR: (c) => {
      const v = c.r.value as Opts;
      if (v === undefined) return c.r;
      const out: Fields = {};
      const printed = v.printed === undefined ? [] : strs(v.printed);
      (v.curves as Opts[]).forEach((cv, j) => { for (const k of Object.keys(cv)) out[`curves.${j}.${k}`] = cv[k]; });
      if (v.tests !== undefined) for (const k of Object.keys(v.tests)) out[`tests.${k}`] = v.tests[k];
      return { ...c.r, value: out, warnings: [...c.r.warnings ?? [], ...printed] };
    },
  },
  timepoints: {
    call: (i) => {
      const t = timepoints(cuminc(nums(i.ftime), nums(i.fstatus), { group: strs(i.group) }), nums(i.times));
      // (cmprsk's printed "<k> cases omitted due to missing values", a warning of rStats.js, is discarded by the
      // experiment here: left out)
      return { names: t.curveNames, times: t.times, est: t.est, var: t.var, warnings: t.warnings.filter((w) => !/cases omitted due to missing values/.test(w)) };
    },
  },
  "predict.crr": {
    call: (i) => {
      const f = crr(nums(i.ftime), nums(i.fstatus), rowsOf(i.cov1));
      return { predict: predictCrr(f, rowsOf(i.newCov1)), warnings: f.warnings };
    },
  },
  survSplit: {
    call: (i, o) => frameOut(survSplit("Surv(time, status) ~ .", frame(i.data), { ...(o as Opts), ...(o.cut === undefined ? {} : { cut: nums(o.cut) }) }) as Record<string, unknown[]>),
    prepareR: (c) => (c.r.value === undefined ? c.r : { ...c.r, value: flatFrame(c.r.value) }),
  },
  tmerge: {
    call: (i, o) => {
      const { id, ops, tstart, tstop, idname, tstartname, tstopname, delay, naRm, tdcstart } = o as Opts;
      const base = frame(i.base);
      const t1 = tmerge(base, base, { id, ops: { death: { type: "event", time: "futime", value: "status" } }, tstart, tstop, idname, tstartname, tstopname } as Opts);
      const second = ops?.e !== undefined ? frame(i.ev) : frame(i.lab);
      const t2 = tmerge(t1, second, { id, ops, delay, naRm, tdcstart } as Opts);
      return frameOut(t2 as Record<string, unknown[]>);
    },
    prepareR: (c) => (c.r.value === undefined ? c.r : { ...c.r, value: flatFrame(c.r.value) }),
  },
  "bland.altman.stats": {
    call: (i, o) => {
      const { confInt, ...rest } = o as Opts;
      const b = blandAltman(nums(i.x), nums(i.y), { ...rest, ...(confInt === undefined ? {} : { confLevel: confInt }) } as Opts);
      return {
        means: b.means, diffs: b.diffs, basedOn: b.n, lines: [b.lowerLimit, b.meanDiff, b.upperLimit],
        ciLines: [...b.lowerLimitConfInt, ...b.meanDiffConfInt, ...b.upperLimitConfInt], criticalDiff: b.criticalDiff, warnings: b.warnings,
      };
    },
  },
};

const rv = (c: FuzzCase, k: string): number[] => nums((c.r.value as Opts)?.[k]);
const rError = (c: FuzzCase, re: RegExp): boolean => c.r.error !== undefined && re.test(c.r.error);
const rWarns = (c: FuzzCase, re: RegExp): boolean => (c.r.warnings ?? []).some((w) => re.test(w));
const close = (a: number, b: number, tol = 1e-6): boolean => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

// ---- clogit ----
/** The covariate x1 of the rows clogit keeps (no missing value) */
const keptX1 = (c: FuzzCase): number[] => {
  const x1 = nums(c.input.x1);
  const y = nums(c.input.y);
  const x2 = nums(c.input.x2);
  return x1.filter((v, i) => !Number.isNaN(v) && !Number.isNaN(y[i]!) && !Number.isNaN(x2[i]!));
};
const constantX1 = (c: FuzzCase): boolean => new Set(keptX1(c)).size === 1;
/** x1 on a scale of 1e±150 or beyond (the axes scaleHuge, scaleTiny) */
const extremeX1 = (c: FuzzCase): boolean => keptX1(c).some((v) => v !== 0 && (Math.abs(v) > 1e150 || Math.abs(v) < 1e-150));
/** R's Wald statistic is that of one coefficient alone (b_j^2 / V_jj of R's own fit), or the sum of them when R's
 * variance has no covariance: R's Wald test dropped a covariate or the covariance */
function waldDropsCovariate(c: FuzzCase): boolean {
  const b = rv(c, "coef");
  const v = rv(c, "var");
  const w = rv(c, "wald")[0]!;
  const p = b.length;
  const single = b.map((bj, j) => (v[j * p + j]! > 0 ? (bj * bj) / v[j * p + j]! : NaN));
  if (single.some((x) => close(x, w))) return true;
  const offDiagonal = v.filter((_, k) => k % p !== Math.floor(k / p));
  return offDiagonal.every((x) => x === 0) && close(single.filter((x) => !Number.isNaN(x)).reduce((a, x) => a + x, 0), w);
}

// ---- survSplit ----
/** R's survSplit after the given adjustments of rStats.js's result: the episode of a row with a missing time set to
 * R's 2 (D0871), the event of such a row set to R's (R's value there is not reproducible: 0 or the row's status from
 * one call to the next, experiments/check1351-p3w-split2.txt), and the times and cut points merged first as
 * survival's timefix does (aeqSurv) */
function splitExplained(c: FuzzCase, how: { timefix?: boolean }): boolean {
  if (c.r.value === undefined) return false;
  const o = camelOptions(c.opts) as Opts;
  const data = frame(c.input.data);
  let cut = o.cut === undefined ? undefined : nums(o.cut);
  if (how.timefix) {
    const t = data.time as number[];
    const merged = mergeTiedTimes([...t, ...(cut ?? [])]);
    data.time = merged.slice(0, t.length);
    if (cut !== undefined) cut = merged.slice(t.length);
  }
  let js: Record<string, (number | string | null)[]>;
  try {
    js = survSplit("Surv(time, status) ~ .", data, { ...o, ...(cut === undefined ? {} : { cut }) }) as never;
  } catch {
    return false;
  }
  const r = flatFrame(c.r.value);
  const stop = (o.end ?? "time") as string;
  const event = (o.event ?? "status") as string;
  const missing = (r[`cols.${stop}`] as string[] | undefined)?.map((v) => v === "NA") ?? [];
  const out = frameOut(js);
  if (o.episode !== undefined && Array.isArray(out[`cols.${o.episode}`])) out[`cols.${o.episode}`] = (out[`cols.${o.episode}`] as number[]).map((v, i) => (missing[i] ? 2 : v));
  if (Array.isArray(out[`cols.${event}`])) out[`cols.${event}`] = (out[`cols.${event}`] as number[]).map((v, i) => (missing[i] ? nums(r[`cols.${event}`])[i]! : v));
  return compareCall({ value: r, warnings: c.r.warnings }, () => out).length === 0;
}
const hasMissingTime = (c: FuzzCase): boolean => nums(c.input.data.cols.time).some(Number.isNaN);

// ---- cuminc ----
const rho = (c: FuzzCase): number => (c.opts.rho === undefined ? 0 : Number(c.opts.rho));

// ---- tmerge ----
/** R's cumevent counts the events at or before a subject's first start (early, leading: discarded by the help page)
 * in its running count: R's column is rStats.js's plus, on the intervals with a count, the number of such events of
 * the subject (the other columns equal) */
function cumeventCountsEarly(c: FuzzCase): boolean {
  if (c.r.value === undefined || c.opts.ops?.e?.type !== "cumevent") return false;
  let js: Fields;
  try {
    js = CALLS.tmerge!.call(c.input, camelOptions(c.opts));
  } catch {
    return false;
  }
  const r = flatFrame(c.r.value);
  const ev = frame(c.input.ev);
  const base = frame(c.input.base);
  const ids = nums(r["cols.id"] ?? r["cols.subject"]);
  const startOf = new Map<number, number>();
  const startCol = c.opts.tstart === undefined ? undefined : nums(base[c.opts.tstart as string]);
  nums(base.id).forEach((id, k) => startOf.set(id, startCol === undefined ? 0 : startCol[k]!));
  const early = new Map<number, number>();
  nums(ev.id).forEach((id, k) => { if (nums(ev.day)[k]! <= startOf.get(id)!) early.set(id, (early.get(id) ?? 0) + 1); });
  const e = (js["cols.e"] as number[]).map((v, k) => (v > 0 ? v + (early.get(ids[k]!) ?? 0) : v));
  return [...early.values()].some((k) => k > 0) && compareCall({ value: r, warnings: c.r.warnings }, () => ({ ...js, "cols.e": e })).length === 0;
}

// ---- predict.crr ----
const crrTimes = (c: FuzzCase): number[] => nums(c.input.ftime).filter((v) => !Number.isNaN(v));
/** every time within survival's rounding tolerance of the others (1.5e-8 absolutely or relatively) */
const crrOneTime = (c: FuzzCase): boolean => {
  const t = crrTimes(c);
  const spread = Math.max(...t) - Math.min(...t);
  return spread <= 1.5e-8 || spread / Math.max(...t.map(Math.abs)) <= 1.5e-8;
};

// ---- bland.altman.stats ----
const rInfinite = (c: FuzzCase): boolean => [...rv(c, "lines"), ...rv(c, "ciLines")].some((v) => !Number.isFinite(v));

const KNOWN: KnownFuzz[] = [
  {
    fn: "clogit",
    when: (c) => rError(c, /NA\/NaN\/Inf in foreign function call|infinite argument in coxph.wtest|missing value where TRUE\/FALSE needed/) && (constantX1(c) || extremeX1(c)),
    reason: "D1355 (NEW-Csurv-1, r-fails): R's clogit stops with a covariate constant but for rounding (1.41: the exact likelihood, \"NA/NaN/Inf in foreign function call\"; 0 and 1 work) or on a scale of 1e±200 and beyond (the exact likelihood; the approximate one's Wald test overflows, \"infinite argument in coxph.wtest\"); rStats.js gives the fit, the constant covariate aliased (NaN), as R's approximate likelihood (experiments/check1351-p3w-clogit1.txt, check1351-p3w-clogit2.txt)",
  },
  {
    fn: "clogit",
    when: (c) => rWarns(c, /Ran out of iterations/) && rv(c, "coef").some((v) => v === 0) && constantX1(c),
    reason: "D1010: a constant covariate in a fit that runs out of iterations: R reports its coefficient as 0 (and counts it in the degrees of freedom), rStats.js as aliased (NaN)",
  },
  {
    fn: "clogit",
    when: (c) => c.r.error === undefined && waldDropsCovariate(c),
    reason: "D0274: covariates in very different units (x1 near 1e±300 or 2^±20 beside x2): R's Wald test drops a covariate or the covariance (its Cholesky pivots in the original units; R's statistic is b_j^2 / V_jj of one coefficient, or their sum)",
  },
  {
    fn: "survSplit",
    when: (c) => hasMissingTime(c) && splitExplained(c, {}),
    reason: "D0871: a row with a missing time keeps its row with episode NaN (R gives 2); R's event of that row is 0 or the row's status from one call to the next (NEW-Csurv-2, r-bug: experiments/check1351-p3w-split2.txt), rStats.js keeps the status",
  },
  {
    fn: "survSplit",
    when: (c) => splitExplained(c, { timefix: true }),
    reason: "D1356 (NEW-Csurv-3, design): R's survSplit merges times and cut points within rounding error first (timefix = TRUE, aeqSurv: times near 1e-300, or near 1e8 apart by less than about 1.5); rStats.js splits at the values given (R's result is rStats.js's on the merged times; with D0871 where a time is missing)",
  },
  {
    fn: "cuminc",
    when: (c) => {
      const t = (c.r.value as Opts)?.tests;
      return t !== undefined && nums(t.stat).includes(-1) && nums(t.stat).every((x, k) => x !== -1 || nums(t.pv)[k] === 1);
    },
    reason: "D0643: Gray's test with a singular contrast covariance: NaN (cmprsk's sentinel values -1 and 1)",
  },
  {
    fn: "cuminc",
    when: (c) => rho(c) < 0 && rError(c, /NA\/NaN\/Inf in foreign function call/) && (() => {
      const r = cuminc(nums(c.input.ftime), [c.input.fstatus].flat() as string[], { ...(camelOptions(c.opts, true) as Opts), group: strs(c.opts.group), strata: nums(c.opts.strata) });
      return r.curves.some((cv) => Math.max(...cv.est) >= 1 - 1e-12);
    })(),
    reason: "D1358 (NEW-Csurv-4, r-fails): Gray's test with rho < 0 where a cumulative incidence reaches 1 (the weight (1 - F)^rho is infinite): R stops (\"NA/NaN/Inf in foreign function call\"), rStats.js gives the test",
  },
  {
    fn: "predict.crr",
    when: (c) => crrTimes(c).includes(0),
    reason: "D1359 (NEW-Csurv-7, R's odd behaviour at 0): times of 0: R's crr gives a fit of its own (and warns \"collapsing to unique 'x' values\" when 0 is a failure time and others are tied), which differs from its fit with the zeros at 0.001 or 1e-9 (those two agree, and agree with rStats.js's, which takes 0 as any time before the first positive one: experiments/check1351-p3w-crr2.txt)",
  },
  {
    fn: "predict.crr",
    when: (c) => rError(c, /missing value where TRUE\/FALSE needed/) && crrOneTime(c),
    reason: "D1359 (NEW-Csurv-8, r-fails): every time within rounding error of the others (near 1e-300, or 1e8 apart by less than 1e-6): R's crr stops (\"missing value where TRUE/FALSE needed\"), rStats.js gives the fit on the times as they are",
  },
  {
    fn: "predict.crr",
    when: (c) => {
      const t = crrTimes(c);
      const hi = Math.max(...t.map(Math.abs));
      return hi > 1e7 && (Math.max(...t) - Math.min(...t)) / hi < 1e-10;
    },
    reason: "UNRESOLVED-Csurv-1 (1.35.1 P3w): crr on times near 1e8 apart by 1e-6 to 2e-4: R's fit differs (coefficients 0.2018, 1.5772 against 0.1454, 1.9722; experiments/check1351-p3w-crr1.txt, the case of seed 1351721); neither merging the times in the censoring curve (as R's for times 1e8 apart by 0.1 to 15, where it agrees) nor keeping them apart reproduces R's",
  },
  {
    fn: "tmerge",
    when: (c) => rError(c, /id2 and y2 have different lengths/) && (c.opts.tstartname !== undefined || c.opts.tstopname !== undefined) &&
      c.opts.delay === undefined && c.opts["na.rm"] === undefined && c.opts.tdcstart === undefined,
    reason: "D1360 (NEW-Csurv-9, r-bug): a later call with an empty options list (options = list()) on data whose first call renamed tstart or tstop: R stops (\"id2 and y2 have different lengths\"); without the empty list R gives rStats.js's value (experiments/check1351-p3w-cumevent2.txt)",
  },
  {
    fn: "tmerge",
    when: cumeventCountsEarly,
    reason: "D1360 (NEW-Csurv-10, r-bug, R against its help page): cumevent's running count includes the events at or before a subject's start (early or on the leading edge, which the help page says are discarded, and which event() ignores); rStats.js leaves them out (experiments/check1351-p3w-cumevent1.txt)",
  },
  {
    fn: "bland.altman.stats",
    when: (c) => rInfinite(c) && c.axes?.includes("scaleHuge") === true,
    reason: "D1361 (NEW-Csurv-5, r-overflow): differences near 1e300: R's standard deviation overflows (limits -Inf, Inf and NaN), rStats.js's is finite",
  },
];

describe("fuzz1351-tests-Csurv: clogit, cuminc, timepoints, predict.crr, survSplit, tmerge and bland.altman.stats on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
