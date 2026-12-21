// Missing values in the data frames of the models fitted from a formula, with naAction ("omit", "exclude", "fail"), and
// of the formula helpers against R (1.43.0 stage 3, briefs/na-143.ja.md section 3, experiments/fuzz1351-na-model.R, the
// arrays briefs/check-1.35.1/arrays/fuzz1351-na-model.json). R's value is the per-row output (fitted values, or the
// linear predictor of the survival models), padded with NA under na.exclude: rStats.js's per-row fields go through
// naResid (oracle/naaction-behaviour.md). A missing label is null, NaN or undefined in rStats.js (the case's naKind).
// Tolerances as test/naaction143.test.ts: 1e-6 for most, the iterative fits looser. R's warnings are not compared.
import { describe, expect, it } from "vitest";
import * as R from "../src/api-reference.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { CompareOptions } from "./helpers/degenerate.js";

const EXP = "fuzz1351-na-model";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type In = Record<string, unknown>;
const LABELS = ["f", "s", "o", "cat3"];
const LEVELS = { o: ["1", "2", "3"] };

/** The case's data frame: numbers (NaN for R's NA), labels with rStats.js's missing value of the case's kind */
function frame(i: In): Any {
  const miss = i.naKind === "NaN" ? NaN : i.naKind === "undefined" ? undefined : null;
  const out: Any = {};
  for (const [k, v] of Object.entries(i)) {
    if (k === "naKind") continue;
    out[k] = LABELS.includes(k) ? [v].flat().map((l) => (l === "NA" ? miss : l)) : nums(v);
  }
  return out;
}
const byCols = (m: readonly (readonly number[])[]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));
const act = (o: Any): Any => (o.naAction === undefined ? {} : { naAction: o.naAction });
const pad = (f: Any, v: ArrayLike<number> | readonly (readonly number[])[]): Any => A.naResid(f, v);
/** A fit's per-row output, padded as R's under na.exclude */
const fitted = (fit: (d: Any, o: Any) => Any, get: (f: Any) => Any, tol = 1e-6): FuzzCall => ({
  call: (i, o) => {
    const f = fit(frame(i), act(o));
    const v = get(f);
    return { fit: Array.isArray(v[0]) ? byCols(v) : Array.from(v as ArrayLike<number>) };
  },
  options: { tol, warnings: false },
});
const OPT: CompareOptions = { tol: 1e-6, warnings: false };

