// Analysis of variance with an Error() term (several error strata): R's aov(y ~ treatment + Error(e), data) and the
// tables of summary() for it.
//
// Written for rStats.js (no ported code) from oracle/anova-behaviour.md ("Error strata"). The error model y ~ e is
// coded with contr.helmert and decomposed by the pivoting QR of src/linalg/qr.ts (rank and aliased columns as lm);
// its orthonormal Q, computed in double-double (src/models/ddLeastSquares.ts), splits the space of the observations
// into strata: the columns of each term of the error model orthogonal to the earlier ones, and the rest ("Within").
// In the coordinates of a stratum (Q'v restricted to it, which keeps lengths and inner products of the projections),
// the treatment columns whose projection has a squared length greater than 1e-14 times the column's own are kept, that
// is, those not orthogonal to the stratum up to rounding (R's aov compares the squared length with 1e-5 itself, which
// depends on the units: a covariate in small units lost its effect, and one in large units kept a projection that is
// rounding error; a threshold relative to the column's mean square instead dropped the small within-subject part of a
// covariate that varies mostly between subjects). Q is accurate to double-double, so the projection of a column
// lying in other strata is far below the threshold, and the projected response
// is fitted on them in order with the same pivoting QR (tolerance 1e-7) as lm; the effects give the sums of squares.

import { pf1 } from "../distributions/f.js";
import { ldexp, scaleToUnit } from "../internal/summary.js";
import { qr } from "../linalg/qr.js";
import { ddAdd, ddMul, type DD } from "../special/dd.js";
import { ddLeastSquares, ddLeastSquaresMulti, ddSumSquares } from "./ddLeastSquares.js";
import { termsOf, type FormulaNode, type ParsedFormula } from "./formula.js";
import type { LmFormulaOptions } from "./lm.js";
import type { DataFrame } from "./modelFrame.js";
import { design } from "./modelMatrix.js";
import { AOV_PERFECT_FIT, aovPerfectFit, rssWithinRounding } from "./anovaSequential.js";
import type { ScaledTable } from "./scaledTables.js";
import type { StrataState } from "./aovStrataTables.js";
import type { DataUsageResult } from "../internal/dataUsage.js";

/**
 * The table of one error stratum, as `summary(aov(...))` prints it.
 *
 * @category Linear models and ANOVA
 */
export interface AovStratum {
  /** `"Error: id"`, `"Error: id:W"`, `"Error: Within"`. */
  stratum: string;
  /** R's column names: `"Df"`, `"Sum Sq"`, `"Mean Sq"`, and `"F value"`, `"Pr(>F)"` when there are residuals. */
  colNames: string[];
  /** Row names: the labels of the terms in the stratum, then `"Residuals"` when its df is positive. */
  rowNames: string[];
  /** One array per row; NaN where R prints nothing. */
  table: number[][];
}

/**
 * Result of {@link aov} with an `Error()` term.
 *
 * @category Linear models and ANOVA
 */
export interface AovStrataFit extends DataUsageResult {
  /** The formula. */
  formula: string;
  /** Always true: the fit has error strata (pass it to {@link aovSummary}). */
  multistratum: true;
  /** The tables of the strata, in order (the intercept stratum included when the model has one). */
  strata: AovStratum[];
  /** 0-based indices of the rows of `data` used. */
  rows: number[];
  /** R's warnings, such as `Error() model is singular`. */
  warnings: string[];
  /** The tables of the strata with their sums of squares in the units of the fit: the effect sizes use them. R has no such element. */
  scaledTable?: ScaledTable[];
  /** The treatment design and the bases of the strata, from which `proj`, `modelTables` and `seContrast` compute. R has no such element. */
  strataState?: StrataState;
  /** The warnings of `summary()` that `aovSummary` gives (on a stratum fitted essentially perfectly). R has no such element. */
  summaryWarnings?: string[];
}

/** Squared length of a column's projection on a stratum, relative to its own, below which it is not in the stratum */
const STRATUM_TOL = 1e-14;

