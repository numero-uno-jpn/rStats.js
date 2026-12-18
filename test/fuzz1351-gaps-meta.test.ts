// The options of the meta-analysis functions that no comparison reached (1.47.0 W4, briefs/check-1.35.1/todo.json;
// experiments/fuzz1351-gaps-meta.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-gaps-meta.json): metainf's and
// metacum's settings of the steps, trimfill's settings and maxiter, metabias's counts, the null effect of metaprop,
// metamean and metarate, netmeta's referenceGroup, rma's control, rmaMh's and rmaPeto's n1i, n2i and slab, rmaMv's
// gamma2, phi, btt, slab and control, predictRma's predtype "default", ranktest's sei, regtest's predictors, retFit and
// level. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  metabias, metabin, metacum, metagen, metainf, metamean, metaprop, metarate, netmeta, predictRma, ranktest, regtest, rma, rmaMh, rmaMv, rmaPeto, trimfill,
} from "../src/entries/tests.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-gaps-meta";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const strs = (v: unknown): string[] => [v].flat() as string[];
const pick = (o: Any, keys: readonly string[]): Any => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const META_KEYS = ["methodTau", "methodRandomCi", "methodTauCi", "level", "levelMa", "levelPredict", "levelHetstat"];
const META_FIELDS = [
  "TE.common", "seTE.common", "lower.common", "upper.common", "statistic.common", "pval.common", "TE.random", "seTE.random", "lower.random",
  "upper.random", "statistic.random", "pval.random", "lower.predict", "upper.predict", "tau2", "lower.tau2", "upper.tau2", "I2", "lower.I2", "upper.I2",
];
const metaFields = (m: Any): Fields => ({ ...Object.fromEntries(META_FIELDS.map((f) => [f, m[f]])), warnings: m.warnings });
// meta's tau2 interval: R's root searches stop at uniroot's absolute tolerance 1.22e-4 (D0668), as test/fuzz135-meta.test.ts
const UNIROOT = 1e-6 / 1.2207e-4;
const TAU_CI = { "lower.tau2": (v: number) => v * UNIROOT, "upper.tau2": (v: number) => v * UNIROOT };
const steps = (r: Any): Fields => ({ TE: r.TE, seTE: r.seTE, lower: r.lower, upper: r.upper, pval: r.pval, tau2: r.tau2, I2: r.I2, warnings: r.warnings });
const RMA_FIELDS = ["tau2", "se.tau2", "QE", "QEp", "I2", "H2", "k", "se", "zval", "pval", "ci.lb", "ci.ub"];
const mhFields = (f: Any): Fields => ({
  beta: f.beta, se: f.se, zval: f.zval, pval: f.pval, "ci.lb": f["ci.lb"], "ci.ub": f["ci.ub"], QE: f.QE, QEp: f.QEp, I2: f.I2, H2: f.H2, k: f.k, yi: f.yi, vi: f.vi,
  warnings: f.warnings,
});
/** rmaMh's and rmaPeto's data and options of a case */
const mhArgs = (i: Any, o: Any): Any => ({
  ...Object.fromEntries(Object.entries(i).map(([k, v]) => [k, nums(v)])), ...(o.measure === undefined ? {} : { measure: o.measure }),
  ...(o.slab === undefined ? {} : { slab: strs(o.slab) }),
});
/** A treatment matrix in R's order of the treatments (by row) */
const byR = (m: { rows: string[]; cols: string[]; values: number[][] }, trts: readonly string[]): number[] =>
  trts.flatMap((a) => trts.map((b) => m.values[m.rows.indexOf(a)]?.[m.cols.indexOf(b)] ?? NaN));

