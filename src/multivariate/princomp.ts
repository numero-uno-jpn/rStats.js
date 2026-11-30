// Multivariate basics: R's mahalanobis, cov.wt, cov2cor, princomp (with its summary and predict), and varimax and
// promax on their own (stats).
//
// Written for rStats.js from R's help pages and the textbook definitions, checked against R's output
// (experiments/core129-log.md, section 3). princomp uses the covariance with divisor n (the maximum-likelihood
// estimate), as its help page says; the eigenvectors' signs are not defined, and rStats.js orients each column so
// that its largest absolute element is positive (Choice 4 of oracle/core129-behaviour.md; R's signs come from LAPACK).
import { eigen } from "../linalg/eigen.js";
import type { MatrixInput } from "../linalg/matrix.js";
import { solve } from "../linalg/solve.js";
import { promaxRotation, varimaxRotation } from "../descriptive/factanal.js";
import type { Sample } from "../htest/types.js";

function rowsOf(x: MatrixInput | Sample, fn: string): number[][] {
  const first = (x as ArrayLike<unknown>)[0];
  const rows = typeof first === "number" || x.length === 0 ? [Array.from(x as ArrayLike<number>)] : Array.from(x as MatrixInput, (r) => Array.from(r));
  const p = rows[0]?.length ?? 0;
  if (rows.some((r) => r.length !== p)) throw new RangeError(`${fn}: the rows must have the same length`);
  return rows;
}

/**
 * Options for {@link mahalanobis}.
 *
 * @category Multivariate analysis
 */
export interface MahalanobisOptions {
  /** `cov` is already the inverse of the covariance matrix. Default `false`. */
  inverted?: boolean;
}

/**
 * Squared Mahalanobis distances (x - center)' cov^-1 (x - center) of the rows of `x` (a vector is one row). Equivalent
 * to R's `mahalanobis()`. `center` `false` means no centring.
 *
 * @example
 * ```ts
 * mahalanobis([[1, 2], [3, 1]], [2, 1.5], [[1, 0.2], [0.2, 0.5]]); // [2.0652, 2.0652]
 * ```
 *
 * @throws RangeError for mismatched dimensions or a singular `cov`.
 * @category Multivariate analysis
 */
export function mahalanobis(x: MatrixInput | Sample, center: Sample | false, cov: MatrixInput, options: MahalanobisOptions = {}): number[] {
  const rows = rowsOf(x, "mahalanobis");
  const p = rows[0]?.length ?? 0;
  const c = center === false ? new Array<number>(p).fill(0) : Array.from(center);
  if (c.length !== p || cov.length !== p) throw new RangeError("mahalanobis: 'x', 'center' and 'cov' must have the same number of columns");
  const inv = options.inverted === true ? cov.map((r) => Array.from(r)) : solve(cov);
  return rows.map((r) => {
    const d = r.map((v, j) => v - c[j]!);
    let s = 0;
    for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) s += d[i]! * inv[i]![j]! * d[j]!;
    return s;
  });
}

/**
 * Options for {@link covWt}.
 *
 * @category Multivariate analysis
 */
export interface CovWtOptions {
  /** Non-negative weights of the rows (scaled to sum 1). Default: equal weights. */
  wt?: Sample;
  /** Also return the correlation matrix. Default `false`. */
  cor?: boolean;
  /** `true` (default): centre at the weighted means; `false`: no centring; or the centre to use. */
  center?: boolean | Sample;
  /** `"unbiased"` (default): divide by 1 - sum(w^2) (w the scaled weights); `"ML"`: the maximum-likelihood estimate. */
  method?: "unbiased" | "ML";
}

/**
 * Result of {@link covWt}.
 *
 * @category Multivariate analysis
 */
export interface CovWtResult {
  /** The weighted covariance matrix. */
  cov: number[][];
  /** The centre used (`false` without centring, as R's 0). */
  center: number[] | false;
  /** The number of rows. */
  nObs: number;
  /** The weights scaled to sum 1, when weights were given. */
  wt?: number[];
  /** The correlation matrix, with `cor: true`. */
  cor?: number[][];
}

