// Causal inference on covering arrays of the options and the input axes (1.35.1 P2, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-causal-fns.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-causal-fns.json): match (Match),
// matchWeights (get.w), balTab (bal.tab), tableOneSmd (ExtractSmd), weightit, weightSummary (summary.weightit),
// trimWeights (trim), mediate, simSlopes (sim_slopes) and johnsonNeyman (johnson_neyman). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  balTab, johnsonNeyman, match, matchWeights, mediate, simSlopes, tableOneSmd, trimWeights, weightit, weightSummary,
  type MediationModel, type WeightitResult,
} from "../src/entries/causal.js";
import { setSeed } from "../src/entries/distributions.js";
import { lm } from "../src/models/lm.js";
import { glm } from "../src/models/glm.js";
import { setWarningHandler } from "../src/index.js";
import { checkFuzz, fuzzCases, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-causal-fns";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;

/** The value of f and the warnings given through the handler while it runs (functions without a warnings field). */
const withHandlerWarnings = <T>(f: () => T): { value: T; warnings: string[] } => {
  const warnings: string[] = [];
  const previous = setWarningHandler((w) => { warnings.push(...(Array.isArray(w) ? w : [String((w as { message?: string }).message ?? w)])); });
  try {
    return { value: f(), warnings };
  } finally {
    setWarningHandler(previous);
  }
};
const strs = (v: unknown): string[] => [v].flat().map(String);
const matchOf = (i: Opts, o: Opts) => {
  setSeed(1234);
  return match(nums(i.tr), nums(i.x), o);
};
const covariatesOf = (i: Opts): Record<string, number[] | string[]> => ({
  x1: nums(i.x1), x2: nums(i.x2), ...(i.s === undefined ? {} : { s: strs(i.s) }),
});
const summaryGroup = (g: ReturnType<typeof weightSummary>["treated"]): Fields => ({
  range: g.range, cv: g.coefOfVar, mad: g.scaledMad, entropy: g.negativeEntropy, zeros: g.numZeros, top: [...g.top.weights].sort((a, b) => a - b),
});
const modelOf = (f: string, fam: string, data: Record<string, number[]>): MediationModel =>
  fam === "default" ? lm(f, data) : glm(f, data, { family: "binomial", link: fam as "logit" | "probit" });
const moderationData = (i: Opts): Record<string, number[]> => ({ Y: nums(i.Y), X: nums(i.X), W: nums(i.W), C: nums(i.C) });
const moderationFit = (i: Opts, data: Record<string, number[]>) => (i.family === "logit" ? glm(i.formula, data, { family: "binomial" }) : lm(i.formula, data));
const jnFields = (j: ReturnType<typeof johnsonNeyman>, prefix = ""): Fields => ({
  [`${prefix}bounds`]: j.bounds, [`${prefix}inside`]: j.inside, [`${prefix}failed`]: j.failed, [`${prefix}allSig`]: j.allSig, [`${prefix}modrange`]: j.modrange,
});

const CALLS: Record<string, FuzzCall> = {
  Match: {
    call: (i, o) => {
      const m = matchOf(i, o);
      if (m.indexTreated.length === 0) return { noMatch: true, warnings: m.warnings };
      return {
        indexTreated: m.indexTreated, indexControl: m.indexControl, weights: m.weights, ndrops: m.ndrops, nobs: m.nobs, wnobs: m.wnobs,
        ...(m.ecaliper === null ? {} : { ecaliper: m.ecaliper }), warnings: m.warnings,
      };
    },
  },
  "get.w": { call: (i, o) => ({ w: matchWeights(matchOf(i, o)), warnings: [] }) },
  "bal.tab": {
    call: (i, o) => {
      const tr = nums(i.tr);
      const cov = covariatesOf(i);
      const opts: Opts = { ...o };
      if (i.match !== undefined) opts.match = matchOf({ tr: i.tr, x: i.x1 }, {});
      if (i.weightit !== undefined) opts.weightit = weightit(tr, cov);
      if (i.weights !== undefined) opts.weights = nums(i.weights);
      if (i.levels !== undefined) opts.levels = { s: strs(i.levels) };
      const b = balTab(tr, cov, opts);
      return {
        rows: b.rows, type: b.type, diffUn: b.diffUn, vRatioUn: b.vRatioUn, diffAdj: b.diffAdj, vRatioAdj: b.vRatioAdj,
        obsRows: b.observations.rows, obsControl: b.observations.control, obsTreated: b.observations.treated, warnings: b.warnings,
      };
    },
  },
  ExtractSmd: { call: (i, o) => ({ smd: [tableOneSmd(nums(i.v), strs(i.g), o)], warnings: [] }) },
  weightit: {
    call: (i, o) => {
      const w = weightit(nums(i.tr), covariatesOf(i), o);
      return { weights: w.weights, ...(w.ps === null ? {} : { ps: w.ps }), warnings: w.warnings };
    },
  },
  "summary.weightit": {
    call: (i, o) => {
      const s = weightSummary(weightit(nums(i.tr), covariatesOf(i), o));
      // R's case holds the warnings of summary() alone (weightit's are those of its own case)
      const out: Fields = { warnings: [], essControl: [s.control.n, s.control.ess], essTreated: [s.treated.n, s.treated.ess] };
      for (const [k, v] of Object.entries(summaryGroup(s.treated))) out[`treated.${k}`] = v;
      for (const [k, v] of Object.entries(summaryGroup(s.control))) out[`control.${k}`] = v;
      if (s.stabilized) out.mean = [s.treated.mean, s.control.mean];
      return out;
    },
  },
  trim: {
    call: (i, o) => {
      const r = withHandlerWarnings(() => {
        if (i.form === "weightit") {
          const w: WeightitResult = weightit(nums(i.tr), covariatesOf(i), { estimand: i.estimand });
          // (weightit's warnings reach the handler too: R's case has them once, in order)
          return { weights: trimWeights(w, o as Opts).weights, before: [] as string[] };
        }
        return { weights: trimWeights(nums(i.w), { ...(o as Opts), ...(i.treat === undefined ? {} : { treat: nums(i.treat) }) }), before: [] as string[] };
      });
      return { weights: r.value.weights, warnings: [...new Set([...r.value.before, ...r.warnings])] };
    },
  },
  mediate: {
    call: (i, o) => {
      const data = { t: nums(i.t), m: nums(i.m), y: nums(i.y), cc: nums(i.cc) };
      const fm = modelOf("m ~ t + cc", i.mfam, data);
      const fy = modelOf("y ~ t + m + cc", i.yfam, data);
      const opts: Opts = { ...o };
      if (opts.covariates !== undefined) opts.covariates = { cc: nums(opts.covariates.cc)[0] };
      setSeed(Number(i.mseed));
      const r = mediate(fm, fy, data, opts);
      const out: Fields = { warnings: r.warnings };
      for (const k of ["d0", "d1", "z0", "z1", "tau", "n0", "n1", "dAvg", "zAvg", "nAvg"] as const) {
        out[`${k}_est`] = r[k].estimate; out[`${k}_ci`] = r[k].ci; out[`${k}_p`] = r[k].p;
      }
      return out;
    },
  },
  sim_slopes: {
    call: (i, o) => {
      const data = moderationData(i);
      const { johnson_neyman: jn, jnalpha, modxValues, ...rest } = o as Opts;
      const opts: Opts = {
        ...rest, ...(jn === undefined ? {} : { johnsonNeyman: jn }), ...(jnalpha === undefined ? {} : { jnAlpha: jnalpha }),
        ...(modxValues === undefined ? {} : { modxValues: modxValues === "mean-plus-minus" ? modxValues : nums(modxValues) }),
      };
      const s = simSlopes(moderationFit(i, data), data, opts);
      return {
        values: s.values, estimate: s.estimate, se: s.se, lower: s.lower, upper: s.upper, statistic: s.statistic,
        statName: s.statisticName === "t" ? "t val." : "z val.", p: s.p, ...(s.jn === undefined ? {} : jnFields(s.jn, "jn.")), warnings: s.warnings,
      };
    },
  },
  johnson_neyman: {
    call: (i, o) => {
      const data = moderationData(i);
      const j = johnsonNeyman(moderationFit(i, data), data, o as Opts);
      return { ...jnFields(j), warnings: j.warnings };
    },
  },
};

// ---- the known differences ----
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const rWarns = (c: FuzzCase, re: RegExp): boolean => c.r.warnings.some((w) => re.test(w));
const rError = (c: FuzzCase, re: RegExp): boolean => re.test(c.r.error ?? "");
const anyNaN = (v: unknown): boolean => nums(v).some((x) => Number.isNaN(x));
/** R's own signs of a degenerate weighting: its optimisers' failures, separation, equal or vanishing weights */
const DEGENERATE = /converge|could not be solved|degenerate solution|dgefa|steady-state|perfect separation|All weights are/;
/** Distances within Matching's distance.tolerance (1e-5) of each other, or tied exactly (D0712, D0713, D0716) */
const scoreTies = (c: FuzzCase): boolean => {
  const x = nums(c.input.x ?? c.input.x1);
  const d = [...new Set(x)].sort((a, b) => a - b);
  return d.length < x.length || d.some((v, k) => k > 0 && v - d[k - 1]! <= 1e-5 * Math.max(1, Math.abs(v))) || has(c, "scaleTiny") || has(c, "pow2");
};
const MATCH_FNS = ["Match", "get.w"];
const WEIGHTIT_FNS = ["weightit", "summary.weightit"];
/** The weightit case a summary.weightit case was made from (the same input and options; R's warnings are its) */
const weightitCase = (() => {
  let byKey: Map<string, FuzzCase> | undefined;
  return (c: FuzzCase): FuzzCase => {
    if (c.fn === "weightit") return c;
    byKey ??= new Map(fuzzCases(EXP).filter((k) => k.fn === "weightit").map((k) => [JSON.stringify([k.input, k.opts]), k]));
    return byKey.get(JSON.stringify([c.input, c.opts])) ?? c;
  };
})();

const KNOWN: KnownFuzz[] = [
  ...MATCH_FNS.map((fn) => ({ fn, when: (c: FuzzCase) => Number(c.opts.M) < 1, reason: "D0715: M below 1 is an error in rStats.js (R warns and uses 1)" })),
  ...MATCH_FNS.map((fn) => ({
    fn, when: (c: FuzzCase) => c.opts.caliper !== undefined && !(Number(c.opts.caliper) > 0),
    reason: "D0715 (NEW-causal-1, D0715): a caliper of 0 or below is an error in rStats.js; R matches nothing (NA with its warning)",
  })),
  ...MATCH_FNS.map((fn) => ({
    fn, when: (c: FuzzCase) => scoreTies(c) || has(c, "scaleHuge"),
    reason: "D0712, D0713, D0716: tied scores (three or more candidates, distances within distance.tolerance = 1e-5, a scale near 1e-300 or by 2^-20) are drawn among differently; R fails for a score near 1e300",
  })),
  ...[...WEIGHTIT_FNS, "bal.tab", "trim"].map((fn) => ({
    fn, when: (c: FuzzCase) => anyNaN(c.input.x1),
    reason: "D1173 (NEW-causal-2, design): WeightIt 2.1.0 and cobalt take missing covariate values (\"Missing values are present in the covariates\": the missingness handling of each method; bal.tab's rows of the missing values); rStats.js stops (TSDoc: missing values are an error)",
  })),
  ...WEIGHTIT_FNS.map((fn) => ({
    fn, when: (c: FuzzCase) => ["cbps", "ipt"].includes(c.opts.method) && c.opts.link !== undefined && c.opts.link !== "logit" && !(c.opts.method === "cbps" && c.opts.link === "probit"),
    reason: "D1174 (NEW-causal-3, design): weightit's cbps takes the links logit and probit, ipt logit only; WeightIt takes cauchit and cloglog too",
  })),
  ...WEIGHTIT_FNS.map((fn) => ({
    fn, when: (c: FuzzCase) => rWarns(weightitCase(c), DEGENERATE),
    reason: "D1175 (NEW-causal-4, r-inaccurate): a degenerate weighting by R's own account (its optimiser did not converge, scores at 0 or 1, equal weights): the scores at the bounds depend on where each optimiser stops (rStats.js solves the conditions by Newton's method), and R's optimisers add warnings of their own (rootSolve's dgefa and steady-state)",
  })),
  ...WEIGHTIT_FNS.map((fn) => ({
    fn, when: (c: FuzzCase) => ["scaleHuge", "scaleTiny", "offset"].some((a) => has(c, a)),
    reason: "D1176 (NEW-causal-5, r-inaccurate, D0719's kind): a covariate near 1e±300 or of 1e8 plus differences of 1e-5: R's fits lose it (cross products out of range, digits lost: scores of 0.5 or the share, or a few digits off); rStats.js rescales each column exactly (TSDoc)",
  })),
  {
    fn: "bal.tab", when: (c) => ["scaleHuge", "scaleTiny", "offset"].some((a) => has(c, a)),
    reason: "D0719: cobalt gives 0 and NaN near 1e300, wrong values near 1e-300 and loses digits for a large common offset (and its weightit and Match fits there: NEW-causal-5, D0716); rStats.js computes from the column rescaled exactly",
  },
  {
    fn: "bal.tab", when: (c) => c.input.match !== undefined && scoreTies(c),
    reason: "D0712, D0713: the Match object of tied scores draws its pairs differently, so the adjusted columns differ",
  },
  {
    fn: "ExtractSmd", when: (c) => ["scaleHuge", "scaleTiny", "offset"].some((a) => has(c, a)),
    reason: "D0719: tableone gives 0 and Inf near 1e±300 and loses digits for a large common offset; rStats.js computes from the values rescaled exactly",
  },
  {
    // (an empty opts is recorded as [], whose "at" is Array.prototype.at)
    fn: "trim", when: (c) => !Object.hasOwn(c.opts, "at") || Number(c.opts.at) === 0,
    reason: "D0728 (NEW-causal-10, design): trimWeights needs at above 0; WeightIt's trim takes at = 0, its default, as no trimming (D0728)",
  },
  {
    fn: "trim", when: (c) => Number(c.opts.at) > 1 && !Number.isInteger(Number(c.opts.at)),
    reason: "D0728: at of 1 or more must be a whole number in rStats.js; WeightIt takes 3.5",
  },
  {
    fn: "trim", when: (c) => c.input.treat !== undefined && new Set(nums(c.input.treat)).size < 2,
    reason: "D1177 (NEW-causal-15, design): trimWeights of a vector does not use treat beyond its length; WeightIt's trim stops where treat has one value (\"The treatment must have at least two unique values.\")",
  },
  {
    fn: "mediate", when: (c) => c.input.mfam !== "default" || c.input.yfam !== "default",
    reason: "D0592: R's binomial links clamp the probabilities at eps (probit beyond about ±8.1, logit beyond ±30), rStats.js's glm gives the exact values: draws that are exactly 0 in R (both probabilities clamped) are tiny in rStats.js (-6e-17, -1e-87) and count as positive or negative in the p-values, and draws at the clamp move the means (experiments/check1351-p2c-mediate-bca2.R: 3 of 100 draws)",
  },
  {
    fn: "mediate", when: (c) => Number(c.opts.sims) === 0,
    reason: "D1178 (NEW-causal-11, design): mediate needs at least 2 simulations; mediation's bootstrap with sims = 0 returns the point estimates with NA intervals",
  },
  ...["sim_slopes"].map((fn) => ({
    fn, when: (c: FuzzCase) => has(c, "constant"),
    reason: "D1179 (NEW-causal-13, design): a constant predictor: the predictor's and the interaction's coefficients are aliased; rStats.js stops (TSDoc), interactions gives NA",
  })),
  {
    fn: "sim_slopes", when: (c) => (c.opts["ci.width"] !== undefined && !(c.opts["ci.width"] > 0 && c.opts["ci.width"] < 1)) || (c.opts.jnalpha !== undefined && !(c.opts.jnalpha > 0 && c.opts.jnalpha < 1)),
    reason: "D1179 (NEW-causal-14, design): simSlopes needs ciWidth and jnAlpha in (0, 1) (TSDoc); interactions computes with them (intervals of -Inf or NaN)",
  },
  ...["sim_slopes", "johnson_neyman"].map((fn) => ({
    fn, when: (c: FuzzCase) => has(c, "scaleHuge") || has(c, "scaleTiny"),
    reason: "D0760: a predictor near 1e±300: the coefficient variances leave the double range; rStats.js stops (\"out of the double range\") or gives finite values where R gives NA, NaN (\"NaNs produced\") or values from rounding",
  })),
];

describe("fuzz1351-causal-fns: causal inference on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
