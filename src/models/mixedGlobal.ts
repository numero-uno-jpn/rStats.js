// The global minimum of lmer's criterion for a model with one scalar random effect, (1 | g) or (0 + x | g). Written for
// rStats.js (no ported code).
//
// With t = theta^2, V = I + t ZZ' and e_i the eigenvalues of ZZ' within the space orthogonal to X, the criterion is
// A(t) + df B(t) with B = log Σ c_i / (1 + t e_i), c_i >= 0 (the log of the penalised residual sum of squares) and
// A = Σ log(1 + t e_i) for REML, Σ log(1 + t d_l) over the levels, d_l = z_l'z_l, for ML. A increases and is concave; B
// decreases and is convex (a sum of log-convex functions is log-convex). Between two values of t the criterion is
// therefore at least the chord of A plus df times the higher tangent of B, and beyond T at least A(T) + df B(Inf). The
// intervals whose bound is below the lowest value found are halved until none is left: a proof that there is no lower
// minimum, in units of the data's own information, with no grid that a narrow valley could slip through.

import type { MixedModelStructure } from "./mixedStructure.js";

/** The criterion at t: its two parts and the derivative of B */
interface Parts {
  t: number;
  a: number;
  b: number;
  slope: number;
  f: number;
}

/** The evaluations after which the search is given up (30 to 60 are usual; a criterion level to rounding needs more) */
const MAX_EVALUATIONS = 600;

/** A(t), B(t) and B'(t) of a structure with one term of one column, from the cross-products of the levels */
function scalarParts(s: MixedModelStructure, reml: boolean): { at: (t: number) => Parts | undefined; df: number; dMin: number; dMax: number } {
  const p = s.xColNames.length;
  const m = p + 1;
  const n = s.y.length;
  const df = (s.nObs ?? n) - (reml ? p : 0);
  const row = new Float64Array(m);
  const total = new Float64Array(m * m);
  for (let i = 0; i < n; i++) {
    const xi = s.x[i]!;
    for (let k = 0; k < p; k++) row[k] = xi[k]!;
    row[p] = s.y[i]!;
    for (let j = 0; j < m; j++) for (let k = 0; k <= j; k++) total[j * m + k]! += row[j]! * row[k]!;
  }
  // the levels with one z'z (groups of one size) enter through the sum of their cross-products
  const levels = new Map<number, { d: number; count: number; sum: Float64Array }>();
  for (const { rows, values } of s.z) {
    row.fill(0);
    let d = 0;
    rows.forEach((i, at) => {
      const v = values[at]!;
      d += v * v;
      const xi = s.x[i]!;
      for (let k = 0; k < p; k++) row[k]! += v * xi[k]!;
      row[p]! += v * s.y[i]!;
    });
    if (d === 0) continue;
    let level = levels.get(d);
    if (level === undefined) levels.set(d, (level = { d, count: 0, sum: new Float64Array(m * m) }));
    level.count++;
    for (let j = 0; j < m; j++) for (let k = 0; k <= j; k++) level.sum[j * m + k]! += row[j]! * row[k]!;
  }
  const sizes = [...levels.values()];
  const l = new Float64Array(m * m);
  const beta = new Float64Array(m);
  const at = (t: number): Parts | undefined => {
    l.set(total);
    let a = 0;
    for (const { d, count, sum } of sizes) {
      const w = t / (1 + t * d);
      a += count * Math.log1p(t * d);
      for (let e = 0; e < l.length; e++) l[e]! -= w * sum[e]!;
    }
    // Cholesky factor of (X, y)' V^-1 (X, y): the last pivot is the penalised residual sum of squares
    for (let j = 0; j < m; j++) {
      for (let k = 0; k < j; k++) {
        let v = l[j * m + k]!;
        for (let h = 0; h < k; h++) v -= l[j * m + h]! * l[k * m + h]!;
        l[j * m + k] = v / l[k * m + k]!;
      }
      let v = l[j * m + j]!;
      for (let h = 0; h < j; h++) v -= l[j * m + h]! ** 2;
      if (!(v > 0)) return undefined;
      l[j * m + j] = Math.sqrt(v);
      if (reml && j < p) a += Math.log(v);
    }
    const prss = l[p * m + p]! ** 2;
    // the derivative of prss: -Σ (z_l'r)^2 / (1 + t d_l)^2 for r = y - X beta
    beta[p] = -1;
    for (let k = p - 1; k >= 0; k--) {
      let v = l[p * m + k]!;
      for (let j = k + 1; j < p; j++) v -= l[j * m + k]! * beta[j]!;
      beta[k] = v / l[k * m + k]!;
    }
    let slope = 0;
    for (const { d, sum } of sizes) {
      let v = 0;
      for (let j = 0; j < m; j++) {
        v += sum[j * m + j]! * beta[j]! ** 2;
        for (let k = 0; k < j; k++) v += 2 * sum[j * m + k]! * beta[j]! * beta[k]!;
      }
      slope -= Math.max(0, v) / (1 + t * d) ** 2;
    }
    const b = df * Math.log(prss);
    const f = a + b;
    return Number.isFinite(f) ? { t, a, b, slope: (df * slope) / prss, f } : undefined;
  };
  const ds = sizes.map((v) => v.d);
  return { at, df, dMin: Math.min(...ds), dMax: Math.max(...ds) };
}

