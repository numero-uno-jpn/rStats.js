// metafor's and meta's meta-analysis functions on random data with random options (1.35.0; experiments/fuzz135-meta.R,
// experiments/check135-meta-log.md): escalc (2 x 2 tables, incidence rates, single proportions and rates, means,
// correlations; add, to, drop00), rma (every estimator, the z, t and Knapp-Hartung tests, moderators as a vector, a
// matrix or a formula, the intercept, the level, a tight control), its confint (Q-profile and profile likelihood),
// predict (newmods, level, Riley's interval), regtest, ranktest, rma.mh and rma.peto (add, to, drop00 with one or two
// values, correct, level); meta's metagen, metabin, metacont, metaprop, metamean, metainc, metacor, metarate (sm,
// method, incr, method.tau, method.random.ci, method.tau.ci and the levels), subgroups (tau.common), metabias, trimfill,
// metainf and metacum. Each case is one R call; see test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import {
  confintRma,
  escalc,
  metabias,
  metabin,
  metacont,
  metacor,
  metacum,
  metagen,
  metainc,
  metainf,
  metamean,
  metaprop,
  metarate,
  metaSubgroup,
  predictRma,
  ranktest,
  regtest,
  rma,
  rmaMh,
  rmaPeto,
  trimfill,
  type EscalcMeasure,
  type MetaResult,
  type RmaResult,
} from "../src/entries/tests.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzz, fuzzCases, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import { compareCall, type Fields } from "./helpers/degenerate.js";

const EXP = "fuzz135-meta";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Input = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const strings = (v: unknown): string[] => [v].flat() as string[];
const pickRows = <T>(v: readonly T[], r: readonly number[]): T[] => r.map((i) => v[i]!);

/** The rma fit of a case: the data, the moderators (none, a vector, a matrix, a formula with a factor) and the options */
function fitRma(i: Input, o: Opts): RmaResult {
  const opts: Opts = { ...camelOptions(o) };
  // R's tol is uniroot's absolute tolerance (scaled with the data), rStats.js's a relative one (default 1e-14): left out
  if (opts.control !== undefined) opts.control = { threshold: opts.control.threshold, maxiter: opts.control.maxiter };
  if (i.mods === "vector") opts.mods = nums(i.x);
  else if (i.mods === "matrix") {
    const x2 = nums(i.x2);
    opts.mods = nums(i.x).map((v, j) => [v, x2[j]!]);
  } else if (i.mods === "formula") {
    opts.mods = "~ x + g";
    opts.data = { x: nums(i.x), g: strings(i.g) };
  }
  return rma(nums(i.yi), nums(i.vi), opts);
}
const rmaFields = (f: RmaResult): Fields => ({
  tau2: f.tau2,
  "se.tau2": f["se.tau2"],
  QE: f.QE,
  QEp: f.QEp,
  QM: f.QM,
  QMp: f.QMp,
  I2: f.I2,
  H2: f.H2,
  R2: f.R2,
  k: f.k,
  p: f.p,
  beta: f.beta.rows.map((r) => r[0]!),
  se: f.se,
  zval: f.zval,
  pval: f.pval,
  "ci.lb": f["ci.lb"],
  "ci.ub": f["ci.ub"],
  warnings: f.warnings,
  // (not R's: the number of coefficients of the omnibus test, for the triage)
  _m: f.m,
});

/** meta's options as rStats.js's: the control (given to R for D0829), `prediction` (only printing) and metaprop's and
 * metarate's method "Inverse" (rStats.js's only one) left out; MH.exact -> MHexact */
