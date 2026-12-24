// tobit, tobitSummary, betareg, betaregSummary, betaregConfint, betaregPredict and betaregResiduals of /regression on
// covering arrays of their options and the input axes (1.35.1 P3b continued, p3h, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-regression-tobit.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-regression-tobit.json).
import { describe, expect, it } from "vitest";
import { dnorm, dt, pnorm, pt } from "../src/entries/distributions.js";
import { betareg, betaregConfint, betaregPredict, betaregResiduals, betaregSummary, tobit, tobitSummary, type BetaregResult } from "../src/entries/regression.js";
import { compareCall } from "./helpers/degenerate.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-tobit";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;

// the raw options of the case being compared (camelOptions has turned its strings into numbers)
let raw: FuzzCase["opts"] = {};
const strs = (v: unknown): string[] => [v].flat().map(String);
const bool = (v: unknown): boolean | undefined => (v === undefined ? undefined : v === true || v === "TRUE");
const frameOf = (i: In): Record<string, (number | string)[]> => {
  const d = i.data as In;
  const out: Record<string, (number | string)[]> = { y: nums(d.y), x: nums(d.x), x2: nums(d.x2), g: strs(d.g), w: nums(d.w) };
  if (d.z !== undefined) out.z = nums(d.z);
  return out;
};
const weightsOf = (): Opts => (raw.weights === undefined ? {} : { weights: typeof raw.weights === "string" ? raw.weights : nums(raw.weights) });
const contrastsOf = (): Opts => (raw.contrasts === undefined ? {} : { contrasts: { g: "contr.sum" } });

function tobitOptions(): Opts {
  const o: Opts = { ...weightsOf(), ...contrastsOf() };
  for (const k of ["left", "right", "parms"]) if (raw[k] !== undefined) o[k] = nums(raw[k])[0];
  if (raw.dist !== undefined) o.dist = raw.dist;
  if (raw.control !== undefined) {
    const c = raw.control as In;
    o.control = {};
    if (c.maxiter !== undefined) o.control.maxiter = nums(c.maxiter)[0];
    if (c["rel.tolerance"] !== undefined) o.control.relTolerance = nums(c["rel.tolerance"])[0];
    if (c["toler.chol"] !== undefined) o.control.tolerChol = nums(c["toler.chol"])[0];
  }
  return o;
}
function betaOptions(): Opts {
  const o: Opts = { ...weightsOf(), ...contrastsOf() };
  if (raw.link !== undefined) o.link = raw.link;
  if (raw["link.phi"] !== undefined) o.linkPhi = raw["link.phi"];
  if (raw.type !== undefined) o.type = raw.type;
  if (raw.maxit !== undefined) o.maxit = nums(raw.maxit)[0];
  return o;
}
const bfit = (i: In): BetaregResult => betareg(i.formula as string, frameOf(i));

