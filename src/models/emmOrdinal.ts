// Estimated marginal means of ordinal models (1.25.0): emmeans' support of clm, clmm and polr fits, the modes latent,
// linear.predictor, cum.prob, exc.prob, prob, mean.class and scale (with `rescale` for latent).
//
// Written for rStats.js (no ported code) from emmeans' documentation (the vignettes "models", group O, and
// "sophisticated", section "Ordinal models") and experiments/ordinal125-log.md (experiment 7).

import { design, type DesignContrast } from "./modelMatrix.js";
import { formulaInfoOf, predictionMatrix, predictionState } from "./formulaPredict.js";
import { ldexp } from "../internal/summary.js";
import { termsOf, type FormulaNode } from "./formula.js";
import type { DataFrame } from "./modelFrame.js";
import { clmFarLocation, clmFarScale, clmState, conditionedState, farScaleRow, independentColumns, newRows, type ClmResult } from "./clm.js";
import { clmmState, type ClmmResult } from "./clmm.js";
import { polrCoordinates, polrVcov, type PolrResult } from "./polr.js";
import { basisRow } from "./ordinalBasis.js";
import { linkCdf, linkLogCdf, linkLogDensity, type ClmLink } from "./clmCore.js";
import { nullBasisOf } from "./emmGrid.js";
import { dot } from "./emmLinalg.js";
import { unreported } from "../internal/warnings.js";
import { maxOf } from "../internal/extremes.js";
import { fittedLevelsOf } from "../internal/levels.js";

/**
 * The non-estimability test of new rows of a full location design (intercept included) whose columns `aliased` were
 * dropped: a row is not estimable when it is not orthogonal to the null basis of the training rows (emmeans' rule,
 * as rowInference's for lm)
 */
function nonEstimableBy(train: readonly (readonly number[])[], aliased: readonly boolean[], rowsOf: (nd: DataFrame) => number[][]): ((nd: DataFrame) => boolean[]) | undefined {
  if (!aliased.some(Boolean)) return undefined;
  const { basis, scales } = nullBasisOf(train, aliased);
  return (nd) => rowsOf(nd).map((l) => {
    if (l.some((v) => Number.isNaN(v))) return true;
    const ls = l.map((v, j) => v / scales[j]!);
    const size = maxOf(ls.map(Math.abs));
    return size > 0 && basis.some((nb) => Math.abs(dot(ls, nb)) > 1e-8 * size);
  });
}

/**
 * The scales of the reference grids of ordinal fits (emmeans' `mode` for clm, clmm and polr)
 *
 * @category Estimated marginal means
 */
export type OrdinalMode = "latent" | "linear.predictor" | "cum.prob" | "exc.prob" | "prob" | "mean.class" | "scale";
export const ORDINAL_MODES: readonly OrdinalMode[] = ["latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class", "scale"];

/** The rows of the three model matrices of new data in R's coefficients (kept columns only) */
export interface OrdinalRows {
  x: number[][];
  n: number[][];
  s: number[][];
  offset: number[];
  sOffset: number[];
  /** Where `x` and `n` are on one basis: the rows with the nominal part at its mean over the rows (mode "latent") */
  latent?: { x: number[][]; n: number[][] };
}

/** What the grid needs from an ordinal fit */
export interface OrdinalInfo {
  kind: "clm" | "clmm" | "polr";
  link: ClmLink;
  /** The thresholds' names ("1|2", ...): the levels of the pseudo-factor `cut` */
  cuts: string[];
  /** The response's name and its categories */
  response: string;
  categories: string[];
  /** The threshold structure (rows thresholds) and the number of its parameters */
  tJac: number[][];
  a: number;
  /** Positions in the coefficient vector of alpha (set c, parameter q), beta (r) and zeta (t) */
  alphaAt: (c: number, q: number) => number;
  betaAt: (r: number) => number;
  zetaAt: (t: number) => number;
  nN: number;
  pX: number;
  pS: number;
  /**
   * The coefficients are those of the fit's centred scale covariates (a scale covariate far from 0, see clmFarScale):
   * the rows' S is centred, and a location offset would have to be divided by exp(kappa)
   */
  centredScale?: boolean;
  /** The variables of the scale formula (the grid of mode "scale") */
  scaleRhs?: FormulaNode;
  /** Which rows of new data are not estimable from the location design (columns aliased within it) */
  nonEstimable?: (newdata: DataFrame) => boolean[];
  /** The rows of new data (scaleOnly: the scale part only, for mode "scale") */
  rows: (newdata: DataFrame, scaleOnly?: boolean) => OrdinalRows;
}