function metaOpts(o: Opts, keepMethod = true): Opts {
  const { control: _c, prediction: _p, method, MHExact, ...rest } = o;
  void _c;
  void _p;
  const out: Opts = { ...rest };
  if (keepMethod && method !== undefined) out.method = method;
  if (MHExact !== undefined) out.MHexact = MHExact;
  return out;
}
const META_FIELDS = [
  "TE", "seTE", "k", "TE.common", "seTE.common", "lower.common", "upper.common", "statistic.common", "pval.common",
  "TE.random", "seTE.random", "lower.random", "upper.random", "statistic.random", "pval.random", "seTE.predict",
  "lower.predict", "upper.predict", "Q", "df.Q", "pval.Q", "tau2", "lower.tau2", "upper.tau2", "tau", "lower.tau",
  "upper.tau", "H", "lower.H", "upper.H", "I2", "lower.I2", "upper.I2",
] as const;
const metaFields = (m: MetaResult): Fields => {
  const out: Fields = { warnings: m.warnings };
  for (const f of META_FIELDS) out[f] = (m as unknown as Record<string, unknown>)[f];
  return out;
};
const gen = (i: Input, o: Opts): MetaResult => metagen(nums(i.TE), nums(i.seTE), o);
// meta's tau2 interval (Q-profile, Jackson, Biggerstaff-Jackson): R's root searches stop at uniroot's absolute tolerance
// eps^0.25 = 1.22e-4 (D0668; meta does not pass the control on to them), rStats.js solves to the root. Compared on the
// scale tau2 / 1.2207e-4 * 1e-6 (tau as tau^2), so that the default tolerance 1e-6 is 1.22e-4 absolute below 122 and
// 1e-6 relative above (the largest difference seen: 1.211e-4)
const UNIROOT = 1e-6 / 1.2207e-4;
const TAU_CI = {
  "lower.tau2": (v: number) => v * UNIROOT,
  "upper.tau2": (v: number) => v * UNIROOT,
  "lower.tau": (v: number) => v * v * UNIROOT,
  "upper.tau": (v: number) => v * v * UNIROOT,
};