/**
 * Weighted covariance (and correlation) matrix of the rows of `x`. Equivalent to R's `cov.wt()`. The weights are
 * scaled to sum 1; the unbiased estimate divides the weighted cross-products by 1 - sum(w^2).
 *
 * @example
 * ```ts
 * covWt([[1, 2], [2, 3], [4, 3]], { wt: [1, 2, 1] }).cov;
 * ```
 *
 * @throws RangeError for negative weights or weights that do not sum to a positive number.
 * @category Multivariate analysis
 */
export function covWt(x: MatrixInput, options: CovWtOptions = {}): CovWtResult {
  const rows = rowsOf(x, "covWt");
  const n = rows.length, p = rows[0]?.length ?? 0;
  const method = options.method ?? "unbiased";
  if (method !== "unbiased" && method !== "ML") throw new RangeError("covWt: 'method' must be \"unbiased\" or \"ML\"");
  let w: number[];
  if (options.wt !== undefined) {
    const raw = Array.from(options.wt);
    if (raw.length !== n) throw new RangeError("length of 'wt' must equal the number of rows in 'x'");
    if (raw.some((v) => !(v >= 0))) throw new RangeError("weights must be non-negative and not all zero");
    const s = raw.reduce((a, b) => a + b, 0);
    if (!(s > 0)) throw new RangeError("weights must be non-negative and not all zero");
    w = raw.map((v) => v / s);
  } else w = new Array<number>(n).fill(1 / n);
  const centerOpt = options.center ?? true;
  let center: number[] | false;
  if (centerOpt === true) center = Array.from({ length: p }, (_, j) => rows.reduce((a, r, i) => a + w[i]! * r[j]!, 0));
  else if (centerOpt === false) center = false;
  else {
    center = Array.from(centerOpt);
    if (center.length !== p) throw new RangeError("length of 'center' must equal the number of columns in 'x'");
  }
  const c = center === false ? new Array<number>(p).fill(0) : center;
  const d = rows.map((r) => r.map((v, j) => v - c[j]!));
  const div = method === "ML" ? 1 : 1 - w.reduce((a, v) => a + v * v, 0);
  const cov = Array.from({ length: p }, (_, j) => Array.from({ length: p }, (_, k) => d.reduce((a, r, i) => a + w[i]! * r[j]! * r[k]!, 0) / div));
  const out: CovWtResult = { cov, center, nObs: n };
  if (options.wt !== undefined) out.wt = w;
  if (options.cor === true) out.cor = cov2cor(cov);
  return out;
}

/**
 * The correlation matrix of a covariance matrix: V_ij / sqrt(V_ii V_jj), with exact 1 on the diagonal. Equivalent to
 * R's `cov2cor()`.
 *
 * @example
 * ```ts
 * cov2cor([[4, 2], [2, 9]]); // [[1, 0.3333], [0.3333, 1]]
 * ```
 *
 * @category Multivariate analysis
 */
export function cov2cor(V: MatrixInput): number[][] {
  const p = V.length;
  if (V.some((r) => r.length !== p)) throw new RangeError("'V' is not a square numeric matrix");
  const s = V.map((r, i) => 1 / Math.sqrt(r[i]!));
  return V.map((r, i) => Array.from(r, (v, j) => (i === j ? 1 : s[i]! * v * s[j]!)));
}

/**
 * Options for {@link princomp}.
 *
 * @category Multivariate analysis
 */
export interface PrincompOptions {
  /** Use the correlation matrix (the variables scaled to unit variance). Default `false`. */
  cor?: boolean;
  /** A covariance matrix to use instead of the data's (then `x` may be `null` and there are no scores). */
  covmat?: MatrixInput;
  /** Return the scores. Default `true`. */
  scores?: boolean;
}

/**
 * Result of {@link princomp}.
 *
 * @category Multivariate analysis
 */