/** The lower bound of the criterion between two values of t */
function lowerBound(l: Parts, r: Parts): number {
  const h = r.t - l.t;
  // the two tangents of B meet at l.t + x, where the bound is lowest (it is linear on both sides)
  const bend = l.slope === r.slope ? 0 : (r.b - l.b - r.slope * h) / (l.slope - r.slope);
  const x = Math.min(h, Math.max(0, bend));
  return Math.min(l.f, r.f, l.a + ((r.a - l.a) * x) / h + Math.max(l.b + l.slope * x, r.b - r.slope * (h - x)));
}

/**
 * A theta whose criterion is clearly below that of `found`, for a structure with one term of one column (internal):
 * undefined where there is none, which is then proved to about 1e-6, or where the search is given up. `found`: a theta
 * of the model, or the lowest criterion known of a model that has this one as a special case
 */
export function lowerScalarTheta(s: MixedModelStructure, reml: boolean, known: { theta?: number; f?: number } = {}): number | undefined {
  const { at, df, dMin, dMax } = scalarParts(s, reml);
  if (!(dMin > 0 && dMax < Infinity)) return undefined;
  const zero = at(0);
  const found = known.theta === undefined ? undefined : at(known.theta * known.theta);
  if (zero === undefined || (known.theta !== undefined && found === undefined)) return undefined;
  const own = found?.f ?? (known.f === undefined ? Infinity : known.f - df * (1 + Math.log((2 * Math.PI) / df)));
  const tolerance = Math.max(1e-6, 1e-8 * Math.abs(own === Infinity ? zero.f : own));
  let best: Parts = { ...zero, f: own };
  if (found !== undefined) best = found;
  if (zero.f < best.f - tolerance) best = zero;
  let evaluations = 2;
  const evaluate = (t: number): Parts | undefined => {
    evaluations++;
    const e = at(t);
    if (e !== undefined && e.f < best.f - tolerance) best = e;
    return e;
  };
  // the last point: farther out the cross-products left within the groups are the rounding of those between them. For
  // the bound beyond another point it stands for infinity
  let last = Math.min(1e12 / dMin, 1e11 / dMax);
  let limit = at(last);
  for (let k = 0; k < 6 && limit === undefined; k++) limit = at((last /= 16));
  if (limit === undefined) return undefined;
  const nodes: Parts[] = found !== undefined && found.t > 0 ? [zero, found] : [zero];
  for (let end = Math.max(16 / dMin, 16 * (found?.t ?? 0)); ; end *= 256) {
    const e = end < last ? evaluate(end) : limit;
    if (e === undefined) return undefined;
    if (e.t > nodes[nodes.length - 1]!.t) nodes.push(e);
    if (end >= last || e.a + limit.b >= best.f - tolerance) break;
  }
  const open: [Parts, Parts][] = nodes.slice(1).map((r, k) => [nodes[k]!, r]);
  while (open.length > 0 && evaluations < MAX_EVALUATIONS) {
    const [l, r] = open.pop()!;
    if (lowerBound(l, r) >= best.f - tolerance || r.t - l.t <= 1e-9 * r.t) continue;
    // (halved on the log scale where the interval spans one, from 0 by the information of the largest group)
    const middle = l.t === 0 ? Math.min(r.t / 16, Math.max(r.t / 65536, 1 / dMax)) : r.t > 4 * l.t ? Math.sqrt(l.t * r.t) : (l.t + r.t) / 2;
    const e = evaluate(middle);
    if (e === undefined) return undefined;
    open.push([l, e], [e, r]);
  }
  // (the lowest at the last point: a criterion that falls without bound, no minimum)
  return best.f < own - tolerance && best.t < last ? Math.sqrt(best.t) : undefined;
}