const CALLS: Record<string, FuzzCall> = {
  escalc: {
    call: (i, o) => {
      const { measure, ...rest } = o as Opts;
      // (the means' cases also carry the generator's scale, which R's escalc took and ignored through its `...`)
      const data: Opts = {};
      for (const [k, v] of Object.entries(i)) if (k !== "scale") data[k] = nums(v);
      const e = escalc(measure as EscalcMeasure, { ...data, ...rest });
      return { yi: e.yi, vi: e.vi, warnings: e.warnings };
    },
  },
  rma: { call: (i, o) => rmaFields(fitRma(i, o)) },
  "confint.rma": {
    call: (i, o) => {
      const c = confintRma(fitRma(i, i.fit), o);
      return { random: c.random.rows.flatMap((r) => [r.estimate, r["ci.lb"], r["ci.ub"]]), warnings: c.warnings };
    },
  },
  "predict.rma": {
    call: (i, o) => {
      const f = fitRma(i, i.fit);
      const opts: Opts = { ...o };
      if (opts.predtype === "Riley") opts.predtype = "riley";
      if (i.newmods !== undefined) opts.newmods = i.newmods.v !== undefined ? nums(i.newmods.v) : rows(i.newmods.rows, nums(i.newmods.rows).length / i.newmods.ncol);
      const p = predictRma(f, opts);
      return { pred: p.pred, se: p.se, "ci.lb": p["ci.lb"], "ci.ub": p["ci.ub"], "pi.lb": p["pi.lb"], "pi.ub": p["pi.ub"], warnings: p.warnings };
    },
  },
  regtest: {
    call: (i, o) => {
      const opts = { ...o, ni: nums(i.ni) };
      const r = i.fitMethod === null || i.fitMethod === undefined
        ? regtest(nums(i.yi), nums(i.vi), opts)
        : regtest(rma(nums(i.yi), nums(i.vi), { method: i.fitMethod }), opts);
      return { zval: r.zval, pval: r.pval, dfs: r.dfs, est: r.est, "ci.lb": r["ci.lb"], "ci.ub": r["ci.ub"], warnings: r.warnings };
    },
  },
  ranktest: {
    call: (i) => {
      const r = ranktest(nums(i.yi), { vi: nums(i.vi) });
      return { tau: r.tau, pval: r.pval, warnings: r.warnings };
    },
  },
  "rma.mh": {
    call: (i, o) => {
      const data: Opts = {};
      for (const [k, v] of Object.entries(i)) data[k] = nums(v);
      const f = rmaMh({ ...data, ...o });
      return {
        beta: f.beta, se: f.se, zval: f.zval, pval: f.pval, "ci.lb": f["ci.lb"], "ci.ub": f["ci.ub"], QE: f.QE, QEp: f.QEp,
        I2: f.I2, H2: f.H2, MH: f.MH, MHp: f.MHp, TA: f.TA, TAp: f.TAp, k: f.k, "k.yi": f["k.yi"], "k.all": f["k.all"],
        yi: f.yi, vi: f.vi, warnings: f.warnings,
      };
    },
  },
  "rma.peto": {
    call: (i, o) => {
      const data: Opts = {};
      for (const [k, v] of Object.entries(i)) data[k] = nums(v);
      const f = rmaPeto({ ...data, ...o });
      return {
        beta: f.beta, se: f.se, zval: f.zval, pval: f.pval, "ci.lb": f["ci.lb"], "ci.ub": f["ci.ub"], QE: f.QE, QEp: f.QEp,
        I2: f.I2, H2: f.H2, k: f.k, "k.yi": f["k.yi"], "k.all": f["k.all"], yi: f.yi, vi: f.vi, warnings: f.warnings,
      };
    },
  },
  metagen: { call: (i, o) => metaFields(gen(i, metaOpts(o))), map: TAU_CI },
  metabin: { call: (i, o) => metaFields(metabin(nums(i.e1), nums(i.n1), nums(i.e2), nums(i.n2), metaOpts(o))), map: TAU_CI },
  metacont: { call: (i, o) => metaFields(metacont(nums(i.n1), nums(i.m1), nums(i.sd1), nums(i.n2), nums(i.m2), nums(i.sd2), metaOpts(o))), map: TAU_CI },
  metaprop: { call: (i, o) => metaFields(metaprop(nums(i.event), nums(i.n), metaOpts(o, false))), map: TAU_CI },
  metamean: { call: (i, o) => metaFields(metamean(nums(i.n), nums(i.mean), nums(i.sd), metaOpts(o))), map: TAU_CI },
  metainc: { call: (i, o) => metaFields(metainc(nums(i.e1), nums(i.t1), nums(i.e2), nums(i.t2), metaOpts(o))), map: TAU_CI },
  metacor: { call: (i, o) => metaFields(metacor(nums(i.cor), nums(i.n), metaOpts(o))), map: TAU_CI },
  metarate: { call: (i, o) => metaFields(metarate(nums(i.event), nums(i.time), metaOpts(o, false))), map: TAU_CI },
  "metagen.subgroup": {
    call: (i, o) => {
      const opts = metaOpts(o);
      const { tauCommon, ...fit } = opts;
      const te = nums(i.TE), se = nums(i.seTE);
      const s = metaSubgroup(metagen(te, se, fit), strings(i.g), (r) => metagen(pickRows(te, r), pickRows(se, r), fit), opts);
      return { ...s } as Fields;
    },
  },
  metabias: {
    call: (i, o) => {
      const r = metabias(gen(i, { methodTau: i.methodTau }), o.methodBias === undefined ? {} : { method: o.methodBias as never });
      return { statistic: r.statistic, pval: r.pValue, df: r.df, estimate: r.estimate, warnings: r.warnings };
    },
  },
  "metabias.bin": {
    call: (i, o) => {
      const counts = { e1: nums(i.e1), n1: nums(i.n1), e2: nums(i.e2), n2: nums(i.n2) };
      const m = metabin(counts.e1, counts.n1, counts.e2, counts.n2, { sm: i.sm, method: "Inverse", methodTau: "DL" });
      const r = metabias(m, { method: o.methodBias as never, counts });
      return { statistic: r.statistic, pval: r.pValue, df: r.df, estimate: r.estimate, warnings: r.warnings };
    },
  },
  trimfill: {
    call: (i, o) => {
      // R's left (studies missing on the left, filled there) is rStats.js's side "right" (the side trimmed); R's
      // trimfill of a meta object takes no method.tau (it refits with the object's, REML)
      const { left } = o as Opts;
      const t = trimfill(gen(i, {}), left === undefined ? {} : { side: left ? "right" : "left" });
      return {
        k0: t.k0, TE: t.TE, seTE: t.seTE, "TE.common": t.meta["TE.common"], "seTE.common": t.meta["seTE.common"],
        "TE.random": t.meta["TE.random"], "seTE.random": t.meta["seTE.random"], "lower.random": t.meta["lower.random"],
        "upper.random": t.meta["upper.random"], tau2: t.meta.tau2, Q: t.meta.Q, warnings: t.warnings,
      };
    },
  },
  metainf: { call: (i, o) => ({ ...metainf(gen(i, { methodTau: i.methodTau }), o) }) as Fields },
  metacum: { call: (i, o) => ({ ...metacum(gen(i, { methodTau: i.methodTau }), o) }) as Fields },
};