const CALLS: Record<string, FuzzCall> = {
  "metainf.w4": { call: (i, o: Any) => steps(metainf(metagen(nums(i.TE), nums(i.seTE)), { ...pick(o, META_KEYS), ...pick(o, ["pooled"]) })) },
  "metacum.w4": { call: (i, o: Any) => steps(metacum(metagen(nums(i.TE), nums(i.seTE)), { ...pick(o, META_KEYS), ...pick(o, ["pooled"]) })) },
  "trimfill.w4": {
    call: (i, o: Any) => {
      const t: Any = trimfill(metagen(nums(i.TE), nums(i.seTE)), { ...pick(o, META_KEYS), ...(o.nIterMax === undefined ? {} : { maxiter: o.nIterMax }) });
      return {
        k0: t.k0, TE: t.TE, seTE: t.seTE, "TE.random": t.meta["TE.random"], "seTE.random": t.meta["seTE.random"], "lower.random": t.meta["lower.random"],
        "upper.random": t.meta["upper.random"], tau2: t.meta.tau2, Q: t.meta.Q, warnings: t.warnings,
      };
    },
  },
  "metabias.counts": {
    call: (i, o: Any) => {
      const counts = { e1: nums(o.counts.e1), n1: nums(o.counts.n1), e2: nums(o.counts.e2), n2: nums(o.counts.n2) };
      const m = metabin(counts.e1, counts.n1, counts.e2, counts.n2, { sm: i.sm, method: "Inverse", methodTau: "DL" });
      const r: Any = metabias(m, { ...(o.methodBias === undefined ? {} : { method: o.methodBias }), counts });
      return { statistic: r.statistic, pval: r.pValue, df: r.df, estimate: r.estimate, warnings: r.warnings };
    },
  },
  "metaprop.null": { call: (i, o: Any) => metaFields(metaprop(nums(i.event), nums(i.n), pick(o, ["sm", "nullEffect"]))), map: TAU_CI },
  "metamean.null": { call: (i, o: Any) => metaFields(metamean(nums(i.n), nums(i.mean), nums(i.sd), pick(o, ["sm", "nullEffect"]))), map: TAU_CI },
  "metarate.null": { call: (i, o: Any) => metaFields(metarate(nums(i.event), nums(i.time), pick(o, ["sm", "nullEffect"]))), map: TAU_CI },
  "netmeta.ref": {
    call: (i, o: Any) => {
      const f: Any = netmeta(nums(i.TE), nums(i.seTE), strs(i.treat1), strs(i.treat2), strs(i.studlab), pick(o, ["referenceGroup"]));
      const t = f.trts;
      return {
        trts: t, reference: f.referenceGroup ?? "", "TE.common": byR(f["TE.common"], t), "TE.random": byR(f["TE.random"], t), "seTE.random": byR(f["seTE.random"], t),
        tau2: [f.tau2], Q: [f.Q], warnings: f.warnings,
      };
    },
    keepStrings: true,
  },
  "rma.control": {
    call: (i, o: Any) => {
      const control = o.control === undefined ? undefined : Object.fromEntries(Object.entries(o.control as Any).map(([k, v]) => [k.replace(/\.(\w)/g, (_, a: string) => a.toUpperCase()), nums(v)[0]]));
      const f: Any = rma(nums(i.yi), nums(i.vi), { ...pick(o, ["method"]), ...(control === undefined ? {} : { control }) });
      return { ...Object.fromEntries(RMA_FIELDS.map((k) => [k, f[k]])), beta: f.beta.rows.map((r: number[]) => r[0]), warnings: f.warnings };
    },
  },
  "rma.mh.n": { call: (i, o: Any) => mhFields(rmaMh(mhArgs(i, o))), keepStrings: true },
  "rma.peto.n": { call: (i, o: Any) => mhFields(rmaPeto(mhArgs(i, o))), keepStrings: true },
  "rma.mv.w4": {
    call: (i, o: Any) => {
      const data: Any = {};
      for (const [k, v] of Object.entries(i.data as Any)) data[k] = ["inner", "lab", "inner2"].includes(k) ? strs(v) : nums(v);
      const opts: Any = { random: strs(o.random), struct: strs(o.struct), mods: o.mods, data, ...pick(o, ["gamma2", "phi"]) };
      if (o.btt !== undefined) opts.btt = nums(o.btt);
      if (o.slab !== undefined) opts.slab = strs(o.slab);
      if (o.control !== undefined) {
        opts.control = {};
        for (const [k, v] of Object.entries(o.control as Any)) {
          const key = k === "iter.max" ? "maxiter" : k.replace(/\.(\w)/g, (_, a: string) => a.toUpperCase());
          opts.control[key] = key === "maxiter" ? nums(v)[0] : nums(v);
        }
      }
      const f: Any = rmaMv(nums(i.yi), nums(i.vi), opts);
      const s = f["fit.stats"][f.method];
      return {
        beta: f.beta, se: f.se, QM: f.QM, QMp: f.QMp, sigma2: f.sigma2, tau2: f.tau2, rho: f.rho, gamma2: f.gamma2, phi: f.phi,
        fitstats: [s.ll, s.dev, s.AIC, s.BIC, s.AICc], warnings: f.warnings,
      };
    },
    keepStrings: true,
  },
  "predict.rma.w4": {
    call: (i, o: Any) => {
      const mods = i.x !== undefined && i.x !== null;
      const f = mods ? rma(nums(i.yi), nums(i.vi), { mods: nums(i.x) }) : rma(nums(i.yi), nums(i.vi));
      const p: Any = predictRma(f, { ...pick(o, ["predtype"]), ...(mods ? { newmods: [-1, 0.5] } : {}) });
      return { pred: p.pred, se: p.se, "ci.lb": p["ci.lb"], "ci.ub": p["ci.ub"], "pi.lb": p["pi.lb"], "pi.ub": p["pi.ub"], warnings: p.warnings };
    },
  },
  "ranktest.sei": {
    call: (i, o: Any) => {
      const r = ranktest(nums(i.yi), o.sei === undefined ? { vi: nums(i.vi) } : { sei: nums(o.sei) });
      return { tau: r.tau, pval: r.pval, warnings: r.warnings };
    },
  },
  "regtest.w4": {
    call: (i, o: Any) => {
      const r: Any = regtest(nums(i.yi), nums(i.vi), { ni: nums(i.ni), ...pick(o, ["predictor", "retFit", "level", "model"]) });
      return {
        zval: r.zval, pval: r.pval, dfs: r.dfs, est: r.est, "ci.lb": r["ci.lb"], "ci.ub": r["ci.ub"],
        ...(r.fit === undefined ? {} : { fitbeta: r.fit.beta.rows.map((x: number[]) => x[0]) }), warnings: r.warnings,
      };
    },
    keepStrings: true,
  },
};