const CALLS: Record<string, FuzzCall> = {
  lm: fitted((d, o) => A.lm("y ~ x + f", d, { weights: "w", ...o }), (f) => pad(f, f.fittedValues)),
  glm: fitted((d, o) => A.glm("k ~ x + f", d, { family: "poisson", offset: "lo", epsilon: 1e-12, maxit: 100, ...o }), (f) => pad(f, f.fittedValues)),
  aov: fitted((d, o) => A.aov("y ~ f + x", d, o), (f) => pad(f, f.fittedValues)),
  "glm.nb": fitted((d, o) => A.glmNb("k ~ x + f", d, { offset: "lo", ...o }), (f) => pad(f, f.fittedValues), 1e-4),
  rlm: fitted((d, o) => A.rlm("y ~ x + f", d, o), (f) => pad(f, f.fittedValues), 1e-4),
  nls: fitted((d, o) => A.nls("y ~ b0 + b1 * x", d, { start: { b0: 0, b1: 1 }, ...o }), (f) => pad(f, f.fitted)),
  loess: fitted((d, o) => A.loess("y ~ x", d, { span: 0.9, ...o }), (f) => pad(f, f.fitted)),
  rq: fitted((d, o) => A.rq("y ~ x + f", d, { weights: "w", ...o }), (f) => pad(f, f.fittedValues)),
  betareg: fitted((d, o) => A.betareg("p ~ x + f", d, o), (f) => pad(f, f.fitted), 1e-5),
  tobit: fitted((d, o) => A.tobit("y ~ x + f", d, o), (f) => pad(f, f.linearPredictors)),
  survreg: fitted((d, o) => A.survreg("Surv(t, st) ~ x + f", d, { weights: "w", ...o }), (f) => pad(f, f.linearPredictors)),
  coxph: fitted((d, o) => A.coxph("Surv(t, st) ~ x + f", d, { weights: "w", ...o }), (f) => pad(f, f.linearPredictors)),
  polr: fitted((d, o) => A.polr("o ~ x", d, { levels: LEVELS, ...o }), (f) => pad(f, f.fittedValues), 1e-3),
  clm: fitted((d, o) => A.clm("o ~ x", d, { levels: LEVELS, ...o }), (f) => pad(f, f.fittedValues), 1e-3),
  multinom: fitted((d, o) => A.multinom("cat3 ~ x", d, o), (f) => pad(f, f.fittedValues), 1e-2),
  lda: {
    call: (i, o) => {
      const l = A.lda("cat3 ~ x + x2", frame(i), act(o));
      return { means: byCols(l.means.values), counts: l.counts };
    },
    options: OPT,
  },
  naiveBayes: {
    call: (i, o) => {
      const b = A.naiveBayes("cat3 ~ x + f", frame(i), act(o));
      return { apriori: b.apriori, x: [...b.tables.x.mean, ...b.tables.x.sd] };
    },
    options: OPT,
  },
  lmer: fitted((d, o) => A.lmer("y ~ x + (1 | s)", d, o), (f) => pad(f, f.fitted), 1e-2),
  glmer: fitted((d, o) => A.glmer("k ~ x + (1 | s)", d, { family: "poisson", ...o }), (f) => pad(f, f.fitted), 1e-2),
  clmm: fitted((d, o) => A.clmm("o ~ x + (1 | s)", d, { levels: LEVELS, ...o }), (f) => pad(f, f.fittedValues), 1e-2),
  geeglm: fitted((d, o) => A.geeglm("k ~ x + f", d, { family: "poisson", id: "s", ...o }), (f) => pad(f, f.fittedValues)),
  // (R's integrated log-likelihood and variance, not compared: the known differences read them)
  coxme: { ...fitted((d, o) => A.coxme("Surv(t, st) ~ x + (1 | s)", d, o), (f) => A.coxmePredict(f), 1e-2), options: { tol: 1e-2, warnings: false, skip: ["ll", "var"] } },
  // (R's rlm stops at its acc 1e-4: D1293)

  survfit: {
    call: (i, o) => {
      const s = A.survfit("Surv(t, st) ~ f", frame(i), act(o));
      return { n: s.n, surv: s.surv };
    },
    options: OPT,
  },
  manova: {
    call: (i, o) => {
      const m = A.manova("cbind(y, x2) ~ f", frame(i), act(o));
      return { ssp: byCols(m.residualSSP), df: m.residualDf };
    },
    options: OPT,
  },
  xtabs: { call: (i) => ({ v: A.xtabs("~ f + cat3", frame(i)).counts }), options: OPT },
  aggregate: { call: (i) => ({ v: A.aggregate("y ~ f", frame(i), (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length).y }), options: OPT },
  "complete.cases": {
    call: (i) => {
      const d = frame(i);
      return { v: A.completeCases({ y: d.y, x: d.x, f: d.f }) };
    },
    options: OPT,
  },
  "model.matrix": {
    call: (i) => {
      const m = A.modelMatrix("~ x + f", frame(i));
      return { m: m.x.flat(), nrow: m.x.length };
    },
    options: OPT,
  },
};

// The columns of each function's model (the rows complete in them are those R's na.omit keeps)
const USED: Record<string, string[]> = {
  lm: ["y", "x", "f", "w"], glm: ["k", "x", "f", "lo"], aov: ["y", "f", "x"], "glm.nb": ["k", "x", "f", "lo"], rlm: ["y", "x", "f"],
  nls: ["y", "x"], loess: ["y", "x"], rq: ["y", "x", "f", "w"], betareg: ["p", "x", "f"], tobit: ["y", "x", "f"],
  survreg: ["t", "st", "x", "f", "w"], coxph: ["t", "st", "x", "f", "w"], polr: ["o", "x"], clm: ["o", "x"], multinom: ["cat3", "x"],
  lmer: ["y", "x", "s"], glmer: ["k", "x", "s"], clmm: ["o", "x", "s"], geeglm: ["k", "x", "f", "s"], coxme: ["t", "st", "x", "s"],
};
const isNa = (v: unknown): boolean => v === "NA" || v === "NaN";
/** The case's input restricted to the rows complete in the function's columns */
function completeInput(c: FuzzCase): In {
  const cols = USED[c.fn]!;
  const n = [c.input.x].flat().length;
  const keep = Array.from({ length: n }, (_, r) => cols.every((k) => !isNa([c.input[k]].flat()[r])));
  return Object.fromEntries(Object.entries(c.input).map(([k, v]) => [k, Array.isArray(v) ? v.filter((_, r) => keep[r]) : v]));
}
/** The criterion of the known differences of the fits: rStats.js's fit with missing values (omit) is its fit of the complete rows */
const sameAsComplete = (c: FuzzCase): boolean => {
  try {
    const a = CALLS[c.fn]!.call(c.input, {}).fit as number[];
    const b = CALLS[c.fn]!.call(completeInput(c), {}).fit as number[];
    const kept = a.filter((v) => !Number.isNaN(v));
    return kept.length === b.length && kept.every((v, k) => Math.abs(v - b[k]!) <= 1e-9 * Math.max(1, Math.abs(v)));
  } catch {
    return false;
  }
};
const place = (c: FuzzCase): string => c.factors?.naPlace ?? "";
const rWarned = (c: FuzzCase, re: RegExp): boolean => (c.r.warnings ?? []).some((w) => re.test(w));
const throwsNot = (c: FuzzCase): boolean => {
  try {
    CALLS[c.fn]!.call(c.input, c.opts);
    return true;
  } catch {
    return false;
  }
};
const KNOWN: KnownFuzz[] = [
  { fn: "betareg", when: (c) => c.opts["na.action"] === "exclude" && c.r.error === undefined, reason: "D1434: R's betareg ignores na.exclude (its outputs have the rows used); rStats.js pads them as the other fits" },
  { fn: "geeglm", when: (c) => /nrow\(zsca\)/.test(c.r.error ?? "") && throwsNot(c), reason: "D1435 (r-fails): geepack stops on a missing covariate, factor or cluster (\"nrow(zsca) and length(y) not match\"); rStats.js leaves the rows out" },
  { fn: "geeglm", when: (c) => c.r.error === undefined && c.opts["na.action"] !== "exclude", reason: "D1436: geeglm's per-row fields are per input row (NaN at the rows left out) whatever naAction; geepack's fitted under na.omit has the rows used" },
  { fn: "rq", when: (c) => rWarned(c, /nonunique/) && sameAsComplete(c), reason: "D1295: R warns \"Solution may be nonunique\"; rStats.js returns another point of the same minimum (its fit is that of the complete rows)" },
  { fn: "survreg", when: (c) => place(c) === "keep" && rWarned(c, /Ran out of iterations/) && sameAsComplete(c), reason: "D0987: on the 6 rows left R runs out of iterations (an unbounded likelihood); the estimates differ where each stops" },
  { fn: "glm.nb", when: (c) => place(c) === "keep" && /missing value where/.test(c.r.error ?? ""), reason: "D1410 (r-fails): no overdispersion on the 6 rows left: R's theta.ml stops; rStats.js returns theta Infinity" },
  {
    fn: "coxme",
    when: (c) => {
      const f = A.coxme("Surv(t, st) ~ x + (1 | s)", frame(c.input), act(c.opts));
      return sameAsComplete(c) && f.loglik[1] >= nums((c.r.value as Any).ll)[0]! - 1e-6;
    },
    reason: "D0865: R's search stops at a small variance (0.01) below the maximum: rStats.js's integrated log-likelihood is higher, and its fit is that of the complete rows",
  },
  { fn: "rlm", when: (c) => place(c) === "keep" && sameAsComplete(c), reason: "D1293: rlm on the 6 rows left: R stops at its acc 1e-4, rStats.js at its own rule (a fit nearly through the points); its fit is that of the complete rows" },
  { fn: "multinom", when: (c) => place(c) === "keep", reason: "D1437: two response levels left: R's fitted values are one column (the second level's probability); rStats.js keeps a column per level" },
  { fn: "aggregate", when: (c) => place(c) === "none" && /no rows to aggregate/.test(c.r.error ?? ""), reason: "D1432: no complete row: R stops (\"no rows to aggregate\"); rStats.js returns an empty data frame" },
];

describe("missing values in the data frames of the models against R (fuzz1351-na-model)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});

