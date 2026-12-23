// Frailty terms of coxph's formula (1.26.0): survival's `frailty(g)`, `frailty.gamma(g, ...)` and
// `frailty.gaussian(g, ...)` — a random effect per level of g as a penalized Cox model, with the variance θ fixed
// (`theta`), chosen to give a degrees of freedom (`df`), by AIC (`method = "aic"`), or estimated by the gamma
// frailty's marginal likelihood (`"em"`) or the gaussian frailty's REML-type equation (`"reml"`).
//
// Written for rStats.js (no ported code) from oracle/survival126-behaviour.md (experiments/survival126-log.md, the
// help page of frailty read as documentation) and the published methods: Therneau, Grambsch and Pankratz (2003),
// "Penalized survival models and frailty", JCGS 12, 156-175; Therneau and Grambsch (2000), chapter 9; Ripatti and
// Palmgren (2000), Biometrics 56, 1016-1022. For given θ the penalized partial likelihood PL(β, b) − p(b) is maximised
// by Newton-Raphson (penalizedCox.ts): the gaussian penalty is b'b/(2θ) (R reports b'b/(2θ) + (q/2) log(2πθ)), the
// gamma one Σ (e^b − b − 1)/θ (log 5.3). The gamma frailty's I-likelihood is PPL + Σ_j [log Γ(ν + d_j) − log Γ(ν) +
// ν log ν − (ν + d_j) log(ν + d_j)] + Σ d_j, ν = 1/θ, d_j the events of level j (log 5.4). With `sparse` (R's
// default for more than 5 levels) the elements of the information between two frailty coefficients are taken as 0
// (as coxme's sparse approximation).

import { dot } from "../internal/denseHelpers.js";
import { cholFactor, hasFarColumn, stratumBasis } from "./coxph.js";
import { covarianceOfDesign, ILL_CONDITIONED, rowOnBasis } from "./designBasis.js";
import { solveUpper } from "./mixedBasis.js";
import { pchisq } from "../distributions/chisq.js";
import { qnorm } from "../distributions/normal.js";
import { lgamma } from "../special/gamma.js";
import { localMin } from "../optim/localmin.js";
import { unirootCore } from "../numerics/integrate.js";
import type { Expr } from "./formulaExpr.js";
import {
  dropSparse,
  evaluatePenalizedCox,
  factorStructured,
  inverseBlock,
  inverseDiagonal,
  solveStructured,
  type PenalizedCoxData,
  type StructuredFactor,
  type StructuredMatrix,
} from "./penalizedCox.js";
import { mergeTiedTimes } from "./tiedTimes.js";

type Call = Extract<Expr, { t: "call" }>;

/** A frailty term as written */
export interface FrailtySpec {
  label: string;
  distribution: "gamma" | "gaussian";
  method: "em" | "reml" | "aic" | "df" | "fixed";
  theta?: number;
  df?: number;
  /** true, false, or the number of levels above which the sparse computation is used */
  sparse: boolean | number;
  eps: number;
}

const matchArg = (v: string, choices: readonly string[], what: string): string => {
  const hits = choices.filter((c) => c.startsWith(v));
  if (v === "" || hits.length !== 1) throw new RangeError(`'${what}' should be one of ${choices.map((c) => `"${c}"`).join(", ")}`);
  return hits[0]!;
};