export interface PrincompResult {
  /** The standard deviations of the components (the square roots of the eigenvalues). */
  sdev: number[];
  /** The loadings: the eigenvectors as columns (variables x components), each oriented so that its largest absolute element is positive. */
  loadings: number[][];
  /** The centring (NaN with a given covmat). */
  center: number[];
  /** The scaling: 1, or the standard deviations (divisor n) with `cor`. */
  scale: number[];
  /** The number of rows (NaN with a given covmat). */
  nObs: number;
  /** The scores (rows x components), when there are data and `scores` is not false. */
  scores?: number[][];
}

/** Each column of the eigenvectors with its largest absolute element positive (Choice 4) */
function orient(vectors: number[][]): number[][] {
  const p = vectors.length, k = vectors[0]?.length ?? 0;
  const sign = Array.from({ length: k }, (_, j) => {
    let best = 0;
    for (let i = 0; i < p; i++) if (Math.abs(vectors[i]![j]!) > Math.abs(best)) best = vectors[i]![j]!;
    return best < 0 ? -1 : 1;
  });
  return vectors.map((r) => r.map((v, j) => v * sign[j]!));
}

/**
 * Principal components analysis by the eigenvectors of the covariance (divisor n) or correlation matrix. Equivalent
 * to R's `princomp()`. The loadings' signs are fixed by making each column's largest absolute element positive (R's
 * are LAPACK's, so they can differ by sign).
 *
 * @example
 * ```ts
 * const pc = princomp([[2.1, 1.0], [3.4, 0.7], [1.9, 1.5], [5.2, 2.2], [4.4, 1.9]]);
 * pc.sdev; // the components' standard deviations
 * ```
 *
 * @throws RangeError for fewer rows than columns, or a covariance matrix that is not non-negative definite.
 * @category Multivariate analysis
 */
export function princomp(x: MatrixInput | null, options: PrincompOptions = {}): PrincompResult {
  let cv: number[][];
  let center: number[], nObs: number;
  const rows = x === null ? undefined : rowsOf(x, "princomp");
  if (options.covmat !== undefined) {
    cv = options.covmat.map((r) => Array.from(r));
    const p = cv.length;
    if (cv.some((r) => r.length !== p)) throw new RangeError("'covmat' is not a valid covariance matrix");
    center = new Array<number>(p).fill(NaN);
    nObs = NaN;
  } else {
    if (rows === undefined) throw new RangeError("princomp: give 'x' or 'covmat'");
    const n = rows.length, p = rows[0]?.length ?? 0;
    if (n < p) throw new RangeError("'princomp' can only be used with more units than variables");
    const c = covWt(rows, { method: "ML" });
    cv = c.cov;
    center = c.center as number[];
    nObs = n;
  }
  const p = cv.length;
  let scale = new Array<number>(p).fill(1);
  if (options.cor === true) {
    scale = cv.map((r, i) => Math.sqrt(r[i]!));
    if (scale.some((s) => !(s > 0))) throw new RangeError("cannot use 'cor = TRUE' with a constant variable");
    cv = cov2cor(cv);
  }
  const e = eigen(cv, { symmetric: true });
  if (e.values.some((v) => v < -10 * Number.EPSILON * Math.abs(e.values[0]!))) throw new RangeError("covariance matrix is not non-negative definite");
  const sdev = e.values.map((v) => Math.sqrt(Math.max(v, 0)));
  const loadings = orient(e.vectors!);
  const out: PrincompResult = { sdev, loadings, center, scale, nObs };
  if (rows !== undefined && options.scores !== false && options.covmat === undefined) out.scores = princompScores(out, rows);
  return out;
}

function princompScores(fit: PrincompResult, rows: number[][]): number[][] {
  const p = fit.loadings.length;
  return rows.map((r) => {
    if (r.length !== p) throw new RangeError("princompPredict: 'newdata' does not have the same number of columns as the data");
    const z = r.map((v, j) => (v - fit.center[j]!) / fit.scale[j]!);
    return fit.loadings[0]!.map((_, k) => z.reduce((a, v, j) => a + v * fit.loadings[j]![k]!, 0));
  });
}