const LINK_NAMES: Record<ClmLink, string> = { logit: "logit", probit: "probit", cloglog: "cloglog", loglog: "loglog", cauchit: "cauchit" };
export const ordinalLinkName = (l: ClmLink): string => LINK_NAMES[l];

/** The pieces of an EmmModel for an ordinal fit, or undefined if the fit is not one */
export function ordinalParts(fit: object): {
  info: OrdinalInfo; bhat: number[]; coefNames: string[]; cov: number[][]; covExp: number[]; data: DataFrame; rows: number[];
  rhs: FormulaNode; terms: { label: string; variables: string[] }[];
  /** The case weights of those rows (the grid's frequencies are of the cases) */
  weights?: ArrayLike<number> & Iterable<number>;
  /** The fit's factor levels in its order (experiments/debug144-log.md E1) */
  xlevels: Record<string, readonly string[]>;
} | undefined {
  const given = clmState(fit);
  if (given !== undefined) {
    const f = fit as ClmResult, cs = conditionedState(f, given);
    const nAlpha = Object.keys(f.alpha).length;
    const freeIdx = f.coefNames.map((_, i) => i).filter((i) => cs.free[i]);
    const pos = (full: number): number => freeIdx.indexOf(full);
    const a = cs.problem.tJac[0]!.length;
    // a covariate far from 0: the model's grid is computed in the coordinates of the fit (centred columns, a basis of
    // nearly collinear ones), where exp(z zeta) and the thresholds stay in the range of a double and the variance of a
    // row is not the small difference of large terms
    const far = cs.oCentre === undefined && cs.problem.offset.every((o) => o === 0) ? clmFarScale(cs) : undefined;
    const inFit = far !== undefined || cs !== given || clmFarLocation(cs);
    const nAll = cs.nNames.length, xAll = cs.xNames.length;
    const info: OrdinalInfo = {
      kind: "clm", link: f.link, cuts: f.Theta.columns.slice(), response: cs.response, categories: f.yLevels.slice(),
      tJac: f.tJac, a,
      alphaAt: (c, q) => pos(cs.nKeep[c]! * a + q), betaAt: (r) => pos(nAlpha + cs.xKeep[r]!), zetaAt: (t) => pos(nAlpha + xAll + cs.sKeep[t]!),
      nN: cs.nKeep.length, pX: cs.xKeep.length, pS: cs.sKeep.length,
      ...(cs.scaleInfo === undefined ? {} : { scaleRhs: cs.scaleInfo.rhs }),
      rows: (nd, scaleOnly = false) => {
        const nRows = Object.values(nd)[0]?.length ?? 0;
        if (inFit && !scaleOnly) {
          const r = newRows(cs, nd);
          const latent = cs.basis === undefined || cs.nKeep.length < 2 ? undefined : newRows(cs, nd, true);
          return { ...(latent === undefined ? {} : { latent: { x: latent.X, n: latent.N } }), x: r.X, n: r.N, s: far === undefined ? r.S : r.S.map((v) => farScaleRow(far, v, cs.sExp)), offset: cs.oCentre === undefined ? r.offset : r.offset.map((v) => v + cs.oCentre!), sOffset: r.sOffset };
        }
        const pm = scaleOnly ? { x: Array.from({ length: nRows }, () => cs.xNames.map(() => 0).concat(cs.hasIntercept ? [0] : [])), offset: new Array<number>(nRows).fill(0) } : predictionMatrix(cs.location, nd);
        const x = pm.x.map((r) => cs.xKeep.map((j) => r[(cs.hasIntercept ? 1 : 0) + j]!));
        let n: number[][] = x.map(() => [1]);
        if (cs.nominalInfo !== undefined && !scaleOnly) {
          const pn = predictionMatrix(cs.nominalInfo, nd);
          n = pn.x.map((r) => { const row = cs.nominalInfo!.intercept ? r : [1, ...r]; return cs.nKeep.map((j) => row[j]!); });
        }
        let s: number[][] = x.map(() => []), sOffset = x.map(() => 0);
        if (cs.scaleInfo !== undefined) {
          const ps = predictionMatrix(cs.scaleInfo, nd);
          s = ps.x.map((r) => cs.sKeep.map((j) => r[(cs.scaleInfo!.intercept ? 1 : 0) + j]!));
          if (inFit) {
            // (mode "scale": the coefficients are those of the fit's columns, and nothing is taken out of a row)
            const exps = far?.sExp ?? cs.sExp;
            s = s.map((r) => { const own = r.map((v, t) => ldexp(v, -exps[t]!)); return far?.T === undefined ? own : own.map((_, k) => own.reduce((acc, v, t) => acc + v * far.T![t]![k]!, 0)); });
          }
          sOffset = ps.offset;
        }
        return { x, n, s, offset: pm.offset, sOffset };
      },
    };
    if (far !== undefined) info.centredScale = true;
    void nAll;
    {
      // estimability within the location design (columns aliased by the nominal part are estimable through it)
      const full = (nd: DataFrame): number[][] => predictionMatrix(cs.location, nd).x.map((r) => (cs.hasIntercept ? r : [1, ...r]));
      const train = full(atRows(cs.data, f.rows));
      const xcols = train[0]!.slice(1).map((_, j) => train.map((r) => r[j + 1]!));
      const keepX = independentColumns(xcols, [train.map(() => 1)]);
      const ne = nonEstimableBy(train, [false, ...xcols.map((_, j) => !keepX.includes(j))], full);
      if (ne !== undefined) info.nonEstimable = ne;
    }
    // the variables of all three formulas
    const parts: FormulaNode[] = [cs.location.rhs];
    if (cs.scaleInfo !== undefined) parts.push(cs.scaleInfo.rhs);
    if (cs.nominalInfo !== undefined) parts.push(cs.nominalInfo.rhs);
    const rhs = parts.reduce((l, r) => ({ type: "binary", op: "+", left: l, right: r }));
    const data = atRows(cs.data, f.rows);
    let bhat = f.coefficients.filter((_, i) => cs.free[i]), cov = cs.cov, covExp = cs.exps.slice();
    if (inFit) {
      // (the offsets of the rows are the data's: what the fit took out of them goes back into the thresholds)
      bhat = (far ?? cs).psi.map((v, i) => v + (i < a ? (cs.shift?.[i] ?? 0) * (cs.oCentre ?? 0) : 0));
      cov = (far ?? cs).vInternal;
      covExp = bhat.map(() => 0);
    }
    return {
      info, bhat, coefNames: f.coefNames.filter((_, i) => cs.free[i]),
      cov, covExp, data, rows: f.rows, weights: cs.problem.weights.map((w) => w * 2 ** cs.wExp), rhs,
      terms: cs.description.terms,
      xlevels: { ...cs.nominalInfo?.xlevels, ...cs.scaleInfo?.xlevels, ...cs.location.xlevels },
    };
  }
  const ms = clmmState(fit);
  if (ms !== undefined) {
    const f = fit as ClmmResult, { own } = ms;
    const a = f.tJac[0]!.length, pX = ms.xNames.length;
    const info: OrdinalInfo = {
      kind: "clmm", link: f.link, cuts: f.yLevels.slice(0, -1).map((l, j) => `${l}|${f.yLevels[j + 1]}`), response: ms.location.rhs === undefined ? "" : responseOf(f.formula),
      categories: f.yLevels.slice(), tJac: f.tJac, a, alphaAt: (_c, q) => q, betaAt: (r) => a + r, zetaAt: () => -1, nN: 1, pX, pS: 0,
      rows: (nd) => {
        const pm = predictionMatrix(ms.location, nd);
        // (by position: a level of a factor and a variable can give two columns one name)
        const raw = pm.x.map((r) => ms.xKeep.map((j) => r[j]!));
        // (on the coordinates of the fit where it has them)
        const x = own === undefined ? raw : raw.map((r) => basisRow({ mean: r.map(() => 0), T: own.T }, r.map((v, k) => ldexp(v - ms.xCentre[k]!, -ms.xExp[k]!))));
        return { x, n: x.map(() => [1]), s: x.map(() => []), offset: pm.offset, sOffset: x.map(() => 0) };
      },
    };
    {
      // (the thresholds are the constant of a formula without one: a level's column dropped for it is a combination of
      // the constant and the others)
      const has = ms.location.intercept, first = has ? 0 : 1;
      const full = (nd: DataFrame): number[][] => predictionMatrix(ms.location, nd).x.map((r) => (has ? r : [1, ...r]));
      const train = full(atRows(dataOfLocation(ms.location), f.rows));
      const ne = nonEstimableBy(train, train[0]!.map((_, j) => j > 0 && !ms.xKeep.includes(j - first)), full);
      if (ne !== undefined) info.nonEstimable = ne;
    }
    const k = ms.nFixed;
    return {
      info, bhat: own?.psi ?? f.coefficients.slice(), coefNames: f.coefNames.slice(),
      cov: own?.cov ?? ms.cov.slice(0, k).map((r) => r.slice(0, k)), covExp: own?.cov.map(() => 0) ?? ms.exps.slice(0, k),
      data: atRows(dataOfLocation(ms.location), f.rows), rows: f.rows, weights: ms.problem.weights, rhs: fixedRhs(ms.location.rhs),
      terms: termList(ms.location.rhs), xlevels: ms.location.xlevels,
    };
  }
  const p = fit as Partial<PolrResult>;
  if (p.model !== undefined && p.zeta !== undefined && typeof p.model.method === "string" && Array.isArray(p.model.responseLevels)) {
    const pf = fit as PolrResult, m = pf.model;
    const pX = m.columnNames.length, J = m.responseLevels.length;
    const link: ClmLink = m.method === "logistic" ? "logit" : (m.method as ClmLink);
    const tJac = Array.from({ length: J - 1 }, (_, j) => Array.from({ length: J - 1 }, (_, k) => (j === k ? 1 : 0)));
    // the offset argument of polr (not an offset() term) enters the grid as its mean, as glm's does
    let external = 0;
    if (m.externalOffset) {
      const train = design({ response: undefined, rhs: m.rhs }, atRows(polrData(pf), m.rows), { levels: fittedLevelsOf(m.factorLevels), contrasts: m.contrasts as Record<string, DesignContrast>, ...predictionState(fit) }).offset;
      external = m.offset.reduce((s, v, i) => s + v - (train?.[i] ?? 0), 0) / m.offset.length;
    }
    // The columns the fit kept, by position in the design without its intercept (a level of a factor and a variable can
    // give two columns one name); by name for a fit stored without the positions
    const keptOf = (names: readonly string[]): number[] => m.columns ?? m.columnNames.map((nm) => names.indexOf(nm));
    // (nearly collinear columns, a date and its square: the grid is computed on the columns made orthogonal, where the
    // variance of a row is not the small difference of large terms)
    const own = polrCoordinates(pf);
    const info: OrdinalInfo = {
      kind: "polr", link, cuts: Object.keys(pf.zeta), response: m.response, categories: m.responseLevels.slice(), tJac, a: J - 1,
      alphaAt: (_c, q) => pX + q, betaAt: (r) => r, zetaAt: () => -1, nN: 1, pX, pS: 0,
      rows: (nd) => {
        const d = design({ response: undefined, rhs: m.rhs }, nd, { levels: fittedLevelsOf(m.factorLevels), contrasts: m.contrasts as Record<string, DesignContrast>, ...predictionState(fit) });
        const first = d.terms.intercept ? 1 : 0;
        const cols = keptOf(d.colNames.slice(first));
        const raw = d.x.map((r) => cols.map((j) => r[first + j]!)), x = own === undefined ? raw : raw.map(own.row);
        const off = x.map((_, i) => (d.offset?.[i] ?? 0) + external);
        return { x, n: x.map(() => [1]), s: x.map(() => []), offset: off, sOffset: x.map(() => 0) };
      },
    };
    {
      const fullRows = (nd: DataFrame): { x: number[][]; names: string[] } => {
        const d = design({ response: undefined, rhs: m.rhs }, nd, { levels: fittedLevelsOf(m.factorLevels), contrasts: m.contrasts as Record<string, DesignContrast>, ...predictionState(fit) });
        return { x: d.terms.intercept ? d.x : d.x.map((r) => [1, ...r]), names: d.terms.intercept ? d.colNames : ["(Intercept)", ...d.colNames] };
      };
      const tr = fullRows(atRows(polrData(pf), m.rows));
      const kept = keptOf(tr.names.slice(1));
      const ne = nonEstimableBy(tr.x, tr.names.map((_, j) => j > 0 && !kept.includes(j - 1)), (nd) => fullRows(nd).x);
      if (ne !== undefined) info.nonEstimable = ne;
    }
    const v = unreported(() => polrVcov(pf)), names = v.rows.slice();
    const data = atRows(polrData(pf), m.rows);
    return {
      info, bhat: own?.bhat ?? [...Object.values(pf.coefficients), ...Object.values(pf.zeta)], coefNames: names, cov: own?.cov ?? v.values, covExp: v.rows.map(() => 0),
      data, rows: m.rows, weights: m.weights, rhs: m.rhs, terms: termList(m.rhs), xlevels: m.factorLevels,
    };
  }
  return undefined;
}


