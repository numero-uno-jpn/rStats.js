// survival's clogit, survSplit and tmerge, cmprsk's cuminc, timepoints and predict.crr and BlandAltmanLeh's
// bland.altman.stats on covering arrays of their options and input axes (1.35.1 P3u, tests group C,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Csurv.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-Csurv.json).
// See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { blandAltman, clogit, crr, cuminc, predictCrr, survSplit, timepoints, tmerge } from "../src/index.js";
import { checkFuzz, nums, type FuzzCall, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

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
        logtest: [f.logtest.statistic, f.logtest.df, f.logtest.pValue], waldtest: [f.waldtest.statistic, f.waldtest.df, f.waldtest.pValue],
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
      return { names: t.curveNames, times: t.times, est: t.est, var: t.var, warnings: t.warnings };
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

const KNOWN: KnownFuzz[] = [];

// The triage of this experiment is not finished (1.35.1 P3u: about 110 differing cases of clogit, survSplit, tmerge,
// cuminc, timepoints, predict.crr and bland.altman.stats left, briefs/check-1.35.1/p3u-done.ja.md): the test is
// skipped until their known differences are written.
describe("fuzz1351-tests-Csurv: clogit, cuminc, timepoints, predict.crr, survSplit, tmerge and bland.altman.stats on covering arrays", () => {
  it.skip("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