/** The options of a frailty() call (its first argument is the grouping, read by the caller) */
export function frailtySpec(call: Call, label: string): FrailtySpec {
  let distribution: "gamma" | "gaussian" = call.fn === "frailty.gaussian" ? "gaussian" : "gamma";
  let method: string | undefined;
  let theta: number | undefined;
  let df: number | undefined;
  let sparse: boolean | number | undefined;
  let eps = 1e-5;
  const value = (e: Expr): number | string | boolean => {
    if (e.t === "num") return e.v;
    if (e.t === "str") return e.v;
    if (e.t === "bool") return e.v;
    if (e.t === "name" && (e.v === "TRUE" || e.v === "T")) return true;
    if (e.t === "name" && (e.v === "FALSE" || e.v === "F")) return false;
    if (e.t === "un" && e.op === "-" && e.arg.t === "num") return -e.arg.v;
    throw new RangeError(`frailty(): unsupported argument value in '${label}'`);
  };
  const names = ["distribution", "theta", "df", "method", "sparse", "eps"];
  call.args.slice(1).forEach((a, i) => {
    let name = a.name;
    if (name === undefined) {
      // (positional: frailty(x, distribution), frailty.gamma(x, sparse, theta, df, eps, method))
      name = call.fn === "frailty" ? (i === 0 ? "distribution" : undefined) : ["sparse", "theta", "df", "eps", "method"][i];
      if (name === undefined) throw new RangeError(`frailty(): too many unnamed arguments in '${label}'`);
    } else name = matchArg(name, names, "argument");
    const v = value(a.value);
    switch (name) {
      case "distribution":
        if (call.fn !== "frailty") throw new RangeError(`${call.fn}(): unused argument 'distribution'`);
        distribution = matchArg(String(v), ["gamma", "gaussian", "t"], "distribution") as "gamma" | "gaussian";
        if ((distribution as string) === "t") throw new RangeError("the t frailty is not supported (gamma and gaussian are)");
        break;
      case "theta":
        theta = Number(v);
        break;
      case "df":
        df = Number(v);
        break;
      case "method":
        method = String(v);
        break;
      case "sparse":
        sparse = typeof v === "boolean" ? v : Number(v);
        break;
      case "eps":
        eps = Number(v);
        break;
    }
  });
  const methods = distribution === "gamma" ? ["em", "aic", "df", "fixed"] : ["reml", "aic", "df", "fixed"];
  let m = method === undefined ? undefined : matchArg(method, methods, "method");
  if (theta !== undefined && df !== undefined) throw new RangeError("only one of 'theta' and 'df' may be given");
  if (theta !== undefined) {
    if (!(theta >= 0 && Number.isFinite(theta))) throw new RangeError("Invalid value for theta");
    m ??= "fixed";
  }
  if (df !== undefined) {
    if (!(df > 0 && Number.isFinite(df))) throw new RangeError("Invalid value for df");
    m ??= "df";
  }
  m ??= methods[0]!;
  if (m === "fixed" && theta === undefined) throw new RangeError("method 'fixed' needs theta");
  if (m === "df" && df === undefined) throw new RangeError("method 'df' needs df");
  return { label, distribution, method: m as FrailtySpec["method"], ...(theta === undefined ? {} : { theta }), ...(df === undefined ? {} : { df }), sparse: sparse ?? 5, eps };
}

/**
 * The frailty part of a coxph fit.
 *
 * @category Survival analysis
 */
export interface CoxphFrailty {
  /** The term's label, such as `"frailty(litter)"`. */
  term: string;
  /** The frailty's distribution. */
  distribution: "gamma" | "gaussian";
  /** How θ was chosen. */
  method: "em" | "reml" | "aic" | "df" | "fixed";
  /** The variance of the random effect. */
  theta: number;
  /** The levels of the grouping. */
  levels: string[];
  /** The random coefficients (log frailties), one per level (R's `frail`). */
  frail: number[];
  /** The term's degrees of freedom. */
  df: number;
  /** The term's Wald test: chi-squared, degrees of freedom (`df`), upper tail (R's printout). */
  chisq: number;
  /** The upper chi-squared tail of `chisq` on `df`. */
  pValue: number;
  /** The penalty at the solution (R's `penalty[2]`: b'b/(2θ) + (q/2) log(2πθ) gaussian, Σ (e^b − b − 1)/θ gamma). */
  penalty: number;
  /** The gamma frailty's marginal log likelihood (R's "I-likelihood"); NaN for the gaussian frailty. */
  iLoglik: number;
  /** Whether the sparse computation was used. */
  sparse: boolean;
  /** Outer iterations (the values of θ tried) and the inner Newton-Raphson iterations in all (R's `iter`). */
  iter: [number, number];
}