function responseOf(formula: string): string {
  return formula.slice(0, formula.indexOf("~")).trim();
}

function fixedRhs(rhs: FormulaNode): FormulaNode {
  return rhs;
}

function termList(rhs: FormulaNode): { label: string; variables: string[] }[] {
  const t = termsOf({ response: undefined, rhs }, []);
  return t.terms.map((tt, k) => ({ label: t.termLabels[k]!, variables: tt.map((v) => t.variables[v]!) }));
}

function dataOfLocation(info: { data?: DataFrame }): DataFrame {
  if (info.data === undefined) throw new TypeError("the fit has no data");
  return info.data;
}

function polrData(fit: PolrResult): DataFrame {
  const info = formulaInfoOf(fit);
  if (info?.data === undefined) throw new TypeError("emmeans: the polr fit's data are not available (not a fit returned by polr)");
  return info.data;
}

function atRows(data: DataFrame, rows: readonly number[]): DataFrame {
  const n = Object.values(data)[0]?.length ?? 0;
  return Object.fromEntries(Object.entries(data).filter(([, c]) => c.length === n).map(([k, col]) => [k, col instanceof Float64Array ? Float64Array.from(rows, (i) => col[i]!) : rows.map((i) => (col as ArrayLike<unknown>)[i] as never)])) as DataFrame;
}