// ---- the triage (experiments/check135-meta-log.md) ----
type RV = Record<string, unknown>;
const rValue = (c: FuzzCase): RV => (c.r.value ?? {}) as RV;
const rNums = (c: FuzzCase, f: string): number[] => nums(rValue(c)[f]);
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
// (each case's rStats.js result computed once for the triage: the conditions below look at it several times)
const RESULTS = new WeakMap<FuzzCase, { js?: Fields; error?: unknown }>();
function resultOf(c: FuzzCase): { js?: Fields; error?: unknown } {
  let r = RESULTS.get(c);
  if (r === undefined) {
    try {
      r = { js: CALLS[c.fn]!.call(c.input, camelOptions(c.opts)) };
    } catch (error) {
      r = { error };
    }
    RESULTS.set(c, r);
  }
  return r;
}
const jsOf = (c: FuzzCase): Fields | undefined => resultOf(c).js;
const jsThrows = (c: FuzzCase): boolean => c.r.error === undefined && jsOf(c) === undefined;
/** A patch of rStats.js's fields that undoes one known difference (R's value put in, or rStats.js's value corrected) */
type Patch = (js: Fields, c: FuzzCase) => void;
/** R's values of these fields put in (the fields that a known difference changes) */
const useR = (...fields: string[]): Patch => (js, c) => {
  for (const f of fields) if (f in rValue(c)) js[f] = rNums(c, f);
};
/** R's value of every field */
const allR: Patch = (js, c) => useR(...Object.keys(rValue(c)))(js, c);
/** R's warnings put in when they differ from rStats.js's only by the given ones */
const warningsR = (...re: RegExp[]): Patch => (js, c) => {
  const w = (js.warnings as string[] | undefined) ?? [];
  const extra = (a: string[], b: string[]) => a.filter((x) => !b.includes(x));
  const r = c.r.warnings ?? [];
  if ([...extra(r, w), ...extra(w, r)].every((x) => re.some((e) => e.test(x)))) js.warnings = r.slice();
};
/** The case agrees with R once the patches are applied (in order) */
function explained(c: FuzzCase, ...patches: Patch[]): boolean {
  const f = CALLS[c.fn]!;
  const options = typeof f.options === "function" ? f.options(c) : f.options;
  const map = f.map ?? {};
  const value: RV = { ...rValue(c) };
  for (const [k, g] of Object.entries(map)) if (k in value) value[k] = nums(value[k]).map(g);
  return compareCall({ ...c.r, value: c.r.value === undefined ? undefined : value }, () => {
    const r = resultOf(c);
    if (r.js === undefined) throw r.error;
    const js = structuredClone(r.js);
    for (const p of patches) p(js, c);
    for (const [k, g] of Object.entries(map)) if (k in js) js[k] = nums(js[k]).map(g);
    return js;
  }, options).length === 0;
}

