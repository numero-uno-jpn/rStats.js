// The global minimum of the criterion of a linear mixed model over theta: the search that lmer's fit and every point of
// confintLmer's profiles use, and whether the criterion has a minimum at all. Written for rStats.js (no ported code).
//
// The search runs on a normalised structure: the columns of each random-effects term in an orthogonal basis with mean
// square 1, and X in an orthogonal basis. It is the same for every origin and unit of the covariates, so that what is
// found does not depend on them.

import { norm2 } from "../internal/summary.js";
import { columnBasis, onBases, solveUpper, thetaOnBases, type ColumnBasis } from "./mixedBasis.js";
import { criterionParts, type PartsAt } from "./mixedCondensed.js";
import { LMER_SETTINGS, minimiseWithRestarts, type MinimiserProblem } from "./mixedMinimiser.js";
import type { MixedModelStructure } from "./mixedStructure.js";

/**
 * What the criterion is minimised under: nothing (the fit), a given residual standard deviation, or a given standard
 * deviation of one random effect (`row`: that effect as a combination of the columns of the term `term`). The
 * log-likelihood is then a function of theta alone, sigma being `value` or `value` / |row T|, and the minimisation is
 * without constraints
 */
export type Target = { kind: "sigma"; value: number } | { kind: "sd"; value: number; term: number; row: readonly number[] };

/** A structure on orthogonal bases: see the header. `logScale`: what log det X'V^-1 X loses by the basis of X */
export interface Normalised {
  structure: MixedModelStructure;
  bases: (ColumnBasis | undefined)[];
  logScale: number;
}

/** The structure on the bases of its terms and of X (columns dependent to rounding stay as given) */
export function normalised(s: MixedModelStructure): Normalised {
  const bases = s.terms.map((t) => columnBasis(t.matrix));
  const x = s.xColNames.length === 0 ? undefined : columnBasis(s.x);
  return {
    structure: { ...onBases(s, bases), ...(x === undefined ? {} : { x: x.q }) },
    bases,
    logScale: x === undefined ? 0 : 2 * x.r.reduce((sum, row, k) => sum + Math.log(row[k]!), 0),
  };
}

/** theta of the normalised structure from that of the given one */
export const toNormalised = (s: MixedModelStructure, n: Normalised, theta: readonly number[]): number[] => thetaOnBases(s, n.bases, theta, false);
/** ... and back */
export const fromNormalised = (s: MixedModelStructure, n: Normalised, theta: readonly number[]): number[] => thetaOnBases(s, n.bases, theta, true);

/** The criterion (-2 log L, or the REML criterion) of a structure under a target: the value, and the gradient if asked for */
export type Criterion = (theta: readonly number[], gradient: boolean) => { f: number; g?: number[] } | undefined;

/** The row of theta's block that a target of kind "sd" fixes: r = row' T, by columns of T, and its place in theta */
function rowOf(s: MixedModelStructure, target: Extract<Target, { kind: "sd" }>, theta: readonly number[]): { r: number[]; place: (i: number, j: number) => number } {
  const t = s.terms[target.term]!;
  const nc = t.columns.length;
  const place = (i: number, j: number): number => t.thetaOffset + j * nc - (j * (j - 1)) / 2 + (i - j);
  return { place, r: Array.from({ length: nc }, (_, j) => target.row.reduce((sum, w, i) => (i < j ? sum : sum + w * theta[place(i, j)]!), 0)) };
}