/** One grid row's quantities: the thresholds' predictors η_j = (θ_j − xβ − o)/σ and their gradients in the coefficients */
function etas(info: OrdinalInfo, b: readonly number[], r: OrdinalRows, i: number, scaleBar?: { value: number; grad: number[] }): { eta: number[]; grad: number[][] } {
  const P = b.length, m = info.tJac.length;
  const x = r.x[i]!, nr = r.n[i]!;
  let lin = r.offset[i]!;
  for (let k = 0; k < info.pX; k++) lin += x[k]! * b[info.betaAt(k)]!;
  let ls = r.sOffset[i]!;
  const sg = new Array<number>(P).fill(0);
  if (scaleBar !== undefined) { ls = scaleBar.value; scaleBar.grad.forEach((v, j) => { sg[j] = v; }); }
  else {
    for (let t = 0; t < info.pS; t++) { ls += r.s[i]![t]! * b[info.zetaAt(t)]!; sg[info.zetaAt(t)] = r.s[i]![t]!; }
  }
  const sigma = Math.exp(ls);
  const eta: number[] = [], grad: number[][] = [];
  for (let j = 0; j < m; j++) {
    let th = 0;
    const g = new Array<number>(P).fill(0);
    for (let c = 0; c < info.nN; c++) for (let q = 0; q < info.a; q++) {
      const coef = nr[c]! * info.tJac[j]![q]!;
      if (coef === 0) continue;
      th += coef * b[info.alphaAt(c, q)]!;
      g[info.alphaAt(c, q)] = g[info.alphaAt(c, q)]! + coef / sigma;
    }
    for (let k = 0; k < info.pX; k++) g[info.betaAt(k)] = g[info.betaAt(k)]! - x[k]! / sigma;
    const e = (th - lin) / sigma;
    for (let q = 0; q < P; q++) if (sg[q] !== 0) g[q] = g[q]! - e * sg[q]!;
    eta.push(e);
    grad.push(g);
  }
  return { eta, grad };
}

