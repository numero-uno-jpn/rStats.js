// The survival package's fits on random data with random combinations of their options (1.35.0;
// experiments/fuzz135-survival.R, experiments/check135-survival-log.md): survfit (Kaplan-Meier, Fleming-Harrington,
// (start, stop] data), survdiff, coxph with summary's tests and intervals, cox.zph, survfit on a Cox fit, survreg with
// predict and residuals. Each case is one R call on a data frame and a formula; see test/helpers/fuzz.ts.
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { coxph, coxZph, survdiff, survfit, survfitCoxph, survreg, survregPredict, survregResiduals } from "../src/entries/tests.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import { compareCall, type Fields } from "./helpers/degenerate.js";

const EXP = "fuzz135-survival";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;

/** The columns of labels; the others are numbers */
const LABELS = new Set(["f", "g", "st", "cl", "id"]);
/** A recorded data frame */
const frame = (d: unknown): DataFrame => {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(d as Record<string, unknown>)) out[k] = LABELS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
};
const unique = (...lists: (readonly string[] | undefined)[]): string[] => [...new Set(lists.flatMap((l) => l ?? []))];
const test3 = (t: { statistic: number; df: number; pValue: number }): number[] => [t.statistic, t.df, t.pValue];
// R's summary(fit)$waldtest gives the statistic rounded to 2 decimals (its fit$wald.test is compared unrounded as wald)
const waldtest = (t: { statistic: number; df: number; pValue: number }): number[] => [Math.round(t.statistic * 100) / 100, t.df, t.pValue];

// (R's conf.int is that of summary(fit): rStats.js's confLevel)
const coxOptions = (i: Record<string, unknown>, o: Opts): Opts => {
  const { confInt, ...rest } = o;
  return { ...rest, ...(confInt === undefined ? {} : { confLevel: confInt }), ...(i.weights === true ? { weights: "w" } : {}) };
};

