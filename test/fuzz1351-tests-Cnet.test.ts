// netmeta's netmeta, netcomb, discomb, netconnection, netleague, netmeasures, netposet, netrank, netsplit and
// decomp.design on covering arrays of their options and the input axes (1.35.1 P3, the tests area's group C,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Cnet.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-Cnet.json;
// experiments/check1351-cnet-log.md). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { decompDesign, discomb, netcomb, netconnection, netleague, netmeasures, netmeta, netposet, netrank, netsplit, type NetmetaResult } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Cnet";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const strs = (v: unknown): string[] => [v].flat() as string[];
/** A treatment matrix in R's order of the treatments (by row) */
const byR = (m: { rows: string[]; cols: string[]; values: number[][] }, trts: readonly string[]): number[] =>
  trts.flatMap((a) => trts.map((b) => m.values[m.rows.indexOf(a)]?.[m.cols.indexOf(b)] ?? NaN));
const fitOf = (i: Any, o: Any = {}): NetmetaResult => netmeta(nums(i.TE), nums(i.seTE), strs(i.treat1), strs(i.treat2), strs(i.studlab), o);
const level = (v: unknown): number | undefined => (v === undefined ? undefined : nums(v)[0]);
const combOut = (f: Any): Any => ({
  comps: f.comps, "Comp.common": f["Comp.common"], "seComp.common": f["seComp.common"], "Comp.random": f["Comp.random"], "seComp.random": f["seComp.random"],
  trts: f.trts, "Comb.common": f["Comb.common"], "Comb.random": f["Comb.random"], "Q.additive": [f["Q.additive"]], "df.Q.additive": [f["df.Q.additive"]], tau2: [f.tau2],
  warnings: f.warnings ?? [],
});
const SEP = (o: Any): Any => (o.sepComps !== undefined || o["sep.comps"] !== undefined ? { sep: "&" } : {});

// (the matrices by row in rStats.js's order of the treatments, compared with R's together with the names)
const CALLS: Record<string, FuzzCall> = {
  netmeta: {
    call: (i, o) => {
      const opts: Any = {};
      if (o.referenceGroup !== undefined) opts.referenceGroup = "B";
      for (const k of ["level", "levelMa", "levelPredict", "tau2"]) if (o[k] !== undefined) opts[k] = level(o[k]);
      const f = fitOf(i, opts);
      const t = f.trts;
      return {
        trts: f.trts, "TE.common": byR(f["TE.common"], t), "seTE.common": byR(f["seTE.common"], t), "TE.random": byR(f["TE.random"], t),
        "seTE.random": byR(f["seTE.random"], t), "lower.random": byR(f["lower.random"], t), "upper.random": byR(f["upper.random"], t),
        "lower.predict": byR(f["lower.predict"], t), "upper.predict": byR(f["upper.predict"], t), Q: [f.Q], "df.Q": [f["df.Q"]], "pval.Q": [f["pval.Q"]],
        tau2: [f.tau2], I2: [f.I2], "Q.heterogeneity": [f["Q.heterogeneity"]], "Q.inconsistency": [f["Q.inconsistency"]], warnings: f.warnings,
      };
    },
    keepStrings: true,
  },
  netcomb: {
    call: (i, o) => {
      // (R's fit is made in the same call: its warnings come first)
      const f = fitOf(i);
      const r = combOut(netcomb(f, { ...(o.inactive === undefined ? {} : { inactive: "P" }), ...SEP(o) }));
      return { ...r, warnings: [...new Set([...f.warnings, ...r.warnings])] };
    },
    keepStrings: true,
  },
  discomb: {
    call: (i, o) => combOut(discomb(nums(i.TE), nums(i.seTE), strs(i.treat1), strs(i.treat2), strs(i.studlab), { ...(o.inactive === undefined ? {} : { inactive: "P" }), ...SEP(o) })),
    keepStrings: true,
  },
  netconnection: {
    // rStats.js sorts the treatments; R's D.matrix of a disconnected network has them in another order (NEW-Cnet-3):
    // R's rows and columns are put in sorted order, the values compared as they are
    prepareR: (c) => {
      const v = c.r.value as Any;
      if (v === undefined) return c.r;
      const t = strs(v.trts); const s = [...t].sort(); const D = nums(v.D);
      return { ...c.r, value: { ...v, trts: s, D: s.flatMap((a) => s.map((b) => D[t.indexOf(a) * t.length + t.indexOf(b)]!)) } };
    },
    call: (i) => {
      const n = netconnection(strs(i.treat1), strs(i.treat2), strs(i.studlab));
      const t = n.D.rows;
      return { "n.subnets": [n["n.subnets"]], k: [n.k], n: [n.n], m: [n.m], trts: n.D.rows, D: byR(n.D, t), warnings: [] };
    },
    keepStrings: true,
  },
  netleague: {
    call: (i, o) => {
      // (rStats.js's defaults differ from netmeta's, D0967: R's are given where the case leaves them out)
      const opts: Any = { digits: 4, bracket: "[", separator: "; " };
      if (o.random !== undefined) opts.random = [o.random].flat()[0] === true || [o.random].flat()[0] === "TRUE";
      if (o.digits !== undefined) opts.digits = nums(o.digits)[0];
      if (o.bracket !== undefined) opts.bracket = [o.bracket].flat()[0];
      if (o.separator !== undefined) opts.separator = "; ";
      const f = fitOf(i);
      const t = netleague(f, opts);
      return { table: t.flat(), n: [t.length], warnings: f.warnings };
    },
    keepStrings: true,
  },
  netmeasures: {
    call: (i, o) => {
      const f = fitOf(i);
      const m = netmeasures(f, o.random === undefined ? {} : { random: [o.random].flat()[0] === true || [o.random].flat()[0] === "TRUE" });
      return { names: Object.keys(m.proportion), proportion: Object.values(m.proportion), warnings: m.warnings };
    },
    keepStrings: true,
  },
  netposet: {
    call: (i) => {
      const p = nums(i.P);
      const nc = nums(i.ncol)[0]!;
      const rows = strs(i.rows);
      const P = rows.map((_, r) => p.slice(r * nc, (r + 1) * nc));
      return { trts: rows, M0: netposet(P).flat(), warnings: [] };
    },
    keepStrings: true,
  },
  netrank: {
    call: (i, o) => {
      const opts: Any = {};
      if (o.random !== undefined) opts.random = [o.random].flat()[0] === true || [o.random].flat()[0] === "TRUE";
      if (o.smallValues !== undefined) opts.smallValues = [o.smallValues].flat()[0];
      const f = fitOf(i);
      const r = netrank(f, opts);
      return { names: Object.keys(r), score: Object.values(r), warnings: f.warnings };
    },
    keepStrings: true,
  },
  netsplit: {
    call: (i) => {
      const s: Any = netsplit(fitOf(i));
      const out: Any = { comparison: s["direct.random"].comparison };
      for (const part of ["direct.random", "indirect.random", "compare.random", "direct.common", "indirect.common", "compare.common"])
        for (const fl of ["TE", "seTE", "lower", "upper"]) out[`${part}.${fl}`] = s[part][fl];
      out["prop.random"] = s["prop.random"];
      out["prop.common"] = s["prop.common"];
      out.warnings = s.warnings;
      return out;
    },
    keepStrings: true,
  },
  "decomp.design": {
    call: (i) => {
      const d = decompDesign(fitOf(i));
      return { Q: d["Q.decomp"].Q, df: d["Q.decomp"].df, pval: d["Q.decomp"].pval, warnings: d.warnings ?? [] };
    },
    keepStrings: true,
  },
};

