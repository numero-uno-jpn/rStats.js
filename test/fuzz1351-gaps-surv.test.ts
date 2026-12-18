// The options of the survival models that no comparison reached (1.47.0 W4, briefs/check-1.35.1/todo.json;
// experiments/fuzz1351-gaps-surv.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-gaps-surv.json): coxph on arrays
// (init, control, nocenter, strata, cluster) and with a formula (tt, contrasts); coxZph's terms, collapseTerms and
// global; crr's cov2, tf, init and names; survfit of a Cox fit with newdata and times; survfitCoxph on arrays (times,
// init, control, nocenter, robust, ties); survreg on arrays (type, time2, the distributions, offset, strata,
// intercept, scale, init, df, parms, control) and with a formula (contrasts); survregPredict's newX, newStrata,
// newOffset and type. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { coxph, coxZph, crr, survfit, survfitCoxph, survreg, survregPredict } from "../src/entries/tests.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-gaps-surv";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const LABELS = new Set(["f", "st", "cl"]);
const frame = (d: unknown): DataFrame => {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(d as Record<string, unknown>)) out[k] = LABELS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
};
const rowsOf = (v: unknown): number[][] => (v as unknown[]).map((r) => nums(r));
const labels = (v: unknown): string[] => [v].flat() as string[];
/** coxph's control from R's coxph.control names (after camelOptions of the top level: the inner names as R's) */
function coxControl(c: Any): Any {
  if (c === undefined) return undefined;
  const out: Any = {};
  for (const [k, v] of Object.entries(c)) out[k.replace(/\.(\w)/g, (_, a: string) => a.toUpperCase())] = typeof v === "boolean" ? v : nums(v)[0];
  return out;
}
const coxRec = (f: Any, full = true): Fields => {
  const out: Fields = { coef: f.coefficients, var: f.var.flat(), loglik: f.loglik, iter: f.iter, se: f.se, warnings: f.warnings };
  if (full) {
    out.lp = f.linearPredictors;
    out.means = f.means;
  }
  if (f.naiveVar !== undefined) out["naive.var"] = f.naiveVar.flat();
  if (f.robustSe !== undefined) out["robust.se"] = f.robustSe;
  return out;
};
const TT: Record<string, (x: readonly number[], t: readonly number[]) => number[]> = {
  log20: (x, t) => x.map((v, i) => v * Math.log(t[i]! + 20)),
  linear: (x, t) => x.map((v, i) => v * t[i]!),
};
const TF: Record<string, (times: readonly number[]) => number[][]> = {
  lin: (u) => u.map((v) => [v]),
  log: (u) => u.map((v) => [Math.log(v)]),
  two: (u) => u.map((v) => [v, Math.log(v)]),
};
/** A survfit result as the experiment records it: the curves, or the curves read at `times` */
function sfRec(s: Any, times: boolean): Fields {
  if (times) return { time: s.at.time, surv: s.at.surv.flat(), "std.err": s.at.stdErr.flat(), lower: s.at.lower.flat(), upper: s.at.upper.flat(), warnings: s.warnings };
  return {
    time: s.time, "n.risk": s.nRisk, "n.event": s.nEvent, surv: s.surv.flat(), "std.err": s.stdErr.flat(), lower: s.lower.flat(), upper: s.upper.flat(),
    cumhaz: s.cumhaz.flat(), warnings: s.warnings,
  };
}
const srvRec = (f: Any): Fields => ({ coef: f.coefficients, scale: f.scale, loglik: f.loglik, var: f.var.flat(), se: f.se, warnings: f.warnings });
const opt = (o: Any, k: string): Any => (o[k] === undefined ? {} : { [k]: o[k] });