/** Positions in the order of a covariate at which a random line is taken to be 0 */
const ZERO_AT = [0, 0.25, 0.5, 0.75, 1];

/**
 * Starts for a model with several variance parameters (internal). A model with one scalar random effect per level, a
 * fixed combination v of a term's columns, is a special case of it (rank 1), and its global minimum is cheap
 * ({@link lowerScalarTheta}). Where that is below `f`, the lowest criterion known, `f` is no global minimum. The
 * combinations: each column, and for each pair of columns the lines that are 0 at the quartiles and ends of the data (a
 * point far from the others pulls a line that is 0 at the median). They do not depend on the unit or the origin.
 */
export function lowerSubmodelStarts(s: MixedModelStructure, reml: boolean, f: number): number[][] {
  const starts: number[][] = [];
  s.terms.forEach((t) => {
    const nc = t.columns.length;
    const place = (i: number, j: number): number => t.thetaOffset + j * nc - (j * (j - 1)) / 2 + (i - j);
    const attempt = (parts: readonly (readonly [number, number])[]): void => {
      const z = Array.from({ length: t.nLevels }, (_, l) => {
        const at = new Map<number, number>();
        for (const [c, v] of parts) s.z[t.zOffset + l * nc + c]!.rows.forEach((row, k) => at.set(row, (at.get(row) ?? 0) + v * s.z[t.zOffset + l * nc + c]!.values[k]!));
        return { rows: [...at.keys()], values: [...at.values()] };
      });
      const lower = lowerScalarTheta({ ...s, z }, reml, { f });
      if (lower === undefined) return;
      const start = new Array<number>(s.theta.length).fill(0);
      for (const [c, v] of parts) start[place(c, parts[0]![0])] = lower * v;
      starts.push(start);
    };
    for (let c = 0; c < nc; c++) attempt([[c, 1]]);
    for (let c = 0; c < nc; c++) {
      for (let e = c + 1; e < nc; e++) {
        // the lines a z_c + b z_e with a z_c(i) + b z_e(i) = 0, as b / a, and the size of z_c beside z_e
        const angles = t.matrix.flatMap((row) => (row[c] === 0 && row[e] === 0 ? [] : [Math.atan2(row[c]!, -row[e]!)])).map((v) => (v <= -Math.PI / 2 ? v + Math.PI : v > Math.PI / 2 ? v - Math.PI : v));
        angles.sort((a, b) => a - b);
        const chosen = new Set(ZERO_AT.map((q) => angles[Math.round(q * (angles.length - 1))]!));
        // (a = cos, b = sin, a > 0; a line that is one of the columns is done already)
        for (const v of chosen) if (Math.abs(Math.sin(v)) > 1e-6 && Math.cos(v) > 1e-6) attempt([[c, Math.cos(v)], [e, Math.sin(v)]]);
      }
    }
  });
  return starts;
}