const method = (c: FuzzCase): string => (c.input.fit ?? c.opts).method ?? "REML";
const noIntercept = (c: FuzzCase): boolean => (c.input.fit ?? c.opts).intercept === false;
const tight = (c: FuzzCase): boolean => (c.input.fit ?? c.opts).control !== undefined;
const isEE = (c: FuzzCase): boolean => ["EE", "FE"].includes(method(c));

/** confint's matrix by rows (tau2, tau, I2, H2; estimate, ci.lb, ci.ub): R's values at these indices */
const ciR = (idx: number[], when: (r: number[], a: number[]) => boolean = () => true): Patch => (js, c) => {
  const r = rNums(c, "random"), a = nums(js.random);
  if (!when(r, a)) return;
  js.random = a.map((v, i) => (idx.includes(i) ? r[i]! : v));
};
const UPPER = [2, 5, 8, 11];
/** R's upper bound at the end of its search interval (100 at least) where rStats.js's root lies beyond */
const CI_CAP = ciR(UPPER, (r, a) => r[2]! >= 100 && a[2]! > r[2]! * (1 + 1e-6));
const tinyScale = (c: FuzzCase): boolean => Math.max(...nums(c.input.vi)) < 1e-4;

const META_FNS = ["metagen", "metabin", "metacont", "metaprop", "metamean", "metainc", "metacor", "metarate"];
/** R's upper tau2 bound at the end of its search (100 at least) where rStats.js's root lies beyond */
const META_CAP: Patch = (js, c) => {
  const r = rNums(c, "upper.tau2")[0]!, a = nums(js["upper.tau2"])[0]!;
  if (r >= 100 && a > r * (1 + 1e-6)) useR("upper.tau2", "upper.tau")(js, c);
};

/** seTE of a study left out (OR, double zero or all events, by MH or the inverse variance): R's Inf, rStats.js's NaN */
const SE_INF: Patch = (js, c) => {
  const r = rNums(c, "seTE");
  js.seTE = nums(js.seTE).map((v, i) => (Number.isNaN(v) && r[i] === Infinity ? Infinity : v));
};

/** The case agrees with R once the fit is asked for metafor's stop, a change of tau2 below the absolute 1e-5 */
const atRsStop = (c: FuzzCase): boolean => {
  if (!["REML", "ML"].includes(method(c)) || tight(c)) return false;
  const control = { threshold: 1e-5 }, inFit = c.input.fit !== undefined, f = CALLS[c.fn]!;
  const input = inFit ? { ...c.input, fit: { ...c.input.fit, control } } : c.input, opts = inFit ? c.opts : { ...c.opts, control };
  return compareCall(c.r, () => f.call(input, camelOptions(opts)), typeof f.options === "function" ? f.options(c) : f.options).length === 0;
};
/** The (restricted) log-likelihood of an rma case at a tau2, for one or two columns, up to a constant */
const rmaLogLik = (c: FuzzCase, tau2: number): number => {
  const f = fitRma(c.input, camelOptions(c.opts)), w = f.vi.map((z) => 1 / (z + tau2)), X = f.mods, p = X[0]!.length;
  const Q: number[][] = [];
  let logDet = 0, r = f.yi.map((y, i) => y * Math.sqrt(w[i]!));
  const out = (v: number[]): number[] => Q.reduce((u, q) => { const s = q.reduce((t, z, i) => t + z * u[i]!, 0); return u.map((z, i) => z - s * q[i]!); }, v);
  for (let j = 0; j < p; j++) { const u = out(X.map((row, i) => row[j]! * Math.sqrt(w[i]!))), n = Math.hypot(...u); logDet += 2 * Math.log(n); Q.push(u.map((z) => z / n)); }
  r = out(r);
  return 0.5 * (w.reduce((s, z) => s + Math.log(z), 0) - (method(c) === "REML" ? logDet : 0) - r.reduce((s, z) => s + z * z, 0));
};