const CALLS: Record<string, FuzzCall> = {
  tobit: {
    call: (i) => {
      const f = tobit(i.formula as string, frameOf(i), tobitOptions());
      return { coefficients: f.coefficients, names: f.coefNames, scale: f.scale, loglik: f.loglik, var: f.var.flat(), warnings: f.warnings };
    },
  },
  "summary.tobit": {
    call: (i) => {
      const s = tobitSummary(tobit(i.formula as string, frameOf(i)));
      const table = s.names.flatMap((_, k) => [s.estimate[k]!, s.se[k]!, s.z[k]!, s.p[k]!]);
      // (R's summary.tobit keeps the Wald statistic only: its df and p are computed when printed)
      return { table, names: s.names, wald: s.wald === null ? [] : [s.wald.statistic], warnings: s.warnings };
    },
  },
  betareg: {
    call: (i) => {
      const f = betareg(i.formula as string, frameOf(i), betaOptions());
      return { mean: f.coefficients.mean, precision: f.coefficients.precision, names: f.names, vcov: f.vcov.flat(), loglik: f.loglik, warnings: f.warnings };
    },
  },
  "summary.betareg": {
    call: (i) => {
      const s = betaregSummary(bfit(i));
      const t = (x: typeof s.mean): number[] => x.names.flatMap((_, k) => [x.estimate[k]!, x.se[k]!, x.z[k]!, x.p[k]!]);
      return { mean: t(s.mean), precision: t(s.precision), pseudoR2: s.pseudoRSquared, loglik: s.loglik, warnings: s.warnings };
    },
  },
  "confint.betareg": {
    call: (i) => {
      const c = betaregConfint(bfit(i), raw.level === undefined ? {} : { level: nums(raw.level)[0]! });
      return { lower: c.lower, upper: c.upper, names: c.names, warnings: c.warnings };
    },
  },
  "predict.betareg": {
    call: (i) => {
      const o: Opts = {};
      if (raw.type !== undefined) o.type = raw.type;
      if (raw.at !== undefined) o.at = nums(raw.at);
      if (raw.elementwise !== undefined) o.elementwise = bool(raw.elementwise);
      if (raw.newdata !== undefined) {
        const n = raw.newdata as In;
        o.newdata = { x: nums(n.x), z: nums(n.z), g: strs(n.g) };
      }
      const f = bfit(i);
      const p = betaregPredict(f, o);
      if (Array.isArray(p[0])) return { value: (p as number[][]).flat(), ncol: (p as number[][])[0]!.length, warnings: f.warnings };
      return { value: p as number[], warnings: f.warnings };
    },
  },
  "residuals.betareg": {
    call: (i) => {
      const f = bfit(i);
      return { value: betaregResiduals(f, raw.type === undefined ? {} : { type: raw.type }), warnings: f.warnings };
    },
  },
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };
// R's NA coefficients of a level of g absent from the rows used, with their rows and columns of zeros in the
// covariance, are left out: rStats.js's levels are those present (NEW-reg-68). An aliased column (x2 = 2 x) is NA in R
// and NaN in rStats.js: kept (1.35.1 P3/p3k: every NA was left out, so rStats.js's NaN of x2 never matched)
CALLS.tobit!.prepareR = (c) => {
  raw = c.opts;
  const v = c.r.value as Fields | undefined;
  if (v === undefined) return c.r;
  const b = nums(v.coefficients), names = strs(v.names);
  const d = c.input.data as In;
  const y = nums(d.y), w = nums(d.w), g = strs(d.g);
  const present = new Set(g.filter((_, i) => Number.isFinite(y[i]!) && (raw.weights === undefined || w[i]! > 0)));
  const drop = new Set(b.map((x, k) => (Number.isNaN(x) && /^g[a-c]$/.test(names[k]!) && !present.has(names[k]!.slice(1)) ? k : -1)).filter((k) => k >= 0));
  if (drop.size === 0) return c.r;
  const vv = nums(v.var), q = Math.round(Math.sqrt(vv.length));
  const keep = (k: number): boolean => !drop.has(k);
  return { ...c.r, value: { ...v, coefficients: b.filter((_, k) => keep(k)), names: strs(v.names).filter((_, k) => keep(k)),
    var: vv.filter((_, k) => keep(Math.floor(k / q)) && keep(k % q)) } };
};

// (the knowns ask for the same case's call many times: its message and tobit fit are kept per case)
const THROWN = new WeakMap<FuzzCase, string>();
/** rStats.js's error message of a case ("" when it returns) */
function thrownBy(c: FuzzCase): string {
  const kept = THROWN.get(c);
  if (kept !== undefined) return kept;
  raw = c.opts;
  let message = "";
  try {
    CALLS[c.fn]!.call(c.input, {});
  } catch (e) {
    message = (e as Error).message;
  }
  THROWN.set(c, message);
  return message;
}
const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;
const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const SCALES = ["scaleHuge", "scaleTiny", "pow2"];
/**
 * The case agrees with R when rStats.js is called with the raw options changed by `opts` and the data by `data` (R's
 * record as prepared by the call's prepareR)
 */
function agreesWith(c: FuzzCase, opts: (o: FuzzCase["opts"]) => FuzzCase["opts"], data: (d: In) => In = (d) => d): boolean {
  const changed = opts(c.opts);
  raw = changed;
  try {
    const js = CALLS[c.fn]!.call({ ...c.input, data: data(c.input.data as In) }, {});
    const r = CALLS[c.fn]!.prepareR!(c);
    raw = changed;
    return compareCall(r, () => js).length === 0;
  } catch {
    return false;
  } finally {
    raw = c.opts;
  }
}
/** the rows tobit uses (a response and positive weights) and their uncensored responses, for the case's left and right */
function uncensored(c: FuzzCase): number[] {
  const d = c.input.data as In;
  const y = nums(d.y), w = nums(d.w);
  const left = raw.left === undefined ? 0 : nums(raw.left)[0]!, right = raw.right === undefined ? Infinity : nums(raw.right)[0]!;
  const weighted = raw.weights !== undefined;
  return y.filter((v, i) => Number.isFinite(v) && (!weighted || w[i]! > 0) && v > left && v < right);
}
/** the levels of g among the rows tobit or betareg uses */
function levelsUsed(c: FuzzCase): number {
  const d = c.input.data as In;
  const y = nums(d.y), w = nums(d.w), g = strs(d.g);
  return new Set(g.filter((_, i) => Number.isFinite(y[i]!) && (raw.weights === undefined || w[i]! > 0))).size;
}