/** What the frailty fit returns to coxph's formula interface */
export interface FrailtyFitResult {
  coefficients: number[];
  /** The variance of the fixed coefficients (H⁻¹) */
  var: number[][];
  /** H⁻¹ I H⁻¹ of the fixed coefficients (R's `var2`) */
  var2: number[][];
  /** Degrees of freedom of each fixed coefficient (var2 / var) */
  coefDf: number[];
  /** Standard errors of the fixed coefficients (from the scaled variance) */
  se: number[];
  loglik: [number, number];
  linearPredictors: number[];
  means: number[];
  n: number;
  nevent: number;
  frailty: CoxphFrailty;
  /** The likelihood-ratio test 2 (PL − null) on the total df */
  logtest: { statistic: number; df: number; pValue: number };
  warnings: string[];
}

/**
 * The fit of a Cox model with one frailty term (internal): rows used, sorted inside
 *
 * @param x fixed covariates (rows used), possibly without columns
 * @param codes the level of each row
 */
export function fitFrailty(
  time: readonly number[],
  status: readonly number[],
  x: readonly (readonly number[])[],
  codes: readonly number[],
  levels: readonly string[],
  spec: FrailtySpec,
  options: { start?: readonly number[]; strata?: readonly number[]; weights?: readonly number[]; ties?: "efron" | "breslow"; confLevel?: number } = {},
): FrailtyFitResult {
  const n = time.length;
  const p = x[0]?.length ?? 0;
  const q = levels.length;
  const m = q + p;
  const strata = options.strata ?? new Array<number>(n).fill(0);
  let mTime: number[];
  let mStart: number[] | undefined;
  if (options.start === undefined) mTime = mergeTiedTimes(time);
  else {
    const merged = mergeTiedTimes([...options.start, ...time]);
    mStart = merged.slice(0, n);
    mTime = merged.slice(n);
  }
  const order = Array.from({ length: n }, (_, k) => k).sort((a, b) => strata[a]! - strata[b]! || mTime[a]! - mTime[b]! || a - b);
  const w = options.weights ?? new Array<number>(n).fill(1);
  // centring and scaling of the fixed covariates (as coxph: weighted means, mean absolute deviations)
  const means = new Array<number>(p).fill(0);
  const scales = new Array<number>(p).fill(1);
  let totalW = 0;
  for (const v of w) totalW += v;
  for (let j = 0; j < p; j++) {
    const col = x.map((r) => r[j]!);
    if (col.every((v) => v === 0 || v === 1 || v === -1)) continue;
    let s = 0;
    col.forEach((v, i) => (s += (options.start === undefined ? w[i]! : 1) * v));
    const mu = s / (options.start === undefined ? totalW : n);
    let a = 0;
    col.forEach((v, i) => (a += (options.start === undefined ? w[i]! : 1) * Math.abs(v - mu)));
    means[j] = mu;
    scales[j] = a === 0 ? 1 : (options.start === undefined ? totalW : n) / a;
  }
  const data: PenalizedCoxData = {
    time: order.map((k) => mTime[k]!),
    ...(mStart === undefined ? {} : { start: order.map((k) => mStart![k]!) }),
    event: order.map((k) => status[k] === 1),
    weight: order.map((k) => w[k]!),
    stratumEnd: order.map((k, r) => r === n - 1 || strata[order[r + 1]!] !== strata[k]),
    x: order.map((k) => x[k]!.map((v, j) => (v - means[j]!) * scales[j]!)),
    z: order.map((k) => ({ cols: [codes[k]!], vals: [1] })),
    offset: new Array<number>(n).fill(0),
    q,
    p,
    efron: (options.ties ?? "efron") === "efron",
  };
  let nevent = 0;
  for (const e of data.event) if (e) nevent++;
  if (nevent === 0) throw new RangeError("coxph: a frailty term needs events (there are none)");
  const dj = new Array<number>(q).fill(0);
  order.forEach((k, r) => data.event[r] && (dj[codes[k]!]! += w[k]!));
  const sparse = spec.sparse === true || (typeof spec.sparse === "number" && q > spec.sparse);
  const flags = Array.from({ length: m }, (_, j) => sparse && j < q);
  const gamma = spec.distribution === "gamma";
  const nullEv = evaluatePenalizedCox(data, new Float64Array(m), false);
  // nearly collinear covariates (x + I(x^2) of a calendar year) are fitted in their orthogonal basis, as coxph's
  const design = p > 1 && hasFarColumn(x) ? stratumBasis(data, means.map((m, j) => m * scales[j]!)) : undefined;
  if (design !== undefined && design.smallest < ILL_CONDITIONED) {
    const { basis, centre } = design;
    const kept = Array.from({ length: p }, (_, j) => j).filter((j) => !basis.aliased.has(j));
    const q = new Array<number[]>(n);
    order.forEach((k, r) => (q[k] = kept.map((j) => basis.q[r]![j]!)));
    const fit = fitFrailty(time, status, q, codes, levels, spec, options);
    const at = (j: number): number => kept.indexOf(j);
    // a coefficient or a covariance of the basis's columns as one of all the columns (0 for the aliased ones)
    const widen = (v: readonly number[]): number[] => means.map((_, j) => (at(j) < 0 || Number.isNaN(v[at(j)]!) ? 0 : v[at(j)]!));
    const square = (v: readonly number[][]): number[][] =>
      covarianceOfDesign(basis.r, means.map((_, j) => (at(j) < 0 ? means.map(() => 0) : widen(v[at(j)]!)))).map((row, i) => row.map((e, j) => e * scales[i]! * scales[j]!));
    const g = widen(fit.coefficients),
      var_ = square(fit.var),
      var2 = square(fit.var2),
      coefDf = var_.map((row, j) => (row[j]! > 0 ? var2[j]![j]! / row[j]! : 0)),
      df = coefDf.reduce((a, b) => a + b, 0) + fit.frailty.df,
      constant = fit.means.reduce((sum, m, j) => sum + m * (Number.isNaN(fit.coefficients[j]!) ? 0 : fit.coefficients[j]!), 0);
    const lp = fit.linearPredictors.slice();
    order.forEach((k, r) => (lp[k]! += constant + dot(rowOnBasis(basis.r, centre[r]!), g)));
    return {
      ...fit,
      coefficients: solveUpper(basis.r, g).map((b, j) => (var_[j]![j]! > 0 ? b * scales[j]! : NaN)),
      var: var_,
      var2,
      coefDf,
      se: var_.map((row, j) => Math.sqrt(row[j]!)),
      means,
      linearPredictors: lp,
      logtest: { statistic: fit.logtest.statistic, df, pValue: pchisq(fit.logtest.statistic, df, { lowerTail: false }) },
    };
  }
  // a fixed column that is constant or a combination of the others (the pivots of its information below 2^-39 of the
  // largest, coxph's rule) is left out of the fit and reported as coxph reports it: coefficient NaN, se and variance 0.
  // Without this the structured factorisation gave it a pivot of 0 and the whole fit was lost
  if (p > 0) {
    const info = evaluatePenalizedCox(data, new Float64Array(m), true, flags).info!;
    const nd = info.dense.length;
    const at = Array.from({ length: p }, (_, j) => info.dense.indexOf(q + j));
    const block = at.map((a) => at.map((b) => info.dd[a * nd + b]!));
    cholFactor(block, 2 ** -39);
    const kept = Array.from({ length: p }, (_, j) => j).filter((j) => block[j]![j]! > 0);
    if (kept.length < p) {
      const r = fitFrailty(time, status, x.map((row) => kept.map((j) => row[j]!)), codes, levels, spec, options);
      const widen = <T,>(v: readonly T[], fill: T): T[] => Array.from({ length: p }, (_, j) => (kept.includes(j) ? v[kept.indexOf(j)]! : fill));
      const square = (v: readonly number[][]): number[][] => widen(v.map((row) => widen(row, 0)), new Array<number>(p).fill(0));
      return { ...r, coefficients: widen(r.coefficients, NaN), se: widen(r.se, 0), coefDf: widen(r.coefDf, 0), var: square(r.var), var2: square(r.var2), means };
    }
  }

  /** The penalty, its gradient and its Hessian's diagonal at b (θ > 0) */
  const penalty = (b: ArrayLike<number>, theta: number): { value: number; grad: Float64Array; hess: Float64Array } => {
    const grad = new Float64Array(q);
    const hess = new Float64Array(q);
    let value = 0;
    for (let j = 0; j < q; j++) {
      const v = b[j]!;
      if (gamma) {
        const e = Math.exp(v);
        value += (Math.expm1(v) - v) / theta;
        grad[j] = Math.expm1(v) / theta;
        hess[j] = e / theta;
      } else {
        value += (v * v) / (2 * theta);
        grad[j] = v / theta;
        hess[j] = 1 / theta;
      }
    }
    return { value, grad, hess };
  };
  interface Inner {
    coef: Float64Array<ArrayBufferLike>;
    pl: number;
    ppl: number;
    pen: number;
    hess: Float64Array;
    /** factor of the (approximate) penalized information */
    factor: StructuredFactor;
    /** the (approximate) unpenalized information */
    info: StructuredMatrix;
    iterations: number;
  }
  let warm: Float64Array<ArrayBufferLike> = new Float64Array(m);
  let innerTotal = 0;
  let unconverged = false;
  const exact = !sparse || m <= 400;
  /** The fit at θ (θ = 0: the model without the frailty, b = 0) */
  const inner = (theta: number): Inner => {
    let coef = warm.slice();
    if (theta === 0) for (let j = 0; j < q; j++) coef[j] = 0;
    const active = theta > 0;
    const value = (c: Float64Array<ArrayBufferLike>) => {
      const ev = evaluatePenalizedCox(data, c, true, exact ? [] : flags);
      const pn = active ? penalty(c, theta) : { value: 0, grad: new Float64Array(q), hess: new Float64Array(q).fill(1) };
      return { ev, pn, ppl: ev.loglik - pn.value };
    };
    let cur = value(coef);
    let iterations = 0;
    let lastDec = Infinity;
    for (;;) {
      const info = cur.ev.info!;
      const pinfo: StructuredMatrix = { ...info, diag: info.diag.slice(), dd: info.dd.slice(), sd: info.sd.slice() };
      const nd = pinfo.dense.length;
      pinfo.sparse.forEach((j, k) => j < q && (pinfo.diag[k]! += cur.pn.hess[j]!));
      pinfo.dense.forEach((j, a) => j < q && (pinfo.dd[a * nd + a]! += cur.pn.hess[j]!));
      // θ = 0: b is held at 0, so it is not a parameter. Its rows and columns leave the information (the diagonal
      // stays): the fixed coefficients' variance is that of the model without the term, not the Schur complement
      // over b
      if (!active) {
        const dense = pinfo.dense;
        pinfo.sd.fill(0);
        for (let a = 0; a < nd; a++) for (let b = 0; b < nd; b++) if (a !== b && (dense[a]! < q || dense[b]! < q)) pinfo.dd[a * nd + b] = 0;
      }
      const g = cur.ev.grad.slice();
      if (active) for (let j = 0; j < q; j++) g[j]! -= cur.pn.grad[j]!;
      else for (let j = 0; j < q; j++) g[j] = 0;
      const factor = factorStructured(pinfo, q);
      const step = solveStructured(factor, g);
      if (!active) for (let j = 0; j < q; j++) step[j] = 0;
      let dec = 0;
      for (let j = 0; j < m; j++) dec += step[j]! * g[j]!;
      // (the convergence test of coxme's inner loop: a small step relative to the coefficients, or the decrement at
      // its rounding with a small step)
      let maxRel = 0;
      for (let j = 0; j < m; j++) maxRel = Math.max(maxRel, Math.abs(step[j]!) / (1 + Math.abs(coef[j]!)));
      const tiny = 1e-24 * (1 + Math.abs(cur.ppl));
      const ok = maxRel <= 1e-11 || (!(dec > tiny) && maxRel <= 1e-6) || (dec < 1e-16 * (1 + Math.abs(cur.ppl)) && dec >= lastDec && maxRel <= 1e-6) || !Number.isFinite(dec);
      if (!ok && iterations >= 200) unconverged = true;
      const done = ok || iterations >= 200;
      if (done) {
        // the approximate (sparse) informations at the solution
        const uinfo = sparse && exact ? dropSparse(info, flags) : info;
        const pi2 = sparse && exact ? dropSparse(pinfo, flags) : pinfo;
        innerTotal += iterations;
        if (theta > 0) warm = coef;
        return { coef, pl: cur.ev.loglik, ppl: cur.ppl, pen: cur.pn.value, hess: cur.pn.hess, factor: sparse && exact ? factorStructured(pi2, q) : factor, info: uinfo, iterations };
      }
      lastDec = dec;
      let t = 1;
      let moved = false;
      for (let h = 0; h < 60 && !moved; h++) {
        const next = coef.map((c, j) => c + t * step[j]!);
        const nv = value(next);
        if (Number.isFinite(nv.ppl) && nv.ppl >= cur.ppl - 1e-14 * Math.abs(cur.ppl)) {
          coef = next;
          cur = nv;
          moved = true;
        }
        t /= 2;
      }
      if (!moved) lastDec = 0;
      iterations++;
    }
  };
  /** The frailty term's degrees of freedom at a fit: q − tr(V_bb P''), P'' the penalty's Hessian */
  const termDf = (r: Inner, theta: number): number => {
    if (theta === 0) return 0;
    const vd = inverseDiagonal(r.factor);
    let tr = 0;
    for (let j = 0; j < q; j++) tr += vd[j]! * r.hess[j]!;
    return q - tr;
  };
  const iLoglik = (r: Inner, theta: number): number => {
    if (!gamma) return NaN;
    let s = r.ppl;
    if (theta === 0) return r.pl;
    const nu = 1 / theta;
    for (let j = 0; j < q; j++) {
      const d = dj[j]!;
      s += lgamma(nu + d) - lgamma(nu) + nu * Math.log(nu) - (nu + d) * Math.log(nu + d) + d;
    }
    return s;
  };
  // the outer search for θ (on log θ; θ = 0 compared at the end where it can be the optimum)
  let outer = 0;
  let theta: number;
  const at = (lt: number): Inner => {
    outer++;
    return inner(Math.exp(lt));
  };
  if (spec.method === "fixed") theta = spec.theta!;
  else if (spec.method === "em") {
    const f = (lt: number): number => -iLoglik(at(lt), Math.exp(lt));
    const best = maximiseLog(f, gamma ? 0 : 0);
    theta = best.theta;
    // (the boundary: θ = 0 when the maximum found is not above its value beyond rounding)
    if (iLoglik(inner(0), 0) >= -best.value - 1e-12 * Math.abs(best.value)) theta = 0;
  } else if (spec.method === "aic") {
    // AIC: 2 (PL − df), df the frailty term's (R's history, log 5.7)
    const crit = (r: Inner, th: number): number => r.pl - termDf(r, th);
    const f = (lt: number): number => -crit(at(lt), Math.exp(lt));
    const best = maximiseLog(f, 0);
    theta = best.theta;
    const r0 = inner(0);
    if (crit(r0, 0) >= -best.value - 1e-12 * Math.abs(best.value)) theta = 0;
  } else if (spec.method === "df") {
    const target = spec.df!;
    if (target >= q) throw new RangeError(`df = ${target} is not below the number of levels (${q})`);
    const g = (lt: number): number => termDf(at(lt), Math.exp(lt)) - target;
    let lo = -10;
    let hi = 5;
    while (g(lo) > 0 && lo > -700) lo -= 10;
    while (g(hi) < 0 && hi < 700) hi += 5;
    theta = Math.exp(unirootCore(g, lo, hi, { tol: 1e-13, maxiter: 500 }).root);
  } else {
    // REML (gaussian): θ = (b'b + tr(V_bb)) / q at the fixed point (log 5.5)
    const g = (lt: number): number => {
      const r = at(lt);
      const vd = inverseDiagonal(r.factor);
      let s = 0;
      for (let j = 0; j < q; j++) s += r.coef[j]! * r.coef[j]! + vd[j]!;
      return Math.log(s / q) - lt;
    };
    let lo = Math.log(1e-4);
    let hi = Math.log(10);
    if (g(lo) <= 0) theta = 0;
    else {
      while (g(hi) > 0 && hi < 700) hi += 2;
      theta = Math.exp(unirootCore(g, lo, hi, { tol: 1e-13, maxiter: 500 }).root);
    }
  }
  unconverged = false;
  const fit = inner(theta);
  const warnings: string[] = unconverged ? ["the Newton-Raphson iterations did not converge: a coefficient may be infinite"] : [];
  function var2Of(r: Inner, cols: Float64Array[]): number[][] {
    // (H⁻¹ I H⁻¹)_ab = c_a' I c_b with c the columns of H⁻¹
    const mult = (c: Float64Array): Float64Array => {
      const s = r.info;
      const out = new Float64Array(m);
      const nd = s.dense.length;
      s.sparse.forEach((j, k) => {
        out[j]! += s.diag[k]! * c[j]!;
        s.dense.forEach((jd, a) => {
          out[j]! += s.sd[k * nd + a]! * c[jd]!;
          out[jd]! += s.sd[k * nd + a]! * c[j]!;
        });
      });
      s.dense.forEach((ja, a) => s.dense.forEach((jb, b) => (out[ja]! += s.dd[a * nd + b]! * c[jb]!)));
      return out;
    };
    const ic = cols.map(mult);
    return cols.map((_, a) => cols.map((cb, b) => {
      let v = 0;
      for (let j = 0; j < m; j++) v += ic[a]![j]! * cb[j]!;
      void b;
      return v;
    }));
  }
  const idx = Array.from({ length: p }, (_, j) => q + j);
  const cols = idx.map((j) => {
    const e = new Float64Array(m);
    e[j] = 1;
    return solveStructured(fit.factor, e);
  });
  const vScaled = idx.map((_, a) => idx.map((j) => cols[a]![j]!));
  const v2Scaled = var2Of(fit, cols);
  const coefficients = Array.from({ length: p }, (_, j) => fit.coef[q + j]! * scales[j]!);
  const varF = vScaled.map((row, a) => row.map((v, b) => v * scales[a]! * scales[b]!));
  const var2 = v2Scaled.map((row, a) => row.map((v, b) => v * scales[a]! * scales[b]!));
  const coefDf = vScaled.map((row, a) => v2Scaled[a]![a]! / row[a]!);
  // (from the scaled variance: that of a covariate of 1e300 is 1e−600, below the doubles)
  const se = vScaled.map((row, a) => Math.sqrt(row[a]!) * scales[a]!);
  const df = termDf(fit, theta);
  // the term's Wald test: b' (V_bb)⁻¹ b, with (V_bb)⁻¹ = H_bb − H_bβ H_ββ⁻¹ H_βb (log 5.6)
  const frail = Array.from({ length: q }, (_, j) => fit.coef[j]!);
  let chisq = 0;
  if (theta > 0) {
    if (sparse) {
      // (with the sparse computation R's variance of the frailty coefficients is its diagonal only, log 5.6)
      const vd = inverseDiagonal(fit.factor);
      for (let j = 0; j < q; j++) chisq += (frail[j]! * frail[j]!) / vd[j]!;
    } else {
      const Vbb = inverseBlock(fit.factor, Array.from({ length: q }, (_, j) => j));
      chisq = quadInverse(Vbb, frail);
    }
  }
  // linear predictors (centred, as coxph's): X β − mean·β + b
  let centre = 0;
  for (let j = 0; j < p; j++) centre += coefficients[j]! * means[j]!;
  const lp = Array.from({ length: n }, (_, i) => {
    let e = -centre + frail[codes[i]!]!;
    for (let j = 0; j < p; j++) e += x[i]![j]! * coefficients[j]!;
    return e;
  });
  const totalDf = coefDf.reduce((a, b) => a + b, 0) + df;
  const stat = 2 * (fit.pl - nullEv.loglik);
  const pen0 = gamma || theta === 0 ? 0 : (q / 2) * Math.log(2 * Math.PI * theta);
  const penR = gamma ? fit.pen : fit.pen + pen0;
  void qnorm;
  return {
    coefficients,
    var: varF,
    var2,
    coefDf,
    loglik: [nullEv.loglik, fit.pl],
    linearPredictors: lp,
    means,
    n,
    nevent,
    frailty: {
      term: spec.label,
      distribution: spec.distribution,
      method: spec.method,
      theta,
      levels: levels.slice(),
      frail,
      df,
      chisq,
      pValue: pchisq(chisq, df, { lowerTail: false }),
      penalty: penR,
      iLoglik: iLoglik(fit, theta),
      sparse,
      iter: [outer, innerTotal],
    },
    logtest: { statistic: stat, df: totalDf, pValue: pchisq(stat, totalDf, { lowerTail: false }) },
    se,
    warnings,
  };
}