/** The squared lengths of the columns of a design that STRATUM_TOL refers to: see the call in the fit */
export function strataColumnSquares(cols: readonly (readonly number[])[]): number[] {
  const hasIntercept = cols.some((c) => c.every((v) => v === c[0] && v !== 0));
  return cols.map((c) => {
    const square = c.reduce((s, v) => s + v * v, 0);
    if (!hasIntercept || c.every((v) => v === c[0])) return square;
    const mean = c[0]! + c.reduce((s, v) => s + (v - c[0]!) / c.length, 0);
    return Math.max(c.reduce((s, v) => s + (v - mean) ** 2, 0), 1e-16 * square);
  });
}

/**
 * The table of a stratum: terms that have columns in it, then Residuals when its df is positive (twice: scaled back,
 * and as fitted), and whether summary.aov (R 4.6) finds the stratum fitted essentially perfectly
 */
function stratumTable(
  name: string,
  zy: readonly DD[],
  zcols: readonly (readonly DD[])[],
  assign: readonly number[],
  labels: readonly string[],
  columnSS: readonly number[],
  k: number,
  wy: readonly (readonly [number, number])[],
): [AovStratum, AovStratum, boolean] {
  // zy is the response scaled by 2^-k: F and p come from it, the sums of squares are scaled back by 2^2k (the second
  // table keeps them as fitted, for the effect sizes: see scaledTables.ts)
  const scaleBack = (v: number): number => ldexp(v, 2 * k);
  const dim = zy.length;
  const kept = zcols.flatMap((c, j) => (ddSumSquares(c)[0] > STRATUM_TOL * columnSS[j]! ? [j] : []));
  let rank = 0;
  let order: number[] = [];
  let qty: DD[] = zy.slice();
  // the fitted values of the stratum's regression, in its coordinates (0 without columns)
  const fitted = new Array<number>(dim).fill(0);
  if (kept.length > 0) {
    const q = qr(Array.from({ length: dim }, (_, i) => kept.map((j) => zcols[j]![i]![0])));
    rank = q.rank;
    order = q.pivot.slice(0, rank).map((k) => kept[k]!);
    const ls = ddLeastSquares(order.map((j) => zcols[j]!), zy);
    qty = ls.qty;
    order.forEach((j, c) => {
      for (let i = 0; i < dim; i++) fitted[i] = fitted[i]! + zcols[j]![i]![0] * ls.coef[c]![0];
    });
  }
  const terms: { term: number; df: number; ss: DD }[] = [];
  order.forEach((j, k) => {
    const t = assign[j]!;
    let row = terms.find((r) => r.term === t);
    if (row === undefined) terms.push((row = { term: t, df: 0, ss: [0, 0] }));
    row.df++;
    row.ss = ddAdd(row.ss, ddMul(qty[k]!, qty[k]!));
  });
  const rdf = dim - rank;
  let rss = ddSumSquares(qty, rank)[0];
  // summary.aov's test (R 4.6) on the residual sum of squares as computed. R's coordinates of a stratum (its basis of
  // the error model's space) differ from these; mean(f)^2 + var(f) lies between sum(f^2) / dim and sum(f^2) / (dim - 1)
  // in any basis, so only a fit within that factor of R's threshold can be judged otherwise
  const perfect = aovPerfectFit(fitted, rss, rdf);
  let rows = terms.filter((r) => r.term !== 0);
  // A residual sum of squares at the level of rounding (below 1e-24 times the sum of squares of the response wy, as in
  // anova and Anova: rssWithinRounding) is the residue of an exact fit in the stratum: it is taken as 0 (F = Inf),
  // with the sums of squares of the terms at that level (0 / 0: F = NaN). R keeps the residue (F = 2.9e33). Other
  // strata keep their bits
  if (rdf > 0 && rssWithinRounding(wy, rss)) {
    rss = 0;
    rows = rows.map((r) => (rssWithinRounding(wy, r.ss[0]) ? { ...r, ss: [0, 0] as DD } : r));
  }
  const rowNames = rows.map((r) => labels[r.term - 1]!);
  const build = (back: (v: number) => number): AovStratum => {
    if (rdf > 0) {
      const rms = rss / rdf;
      const table = rows.map(({ df, ss }) => {
        const f = ss[0] / df / rms;
        return [df, back(ss[0]), back(ss[0] / df), f, pf1(f, df, rdf, false, false)];
      });
      table.push([rdf, back(rss), back(rms), NaN, NaN]);
      return { stratum: `Error: ${name}`, colNames: ["Df", "Sum Sq", "Mean Sq", "F value", "Pr(>F)"], rowNames: [...rowNames, "Residuals"], table };
    }
    return {
      stratum: `Error: ${name}`,
      colNames: ["Df", "Sum Sq", "Mean Sq"],
      rowNames,
      table: rows.map(({ df, ss }) => [df, back(ss[0]), back(ss[0] / df)]),
    };
  };
  return [build(scaleBack), build((v) => v), perfect];
}