const CALLS: Record<string, FuzzCall> = {
  survfit: {
    call: (i, o) => {
      const f = survfit(i.formula as string, frame(i.data), { ...o, ...(i.weights === true ? { weights: "w" } : {}), ...(i.id === true ? { id: "id" } : {}) });
      // R's summary has no strata for a single curve (~ 1, or a grouping with one level), and no limits with
      // conf.type = "none" (rStats.js's are NaN)
      const single = new Set(f.strata).size <= 1;
      const none = o.confType === "none";
      return {
        time: f.time, "n.risk": f.nRisk, "n.event": f.nEvent, "n.censor": f.nCensor, surv: f.surv, "std.err": f.stdErr,
        lower: none ? [] : f.lower, upper: none ? [] : f.upper, cumhaz: f.cumhaz, "std.chaz": f.stdChaz, strata: single ? [] : f.strata,
        // (R's table has n.id in place of n.max with id, 1.48.0)
        records: f.records, "n.max": f.nMax, "n.id": f.nId, "n.start": f.nStart, events: f.events,
        median: f.median.map((r) => r[0]), lcl: f.median.map((r) => r[1]), ucl: f.median.map((r) => r[2]),
        rmean: f.rmean, "se.rmean": f.seRmean, warnings: f.warnings,
      };
    },
  },
  survdiff: {
    call: (i, o) => {
      const d = frame(i.data);
      const f = survdiff(d.t as number[], d.s as number[], d.g as string[], o);
      return { n: f.n, obs: f.obs, exp: f.exp, var: f.var.flat(), chisq: f.chisq, pvalue: f.pvalue, warnings: f.warnings };
    },
  },
  coxph: {
    call: (i, o) => {
      const f = coxph(i.formula as string, frame(i.data), coxOptions(i, o));
      const out: Fields = {
        coef: f.coefficients, var: f.var.flat(), loglik: f.loglik, score: f.score, wald: f.wald, iter: f.iter, n: f.n,
        nevent: f.nevent, lp: f.linearPredictors, means: f.means, se: f.se, z: f.z, p: f.p, lower: f.lower, upper: f.upper,
        logtest: test3(f.logtest), sctest: test3(f.sctest), waldtest: waldtest(f.waldtest), rsq: [f.rsq.rsq, f.rsq.maxrsq],
        warnings: f.warnings,
      };
      if (f.naiveVar !== undefined) out["naive.var"] = f.naiveVar.flat();
      if (f.robustSe !== undefined) out["robust.se"] = f.robustSe;
      if (f.robscore !== undefined) out.robscore = test3(f.robscore);
      return out;
    },
  },
  "cox.zph": {
    call: (i, o) => {
      const fit = coxph(i.formula as string, frame(i.data), (i.fit ?? {}) as Opts);
      const z = coxZph(fit, o);
      return { chisq: z.chisq, df: z.df, p: z.p, x: z.x, time: z.time, y: z.y.flat(), rows: z.rowNames, warnings: z.warnings };
    },
  },
  "survfit.coxph": {
    call: (i, o) => {
      const fit = coxph(i.formula as string, frame(i.data), { ...((i.fit ?? {}) as Opts), ...(i.weights === true ? { weights: "w" } : {}) });
      const s = survfitCoxph(fit, { ...o, ...(i.newdata === null || i.newdata === undefined ? {} : { newdata: frame(i.newdata) }) });
      return {
        time: s.time, "n.risk": s.nRisk, "n.event": s.nEvent, "n.censor": s.nCensor, surv: s.surv.flat(), "std.err": s.stdErr.flat(),
        lower: o.confType === "none" ? [] : s.lower.flat(), upper: o.confType === "none" ? [] : s.upper.flat(), cumhaz: s.cumhaz.flat(), median: s.median.map((r) => r[0]),
        lcl: s.median.map((r) => r[1]), ucl: s.median.map((r) => r[2]), warnings: unique(fit.warnings, s.warnings),
      };
    },
  },
  survreg: {
    call: (i, o) => {
      const f = survreg(i.formula as string, frame(i.data), { ...o, ...(i.weights === true ? { weights: "w" } : {}) });
      return {
        coef: f.coefficients, scale: f.scale, loglik: f.loglik, var: f.var.flat(), lp: f.linearPredictors, value: f.value,
        se: f.se, z: f.z, p: f.p, chi: f.chi, df: f.df, warnings: f.warnings,
      };
    },
  },
  "predict.survreg": {
    call: (i, o) => {
      const fit = survreg(i.formula as string, frame(i.data), { dist: i.dist as never, ...(i.weights === true ? { weights: "w" } : {}) });
      // (without se.fit the predictions themselves, an array; with it { fit, seFit })
      const pr: Opts = survregPredict(fit, { ...o, ...(i.newdata === null || i.newdata === undefined ? {} : { newdata: frame(i.newdata) }) });
      const values = Array.isArray(pr) ? pr : pr.fit;
      return {
        fit: [values].flat(2), ...(Array.isArray(pr) ? {} : { "se.fit": [pr.seFit].flat(2) }),
        warnings: unique(fit.warnings, pr.warnings),
      };
    },
  },
  "residuals.survreg": {
    call: (i, o) => {
      const fit = survreg(i.formula as string, frame(i.data), { dist: i.dist as never, ...(i.weights === true ? { weights: "w" } : {}) });
      return { res: [survregResiduals(fit, o)].flat(2), warnings: fit.warnings };
    },
  },
};

// ---- conditions of the known differences ----
const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const rWarns = (re: RegExp) => (c: FuzzCase): boolean => c.r.warnings.some((w) => re.test(w));
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
const col = (c: FuzzCase, k: string): unknown[] => [(c.input.data as Record<string, unknown>)[k]].flat();
const events = (c: FuzzCase): number => nums(col(c, "s")).filter((v) => v === 1).length;
const formula = (c: FuzzCase): string => c.input.formula as string;
const hasTerm = (c: FuzzCase, term: string): boolean => formula(c).split(/ ~ | \+ /).includes(term);
/** R's fit did not converge: the iterations ran out, or a coefficient was flagged as infinite (monotone likelihood) */
const rNotConverged = rWarns(/Ran out of iterations|may be infinite/);
/**
 * The data give a likelihood without a maximum for survreg (the estimates run off to infinity): at most one event, a
 * level of a factor term (x2, f) or a stratum without events, or a stratum with a single event (its scale goes to 0)
 */
const unbounded = (c: FuzzCase): boolean => {
  if (events(c) <= 1) return true;
  const s = nums(col(c, "s"));
  const noEvents = (k: string): boolean => {
    const v = col(c, k).map(String);
    return [...new Set(v)].some((l) => !v.some((u, i) => u === l && s[i] === 1));
  };
  const fewEvents = (k: string): boolean => {
    const v = col(c, k).map(String);
    return [...new Set(v)].some((l) => v.filter((u, i) => u === l && s[i] === 1).length <= 1);
  };
  return (hasTerm(c, "x2") && noEvents("x2")) || (hasTerm(c, "f") && noEvents("f")) || (hasTerm(c, "strata(st)") && fewEvents("st"));
};
/** A response of a location-scale distribution (gaussian, logistic: not on the log scale) beyond 1e4 or below 1e-3 */
const extremeResponse = (c: FuzzCase): boolean => {
  const t = nums(col(c, "t")).map(Math.abs);
  return ["gaussian", "logistic"].includes(String(c.input.dist ?? c.opts.dist)) && (Math.max(...t) > 1e4 || Math.max(...t) < 1e-3);
};
/** The ratio of the largest to the smallest diagonal element of R's variance of the coefficients */
const varianceRatio = (c: FuzzCase): number => {
  const v = nums(rValue(c).var);
  const p = Math.round(Math.sqrt(v.length));
  const d = Array.from({ length: p }, (_, j) => v[j * p + j]!).filter((x) => x > 0);
  return d.length < 2 ? 1 : Math.max(...d) / Math.min(...d);
};
const nonInteger = (c: FuzzCase): boolean => c.input.weights === true && nums(col(c, "w")).some((v) => !Number.isInteger(v));