/** The criterion of `s` from its parts */
export function criterionOf(s: MixedModelStructure, reml: boolean, target?: Target, parts: PartsAt = criterionParts(s, reml)): Criterion {
  const df = (s.nObs ?? s.y.length) - (reml ? s.xColNames.length : 0);
  if (target === undefined) {
    const constant = df * (1 + Math.log((2 * Math.PI) / df));
    return (theta, gradient) => {
      const e = parts(theta, gradient ? (prss) => df / prss : undefined);
      return e === undefined ? undefined : { f: e.a + df * Math.log(e.prss) + constant, ...(e.g === undefined ? {} : { g: e.g }) };
    };
  }
  const v2 = target.value ** 2;
  if (target.kind === "sigma") {
    const constant = df * Math.log(2 * Math.PI * v2);
    return (theta, gradient) => {
      const e = parts(theta, gradient ? () => 1 / v2 : undefined);
      return e === undefined ? undefined : { f: e.a + e.prss / v2 + constant, ...(e.g === undefined ? {} : { g: e.g }) };
    };
  }
  return (theta, gradient) => {
    const { r, place } = rowOf(s, target, theta);
    const q = r.reduce((sum, v) => sum + v * v, 0);
    if (!(q > 0)) return undefined;
    const e = parts(theta, gradient ? () => q / v2 : undefined);
    if (e === undefined) return undefined;
    const f = e.a + (e.prss * q) / v2 + df * Math.log((2 * Math.PI * v2) / q);
    if (e.g === undefined) return { f };
    const g = e.g.slice();
    const c = 2 * (e.prss / v2 - df / q);
    r.forEach((v, j) => target.row.forEach((w, i) => { if (i >= j) g[place(i, j)]! += c * v * w; }));
    return { f, g };
  };
}

// ---------------------------------------------------------------- whether there is a minimum

/** A column (or the response) whose part outside others is below this times its norm lies in their span */
const IN_SPAN = 1e-9;
/** The products of the test of the spans beyond which it is not made */
const SPAN_WORK = 2e9;

/**
 * How the criterion behaves as variances of random effects grow without end. Let D be the random effects whose variances
 * grow. The residual sum of squares tends to 0 only if y lies in the span of (X, Z_D), and is then of the order of
 * 1 / theta^2, so that the criterion changes by -(n - r) log theta^2, with r the rank of Z_D (ML), or by
 * -(n - r) log theta^2 with r the rank of (X, Z_D) (REML):
 * - "unbounded": y in the span and r < n for some D. The likelihood has no global maximum;
 * - "level": y in the span, with r = n only. The criterion tends to a limit, which may be below every minimum;
 * - "rises": in every other case it rises without end.
 * It is a property of the spans, the same for every origin and unit of the covariates. D runs over the terms, and in a
 * term with several columns over the whole of it, each column and a general combination of them.
 */
export function growthOfCriterion(s: MixedModelStructure, reml: boolean, parts: PartsAt = criterionParts(s, reml)): "unbounded" | "level" | "rises" {
  const n = s.y.length;
  const nObs = s.nObs ?? n;
  const p = s.xColNames.length;
  const prssAt = (v: number): number | undefined => parts(s.theta.map((_, j) => (s.lower[j] === 0 ? v : 0)))?.prss;
  // (so large that a level whose covariate is near 0 throughout is fitted too)
  const [zero, far] = [prssAt(0), prssAt(1e8) ?? prssAt(1e6)];
  // (the whole span first, from an evaluation: y is outside it, and so outside all the others)
  if (zero !== undefined && far !== undefined && far > 1e-8 * zero) return "rises";
  if (n * (p + s.z.length) ** 2 > SPAN_WORK) return "rises";
  const choices = s.terms.map((t) => {
    const nc = t.columns.length;
    const unit = (c: number): number[] => Array.from({ length: nc }, (_, i) => (i === c ? 1 : 0));
    const whole = Array.from({ length: nc }, (_, c) => unit(c));
    return nc === 1 ? [whole, []] : [whole, [Array.from({ length: nc }, (_, i) => Math.cos(1 + 2.3 * i))], ...whole.map((w) => [w]), []];
  });
  /** The columns of Z of one choice for a term */
  const columnsFor = (k: number, combinations: readonly number[][]): number[][] => {
    const t = s.terms[k]!;
    const codes = s.groups[t.group]!.codes;
    return combinations.flatMap((w) => Array.from({ length: t.nLevels }, (_, l) => t.matrix.map((row, i) => (codes[i] === l ? row.reduce((sum, v, c) => sum + v * w[c]!, 0) : 0))));
  };
  const orthogonal: number[][] = [];
  /** What `v` has outside the columns so far, relative to its norm; kept as another where `keep` */
  const outside = (given: readonly number[], keep: boolean): number => {
    const norm = norm2(given);
    if (norm === 0) return 0;
    const v = given.map((c) => c / norm);
    for (let pass = 0; pass < 2; pass++) {
      for (const q of orthogonal) {
        const c = q.reduce((sum, w, i) => sum + w * v[i]!, 0);
        if (c !== 0) q.forEach((w, i) => (v[i]! -= c * w));
      }
    }
    const left = norm2(v);
    if (keep && left > IN_SPAN) orthogonal.push(v.map((c) => c / left));
    return left;
  };
  const xColumns = Array.from({ length: p }, (_, j) => s.x.map((row) => row[j]!));
  let level = false;
  const visit = (k: number, chosen: number[][][]): boolean => {
    if (k < s.terms.length) return choices[k]!.some((c) => visit(k + 1, [...chosen, c]));
    if (chosen.every((c) => c.length === 0)) return false;
    orthogonal.length = 0;
    chosen.forEach((c, t) => columnsFor(t, c).forEach((v) => outside(v, true)));
    const rankZ = orthogonal.length;
    xColumns.forEach((v) => outside(v, true));
    if (outside(s.y, false) > IN_SPAN) return false;
    if ((reml ? orthogonal.length : rankZ) < nObs) return true;
    level = true;
    return false;
  };
  return visit(0, []) ? "unbounded" : level ? "level" : "rises";
}