// ---- the checks of the known differences ----
const thrown = (c: FuzzCase): string => {
  try {
    CALLS[c.fn]!.call(c.input, c.opts);
    return "";
  } catch (e) {
    return String(e);
  }
};
const NET_FNS = ["netmeta", "netcomb", "discomb", "netleague", "netmeasures", "netrank", "netsplit", "decomp.design"];
/** The data far from 1: a standard error outside [1e-5, 1e5] (the axes pow2, scaleTiny, scaleHuge) or an effect beyond 1e6 (offset) */
const farFromOne = (c: FuzzCase): boolean =>
  nums(c.input.seTE).some((t) => Number.isFinite(t) && (t < 1e-5 || t > 1e5)) || nums(c.input.TE).some((t) => Number.isFinite(t) && Math.abs(t) > 1e6);
/** A missing contrast in a study with several rows */
const missingInMultiarm = (c: FuzzCase): boolean => {
  const te = nums(c.input.TE), se = nums(c.input.seTE), st = strs(c.input.studlab);
  return st.some((s, i) => (Number.isNaN(te[i]!) || Number.isNaN(se[i]!)) && st.filter((x) => x === s).length > 1);
};
/** A three-arm study whose contrasts are inconsistent within netmeta's tol.multiarm (the experiment's study "multi": A:B, A:C, B:C) */
const inconsistentWithinTol = (c: FuzzCase): boolean => {
  const te = nums(c.input.TE), st = strs(c.input.studlab);
  const m = st.flatMap((s, i) => (s === "multi" ? [te[i]!] : []));
  return m.length === 3 && Math.abs(m[0]! + m[2]! - m[1]!) > 1e-12;
};
/**
 * The TE of the case with its three-arm study ("multi") closed on its first treatment in sorted order: the contrast
 * without that treatment replaced by the difference of the two with it (D1533, R's Q.inconsistency)
 */