/**
 * The multistratum fit of `y ~ treatment + Error(e)`.
 *
 * @param treatment The right-hand side without the Error() term.
 * @param errorRhs The argument of Error().
 */
export function aovStrataFit(
  formula: string,
  parsed: ParsedFormula,
  treatment: FormulaNode | undefined,
  errorRhs: FormulaNode,
  data: DataFrame,
  options: LmFormulaOptions,
): AovStrataFit {
  if (options.weights !== undefined) throw new Error("weights are not supported in a multistratum aov() fit");
  // y ~ Error(id): no treatment terms, the intercept only
  const treatmentRhs: FormulaNode = treatment ?? { type: "num", value: 1, text: "1" };
  // (a contrast is for a variable of the formula without the Error() term: one only inside Error() is absent)
  const contrastVariables = termsOf({ response: parsed.response, rhs: treatmentRhs }, Object.keys(data)).variables;
  const dt = design(parsed, data, { ...options, dropUnusedLevels: true, contrastVariables }, treatmentRhs);
  if (dt.y === undefined) throw new TypeError("the formula has no response");
  // offset() terms: the strata of y - offset, as the fit without Error() (R's aov leaves the offset out here: D-offset,
  // 1.49.2)
  const offset = dt.offset;
  const y = offset === undefined ? dt.y : dt.y.map((v, i) => v - offset[i]!);
  // as R and the fit without Error() (#299: an infinite response gave NaN tables)
  if (y.some((v) => !Number.isFinite(v))) throw new RangeError("NA/NaN/Inf in 'y'");
  const de = design({ response: parsed.response, rhs: errorRhs }, data, {
    ...(options.levels === undefined ? {} : { levels: options.levels }),
    allContrasts: "contr.helmert",
    intercept: dt.terms.intercept,
    extraVariables: dt.terms.variables,
    extraCallsRhs: treatmentRhs,
    dropUnusedLevels: true,
  });
  const n = y.length;
  const warnings = [...dt.warnings, ...de.warnings.filter((w) => !dt.warnings.includes(w))];
  const pe = de.colNames.length;
  // each column of the error model divided by its own power of 2 (exact): the strata depend only on the space the
  // columns span, but the double-double decomposition squares them (a covariate around 1e-200 in Error() underflowed
  // and gave other strata); columns of 0 and 1 are unchanged
  const ecols = de.colNames.map((_, j) => scaleToUnit([de.x.map((r) => r[j]!)]).groups[0]!);
  const ex = de.x.map((_, i) => ecols.map((c) => c[i]!));
  const qe = pe > 0 ? qr(ex) : undefined;
  const re = qe?.rank ?? 0;
  if (re < pe) warnings.push("Error() model is singular");
  const kept = qe?.pivot.slice(0, re) ?? [];
  const toDD = (v: readonly number[]): DD[] => v.map((t): DD => [t, 0]);
  // each treatment column divided by its own power of 2 (exact): a stratum's sums of squares depend only on the space
  // the columns span, and the test of a column's projection is a ratio, but its squares overflowed for a covariate
  // around 1e200 and the term was dropped from every stratum
  const tcols = dt.colNames.map((_, j) => toDD(scaleToUnit([dt.x.map((r) => r[j]!)]).groups[0]!));
  // the response scaled by 2^-k (exact, src/internal/summary.ts), so that its sums of squares stay in range
  const { groups: scaledY, k: yScale } = scaleToUnit([y]);
  const { fit, qtv } = ddLeastSquaresMulti(
    kept.map((j) => toDD(ecols[j]!)),
    toDD(scaledY[0]!),
    tcols,
  );
  // the scaled response with weights 1, for the check of a residual sum of squares at the level of rounding
  const wy = scaledY[0]!.map((v) => [1, v] as const);
  // the squared length of each treatment column (the scale of its threshold in stratumTable): about its mean where the
  // model has an intercept, as the origin of a covariate (a time in seconds since 1970) does not change its strata; at
  // least the rounding of the column itself
  const columnSS = strataColumnSquares(tcols.map((c) => c.map(([v]) => v)));
  // the strata: positions of Q's columns by term of the error model, then the rest
  const groups: { name: string; idx: number[] }[] = [];
  kept.forEach((j, k) => {
    const a = de.assign[j]!;
    const name = a === 0 ? "(Intercept)" : de.terms.termLabels[a - 1]!;
    let g = groups.find((x) => x.name === name);
    if (g === undefined) groups.push((g = { name, idx: [] }));
    g.idx.push(k);
  });
  if (n > re) groups.push({ name: "Within", idx: Array.from({ length: n - re }, (_, i) => re + i) });
  const both = groups.map((g) =>
    stratumTable(
      g.name,
      g.idx.map((i) => fit.qty[i]!),
      qtv.map((c) => g.idx.map((i) => c[i]!)),
      dt.assign,
      dt.terms.termLabels,
      columnSS,
      yScale,
      wy,
    ),
  );
  const strata = both.map((b) => b[0]);
  const result: AovStrataFit = { formula, multistratum: true, strata, rows: dt.frame.rows, warnings };
  // for proj, modelTables and seContrast (aovStrataTables.ts): an orthonormal basis of each stratum in the space of
  // the observations (the error model's columns orthogonalised in the pivoted order, twice for accuracy), the rest Within
  const basis: number[][] = [];
  for (const j of kept) {
    const v = Array.from(ecols[j]!);
    for (let pass = 0; pass < 2; pass++) {
      for (const b of basis) {
        let c = 0;
        for (let i = 0; i < n; i++) c += b[i]! * v[i]!;
        for (let i = 0; i < n; i++) v[i]! -= c * b[i]!;
      }
    }
    let ss = 0;
    for (const t of v) ss += t * t;
    const norm = Math.sqrt(ss);
    basis.push(v.map((t) => t / norm));
  }
  // (the design without its function rowsOf, which the helpers do not use: plain data)
  const { rowsOf: _rowsOf, ...designData } = dt;
  result.strataState = {
    y: Array.from(y), x: dt.x.map((r) => Array.from(r)), assign: Array.from(dt.assign), termLabels: dt.terms.termLabels.slice(),
    colNames: dt.colNames.slice(), design: designData,
    strata: groups.map((g) => ({ name: g.name, basis: g.name === "Within" ? null : g.idx.map((k) => basis[k]!), dim: g.idx.length })),
  };
  result.scaledTable = both.map((b) => b[1]);
  // summary.aov's warning for the strata it summarises (not the intercept stratum), given by aovSummary
  if (both.some((b, i) => b[2] && groups[i]!.name !== "(Intercept)")) result.summaryWarnings = [AOV_PERFECT_FIT];
  return result;
}