/**
 * Where the criterion falls as variances grow without end, the theta (normalised: about the ratio of the random effects'
 * standard deviation to the residual one) at which it is compared with a local minimum. The fall is by log theta^2 only,
 * from a height that can be far above a local minimum, which is then an estimate as good as others (R reports it). It
 * is none where the criterion is lower at a ratio that data can have
 */
export const LARGEST = 1e4;

// ---------------------------------------------------------------- one scalar random effect: a proof
//
// With t = theta^2, V = I + t ZZ' and e_i the eigenvalues of ZZ' within the space orthogonal to X, the residual sum of
// squares is S(t) = sum c_i / (1 + t e_i), c_i >= 0, and the log determinant A(t) = sum log(1 + t e_i) (REML), or
// sum log(1 + t z_l'z_l) over the levels (ML). The criterion is a sum of a concave increasing function and a convex
// decreasing one:
// - the fit: A(t) and df log S(t) (a sum of log-convex functions is log-convex);
// - sigma given: A(t) and S(t) / sigma^2;
// - the standard deviation v of the effect given, sigma^2 = v^2 / t: A(t) + t S(t) / v^2 (a minimum over beta of concave
//   functions of t) and -n log t.
// Between two values of t it is therefore at least the chord of the first plus the higher tangent of the second. The
// intervals whose bound is below the lowest value found are halved until none is left: a proof that there is no lower
// minimum, in units of the data's own information, with no grid that a narrow valley could slip through.

/** The criterion at t: its concave and convex part and the derivative of the convex one */
interface Point {
  t: number;
  a: number;
  b: number;
  slope: number;
  f: number;
}

/** The evaluations after which the search is given up (30 to 60 are usual; a criterion level to rounding needs more) */
const MAX_EVALUATIONS = 600;

/** The lower bound of the criterion between two values of t */
function lowerBound(l: Point, r: Point): number {
  const h = r.t - l.t;
  // the two tangents of the convex part meet at l.t + x, where the bound is lowest (it is linear on both sides)
  const bend = l.slope === r.slope ? 0 : (r.b - l.b - r.slope * h) / (l.slope - r.slope);
  const x = Math.min(h, Math.max(0, bend));
  return Math.min(l.f, r.f, l.a + ((r.a - l.a) * x) / h + Math.max(l.b + l.slope * x, r.b - r.slope * (h - x)));
}

/** How much lower a criterion has to be to be another minimum */
const clearly = (f: number): number => Math.max(1e-6, 1e-8 * Math.abs(f));

/**
 * The theta of the lowest criterion of a structure with one term of one column, or undefined where it is not clearly
 * below `known` (which is then proved), the search is given up, or the lowest is the last point (no minimum)
 */