/**
 * The estimates and gradients of each grid row for a mode (pseudo = the level of `cut` or of the response on each
 * row), or the linear functions (linear: latent without scale, linear.predictor without scale, scale)
 */
export function ordinalRowsFor(
  info: OrdinalInfo, mode: OrdinalMode, b: readonly number[], rows: OrdinalRows, pseudo: readonly (string | undefined)[],
  rescale: readonly [number, number],
): { linear: true; linfct: number[][]; offset: number[] } | { linear: false; values: number[]; jac: number[][] } {
  const nRows = rows.x.length, P = b.length, m = info.tJac.length, J = m + 1;
  // (a scale model of offset() terms only has no coefficients, but its offset still divides eta)
  const hasScale = info.pS > 0 || rows.sOffset.some((v) => v !== 0);
  // the grid average of the nominal rows (latent) and of the log scale (latent with scale)
  const nBar = Array.from({ length: info.nN }, (_, c) => rows.n.reduce((s, r) => s + r[c]!, 0) / nRows);
  if (mode === "scale") {
    return {
      linear: true, offset: rows.sOffset.slice(),
      linfct: rows.s.map((sr) => { const l = new Array<number>(P).fill(0); sr.forEach((v, t) => { l[info.zetaAt(t)] = v; }); return l; }),
    };
  }
  if (mode === "latent") {
    // (on a basis of the nominal and location columns together: the rows with the nominal part at its mean)
    const at = rows.latent ?? { x: rows.x, n: rows.x.map(() => nBar) };
    // xβ + o − mean_j θ_j (nominal effects at their grid average), / exp(the grid average of the log scale)
    const base = (i: number): { v: number; g: number[] } => {
      const g = new Array<number>(P).fill(0);
      let v = rows.offset[i]!;
      for (let k = 0; k < info.pX; k++) { v += at.x[i]![k]! * b[info.betaAt(k)]!; g[info.betaAt(k)] = at.x[i]![k]!; }
      for (let c = 0; c < info.nN; c++) for (let q = 0; q < info.a; q++) {
        const coef = (at.n[i]![c]! * info.tJac.reduce((s, row) => s + row[q]!, 0)) / m;
        v -= coef * b[info.alphaAt(c, q)]!;
        g[info.alphaAt(c, q)] = g[info.alphaAt(c, q)]! - coef;
      }
      return { v, g };
    };
    if (!hasScale) {
      return { linear: true, linfct: rows.x.map((_, i) => base(i).g.map((v) => v * rescale[1])), offset: rows.x.map((_, i) => rescale[0] + rescale[1] * rows.offset[i]!) };
    }
    const sgrad = new Array<number>(P).fill(0);
    let sbar = 0;
    for (let i = 0; i < nRows; i++) {
      sbar += rows.sOffset[i]! / nRows;
      for (let t = 0; t < info.pS; t++) { sbar += (rows.s[i]![t]! * b[info.zetaAt(t)]!) / nRows; sgrad[info.zetaAt(t)] = sgrad[info.zetaAt(t)]! + rows.s[i]![t]! / nRows; }
    }
    const e = Math.exp(-sbar);
    const values: number[] = [], jac: number[][] = [];
    for (let i = 0; i < nRows; i++) {
      const { v, g } = base(i);
      values.push(rescale[0] + rescale[1] * v * e);
      jac.push(g.map((gj, j) => rescale[1] * (gj * e - v * e * sgrad[j]!)));
    }
    return { linear: false, values, jac };
  }
  const cutIndex = (i: number): number => info.cuts.indexOf(pseudo[i]!);
  if (mode === "linear.predictor" && !hasScale) {
    const linfct: number[][] = [], offset: number[] = [];
    for (let i = 0; i < nRows; i++) {
      const { grad } = etas(info, b, rows, i);
      linfct.push(grad[cutIndex(i)]!);
      offset.push(-rows.offset[i]!);
    }
    return { linear: true, linfct, offset };
  }
  const values: number[] = [], jac: number[][] = [];
  for (let i = 0; i < nRows; i++) {
    const { eta, grad } = etas(info, b, rows, i);
    const F = (j: number): { v: number; g: number[] } => {
      if (j < 0) return { v: 0, g: new Array<number>(P).fill(0) };
      if (j >= m) return { v: 1, g: new Array<number>(P).fill(0) };
      const f = Math.exp(linkLogDensity(eta[j]!, info.link));
      return { v: linkCdf(eta[j]!, info.link), g: grad[j]!.map((x) => f * x) };
    };
    if (mode === "linear.predictor") { const j = cutIndex(i); values.push(eta[j]!); jac.push(grad[j]!); continue; }
    if (mode === "cum.prob") { const r = F(cutIndex(i)); values.push(r.v); jac.push(r.g); continue; }
    if (mode === "exc.prob") {
      const j = cutIndex(i);
      const f = Math.exp(linkLogDensity(eta[j]!, info.link));
      values.push(Math.exp(linkLogCdf(eta[j]!, info.link, true)));
      jac.push(grad[j]!.map((x) => -f * x));
      continue;
    }
    if (mode === "prob") {
      const k = info.categories.indexOf(pseudo[i]!);
      const up = F(k), lo = F(k - 1);
      values.push(up.v - lo.v);
      jac.push(up.g.map((v, j) => v - lo.g[j]!));
      continue;
    }
    // mean.class: Σ_k k P_k = J − Σ_{j<J} F_j
    let v = J;
    const g = new Array<number>(P).fill(0);
    for (let j = 0; j < m; j++) { const r = F(j); v -= r.v; r.g.forEach((x, q) => { g[q] = g[q]! - x; }); }
    values.push(v);
    jac.push(g);
  }
  return { linear: false, values, jac };
}

/** The covariance of rows J b (cov in 2^(−e_a − e_b) cov_ab form) */
export function jacobianCovariance(jac: readonly (readonly number[])[], cov: readonly (readonly number[])[], covExp: readonly number[]): number[][] {
  const Js = jac.map((r) => r.map((v, j) => ldexp(v, -covExp[j]!)));
  return Js.map((ri) => Js.map((rj) => {
    let s = 0;
    for (let a = 0; a < ri.length; a++) { if (ri[a] === 0) continue; for (let c = 0; c < rj.length; c++) s += ri[a]! * cov[a]![c]! * rj[c]!; }
    return s;
  }));
}