const LOG_DISTS = ["weibull", "exponential", "rayleigh", "lognormal", "loggaussian", "loglogistic"];
const FITS = new WeakMap<FuzzCase, ReturnType<typeof tobit> | null>();
/** rStats.js's tobit of a tobit case (undefined where it throws) */
function tobitFit(c: FuzzCase): ReturnType<typeof tobit> | undefined {
  const kept = FITS.get(c);
  if (kept !== undefined) return kept ?? undefined;
  raw = c.opts;
  let fit: ReturnType<typeof tobit> | null = null;
  try {
    fit = tobit(c.input.formula as string, frameOf(c.input), tobitOptions());
  } catch {
    fit = null;
  }
  FITS.set(c, fit);
  return fit ?? undefined;
}

/** the factor that undoes the case's scale axes on x (1 when none) and its shift (the offset axis of betareg: x + 1e8) */
function undoX(c: FuzzCase): { factor: number; shift: number } {
  const k: Record<string, number> = { scaleHuge: 1e-300, scaleTiny: 1e300, pow2: 2 ** 20 };
  return { factor: SCALES.filter((a) => has(c, a)).reduce((m, a) => m * k[a]!, 1), shift: has(c, "offset") ? 1e8 : 0 };
}
/**
 * rStats.js's betareg does not depend on x's units nor on its shift: its fit of x brought back (times the factor,
 * less 1e8; x2 = 2 x likewise) has the same fitted means, within 1e-6
 */
function betaEquivariant(c: FuzzCase): boolean {
  const { factor, shift } = undoX(c);
  if (factor === 1 && shift === 0) return false;
  raw = c.opts;
  const formula = c.fn === "betareg" ? (c.input.formula as string) : "y ~ x + g | z";
  const opts = c.fn === "betareg" ? betaOptions() : {};
  try {
    const fit = betaFit(c);
    if (fit === undefined) return false;
    const a = betaregPredict(fit, { type: "response" }) as number[];
    const d = c.input.data as In;
    // (x2 = 2 x, so 2 shift once undone by the factor)
    const back: In = { ...d, x: nums(d.x).map((v) => v * factor - shift), x2: nums(d.x2).map((v) => v * factor - 2 * shift) };
    const b = betaregPredict(betareg(formula, frameOf({ ...c.input, data: back }), opts), { type: "response" }) as number[];
    return a.length === b.length && a.every((v, i) => Number.isNaN(v) ? Number.isNaN(b[i]!) : Math.abs(v - b[i]!) <= 1e-6 * Math.max(1, Math.abs(b[i]!)));
  } catch {
    return false;
  }
}

const BFITS = new WeakMap<FuzzCase, BetaregResult | null>();
/** rStats.js's betareg of the case as it is (the betareg case's own options, or the follow-ups' default fit; kept) */
function betaFit(c: FuzzCase): BetaregResult | undefined {
  const kept = BFITS.get(c);
  if (kept !== undefined) return kept ?? undefined;
  raw = c.opts;
  let fit: BetaregResult | null = null;
  try {
    fit = betareg(c.fn === "betareg" ? (c.input.formula as string) : "y ~ x + g | z", frameOf(c.input), c.fn === "betareg" ? betaOptions() : {});
  } catch {
    fit = null;
  }
  BFITS.set(c, fit);
  return fit ?? undefined;
}
/** rStats.js's betareg of the case does not converge, or has as many parameters (6) as rows or more */
function betaDegenerate(c: FuzzCase): boolean {
  const d = c.input.data as In;
  if (nums(d.y).filter(Number.isFinite).length <= 6) return true;
  return betaFit(c)?.warnings.includes("the Fisher scoring did not converge") === true;
}