/**
 * The scores of new rows on the components of a `princomp` fit: (x - center) / scale times the loadings. Equivalent
 * to R's `predict()` for princomp.
 *
 * @example
 * ```ts
 * const pc = princomp([[2.1, 1.0], [3.4, 0.7], [1.9, 1.5], [5.2, 2.2], [4.4, 1.9]]);
 * princompPredict(pc, [[3, 1]]);
 * ```
 *
 * @category Multivariate analysis
 */
export function princompPredict(fit: PrincompResult, newdata: MatrixInput | Sample): number[][] {
  if (fit.center.some(Number.isNaN)) throw new RangeError("princompPredict: the fit has no centre (it was made from 'covmat')");
  return princompScores(fit, rowsOf(newdata, "princompPredict"));
}

/**
 * The importance of the components of a `princomp` fit: their standard deviations, proportions of the variance and
 * cumulative proportions. Equivalent to R's `summary()` for princomp.
 *
 * @example
 * ```ts
 * princompSummary(princomp([[2.1, 1.0], [3.4, 0.7], [1.9, 1.5], [5.2, 2.2], [4.4, 1.9]])).proportion;
 * ```
 *
 * @category Multivariate analysis
 */
export function princompSummary(fit: PrincompResult): { sdev: number[]; proportion: number[]; cumulative: number[] } {
  const v = fit.sdev.map((s) => s * s);
  const total = v.reduce((a, b) => a + b, 0);
  const proportion = v.map((x) => x / total);
  let acc = 0;
  return { sdev: fit.sdev.slice(), proportion, cumulative: proportion.map((x) => (acc += x)) };
}

/**
 * Options for {@link varimax}.
 *
 * @category Multivariate analysis
 */
export interface VarimaxOptions {
  /** Kaiser normalisation (the rows scaled to unit length during the rotation). Default `true`. */
  normalize?: boolean;
  /** The relative tolerance of the criterion's increase that stops the iterations. Default `1e-5`. */
  eps?: number;
}

/**
 * Varimax rotation of a loadings matrix (variables x factors). Equivalent to R's `varimax()`. Returns the rotated
 * loadings and the rotation matrix (loadings = x rotmat).
 *
 * @example
 * ```ts
 * varimax([[0.8, 0.2], [0.7, 0.3], [0.6, 0.1], [0.2, 0.7], [0.1, 0.8], [0.3, 0.6]]).loadings;
 * ```
 *
 * @category Multivariate analysis
 */
export function varimax(x: MatrixInput, options: VarimaxOptions = {}): { loadings: number[][]; rotmat: number[][] } {
  const L = x.map((r) => Array.from(r));
  const k = L[0]?.length ?? 0;
  if (k < 2) return { loadings: L, rotmat: k === 1 ? [[1]] : [] };
  const eps = options.eps ?? 1e-5;
  if (!(eps > 0)) throw new RangeError("varimax: 'eps' must be positive");
  return varimaxRotation(L, options.normalize ?? true, eps);
}

/**
 * Options for {@link promax}.
 *
 * @category Multivariate analysis
 */
export interface PromaxOptions {
  /** The power of the target (Hendrickson and White's m). Default `4`. */
  m?: number;
}

/**
 * Promax (oblique) rotation of a loadings matrix after a normalised varimax. Equivalent to R's `promax()`. Returns the
 * rotated loadings and the rotation matrix (loadings = x rotmat).
 *
 * @example
 * ```ts
 * promax([[0.8, 0.2], [0.7, 0.3], [0.6, 0.1], [0.2, 0.7], [0.1, 0.8], [0.3, 0.6]]).loadings;
 * ```
 *
 * @category Multivariate analysis
 */
export function promax(x: MatrixInput, options: PromaxOptions = {}): { loadings: number[][]; rotmat: number[][] } {
  const L = x.map((r) => Array.from(r));
  const k = L[0]?.length ?? 0;
  if (k < 2) return { loadings: L, rotmat: k === 1 ? [[1]] : [] };
  const m = options.m ?? 4;
  if (!(m > 1)) throw new RangeError("promax: 'm' must be greater than 1");
  return promaxRotation(L, m);
}