function scalarMinimum(s: MixedModelStructure, reml: boolean, target: Target | undefined, parts: PartsAt, known: { theta: number; f: number } | undefined, bounded: boolean): number | undefined {
  const df = (s.nObs ?? s.y.length) - (reml ? s.xColNames.length : 0);
  const v2 = target === undefined ? 1 : target.value ** 2 / (target.kind === "sd" ? target.row[0]! ** 2 : 1);
  const constant = target === undefined ? df * (1 + Math.log((2 * Math.PI) / df)) : df * Math.log(2 * Math.PI * v2);
  let evaluations = 0;
  let best: Point | undefined;
  const at = (t: number): Point | undefined => {
    evaluations++;
    const e = parts([Math.sqrt(t)], () => 0);
    if (e === undefined) return undefined;
    const S = e.prss;
    const p: Omit<Point, "f"> =
      target === undefined ? { t, a: e.a, b: df * Math.log(S), slope: (df * e.slope!) / S }
      : target.kind === "sigma" ? { t, a: e.a, b: S / v2, slope: e.slope! / v2 }
      : { t, a: e.a + (t * S) / v2, b: -df * Math.log(t), slope: -df / t };
    const f = p.a + p.b + constant;
    if (!Number.isFinite(f)) return undefined;
    const point = { ...p, f };
    if (best === undefined || f < best.f) best = point;
    return point;
  };
  let [dMin, dMax] = [Infinity, 0];
  const sums = new Map<number, number>();
  const { matrix, group } = s.terms[0]!;
  const { codes } = s.groups[group]!;
  matrix.forEach((row, i) => sums.set(codes[i]!, (sums.get(codes[i]!) ?? 0) + row[0]! ** 2));
  for (const d of sums.values()) if (d > 0) [dMin, dMax] = [Math.min(dMin, d), Math.max(dMax, d)];
  if (!(dMin < Infinity)) return undefined;
  const from = target?.kind === "sd" ? 1e-12 / dMax : 0;
  const zero = at(from);
  const last = bounded ? Math.max(1e12 / dMin, from * 2) : LARGEST ** 2;
  const limit = at(last);
  if (zero === undefined || limit === undefined) return undefined;
  const nodes: Point[] = [zero];
  const push = (e: Point): void => { if (e.t > nodes[nodes.length - 1]!.t) nodes.push(e); };
  if (known !== undefined && known.theta ** 2 > from) {
    const e = at(known.theta ** 2);
    if (e === undefined) return undefined;
    push(e);
  }
  const lowest = (): number => Math.min(best!.f, known?.f ?? Infinity);
  const start = lowest();
  const tolerance = clearly(start);
  for (let end = Math.max(16 / dMin, 16 * nodes[nodes.length - 1]!.t); ; end *= 256) {
    const e = end < last ? at(end) : limit;
    if (e === undefined) return undefined;
    push(e);
    // (beyond e the criterion is at least the concave part there and the limit of the other; -log t has none)
    if (end >= last || (target?.kind !== "sd" && e.a + limit.b + constant >= lowest() - tolerance)) break;
  }
  const open: [Point, Point][] = nodes.slice(1).map((r, k) => [nodes[k]!, r]);
  while (open.length > 0 && evaluations < MAX_EVALUATIONS) {
    const [l, r] = open.pop()!;
    if (lowerBound(l, r) + constant >= lowest() - tolerance || r.t - l.t <= 1e-9 * r.t) continue;
    // (halved on the log scale where the interval spans one, from 0 by the information of the largest group)
    const middle = l.t === 0 ? Math.min(r.t / 16, Math.max(r.t / 65536, 1 / dMax)) : r.t > 4 * l.t ? Math.sqrt(l.t * r.t) : (l.t + r.t) / 2;
    const e = at(middle);
    if (e === undefined) return undefined;
    open.push([l, e], [e, r]);
  }
  if (best === undefined || (known !== undefined && !(best.f < known.f - tolerance)) || best.t >= last) return undefined;
  return Math.sqrt(best.t);
}

// ---------------------------------------------------------------- several variance parameters: a search
//
// One rule for every model. Along a ray theta = v d the criterion is made of logistic functions of log v (log(1 + v^2 e), and
// the logarithm of a sum of c / (1 + v^2 e)), so that sizes v a factor of 4 apart, from none to the largest ratio of standard
// deviations that data have, seldom pass over a valley of the ray. What is left to choose are the rays: those of each term alone
// (directionsOf), the others being as at the minimum known, and each term beside all the others, at two sizes. A descent is
// started from the points that are lower than all their neighbours in size.
//
// With few rows for the random effects and several terms, a minimum can lie where the variances of all terms are large, each term near
// a line of its own (largePoints): the criterion along the rays above is then lower at other places, and descents also start there.