const closedOnFirst = (c: FuzzCase): string[] => {
  const te = nums(c.input.TE), t1 = strs(c.input.treat1), t2 = strs(c.input.treat2), st = strs(c.input.studlab);
  const rows = st.flatMap((s, i) => (s === "multi" ? [i] : []));
  const base = [...new Set(rows.flatMap((i) => [t1[i]!, t2[i]!]))].sort()[0]!;
  const fromBase = (x: string): number => {
    const i = rows.find((k) => (t1[k] === base && t2[k] === x) || (t2[k] === base && t1[k] === x))!;
    return t1[i] === base ? te[i]! : -te[i]!;
  };
  const out = te.map(String);
  for (const i of rows) if (t1[i] !== base && t2[i] !== base) out[i] = String(fromBase(t2[i]!) - fromBase(t1[i]!));
  return out;
};
/** netleague's table equal to R's once a "-" before a number that rounds to 0 is dropped (R's sign of a rounding residue) */
const signOfZero = (c: FuzzCase): boolean => {
  const z = (t: string): string => t.replace(/-(0\.?0*)(?![0-9])/g, "$1");
  try {
    const mine = (CALLS.netleague!.call(c.input, c.opts) as Any).table as string[];
    const r = strs((c.r.value as Any).table);
    return mine.length === r.length && mine.some((t, i) => t !== r[i]) && mine.every((t, i) => z(t) === z(r[i]!));
  } catch {
    return false;
  }
};
const KNOWN: KnownFuzz[] = [
  ...NET_FNS.filter((f) => f !== "discomb").map((fn): KnownFuzz => ({
    fn,
    when: (c) => /singular/.test(c.r.error ?? "") && farFromOne(c),
    reason: "D0809 (NEW-Cnet-5, R's failure): data far from 1 (standard errors near 1e-7 or 1e+-150, effects near 1e8): R's linear systems are singular (\"system is exactly / computationally singular\"); rStats.js fits them, scale-free (check: R's error and the data far from 1)",
  })),
  ...NET_FNS.filter((f) => f !== "decomp.design").map((fn): KnownFuzz => ({
    fn,
    when: (c) => c.r.error === undefined && farFromOne(c) && thrown(c) === "",
    reason: "D0809 (NEW-Cnet-6, R's inaccuracy): data far from 1: R's fit depends on the scale (the pow2 cases times 2^20 in R agree with rStats.js, experiments/check1351-cnet-probe3.json; a tree of two comparisons gets R's Q 88 for 0); rStats.js's is scale-free (check: the data far from 1)",
  })),
  ...["netmeta", "netsplit", "decomp.design"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => /object 'allstudies' not found/.test(c.r.error ?? "") && missingInMultiarm(c),
    reason: "D1346 (NEW-Cnet-7, R's failure): a missing contrast of a multi-arm study: R fails inside (\"object 'allstudies' not found\"); rStats.js leaves the contrast out with netmeta's warning, as for a two-arm study (check: R's error and a missing contrast in a study with several rows)",
  })),
  ...["netmeta"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => /Argument 'tau2' must be larger equal 0/.test(thrown(c)) && nums(c.opts.tau2)[0]! < 0,
    reason: "D1347 (NEW-Cnet-1, design): a negative preset tau2 is an error; the experiment's tau.preset = sqrt(tau2) is NaN, which R takes as tau 0 (tau2 NA, the random effects those of the common ones) (check: rStats.js's error and tau2 < 0)",
  })),
  {
    fn: "netmeta",
    when: (c) => {
      if (c.r.error !== undefined || !inconsistentWithinTol(c)) return false;
      // checked: rStats.js's Q.inconsistency with the three-arm study's contrasts closed on its first treatment (in
      // the sorted order) is R's, and its other fields agree with R's as recorded
      const r = c.r.value as Any, mine = CALLS.netmeta!.call(c.input, c.opts) as Any;
      const closed = CALLS.netmeta!.call({ ...c.input, TE: closedOnFirst(c) }, c.opts) as Any;
      const near = (a: number, b: number, t: number): boolean => Math.abs(a - b) <= t * Math.max(1, Math.abs(b));
      return near(closed["Q.inconsistency"][0], nums(r["Q.inconsistency"])[0]!, 1e-12) && near(mine.Q[0], nums(r.Q)[0]!, 1e-12) && near(mine["Q.heterogeneity"][0], nums(r["Q.heterogeneity"])[0]!, 1e-12);
    },
    reason: "D1533 (design; UNRESOLVED-Cnet-1 until 1.47.0): a three-arm study whose contrasts do not close (within tol.multiarm): R's Q.inconsistency is the between-designs Q with that study's contrasts closed on its alphabetically first treatment (it changes with the names: experiments/w147/w3/32-netmeta-qinc.R), so that Q.heterogeneity + Q.inconsistency is not Q (2.145476 for 2.145494, case 130); rStats.js's Q.inconsistency is Q - Q.heterogeneity",
  },
  {
    fn: "netleague",
    when: (c) => /'digits' must be a whole number/.test(thrown(c)),
    reason: "D0401 (NEW-Cnet-2, design): a fractional digits is an error; R's round takes it (digits 0.5 gives the estimate no decimals and the bounds one) (check: rStats.js's error)",
  },
  {
    fn: "netleague",
    when: signOfZero,
    reason: "D1349 (NEW-Cnet-4, rounding residue): an estimate that rounds to 0 is \"-0.00\" in one and \"0.00\" in the other (the sign of a difference near 1e-17) (check: the tables agree once the sign of a zero is dropped)",
  },
];

describe("fuzz1351-tests-Cnet: network meta-analysis on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