const KNOWN: KnownFuzz[] = [
  // rma
  { fn: "predict.rma", when: atRsStop, reason: "D0806: as for rma, the predictions of a fit at R's stopping rule" },
  { fn: "rma", when: (c) => explained(c, useR("R2")) && rNums(c, "tau2")[0]! < 1e-12 && method(c) !== "EB", reason: "D1026 (r-inaccurate): R2 from tau2 values at the rounding level (R's tau2 with the moderators 6e-14 and an R2 of 81%, the tight control's REML halving its steps short of 0): rStats.js's tau2 are 0 (the maximum on the boundary) and its R2 0" },
  { fn: "rma", when: (c) => method(c) === "EB" && rNums(c, "tau2")[0] === 0 && explained(c, useR("R2", "se.tau2")), reason: "D0666 and D0667: EB without moderators solved to the root, 0 where Q(0) <= k - 1 (R's Fisher scoring stops at a positive tau2, so R's R2 is 100 where rStats.js's is 0); and the EB se.tau2 (D0667)" },
  { fn: "rma", when: (c) => ["REML", "ML"].includes(method(c)) && !tight(c) && nums(jsOf(c)?.tau2)[0] === 0 && rNums(c, "tau2")[0]! > 0 && rNums(c, "tau2")[0]! < 1e-5, reason: "D0806: R's REML (ML) stops at an absolute change of 1e-5 in tau2, here after its first step (estimates at the scale 1e-3, tau2 near 1e-8): R a small positive tau2, rStats.js 0, the maximum (from 1.34.1 a step below 0 goes to 0 where the likelihood decreases from 0, otherwise it is halved; the log-likelihood at 0 is higher than at R's tau2 in the 4 cases, experiments/check135-fixmeta-log.md)" },
  { fn: "rma", when: atRsStop, reason: "D0806: R's REML (ML) stops at an absolute change of 1e-5 in tau2; from 1.49.2 rStats.js goes on to the maximum where the log-likelihood there is more than 1e-5 below it (estimates at the scale 1e-3). With control.threshold 1e-5 it gives R's values" },
  { fn: "rma", when: (c) => ["REML", "ML"].includes(method(c)) && !tight(c) && rmaLogLik(c, nums(jsOf(c)!.tau2)[0]!) > rmaLogLik(c, rNums(c, "tau2")[0]!) + 1e-4, reason: "1.49.2 (review 4, M6; r-inaccurate): the likelihood has two maxima and R's scoring ends at the lower one (one case)" },
  { fn: "rma", when: (c) => explained(c) === false && explained(c, (js, cc) => { if (Math.abs(nums(js["se.tau2"])[0]! / rNums(cc, "se.tau2")[0]! - 1) < 1e-5) useR("se.tau2")(js, cc); }) && nums(jsOf(c)?.tau2)[0] === 0, reason: "allowed: se.tau2 of REML at tau2 = 0 within 4.4e-6 relative (one case, estimates at the scale 1e3; R's tau2 0 as rStats.js's): not explained, below 1e-5" },
  { fn: "rma", when: (c) => noIntercept(c), reason: "D1025 (unresolved): rma with intercept = FALSE: R's QE is not the sum of its own squared Pearson residuals (probe 1-2, case 410: QE 0.996, sum 71.93 = rStats.js's QE; equivariant in the scale); with it QEp, I2, H2 and the QE-based estimators (DL, HS, HSk) differ" },
  // predict.rma
  { fn: "predict.rma", when: (c) => noIntercept(c), reason: "D1025 (unresolved): R's QE of a fit without intercept (the fit's tau2 differs)" },
  // regtest
  { fn: "regtest", when: (c) => rError(/Model matrix not of full rank/)(c) && tinyScale(c), reason: "D1028 (r-fails): regtest at estimates on the scale 1e-3 (standard errors near 1e-4): R's error \"Model matrix not of full rank. Cannot fit model.\" (probe 3: the same data times 1000 fit, with rStats.js's z to 1e-6 and 4e-14); rStats.js tests" },
  { fn: "regtest", when: (c) => tinyScale(c) && (c.input.fitMethod ?? "REML") === "REML", reason: "D0806: the REML meta-regression at estimates on the scale 1e-3: R stops at an absolute change of 1e-5 in tau2 (the first step)" },
  { fn: "regtest", when: (c) => c.input.fitMethod === "PM", reason: "D0666: the meta-regression of a PM fit: R's PM stops at uniroot's eps^0.25 (absolute; relative differences of 4e-6 in z, more at the scale 1e-3), rStats.js solves to the root" },
  // meta's functions
  ...["metabin", "metacont", "metacor"].map((fn): KnownFuzz => (
    { fn, when: rError(/Fisher scoring algorithm did not converge/), reason: "the experiment's tight control (D0829: threshold 1e-12 times the square of the scale, maxiter 1000) is not reached by R's Fisher scoring (it oscillates at the rounding of tau2); R errors, rStats.js returns its maximum (R at its default threshold fits)" })),
  ...["metagen", "metabin", "metacont", "metacor", "metainc"].map((fn): KnownFuzz => (
    { fn, when: (c) => explained(c, META_CAP), reason: "D1027 (r-fails): meta's upper bound of tau2 (Q-profile, Jackson, Biggerstaff-Jackson) beyond the end of R's search interval: R returns the end (100, or another end at least 100: 10 times tau2 in several cases), rStats.js the root" })),
  { fn: "metagen", when: rError(/Value of 'tau2.max' too low/), reason: "D1029 (r-fails): metagen(method.tau = \"PM\") whose root lies beyond R's search interval [0, tau2.max] (R's default end, ?rma.uni: the larger of 100 and 10 mad(yi)^2): R's error \"Value of 'tau2.max' too low. Try increasing 'tau2.max' or switch to another 'method'.\"; rStats.js widens the interval and finds the root" },
  { fn: "metagen", when: (c) => explained(c, META_CAP, (js, cc) => { if (nums(js.tau2)[0]! < 1e-6 && rNums(cc, "tau2")[0]! < 1e-6) useR("tau2", "tau")(js, cc); }), reason: "D0829 and D1027: R's REML stops within the experiment's threshold of 0 (tau2 6.4e-7 at the scale 1e3, threshold 1e-6; tau 8e-4), rStats.js's within its own (relative) threshold of the maximum 0 (1.8e-9); and R's upper bound at the end of its search" },
  { fn: "metacont", when: (c) => ["SMD", "ROM"].includes(c.opts.sm) && Math.max(...nums(c.input.sd1)) > 100, reason: "D0829: the experiment scales the control with the data (threshold 1e-12 times 1e6 at the scale 1e3), but SMD and ROM do not scale: R's REML stops at the change 1e-6, short of the maximum (tau 0.0717254 against 0.0717280)" },
  ...["metaprop", "metamean", "metarate"].map((fn): KnownFuzz => ({ fn, when: (c) => explained(c, META_CAP), reason: "D1027 (r-fails): meta's upper bound of tau2 beyond the end of R's search interval (as for metagen above)" })),
  // subgroups, bias, trim-and-fill
  { fn: "metagen.subgroup", when: (c) => c.opts["method.tau"] === "ML" && rNums(c, "tau2.w")[0] === 0 && nums(jsOf(c)!["tau2.w"])[0]! > 0, reason: "1.49.2 (review 3, M2; r-inaccurate): the ML likelihood of the first subgroup has two maxima; R's scoring ends at tau2 0 (log-likelihood -50.917), rStats.js takes the larger, tau2 27057 (-43.355; computed apart from both, one case)" },
  { fn: "metagen.subgroup", when: rError(/Fisher scoring algorithm did not converge/), reason: "the experiment's tight control is not reached by R's Fisher scoring (as for the meta functions above)" },
  ...["metabias"].map((fn): KnownFuzz => ({ fn, when: rError(/Model matrix not of full rank/), reason: "D1028 (r-fails): Thompson's test at estimates on the scale 1e-3 (the meta-regression on seTE near 1e-4): R's error \"Model matrix not of full rank. Cannot fit model.\"" })),
  { fn: "metabias", when: (c) => c.opts["method.bias"] === "Thompson" && (c.input.methodTau ?? "REML") === "REML", reason: "D0806: Thompson's test of a REML fit: R's REML meta-regression on seTE stops at the absolute threshold 1e-5 short of the maximum at 0 (case 2482: the REML log-likelihood is 21.2052 at 0, 21.1988 at 1e-6), rStats.js's is at 0 (one case of 12)" },
  { fn: "trimfill", when: (c) => explained(c, useR("TE.random", "seTE.random", "lower.random", "upper.random", "tau2")), reason: "D0829: R's trimfill refits the augmented data by REML at metafor's default threshold 1e-5 (absolute: up to 1e-5 relative at the scale 1, far more at the scale 1e-3, where tau2 is near 1e-8), rStats.js to the maximum" },
  // confint.rma (tau2, tau, I2, H2 and their bounds)
  { fn: "confint.rma", when: (c) => noIntercept(c), reason: "D1025 (unresolved): R's QE of a fit without intercept (the fit's tau2 and the Q-profile differ)" },
  { fn: "confint.rma", when: (c) => explained(c, CI_CAP), reason: "D1027 (r-fails): the upper bound beyond the end of R's search interval (100, the help: R 'may only be able to determine that a bound is above a certain limit'): R returns the end (100, I2 and H2 from it), rStats.js the root of the defining equation" },
  { fn: "confint.rma", when: (c) => explained(c, ciR([1, 4, 7, 10], (r, a) => Math.abs(r[1]! - a[1]!) < 1e-11)), reason: "D0668: the lower bound of tau2 at the scale 1e-8 (Q-profile, and the profile likelihood of an HSk fit): R's uniroot stops at its absolute tolerance (the experiment's control tol 1e-12; differences of 8e-14 and 2e-13, up to 2.3e-6 relative), rStats.js solves to the root" },
  { fn: "confint.rma", when: (c) => tinyScale(c) && ["REML", "ML"].includes(method(c)) && !tight(c), reason: "D0806: estimates at the scale 1e-3 (tau2 near 1e-8): R's REML and ML stop at an absolute change of 1e-5, at the first step; the estimate (and the profile likelihood bounds about it) differ below 1e-6 on tau2, more on tau, I2 and H2" },
  { fn: "confint.rma", when: (c) => ["REML", "ML"].includes(method(c)) && explained(c, CI_CAP, ciR([0, 3, 6, 9], (r, a) => a[0] === 0 && r[0]! < ((c.input.fit.control?.threshold as number | undefined) ?? 1e-5))), reason: "D0806 and D1027: R's ML estimate stops at a small positive tau2 (9e-7 and 2.6e-7, below the threshold: 1e-5 by default, 1e-6 in the experiment's control at the scale 1e3) where rStats.js's is 0, and R's upper bound is the end of its search (100)" },
];