/**
 * The log-likelihood of a tobit case at given linear predictors (one per row used) and scale, computed here in log space
 * from the distributions' closed forms (no floor on a row's term): the check of BUG-reg-15 / NEW-reg-82 (1.35.1 P3,
 * p3o). R's survreg puts -200 for a row whose probability underflows (experiments/check1351-p3m-survprobe3.txt), so
 * its reported log-likelihood is not this one at its own estimates. The rows used: a finite response and covariates of
 * the formula, a level of g, and (with weights) a positive weight. undefined where the rows do not match the
 * predictors.
 */
function tobitLoglikAt(c: FuzzCase, eta: readonly number[], scale: number): { ll: number; low: number } | undefined {
  const d = c.input.data as In;
  const y = nums(d.y), x = nums(d.x), x2 = nums(d.x2), g = strs(d.g), wcol = nums(d.w);
  const formula = c.input.formula as string;
  const w = raw.weights === undefined ? y.map(() => 1) : typeof raw.weights === "string" ? wcol : nums(raw.weights);
  const rows = y.map((_, i) => i).filter((i) => Number.isFinite(y[i]!) && Number.isFinite(x[i]!) && (!formula.includes("x2") || Number.isFinite(x2[i]!))
    && g[i] !== "NA" && w[i]! > 0);
  if (rows.length !== eta.length || !(scale > 0)) return undefined;
  const dist = (raw.dist as string | undefined) ?? "gaussian";
  const logT = LOG_DISTS.includes(dist);
  const left = raw.left === undefined ? 0 : nums(raw.left)[0]!, right = raw.right === undefined ? Infinity : nums(raw.right)[0]!;
  const df = raw.parms === undefined ? 4 : nums(raw.parms)[0]!;
  const base = dist === "weibull" || dist === "exponential" || dist === "rayleigh" ? "extreme" : dist === "lognormal" || dist === "loggaussian" ? "gaussian" : dist === "loglogistic" ? "logistic" : dist;
  const logDensity = (z: number): number => base === "extreme" ? z - Math.exp(z) : base === "logistic" ? -Math.abs(z) - 2 * Math.log1p(Math.exp(-Math.abs(z)))
    : base === "gaussian" ? dnorm(z, { log: true }) : dt(z, df, { log: true });
  const logLower = (z: number): number => base === "extreme" ? (Math.exp(z) > 1e-8 ? Math.log(-Math.expm1(-Math.exp(z))) : z - Math.exp(z) / 2) : base === "logistic" ? (z < -700 ? z : -Math.log1p(Math.exp(-z)))
    : base === "gaussian" ? pnorm(z, { logP: true }) : pt(z, df, { logP: true });
  const logUpper = (z: number): number => base === "extreme" ? -Math.exp(z) : base === "logistic" ? (z > 700 ? -z : -Math.log1p(Math.exp(z))) : base === "gaussian" ? pnorm(z, { lowerTail: false, logP: true })
    : pt(z, df, { lowerTail: false, logP: true });
  const t = (v: number): number => (logT ? Math.log(v) : v);
  let ll = 0, low = 0;
  rows.forEach((i, k) => {
    const v = y[i]!;
    // (the log of the row's probability or density of z; the scale and the log-time terms added after)
    const term = v <= left ? logLower((t(left) - eta[k]!) / scale) : v >= right ? logUpper((t(right) - eta[k]!) / scale) : logDensity((t(v) - eta[k]!) / scale);
    low = Math.min(low, term);
    ll += w[i]! * (v > left && v < right ? term - Math.log(scale) - (logT ? Math.log(v) : 0) : term);
  });
  return { ll, low };
}
/** R's linear predictors of a tobit case from its coefficients (treatment contrasts: R's tobit ignores contrasts, NA as 0) */
function rLinearPredictors(c: FuzzCase): number[] {
  const d = c.input.data as In;
  const y = nums(d.y), x = nums(d.x), x2 = nums(d.x2), g = strs(d.g), wcol = nums(d.w);
  const formula = c.input.formula as string;
  const w = raw.weights === undefined ? y.map(() => 1) : typeof raw.weights === "string" ? wcol : nums(raw.weights);
  const b = nums(rv(c).coefficients).map((v) => (Number.isNaN(v) ? 0 : v)), names = strs(rv(c).names);
  const column = (n: string, i: number): number => n === "(Intercept)" ? 1 : n === "x" ? x[i]! : n === "x2" ? x2[i]! : /^g[a-c]$/.test(n) ? Number(g[i] === n.slice(1)) : NaN;
  return y.map((_, i) => i).filter((i) => Number.isFinite(y[i]!) && Number.isFinite(x[i]!) && (!formula.includes("x2") || Number.isFinite(x2[i]!)) && g[i] !== "NA" && w[i]! > 0)
    .map((i) => names.reduce((s, n, j) => (b[j] === 0 ? s : s + b[j]! * column(n, i)), 0));
}
/**
 * NEW-reg-82's check of the cause: at R's estimates a row's probability (or density) is out of the doubles (its log
 * below that of the smallest number, -744.4: R's floor applies there), or R's fit converged and its reported
 * log-likelihood is not the true one at its own estimates (within 1e-6). And rStats.js's side: where it converged, its
 * reported log-likelihood is the true one at its own estimates (within 1e-8) and not below that of R's estimates (where
 * the iterations ran out, both report the likelihood of the last accepted point with the next trial's estimates, as R)
 */