/** The sizes of a ray: 0 and 1/4 to 4096 */
const RAY = [0, ...Array.from({ length: 8 }, (_, k) => 4 ** (k - 1))];

/**
 * The directions of a term's block of theta: equal variances of all columns, each column alone, and lines on which all groups
 * lie, alone and with a tenth of their size in every direction beside them. At a minimum with large variances the line is that of
 * one or a few groups (one with a point far from the others, say): the least-squares lines of the groups, less the median of
 * each coefficient, those that explain most, nc (nc - 1) of them
 */
function directionsOf(s: MixedModelStructure, term: number, residual: readonly number[]): number[][] {
  const t = s.terms[term]!;
  const nc = t.columns.length;
  const place = (c: number): number => c * nc - (c * (c - 1)) / 2;
  const equal = new Array<number>((nc * (nc + 1)) / 2).fill(0);
  for (let c = 0; c < nc; c++) equal[place(c)] = 1;
  if (nc === 1) return [equal];
  const single = Array.from({ length: nc }, (_, c) => equal.map((_v, k) => (k === place(c) ? 1 : 0)));
  // (the normal equations of each group's line, the right-hand side as the last column)
  const systems = Array.from({ length: t.nLevels }, () => Array.from({ length: nc }, () => new Array<number>(nc + 1).fill(0)));
  const { codes } = s.groups[t.group]!;
  t.matrix.forEach((row, i) => systems[codes[i]!]!.forEach((line, j) => {
    for (let k = 0; k <= nc; k++) line[k]! += row[j]! * (k < nc ? row[k]! : residual[i]!);
  }));
  const own = systems.map((products) => {
    const A = products.map((line) => line.slice());
    const trace = A.reduce((sum, line, j) => sum + line[j]!, 0);
    // (a group with fewer rows than columns: the shortest line)
    A.forEach((line, j) => (line[j]! += 1e-8 * trace));
    for (let j = 0; j < nc; j++) {
      for (let i = j + 1; i < nc; i++) {
        const c = A[i]![j]! / A[j]![j]!;
        for (let k = j; k <= nc; k++) A[i]![k]! -= c * A[j]![k]!;
      }
    }
    return { products, line: solveUpper(A, A.map((v) => v[nc]!)) };
  }).filter(({ line }) => line.every(Number.isFinite));
  const middle = single.map((_, k) => own.map(({ line }) => line[k]!).sort((a, b) => a - b)[own.length >> 1]!);
  const lines = own.map(({ products, line }) => {
    const v = line.map((c, k) => c - middle[k]!);
    return { v, explained: v.reduce((sum, c, j) => sum + c * v.reduce((inner, d, k) => inner + d * products[j]![k]!, 0), 0) };
  }).filter((e) => e.explained > 0).sort((a, b) => b.explained - a.explained).slice(0, nc * (nc - 1)).flatMap(({ v }) => {
    const length = Math.hypot(...v);
    return [0, 0.1].map((beside) => equal.map((e, k) => (k < nc ? v[k]! / length : beside * e)));
  });
  return [equal, ...single, ...lines];
}

/** The points of the search from which a descent is started, the lowest first; `base`: the terms that do not vary */
function searchPoints(s: MixedModelStructure, base: readonly number[], value: (theta: readonly number[]) => number): { theta: number[]; f: number }[] {
  const p = s.xColNames.length;
  const n = s.y.length;
  const beta = Array.from({ length: p }, (_, j) => s.x.reduce((sum, row, i) => sum + row[j]! * s.y[i]!, 0) / n);
  const residual = s.y.map((v, i) => s.x[i]!.reduce((sum, w, j) => sum - w * beta[j]!, v));
  const directions = s.terms.map((_, k) => directionsOf(s, k, residual));
  // (the blocks that have the first size, and those that have the second)
  type Blocks = { term: number; block: number[] }[];
  const equal: Blocks = directions.map(([block], term) => ({ term, block: block! }));
  const m = equal.length;
  const lattices: [Blocks, Blocks][] = [
    ...directions.flatMap((all, term) => all.slice(m === 1 ? 0 : 1).map((block): [Blocks, Blocks] => [[{ term, block }], []])),
    ...(m === 1 ? [] : equal.slice(m === 2 ? 1 : 0).map((one): [Blocks, Blocks] => [[one], equal.filter((other) => other !== one)])),
  ];
  return lattices.flatMap((axes) => {
    const at = (...sizes: number[]): number[] => {
      const theta = [...base];
      axes.forEach((blocks, k) => { for (const { term, block } of blocks) block.forEach((v, c) => (theta[s.terms[term]!.thetaOffset + c] = v * sizes[k]!)); });
      return theta;
    };
    const second = axes[1].length === 0 ? [0] : RAY;
    const f = RAY.map((v) => second.map((w) => value(at(v, w))));
    return f.flatMap((row, i) => row.flatMap((own, j) => {
      const lowest = Number.isFinite(own) && [-1, 0, 1].every((a) => [-1, 0, 1].every((b) => !((f[i + a]?.[j + b] ?? Infinity) < own)));
      return lowest ? [{ theta: at(RAY[i]!, second[j]!), f: own }] : [];
    }));
  }).sort((a, b) => a.f - b.f);
}