const CALLS: Record<string, FuzzCall> = {
  "coxph.arr": {
    call: (i, o: Any) => {
      const f = coxph(nums(i.t), nums(i.s), rowsOf(i.x), {
        ...(o.init === undefined ? {} : { init: nums(o.init) }), ...(o.control === undefined ? {} : { control: coxControl(o.control) }),
        ...(o.nocenter === undefined ? {} : { nocenter: nums(o.nocenter) }), ...(i.strata === undefined ? {} : { strata: labels(i.strata) }),
        ...(i.cluster === undefined ? {} : { cluster: labels(i.cluster) }),
      });
      return coxRec(f);
    },
  },
  "coxph.form": {
    call: (i, o: Any) => {
      const f = coxph(i.formula as string, frame(i.data), { ...opt(o, "contrasts"), ...(o.tt === undefined ? {} : { tt: TT[o.tt as string]! }) });
      return coxRec(f, o.tt === undefined);
    },
    keepStrings: true,
  },
  "cox.zph.w4": {
    call: (i, o: Any) => {
      const fit = coxph(i.formula as string, frame(i.data));
      const opts: Any = { ...opt(o, "global") };
      if (o.terms === false) {
        if (i.jsform === "collapse") opts.collapseTerms = false;
        else opts.terms = false;
      } else if (i.terms !== undefined) opts.terms = (i.terms as unknown[]).map((g) => nums(g));
      const z = coxZph(fit, opts);
      return { chisq: z.chisq, df: z.df, p: z.p, rows: z.rowNames, y: z.y.flat(), warnings: z.warnings };
    },
  },
  "crr.w4": {
    call: (i, o: Any) => {
      const f: Any = crr(nums(i.ftime), nums(i.fstatus), rowsOf(i.cov1), {
        ...(i.cov2 === undefined ? {} : { cov2: rowsOf(i.cov2), tf: TF[o.tf as string]! }),
        ...(o.init === undefined ? {} : { init: nums(o.init) }), ...(i.names === undefined ? {} : { names: labels(i.names) }),
      });
      return { coef: f.coefficients, var: f.var.flat(), loglik: f.loglik, converged: f.converged, ...(i.names === undefined ? {} : { names: f.names }), warnings: f.warnings ?? [] };
    },
    keepStrings: true,
  },
  "survfit.cox.w4": {
    call: (i, o: Any) => {
      const fit = coxph(i.formula as string, frame(i.data));
      const s = survfit(fit as Any, { ...(i.newdata === undefined || i.newdata === null ? {} : { newdata: frame(i.newdata) }), ...(o.times === undefined ? {} : { times: nums(o.times) }) });
      return sfRec(s, o.times !== undefined);
    },
  },
  "survfitCoxph.arr": {
    call: (i, o: Any) => {
      const s = survfitCoxph(nums(i.t), nums(i.s), rowsOf(i.x), {
        ...(o.init === undefined ? {} : { init: nums(o.init) }), ...(o.control === undefined ? {} : { control: coxControl(o.control) }),
        ...(o.nocenter === undefined ? {} : { nocenter: nums(o.nocenter) }), ...opt(o, "robust"), ...opt(o, "ties"),
        ...(o.times === undefined ? {} : { times: nums(o.times) }),
      });
      return sfRec(s, o.times !== undefined);
    },
    keepStrings: true,
  },
  "survreg.arr": {
    call: (i, o: Any) => {
      const opts: Any = { ...opt(o, "type"), ...opt(o, "dist"), ...opt(o, "intercept") };
      for (const k of ["scale", "df", "parms"]) if (o[k] !== undefined) opts[k] = nums(o[k])[0];
      if (o.init !== undefined) opts.init = nums(o.init);
      if (o.control !== undefined) opts.control = coxControl(o.control);
      if (i.time2 !== undefined) opts.time2 = nums(i.time2);
      if (i.offset !== undefined) opts.offset = nums(i.offset);
      if (i.strata !== undefined) opts.strata = labels(i.strata);
      return srvRec(survreg(nums(i.time), nums(i.event), rowsOf(i.x), opts));
    },
    keepStrings: true,
  },
  "survreg.form": {
    call: (i, o: Any) => srvRec(survreg("Surv(t, s) ~ x1 + f", frame(i.data), { ...opt(o, "contrasts"), ...opt(o, "dist") })),
    keepStrings: true,
  },
  "predict.survreg.arr": {
    call: (i, o: Any) => {
      const fit = survreg(nums(i.time), nums(i.event), rowsOf(i.x), {
        ...(i.strata === undefined ? {} : { strata: labels(i.strata) }), ...(i.offset === undefined ? {} : { offset: nums(i.offset) }),
      });
      const p: Any = survregPredict(fit, {
        type: o.type, ...(o.newX === undefined ? {} : { newX: rowsOf(o.newX) }), ...(o.newStrata === undefined ? {} : { newStrata: labels(o.newStrata) }),
        ...(o.newOffset === undefined ? {} : { newOffset: nums(o.newOffset) }),
      });
      return { fit: [Array.isArray(p) ? p : p.fit].flat(2), warnings: fit.warnings };
    },
    keepStrings: true,
  },
};

/**
 * R's summary(survfit(fit), times) gives the standard error of the survival, the curve's (of the cumulative hazard)
 * times the survival; rStats.js's `at.stdErr` is the curve's own (its TSDoc): R's std.err equals rStats.js's times
 * R's surv to 1e-6 (experiments/w147/w4/06-coxph-control.txt (b))
 */
function seOfSurvival(c: FuzzCase): boolean {
  if (c.opts.times === undefined) return false;
  let js: Fields;
  try {
    js = CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
  } catch {
    return false;
  }
  const r = c.r.value as Any;
  const se = nums(r["std.err"]);
  const surv = nums(r.surv);
  const jsSe = js["std.err"] as number[];
  return se.length === jsSe.length && se.every((v, k) => Math.abs(v - jsSe[k]! * surv[k]!) <= 1e-6 * Math.max(1, Math.abs(v)));
}

const KNOWN: KnownFuzz[] = [
  ...["survfit.cox.w4", "survfitCoxph.arr"].map((fn) => ({ fn, when: seOfSurvival, reason: "D1537: survfitCoxph's `at.stdErr` (survfit of a Cox fit with times) is the standard error of the cumulative hazard, as the curves' stdErr; R's summary(fit, times)$std.err is that of the survival (the same times the survival)" })),
  { fn: "predict.survreg.arr", when: (c) => c.opts.newOffset !== undefined, reason: "D0656: survregPredict adds newOffset to the new linear predictor; R's predict.survreg with newdata leaves the offset out (its values are X b)" },
];

describe("fuzz1351-gaps-surv: the options of the survival models left unreached", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