const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
/** rStats.js's record of a case (undefined where it throws) */
function jsOf(c: FuzzCase): Fields | undefined {
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
  } catch {
    return undefined;
  }
}
/** The tau2 estimators that iterate (metafor's REML, ML and EB by Fisher scoring at its threshold 1e-5, PM by uniroot) */
const ITER = ["REML", "ML", "EB", "PM"];
const iterative = (c: FuzzCase): boolean => ITER.includes(String(c.opts["method.tau"] ?? "REML"));
const iterativeRma = (c: FuzzCase): boolean => ITER.includes(String(c.opts.method ?? "REML"));
const ITERATIVE = "D0806, D0666, D0829: the iterative tau2 estimators at metafor's default stopping rules (meta passes no control here: REML, ML and EB stop at an absolute change of 1e-5, PM at uniroot's eps^0.25), rStats.js's to the maximum or the root; DL, HE, HS and SJ agree";

const KNOWN: KnownFuzz[] = [
  ...["metainf.w4", "metacum.w4", "metaprop.null", "metamean.null", "metarate.null", "predict.rma.w4", "regtest.w4"].map((fn) => ({ fn, when: iterative, reason: ITERATIVE })),
  { fn: "trimfill.w4", when: (c) => c.opts["n.iter.max"] !== 1 && iterative(c), reason: ITERATIVE },
  { fn: "trimfill.w4", when: (c) => c.opts["n.iter.max"] === 1, reason: "UNRESOLVED-W4-7 (1 experiment): trimfill stopped by n.iter.max = 1 (maxiter 1) before the number of missing studies settles: the filled studies (2 theta - TE) differ, R's theta and rStats.js's not those of one iteration in the same way (the converged results agree)" },
  { fn: "rma.control", when: (c) => rError(/Value of 'tau2.max' too low/)(c), reason: "D1029: PM whose root lies beyond tau2.max: R's error, rStats.js widens the interval" },
  { fn: "rma.control", when: iterativeRma, reason: ITERATIVE },
  { fn: "netmeta.ref", when: (c) => c.opts["reference.group"] === undefined, reason: "D1546: without reference.group netmeta stores the first treatment as reference.group; rStats.js's referenceGroup stays null (none given)" },
  { fn: "rma.mv.w4", when: rError(/Optimizer \(nlminb\) did not achieve convergence/), reason: "D1340: metafor's nlminb does not converge; rStats.js's fit converges" },
  {
    fn: "rma.mv.w4",
    when: (c) => {
      const f = jsOf(c);
      if (f === undefined || c.r.error !== undefined) return false;
      const ll = nums(f.fitstats)[0]!, rll = nums((c.r.value as Any).fitstats)[0]!;
      return ll >= rll - 1e-9 * Math.max(1, Math.abs(rll));
    },
    reason: "D0874: metafor's nlminb stops short of the optimum: rStats.js's log-likelihood is at least R's, the components differ",
  },
];

describe("fuzz1351-gaps-meta: the options of the meta-analysis functions left unreached", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