/** The rows per random effect up to which minima with large variances of all terms are looked for (all those seen had 1 or fewer) */
const ROWS_PER_EFFECT = 1.5;
/** The size of the standard deviations from which they are, and the descents; where one of these goes to infinity, the next */
const FROM_LARGE = [[24, 4], [6, 8]] as const;
/** The size beside the line, relative to that along it */
const BESIDE_LINE = 0.1;

/**
 * Points with large variances of all of several terms, the lowest first: a term's effects near a line, on which the effects after the
 * first go with it or against it. A descent finds the line itself where it starts from a wide valley; from one exactly on a line it
 * would stay there
 */
function largePoints(s: MixedModelStructure, value: (theta: readonly number[]) => number, size: number, descents: number): { theta: number[]; f: number }[] {
  if (s.terms.length < 2 || s.y.length > ROWS_PER_EFFECT * s.z.length) return [];
  let points: number[][] = [[]];
  for (const { columns } of s.terms) {
    // (the signs of the second and the third effect; those after them in turn)
    const signs = [[1, 1], [-1, -1], [1, -1], [-1, 1]].slice(0, 2 ** Math.min(2, columns.length - 1));
    const block = (sign: readonly number[]): number[] => columns.flatMap((_, c) => columns.slice(c).map((__, i) => size * (c > 0 ? (i === 0 ? BESIDE_LINE : 0) : i === 0 ? 1 : sign[(i - 1) % 2]!)));
    points = points.flatMap((head) => signs.map((sign) => [...head, ...block(sign)]));
  }
  return points.map((theta) => ({ theta, f: value(theta) })).filter((e) => Number.isFinite(e.f)).sort((a, b) => a.f - b.f).slice(0, descents);
}

/** With several grouping factors and more rows than LARGE, where an evaluation costs as much as the fit's, only this many descents */
const DESCENTS_LARGE = 4;
const LARGE = 200;
const DESCENT_STEPS = 60;

/**
 * A quasi-Newton descent to about 1e-5 of a minimum, given up where it comes close to a point of `seen`: it only has to
 * tell which minimum is below
 */