const UNBOUNDED = "D0987, D0657: the likelihood has no maximum (an event alone, or a factor level or a stratum without events): both stop where their iterations do, so the estimates and what derives from them differ";
const NOT_CONVERGED = "D0485: R's fit did not converge (\"Ran out of iterations\" or \"coefficient may be infinite\", a likelihood without a maximum): the iterations of R and rStats.js agree to 1e-12 for the first steps and part where the information becomes singular as the coefficients run off (experiments/check135-survival-probe2.R), so the coefficients and all that derives from them are where each stopped";
/** R's record without the standard error of the restricted mean: everything else of the case agrees with R */
const onlySeRmean = (c: FuzzCase): boolean => {
  const { "se.rmean": _, ...value } = c.r.value as Record<string, unknown>;
  return compareCall({ ...c.r, value }, () => CALLS.survfit!.call(c.input, camelOptions(c.opts))).length === 0;
};
const KNOWN: KnownFuzz[] = [
  { fn: "survfit", when: (c) => c.r.error === undefined && c.opts.robust !== false && (c.opts.robust === true || nonInteger(c) || c.input.id === true) && onlySeRmean(c), reason: "1.49.2: se(rmean) of a robust curve: R's stays Greenwood's with the case weights as counts, rStats.js gives the infinitesimal jackknife (test/helpers/survfitJackknife.ts)" },
  // survfit
  // (1.48.0: ties = "exact" is supported; R's own calls with weights, robust or cluster, or ones it fails on, differ: D1582)
  { fn: "coxph", when: (c) => c.opts.ties === "exact" && (c.input.weights === true || c.opts.robust !== undefined || c.input.cluster !== undefined || rError(/\$ operator is invalid/)(c)), reason: "D1582: ties = \"exact\" with case weights, robust or a cluster: rStats.js stops as R's coxexact.fit does for case weights and for the robust variance's dfbeta residuals; in the random cases R gave a value in some (not reproduced by hand: experiments/w148/b4/log.md)" },
  { fn: "survfit", when: (c) => c.opts.ctype === 2 && c.opts.stype !== 2 && c.opts.robust !== false && (c.opts.robust === true || nonInteger(c) || c.input.id === true), reason: "D0633 (1.49.2): robust variance with ctype 2 and stype 1: R multiplies the survival-scale standard error by the survival once more; rStats.js gives the infinitesimal jackknife's (test/fix1492-surv2-survfit.test.ts)" },
  { fn: "survfit", when: (c) => nonInteger(c) && c.opts.stype === 2, reason: "D0628: non-integer weights with stype 2 (robust variance) are not supported (an error); R gives a value" },
  { fn: "survfit", when: rError(/Truncation point/), reason: "D0630: a numeric rmean before the first time: R stops, rStats.js gives the area (survival 1 there)" },
  // survdiff
  { fn: "survdiff", when: rError(/singular/), reason: "D0382: a singular variance (all at risk fail at once): R stops, rStats.js the generalized inverse" },
  { fn: "survdiff", when: (c) => nums(rValue(c).var).every((v) => v === 0) && nums(rValue(c).chisq)[0] === 0, reason: "D1008: a variance matrix of 0 (no group but one has a positive expected count): R chisq 0 and p 1, rStats.js chisq 0 on 0 df and p NaN (as D0382)" },
  // coxph
  { fn: "coxph", when: (c) => hasTerm(c, "cluster(cl)") && new Set(col(c, "cl")).size === 1, reason: "D0485: a single cluster: R fails (\"(subscript) logical subscript too long\") with two or more covariates, rStats.js stops (\"at least two clusters are needed\") unless the robust variance is not computed" },
  { fn: "coxph", when: (c) => /offset\(/.test(formula(c)) && c.opts.robust === true, reason: "D1014: R's robust score test of a fit with an offset() term leaves the offset out of the score residuals at the initial coefficients (rStats.js without it gives R's statistic to 1e-15, case 1041), while R's score test and everything else include it; rStats.js includes it in both (BUG-survival-1 fixed in 1.35.0)" },
  { fn: "coxph", when: (c) => Array.isArray(rValue(c).wald) && (rValue(c).wald as unknown[]).length === 0, reason: "D0978: every coefficient aliased: R leaves the Wald test out, rStats.js gives 0" },
  { fn: "coxph", when: (c) => varianceRatio(c) > 1e12, reason: "D0274: covariates in very different units (x1 * 1000 beside an infinite coefficient): R's Wald test drops a covariate (its Cholesky pivots in the original units)" },
  { fn: "coxph", when: (c) => rNotConverged(c) && nums(rValue(c).loglik).every((v) => v === 0), reason: "D0381: a log likelihood that stays 0 (no event with another at risk): R runs out of iterations at coefficients 0, rStats.js converges with the coefficients NaN (no information)" },
  { fn: "coxph", when: (c) => rNotConverged(c) && nums(rValue(c).coef).some((v) => v === 0), reason: "D1010: a column without information (constant, or constant within the risk sets) in a fit that runs out of iterations: R reports its coefficient as 0 and counts it in the df of the tests; it gives NA (and does not count it) when the fit converges (experiments/check135-survival-probe3.R); rStats.js gives NaN in both" },
  { fn: "coxph", when: rNotConverged, reason: NOT_CONVERGED },
  // cox.zph
  { fn: "cox.zph", when: rNotConverged, reason: `${NOT_CONVERGED}; the test is then ill-conditioned (R's chi-squares negative, or its solve singular)` },
  { fn: "cox.zph", when: rError(/computationally singular/), reason: "D0625, D0624: covariates (x1 * 1000) and identity-transformed times (near 1e5) in very different units: R's dgesv finds the system computationally singular, rStats.js scales them" },
  // survfit on a Cox fit
  { fn: "survfit.coxph", when: (c) => !rNotConverged(c) && nums(rValue(c)["std.err"]).some((v) => v === Infinity), reason: "D1009: a cumulative hazard near 1e290 (a profile far outside the data): R's standard error overflows to Inf, rStats.js's is finite" },
  { fn: "survfit.coxph", when: rNotConverged, reason: `${NOT_CONVERGED}; D0381 where the log likelihood stays 0 (R warns, rStats.js converges)` },
  // survreg and its predictions and residuals
  ...(["survreg", "predict.survreg", "residuals.survreg"] as const).flatMap((fn): KnownFuzz[] => [
    { fn, when: (c) => events(c) === 0, reason: "D0653: no events: rStats.js stops (\"initial iteration failed\"), R returns where it stopped" },
    { fn, when: (c) => unbounded(c) || rNotConverged(c), reason: UNBOUNDED },
  ]),
  { fn: "survreg", when: (c) => extremeResponse(c) && (rValue(c).coef as unknown[]).includes("NA"), reason: "D1015: R's survreg drops a coefficient as aliased (NA, no warning) with a gaussian or logistic response near 1e5 (experiments/check135-survival-probe3.R: right up to 3e4); rStats.js fits the response divided by a power of 2 (since 1.35.0) and keeps it, with a higher log-likelihood (cases 1438: -48.1836 against -48.1945; 1460: -62.1489 against -62.1780)" },
  { fn: "survreg", when: (c) => nums(rValue(c).z).some((v) => !Number.isFinite(v) && !Number.isNaN(v)), reason: "D1011: a row of the table whose variance is 0 (the log scale of a saturated fit, as many parameters as events): R's z is -Inf or Inf and its p 0, rStats.js gives NaN for both" },
];

// FUZZ_KNOWN_COUNTS=<file>: the number of differing cases each known difference covers (for the triage)
const counted = new Map<KnownFuzz, number>();
const known = process.env.FUZZ_KNOWN_COUNTS
  ? KNOWN.map((k) => ({ ...k, when: (c: FuzzCase) => { const m = k.when(c); if (m) counted.set(k, (counted.get(k) ?? 0) + 1); return m; } }))
  : KNOWN;

describe("survival fits on random data and options (fuzz135-survival)", () => {
  it("agrees with R on every case but the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, known);
    if (process.env.FUZZ_KNOWN_COUNTS) {
      writeFileSync(process.env.FUZZ_KNOWN_COUNTS, JSON.stringify(KNOWN.map((k) => [k.fn, counted.get(k) ?? 0, k.reason.slice(0, 60)]), null, 1));
    }
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