/** b' A⁻¹ b for a symmetric positive (semi)definite A (Cholesky; pivots below a tolerance dropped) */
function quadInverse(A: readonly number[][], b: readonly number[]): number {
  const k = A.length;
  const L = A.map((r) => r.slice());
  let top = 0;
  for (let i = 0; i < k; i++) top = Math.max(top, L[i]![i]!);
  const tol = top * 1e-12;
  const keep: boolean[] = [];
  for (let j = 0; j < k; j++) {
    let d = L[j]![j]!;
    for (let e = 0; e < j; e++) if (keep[e]) d -= L[j]![e]! * L[j]![e]!;
    keep.push(d > tol);
    if (!keep[j]) continue;
    L[j]![j] = Math.sqrt(d);
    for (let i = j + 1; i < k; i++) {
      let s = L[i]![j]!;
      for (let e = 0; e < j; e++) if (keep[e]) s -= L[i]![e]! * L[j]![e]!;
      L[i]![j] = s / L[j]![j]!;
    }
  }
  const y = new Array<number>(k).fill(0);
  let s = 0;
  for (let i = 0; i < k; i++) {
    if (!keep[i]) continue;
    let v = b[i]!;
    for (let e = 0; e < i; e++) if (keep[e]) v -= L[i]![e]! * y[e]!;
    y[i] = v / L[i]![i]!;
    s += y[i]! * y[i]!;
  }
  return s;
}

/** The maximum of −f over log θ (a bracket grown from 0, then Brent's localmin to full precision) */
function maximiseLog(f: (lt: number) => number, start: number): { theta: number; value: number } {
  const grid = [-12, -8, -5, -3, -2, -1, 0, 1, 2, 3, 5].map((g) => g + start);
  let bi = 0;
  const vals = grid.map(f);
  vals.forEach((v, i) => v < vals[bi]! && (bi = i));
  let lo = grid[Math.max(0, bi - 1)]!;
  let hi = grid[Math.min(grid.length - 1, bi + 1)]!;
  if (bi === grid.length - 1) {
    while (f(hi + 2) < f(hi) && hi < 700) hi += 2;
    hi += 2;
  }
  if (bi === 0) lo -= 20;
  const r = localMin(f, lo, hi, 1e-10);
  return { theta: Math.exp(r.x), value: r.fx };
}