export function descend(criterion: Criterion, start: readonly number[], seen: readonly { theta: number[]; f: number }[], sameSign: (theta: readonly number[]) => number[]): { theta: number[]; f: number } | undefined {
  const k = start.length;
  let x = start.slice();
  let at = criterion(x, true);
  if (at?.g === undefined || !Number.isFinite(at.f)) return undefined;
  // the inverse Hessian, by columns
  let H: number[][] | undefined;
  for (let step = 0; step < DESCENT_STEPS; step++) {
    const g = at.g!;
    const size = Math.max(1, ...x.map(Math.abs));
    if (Math.max(...g.map(Math.abs)) * size < 1e-4) break;
    if (seen.some((s) => at!.f < s.f + 0.01 && sameSign(x).every((v, i) => Math.abs(v - s.theta[i]!) < 0.02 * size))) return undefined;
    let d = H === undefined ? g.map((v) => -v) : H.map((row) => -row.reduce((sum, h, i) => sum + h * g[i]!, 0));
    let slope = d.reduce((sum, v, i) => sum + v * g[i]!, 0);
    if (!(slope < 0)) {
      H = undefined;
      d = g.map((v) => -v);
      slope = -g.reduce((sum, v) => sum + v * v, 0);
    }
    const length = Math.hypot(...d);
    let c = Math.min(1, (H === undefined ? 0.3 : 2) * size / length);
    let next: { f: number; g?: number[] } | undefined;
    let y = x;
    for (let halving = 0; halving < 25; halving++, c *= 0.3) {
      y = x.map((v, i) => v + c * d[i]!);
      next = criterion(y, true);
      if (next !== undefined && next.f <= at.f + 1e-4 * c * slope) break;
      next = undefined;
    }
    if (next === undefined) break;
    const dx = y.map((v, i) => v - x[i]!), dg = next.g!.map((v, i) => v - g[i]!);
    const curvature = dx.reduce((sum, v, i) => sum + v * dg[i]!, 0);
    if (curvature > 1e-12 * Math.hypot(...dx) * Math.hypot(...dg)) {
      const own = H ?? Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i === j ? curvature / dg.reduce((sum, v) => sum + v * v, 0) : 0)));
      const Hy = own.map((row) => row.reduce((sum, h, i) => sum + h * dg[i]!, 0));
      const yHy = dg.reduce((sum, v, i) => sum + v * Hy[i]!, 0);
      H = own.map((row, i) => row.map((h, j) => h + ((1 + yHy / curvature) * dx[i]! * dx[j]! - Hy[i]! * dx[j]! - dx[i]! * Hy[j]!) / curvature));
    }
    const gain = at.f - next.f;
    x = y;
    at = next;
    if (gain < 1e-9 && step > 3) break;
  }
  return { theta: x, f: at.f };
}

/** The columns of the terms' blocks as places in theta, the diagonal element first */
function columnsOf(s: MixedModelStructure): number[][] {
  return s.terms.flatMap((t) => {
    let k = t.thetaOffset;
    return t.columns.map((_, c) => Array.from({ length: t.columns.length - c }, () => k++));
  });
}

/** An element of the diagonal below this times the largest element of theta is near 0 (see the end of lowerMinimum) ... */
const NEAR_ZERO = 0.05;
/** ... and is tried at these times the largest */
const RELEASED = [0.02, 0.04, 0.08, 0.16];

/** The minimisation problem of a criterion of theta (src/models/mixedMinimiser.ts) */
export function problemOf(s: MixedModelStructure, criterion: Criterion, failure = "mixed model: the minimisation did not converge"): MinimiserProblem {
  return {
    evaluate: (theta) => {
      const e = criterion(theta, true);
      return e?.g === undefined ? { f: Infinity, g: theta.map(() => NaN) } : { f: e.f, g: e.g };
    },
    diagonal: s.lower.map((b) => b === 0),
    columns: columnsOf(s),
    settings: { ...LMER_SETTINGS, stepTolerance: 1e-11 },
    rejectNonFinite: true,
    failure,
    robust: true,
    pure: true,
  };
}

/** Whether a point with large variances is no minimum but on a way on which the criterion falls, or stays, for ever */
export const isEndless = (value: (theta: readonly number[]) => number, { theta, f }: { theta: readonly number[]; f: number }): boolean =>
  theta.some((v) => Math.abs(v) > 10) && !(value(theta.map((v) => 2 * v)) > f + clearly(f));

/**
 * A theta near a minimum of the criterion clearly below `known`, or undefined where none is found (internal). With one scalar
 * random effect that is a proof; with several variance parameters it is not: the criterion is compared along rays (searchPoints)
 * and followed down from their valleys. `s` is a normalised structure; `starts` are further points
 */