function rFloored(c: FuzzCase): boolean {
  raw = c.opts;
  const f = tobitFit(c);
  const rll = nums(rv(c).loglik)[1]!, rscale = nums(rv(c).scale)[0]!;
  if (f === undefined || !Number.isFinite(rll)) return false;
  const atR = tobitLoglikAt(c, rLinearPredictors(c), rscale);
  const atJs = tobitLoglikAt(c, f.linearPredictors, f.scale[0]!);
  if (atR === undefined || atJs === undefined) return false;
  const close = (a: number, b: number, tol: number): boolean => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  const ranOut = "Ran out of iterations and did not converge";
  const floored = atR.low < Math.log(Number.MIN_VALUE) || (!c.r.warnings.includes(ranOut) && !close(rll, atR.ll, 1e-6));
  if (!floored) return false;
  if (f.warnings.includes(ranOut)) return true;
  return close(f.loglik[1], atJs.ll, 1e-8) && f.loglik[1] >= atR.ll - 1e-8 * Math.max(1, Math.abs(atR.ll));
}

const KNOWN: KnownFuzz[] = [
  {
    fn: "tobit",
    when: (c) => has(c, "weightsExtreme") && nums(rv(c).loglik)[1]! > 1e6 && (tobitFit(c)?.loglik[1] ?? 0) > 1e6,
    reason: "D0987's kind (note): a weight of 1e8 on one row: the likelihood rises without bound as the scale falls and the heavy row is fitted exactly; both stop at different points of that spike (log-likelihoods of 5e8 to 7e8, scales near 1e-4)",
  },
  {
    fn: "betareg",
    when: (c) => c.opts.contrasts !== undefined && betaFit(c) !== undefined && agreesWith(c, (o) => { const { contrasts: _c, ...rest } = o; return rest; }),
    reason: "D1299's kind (NEW-reg-67) for betareg (design): R's betareg has no contrasts argument (passed on and ignored: R's names gb, gc under contr.sum); rStats.js applies them. (checked: rStats.js without contrasts agrees with R)",
  },
  {
    fn: "tobit",
    when: (c) => rFloored(c),
    reason: "D1300 (NEW-reg-82, r-inaccurate): R's survreg puts -200 for the log-likelihood of a row whose probability underflows (experiments/check1351-p3m-survprobe3.txt; a weight of 1e8 that makes the start's scale tiny, an outlier, x of extreme units), so its iterations climb a likelihood that is not the model's and stop elsewhere. (checked: R's reported log-likelihood is not the true one at its own estimates, computed here in log space; rStats.js's is at its own, and where it converged it is not below that of R's estimates.) Was BUG-reg-15 (rStats.js's NaN there: fixed)",
  },
  {
    fn: "tobit",
    when: (c) => c.r.warnings.includes("Ran out of iterations and did not converge") && (() => {
      const f = tobitFit(c);
      return f !== undefined && (raw = c.opts, uncensored(c).length) <= f.coefficients.filter(Number.isFinite).length + 1;
    })(),
    reason: "D0987's kind (note): no more uncensored responses than free parameters (the estimable coefficients and the scale): the likelihood is unbounded (the scale can fall to 0); R runs out of iterations and the two stop at different points",
  },
  ...["tobit"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "scaleTiny") && thrownBy(c) === "" && (/^(infinite argument in coxph\.wtest|missing value where TRUE\/FALSE needed)/.test(c.r.error ?? "")
      || (c.r.error === undefined && nums(rv(c).coefficients).every(Number.isNaN))),
    reason: "D0654's kind (r-fails): survreg on x times 1e-300 (with few rows or a constant response): R fails (\"infinite argument in coxph.wtest\", \"missing value where TRUE/FALSE needed\") or drops every column (all coefficients NA, \"Ran out of iterations and did not converge\"); rStats.js scales the columns",
  })),
  {
    fn: "summary.tobit",
    when: (c) => (has(c, "smallN") || SCALES.some((a) => has(c, a))) && /^(residual df = 0|there are aliased coefficients in the model)/.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "D1301 (NEW-reg-72, r-fails): AER's summary.tobit fails in its Wald test where a coefficient is NA (\"there are aliased coefficients in the model\": a level of g absent from a few rows, or x of extreme units dropped by survreg, D0654) or on a few rows (\"residual df = 0\"); rStats.js's tobitSummary gives the table (and the Wald test of the estimable coefficients)",
  },
  ...["betareg", "summary.betareg", "confint.betareg", "predict.betareg", "residuals.betareg"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^(non-finite value supplied by optim|the leading minor of order \d+ is not positive|missing value where TRUE\/FALSE needed)/.test(c.r.error ?? "") && betaFit(c) !== undefined
      && (betaDegenerate(c) || betaEquivariant(c)) && (c.fn === "betareg" || thrownBy(c) === ""),
    reason: "D1302 (NEW-reg-71, r-fails): betareg on x of extreme units (times 1e300, 1e-300, 2^-20) or x = 1e8 + x: R's optim of the starting values fails (\"non-finite value supplied by optim\", \"missing value where TRUE/FALSE needed\") or its covariance is not positive definite (\"the leading minor of order 2 is not positive\"); rStats.js does not depend on x's units nor shift (checked: its fit of x brought back has the same fitted means), or its fit is degenerate too (\"the Fisher scoring did not converge\", or as many parameters as rows)",
  })),
  ...["predict.betareg", "residuals.betareg"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "constant") && /^the response is constant/.test(thrownBy(c)),
    reason: "D0979 (design): a constant response: betareg's precision has no finite estimate (an error; R returns where its optimiser stops)",
  })),
  {
    fn: "tobit",
    when: (c) => /^initial iteration failed/.test(thrownBy(c)) && (raw = c.opts, new Set(uncensored(c)).size <= 1),
    reason: "D0653 (design): data with no uncensored response between left and right (or one value only: the scale is not estimable) fail with an initialization error; R returns where it stopped (NA coefficients, the start)",
  },
  {
    fn: "tobit",
    when: (c) => thrownBy(c) === "invalid control" && (() => {
      const k = (c.opts.control ?? {}) as In;
      const m = k.maxiter === undefined ? 1 : nums(k.maxiter)[0]!, rt = k["rel.tolerance"] === undefined ? 1 : nums(k["rel.tolerance"])[0]!;
      const tc = k["toler.chol"] === undefined ? 1 : nums(k["toler.chol"])[0]!;
      return !Number.isInteger(m) || m < 0 || rt < 0 || tc < 0;
    })(),
    reason: "D0653's kind (design): a negative or fractional control (maxiter, rel.tolerance, toler.chol) is an error; R's survreg takes them (rel.tolerance below 0 never converges, a fractional maxiter returns the start: experiments/check1351-p3h-tobitprobe1.txt; toler.chol 0 or below aliases no column that is not exactly aliased, and then R's fit stops short: experiments/check1351-p3l-tobitprobe1.txt)",
  },
  {
    fn: "tobit",
    when: (c) => /^contrasts can be applied only to factors with 2 or more levels/.test(thrownBy(c)) && (raw = c.opts, levelsUsed(c) < 2),
    reason: "D1299 (NEW-reg-68, design): rStats.js's factor levels are those of the rows used (its data frames hold strings, not R's factors with declared levels): a factor with one level among them is R's error for the contrasts of one level; R's data keep the declared levels a, b, c (the absent ones' coefficients NA)",
  },

  {
    fn: "tobit",
    when: (c) => {
      const k = (c.opts.control ?? {}) as In;
      if (k["toler.chol"] === undefined || !(nums(k["toler.chol"])[0]! >= 0.5)) return false;
      const f = tobitFit(c);
      if (f === undefined) return false;
      // a NaN coefficient of rStats.js where R's (by name, under treatment contrasts) is finite
      const v = rv(c), rn = strs(v.names ?? []), rb = nums(v.coefficients);
      return f.coefNames.some((n, j) => Number.isNaN(f.coefficients[j]!) && (n === "x" || n === "(Intercept)") && Number.isFinite(rb[rn.indexOf(n)]!));
    },
    reason: "D1303 (NEW-reg-69, design; unresolved): toler.chol sets which columns are aliased in both, on different scales: rStats.js's Cholesky pivots below toler.chol times the largest diagonal entry of the information are aliased (NaN coefficients); R's survreg aliases a column whose squared residual on the earlier columns, relative to its sum of squares, falls below about 1.2 toler.chol divided by the sum of the weights (not depending on the column's units: experiments/check1351-p3l-tobitprobe1-3.txt; the constant not settled in three probes, in the request to the outside reader), so at 0.5 or more rStats.js aliases columns that R keeps on 30 rows",
  },
  {
    fn: "tobit",
    when: (c) => {
      const k = (c.opts.control ?? {}) as In;
      if (k["toler.chol"] === undefined || !(nums(k["toler.chol"])[0]! >= 0.5)) return false;
      const f = tobitFit(c), v = rv(c);
      return f !== undefined && nums(v.coefficients).every(Number.isNaN) && f.coefficients.every(Number.isNaN) && f.loglik[1]! >= nums(v.loglik)[1]! - 1e-9 * Math.abs(f.loglik[1]!);
    },
    reason: "D1303's kind (NEW-reg-69) (r-inaccurate): a toler.chol of 0.5 or more on 3 to 5 rows: both alias every coefficient (R's threshold, about 1.2 toler.chol divided by the sum of the weights, is above every column's share there), and R's scale is not the maximum of its likelihood with no coefficient (rStats.js's log-likelihood is higher; R with maxiter 2 or without)",
  },
  {
    fn: "tobit",
    when: (c) => {
      const k = (c.opts.control ?? {}) as In;
      if (k["toler.chol"] === undefined || !(nums(k["toler.chol"])[0]! <= 0) || !has(c, "singular")) return false;
      const f = tobitFit(c), v = rv(c);
      const x2 = f?.coefficients[f.coefNames.indexOf("x2")];
      return f !== undefined && (x2 === 0 || Number.isNaN(x2)) && Number.isNaN(nums(v.coefficients)[strs(v.names ?? []).indexOf("x2")]!)
        && Math.abs(f.loglik[1]! - nums(v.loglik)[1]!) <= 1e-8 * Math.abs(f.loglik[1]!) && Math.abs(f.scale[0]! - nums(v.scale)[0]!) <= 1e-4 * f.scale[0]!;
    },
    reason: "D1303's kind (NEW-reg-69) (design): toler.chol 0 with x2 = 2 x exactly: rStats.js's zero tolerance leaves x2 in the fit at 0 (its start: no information of its own), R's survreg aliases it (NA; so does rStats.js where a column was dropped and the design's own basis shows the alias: #801, 1.49.2); the fits are the same (log-likelihood within 1e-8, the scale within 1e-4: #801 has 5 uncensored responses of 30 and a flat maximum, R's rel.tolerance 0 stopping at 30 iterations; with contr.sum, ignored by R, in another parameterization: NEW-reg-67)",
  },
  {
    fn: "tobit",
    when: (c) => {
      if (!has(c, "offset")) return false;
      const f = tobitFit(c);
      const v = rv(c);
      if (f === undefined || v.coefficients === undefined) return false;
      const rc = nums(v.coefficients), rl = nums(v.loglik);
      return f.loglik.every((l, j) => Math.abs(l - rl[j]!) <= 1e-7 * Math.abs(rl[j]!))
        && f.coefficients.every((b, j) => (Number.isNaN(b) && Number.isNaN(rc[j]!)) || Math.abs(b - rc[j]!) <= 1e-5 * Math.max(1, Math.abs(rc[j]!)));
    },
    reason: "D1110's kind (UNRESOLVED-reg-4 until 1.47.0, #998): a response of 1e8 plus small differences fitted with rel.tolerance 0.5: since 1.47.0 rStats.js's path is R's (a trial cut back from a worse one that improves on the last accepted point is taken without the convergence test, as R: experiments/w147/w3/c62-tobit-reltol.mts, at maxiter 1, 2, 3 and rel.tolerance 0.5, 0.1, 0.01 beside 36-tobit-iter.R); the weighted least-squares start keeps 7 digits of 1e8 plus small differences, so the stopped fits agree to 1e-5 (checked, the log-likelihoods to 1e-7)",
  },
  {
    fn: "tobit",
    when: (c) => LOG_DISTS.includes(c.opts.dist as string) && has(c, "offset") && (() => {
      const f = tobitFit(c);
      const rs = nums(rv(c).scale);
      return f !== undefined && f.scale.every((v) => v < 1e-5) && rs.every((v) => v < 1e-5);
    })(),
    reason: "D1303 (NEW-reg-70, note, D0987's kind): a log-scale distribution of a response near 1e8: log(1e8 + y) spreads over about 1e-8 of 18.42, so the fit is conditioned to about 1e-7 and the scale is near 1e-8; with tied responses the likelihood rises without bound as the scale falls (R's scales of 1e-9 to 1e-11 with \"Ran out of iterations and did not converge\" or a higher log-likelihood at a spike), and the two stop at different points",
  },
  {
    fn: "tobit",
    when: (c) => (raw = c.opts, levelsUsed(c) < 3 || c.opts.contrasts !== undefined) && (() => {
      const f = tobitFit(c);
      if (f === undefined) return false;
      const v = rv(c);
      const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
      return near(f.loglik[1]!, nums(v.loglik)[1]!) && f.scale.every((x, k) => near(x, nums(v.scale)[k]!));
    })(),
    reason: "D1299 (NEW-reg-68, design, with NEW-reg-67): the same fit in another parameterization: rStats.js's levels are those of the rows used (R keeps the declared levels a, b, c: with the baseline a absent R's gb and gc are aliased with the intercept) or rStats.js's contr.sum (R ignores contrasts); checked: the log-likelihoods and scales agree",
  },

  {
    fn: "tobit",
    when: (c) => SCALES.some((a) => has(c, a)) && (() => {
      const v = rv(c);
      const k = strs(v.names ?? []).indexOf("x");
      if (k < 0 || !Number.isNaN(nums(v.coefficients)[k]!)) return false;
      const f = tobitFit(c);
      return f !== undefined && Number.isFinite(f.coefficients[f.coefNames.indexOf("x")]!);
    })(),
    reason: "D0654 (r-fails): survreg drops x of extreme units (x times 1e300 or with 2^-20) without a warning (its coefficient NA, the others those of the model without it); rStats.js scales the columns and keeps x",
  },
  ...["tobit", "summary.tobit"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^'names' attribute \[\d+\] must be the same length as the vector/.test(c.r.error ?? "") && SCALES.some((a) => has(c, a)) && thrownBy(c) === "",
    reason: "D0654 (r-fails): survreg on a predictor of extreme units (x times 1e-300 or 2^-20 with the other axes) does not converge and fails with \"'names' attribute [k] must be the same length as the vector [2]\"; rStats.js scales the columns",
  })),
  // (last: it takes only the cases that no entry above explains)
  {
    fn: "tobit",
    when: (c) => {
      const k = (c.opts.control ?? {}) as In;
      const early = (k.maxiter !== undefined && nums(k.maxiter)[0]! <= 2) || (k["rel.tolerance"] !== undefined && nums(k["rel.tolerance"])[0]! >= 0.5);
      const chol = k["toler.chol"] !== undefined;
      return (c.opts.contrasts !== undefined || chol) && (early || (chol && nums(k["toler.chol"])[0] === 0 && has(c, "smallN")));
    },
    reason: "D1303, D1299 (design; UNRESOLVED-reg-3 and the rest of UNRESOLVED-reg-4 until 1.47.0): fits whose controls stop the iterations early (maxiter 2, rel.tolerance 0.5 or 2: the first trial within it) or with toler.chol 0, 0.5 or 2 (whose aliasing is on another scale in R, D1303) and contr.sum (which R's tobit ignores, D1299): another parameterization or another set of aliased columns gives another start and other steps, so the fits stop at other points (#287, #632, #886, #1041), or R aliases a column more on four rows with toler.chol 0 (#259: R's 2 coefficients, rStats.js's 3 with a higher log-likelihood). With R's settings (treatment contrasts, the default toler.chol) rStats.js's paths are R's (#287: 1309581 for R's 1309613 after one more iteration; experiments/w147/w3/c63-tobit-left.mts)",
  },
];

describe("tobit, betareg and their follow-up functions on covering arrays against R (fuzz1351-regression-tobit)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
    // (about 45 s alone since 1.35.1 P3/p3l: betareg's scoring no longer oscillates to maxit)
  });
});