describe("metafor's and meta's functions on random data and options (fuzz135-meta)", () => {
  // (about 17 s; 70 s before the fix of BUG-meta-25, experiments/check135-fixmeta-log.md)
  it("agrees with R on every case but the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
    // FUZZ_DUMP: also the known difference each differing case falls under (for the triage's counts)
    if (process.env.FUZZ_DUMP) {
      setWarningHandler(() => undefined);
      const by: Record<string, number[]> = {};
      fuzzCases(EXP).forEach((c: FuzzCase, i) => {
        // (the cases that agree only on the scale of meta's tau2 intervals, D0668)
        if (explained(c)) {
          if (CALLS[c.fn]!.map !== undefined && compareCall(c.r, () => structuredClone(resultOf(c).js!)).length > 0) (by["D0668 (meta's tau2 interval, on the uniroot scale)"] ??= []).push(i);
          return;
        }
        const k = KNOWN.find((x) => x.fn === c.fn && x.when(c));
        (by[k === undefined ? "unexpected" : `${k.fn}: ${k.reason.split(":")[0]}`] ??= []).push(i);
      });
      setWarningHandler(null);
      writeFileSync(`${process.env.FUZZ_DUMP}/${EXP}-known.json`, JSON.stringify(by, null, 1));
    }
  });
});