export function lowerMinimum(
  s: MixedModelStructure,
  reml: boolean,
  known: { theta: readonly number[]; f: number } | undefined,
  options: { target?: Target | undefined; parts?: PartsAt; bounded?: boolean; starts?: readonly (readonly number[])[] } = {},
): number[] | undefined {
  const { target, starts = [], bounded = true, parts = criterionParts(s, reml) } = options;
  if (s.theta.length === 1) {
    const theta = scalarMinimum(s, reml, target, parts, known === undefined ? undefined : { theta: known.theta[0]!, f: known.f }, bounded);
    return theta === undefined ? undefined : [theta];
  }
  const criterion = criterionOf(s, reml, target, parts);
  const seen: { theta: number[]; f: number }[] = [];
  const columns = columnsOf(s);
  /** The same model with the diagonals of the blocks not negative */
  const sameSign = (theta: readonly number[]): number[] => {
    const out = theta.slice();
    for (const c of columns) if (out[c[0]!]! < 0) for (const j of c) out[j] = -out[j]!;
    return out;
  };
  const see = (e: { theta: number[]; f: number }): void => { seen.push({ theta: sameSign(e.theta), f: e.f }); };
  if (known !== undefined) see({ theta: [...known.theta], f: known.f });
  const value = (theta: readonly number[]): number => criterion(theta, false)?.f ?? Infinity;
  const several = s.terms.some((t) => t.group !== s.terms[0]!.group);
  const descents = several && s.y.length > LARGE ? DESCENTS_LARGE : Infinity;
  // (the given starts all, whatever their criterion)
  const given = starts.map((theta) => ({ theta: [...theta], f: value(theta) })).filter((e) => Number.isFinite(e.f)).sort((a, b) => a.f - b.f);
  const points = [...given, ...searchPoints(s, known?.theta ?? given[0]?.theta ?? s.theta.map(() => 0), value).slice(0, descents)];
  let best = known === undefined ? undefined : { theta: [...known.theta], f: known.f };
  /** The minima below the points; whether a descent went to infinity, which is no minimum */
  const follow = (from: readonly { theta: number[]; f: number }[]): boolean => {
    let escaped = false;
    for (const p of from) {
      const e = descend(criterion, p.theta, seen, sameSign);
      if (e === undefined) continue;
      if (!bounded && (e.theta.some((v) => Math.abs(v) > LARGEST) || !((criterion(e.theta.map((v) => 30 * v), false)?.f ?? Infinity) > e.f + clearly(e.f)))) {
        escaped = true;
        continue;
      }
      // (the same on the way to a limit that is lower than every minimum though the criterion rises in other directions: where
      // the descent stops there, or whether it gets there, depends on the order of the rows)
      if (isEndless(value, e)) {
        escaped = true;
        continue;
      }
      see(e);
      if (best === undefined || e.f < best.f - clearly(best.f)) best = e;
    }
    return escaped;
  };
  follow(points);
  for (const [size, count] of FROM_LARGE) if (!follow(largePoints(s, value, size, count))) break;
  // A minimum with an element of the diagonal near 0 (nearly singular) can have a lower one a little further from 0, so near
  // that a descent to it is taken for one to the same minimum: the criterion at some sizes of that element
  for (const [d] of columns) {
    if (best === undefined) break;
    const from: { theta: number[]; f: number } = best, large = Math.max(...from.theta.map(Math.abs));
    if (Math.abs(from.theta[d!]!) >= NEAR_ZERO * large) continue;
    const beside = RELEASED.map((v) => from.theta.map((w, j) => (j === d ? v * large : w))).map((theta) => ({ theta, f: value(theta) }));
    const lowest = beside.reduce((x, y) => (y.f < x.f ? y : x));
    if (!(lowest.f < from.f - clearly(from.f))) continue;
    const e = descend(criterion, lowest.theta, [], sameSign);
    best = e !== undefined && e.f < lowest.f && !isEndless(value, e) ? e : lowest;
  }
  return best === undefined || (known !== undefined && best.f === known.f) ? undefined : best.theta;
}

/**
 * The global minimum of the criterion of a normalised structure under a target, from the search and the given starts, with
 * lmer's minimiser: where that does not converge, the lowest point reached
 */
export function globalMinimum(s: MixedModelStructure, target: Target | undefined, starts: readonly (readonly number[])[], parts: PartsAt = criterionParts(s, false)): { theta: number[]; f: number } | undefined {
  const criterion = criterionOf(s, false, target, parts);
  const from = lowerMinimum(s, false, undefined, { target, parts, starts });
  if (from === undefined) return undefined;
  const blocks = s.terms.map((t) => Array.from({ length: (t.columns.length * (t.columns.length + 1)) / 2 }, (_, i) => t.thetaOffset + i));
  const reached = { theta: from, f: criterion(from, false)?.f ?? Infinity };
  try {
    const e = minimiseWithRestarts(problemOf(s, criterion), from, blocks, { bestOnFailure: true });
    return e.f <= reached.f ? e : reached;
  } catch {
    return Number.isFinite(reached.f) ? reached : undefined;
  }
}
