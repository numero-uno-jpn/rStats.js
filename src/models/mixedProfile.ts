// The points of the likelihood profiles of a linear mixed model (confintLmer): -2 log L maximised over everything but one
// parameter. Written for rStats.js (no ported code).
//
// A point is a fit with one parameter fixed, and is found as the fit is, by the search for the global minimum over theta
// (src/models/mixedGlobal.ts), on the same normalised structure:
// - a fixed effect at b: the model without its column, fitted to y - b x;
// - sigma, or the standard deviation of a random effect: the criterion as a function of theta alone, with sigma given,
//   or sigma = v / |row T|, which needs no constraint. At a standard deviation of 0 it is the fit without that effect;
// - a correlation c of the effects i and j of a term: their rows of T are (v, 0) and e (c, sqrt(1 - c^2)), which is linear in
//   the standard deviations v and e (relative to sigma). For a covariate far from 0 the minimum is a narrow valley in v and
//   e, so that in the place of v stands the first row of R T, the standard deviation at the middle of the covariate. Where v
//   or e is 0 at the minimum the correlation is no matter: the point is then that of the model without that effect.
//   In a term of three and more columns these are the first effects of a basis of their own (heldApart), so that the others do not
//   depend on the origin of any covariate.
// The solutions of the points before are further starts.

import { lowerFactor, solveUpper, type ColumnBasis } from "./mixedBasis.js";
import { criterionParts } from "./mixedCondensed.js";
import { criterionOf, descend, fromNormalised, globalMinimum, normalised, problemOf, toNormalised, type Criterion, type Normalised, type Target } from "./mixedGlobal.js";
import { minimiseWithRestarts } from "./mixedMinimiser.js";
import { withoutEffect, type MixedModelStructure } from "./mixedStructure.js";

/** The parameter of a profile: a fixed effect (`column` of X, `origin` what is subtracted from it already), sigma, a
 * standard deviation, or the correlation of the effects `first` < `second` of a term */
export type ProfileTarget =
  | { kind: "beta"; column: number; origin: number }
  | { kind: "sigma" }
  | { kind: "sd"; term: number; row: number }
  | { kind: "cor"; term: number; first: number; second: number };

/**
 * A profiled deviance as a function of the parameter's value; `search`: from every start, not only from the solutions of other
 * points. `ceiling`: for a correlation, a value that it does not exceed anywhere, that of the model without one of the effects
 */
export type Profile = ((value: number, search: boolean) => number) & { ceiling?: () => number };

/** The solutions kept as further starts */
const KEPT = 3;
/** A standard deviation of 0, as a part of its scale: the criterion there differs from that at 0 by its square */
export const NEAR_ZERO = 1e-6;

/**
 * The minimum of -2 log L of the model without one effect of a term, which is the profile where that effect's standard deviation is
 * 0, and `beside`: theta of the whole model at that minimum with a given small standard deviation of the effect
 */
function withoutOne(s: MixedModelStructure, term: number, row: number): { f: number; beside: (sd: number) => number[] } {
  const rest = withoutEffect(s, term, row);
  const n = normalised(rest);
  const parts = criterionParts(n.structure, false);
  // (no random effects are left: theta is empty)
  const e = rest.theta.length === 0 ? { theta: [], f: criterionOf(n.structure, false, undefined, parts)([], false)?.f ?? Infinity } : globalMinimum(n.structure, undefined, [toNormalised(rest, n, rest.theta)], parts);
  if (e === undefined) return { f: Infinity, beside: () => s.theta };
  const theta = fromNormalised(rest, n, e.theta);
  const sigma = Math.sqrt((parts(e.theta)?.prss ?? NaN) / (s.nObs ?? s.y.length));
  return {
    f: e.f,
    beside: (sd) => {
      let k = 0;
      return s.terms.flatMap((t, m) => t.columns.flatMap((_, j) => t.columns.slice(j).map((__, i) => (m !== term || (j !== row && i + j !== row) ? theta[k++]! : i === 0 ? sd / sigma : 0))));
    },
  };
}

/**
 * -2 log L profiled over everything but the target, as a function of the target's value (Infinity where no minimum was
 * found). `theta` and `sigma` are the ML estimate, `scale` the size of the target where it is a standard deviation
 */
export function lmerProfile(s: MixedModelStructure, theta: readonly number[], sigma: number, target: ProfileTarget, scale: number): Profile {
  const kept: number[][] = [];
  const keep = (v: number[]): void => {
    kept.unshift(v);
    if (kept.length > KEPT) kept.pop();
  };
  if (target.kind === "beta") {
    const { column, origin } = target;
    const rest = { ...s, x: s.x.map((row) => row.filter((_, k) => k !== column)), xColNames: s.xColNames.filter((_, k) => k !== column), xAssign: s.xAssign.filter((_, k) => k !== column) };
    const n = normalised(rest);
    // (the part of the column outside the others: the rest only moves their coefficients)
    const own = s.x.map((row) => row[column]!);
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < rest.xColNames.length; j++) {
        const c = n.structure.x.reduce((sum, row, i) => sum + row[j]! * own[i]!, 0) / n.structure.x.reduce((sum, row) => sum + row[j]! ** 2, 0);
        n.structure.x.forEach((row, i) => (own[i]! -= c * row[j]!));
      }
    }
    // (and lme4's start, from which lmer's first minimisation goes)
    const [hat, first] = [theta, s.theta].map((t) => toNormalised(rest, n, t)) as [number[], number[]];
    return (value) => {
      const structure = { ...n.structure, y: s.y.map((y, i) => y - own[i]! * (value - origin)) };
      const e = globalMinimum(structure, undefined, [hat, first, ...kept]);
      if (e === undefined) return Infinity;
      keep(e.theta);
      return e.f;
    };
  }
  if (target.kind === "cor") return correlationProfile(s, theta, sigma, target);
  const n = normalised(s);
  const parts = criterionParts(n.structure, false);
  const [hat, first] = [theta, s.theta].map((t) => toNormalised(s, n, t)) as [number[], number[]];
  const row = target.kind === "sd" ? inverseRow(n.bases[target.term], s.terms[target.term]!.columns.length, target.row) : [];
  const none = target.kind === "sd" ? withoutOne(s, target.term, target.row) : undefined;
  return (value) => {
    if (none !== undefined && value <= NEAR_ZERO * scale) return none.f;
    const v = Math.max(value, NEAR_ZERO * scale);
    const own: Target = target.kind === "sigma" ? { kind: "sigma", value: v } : { kind: "sd", value: v, term: target.term, row };
    // (another sigma beside the same standard deviations of the groups, or the other effects as they are without this one)
    const starts = none === undefined ? [hat.map((t) => (t * sigma) / v)] : [toNormalised(s, n, none.beside(v))];
    const e = globalMinimum(n.structure, own, [hat, first, ...starts, ...kept], parts);
    if (e === undefined) return Infinity;
    keep(e.theta);
    return e.f;
  };
}

/** -2 log L of a structure at theta, sigma and the fixed effects at their estimates given theta */
export function lmerDeviance(s: MixedModelStructure, theta: readonly number[]): number {
  const n = normalised(s);
  return criterionOf(n.structure, false)(toNormalised(s, n, theta), false)?.f ?? NaN;
}

/** The row `i` of the inverse of a basis' R: an effect of the given columns as a combination of those of the basis */
function inverseRow(basis: ColumnBasis | undefined, nc: number, i: number): number[] {
  const unit = (j: number): number[] => Array.from({ length: nc }, (_, k) => (k === j ? 1 : 0));
  return basis === undefined ? unit(i) : Array.from({ length: nc }, (_, j) => solveUpper(basis.r, unit(j))[i]!);
}

/**
 * The held effects of a term of three and more columns apart from the others. `rows`: one or two effects as combinations of the
 * columns of an orthogonal basis (rows of R^-1). `U` is a rotation of that basis whose first columns span them, and `r` the upper
 * triangle that takes the effects to the coordinates of these columns: with B the rows of the effects, (r B, C) are the rows of U' T,
 * C those of the other columns of U, which are free. All of it but the angle between two effects is without the origin of a covariate
 */
function heldApart(rows: readonly (readonly number[])[]): { U: number[][]; r: number[][] } {
  const nc = rows[0]!.length;
  const dot = (a: readonly number[], b: readonly number[]): number => a.reduce((sum, v, i) => sum + v * b[i]!, 0);
  const columns: number[][] = [];
  /** What `v` has outside the columns, twice orthogonalised */
  const outside = (v: readonly number[]): number[] => {
    let out = v.slice();
    for (let pass = 0; pass < 2; pass++) for (const u of columns) { const c = dot(u, out); out = out.map((w, i) => w - c * u[i]!); }
    return out;
  };
  const add = (v: readonly number[]): number => {
    const out = outside(v);
    const size = Math.hypot(...out);
    columns.push(out.map((w) => w / size));
    return size;
  };
  // (the last effect along a column, the one before it with a part along that one)
  const last = add(rows[rows.length - 1]!);
  let r = [[1 / last]];
  if (rows.length === 2) {
    const along = dot(columns[0]!, rows[0]!);
    const own = add(rows[0]!);
    columns.reverse();
    r = [[1 / own, -along / (own * last)], [0, 1 / last]];
  }
  while (columns.length < nc) {
    const left = Array.from({ length: nc }, (_, k) => outside(Array.from({ length: nc }, (_, i) => (i === k ? 1 : 0))));
    add(left.reduce((a, b) => (Math.hypot(...b) > Math.hypot(...a) + 1e-9 ? b : a)));
  }
  return { U: Array.from({ length: nc }, (_, i) => columns.map((u) => u[i]!)), r };
}

/** Coordinates of the models in which a standard deviation or a correlation of a term has a given value */
export interface HeldCoordinates {
  /** The structure on the orthogonal bases of its terms, the two effects concerned first in theirs */
  normal: Normalised;
  /** theta of that structure at the estimate */
  hat: number[];
  /** theta at the coordinates x where the target is `value`; undefined outside the model (a standard deviation below 0) */
  at: (x: readonly number[], value: number) => number[] | undefined;
  /** Coordinates from which a minimum is looked for, first the estimate's */
  starts: (value: number) => number[][];
  /** The derivatives in the coordinates from those in theta */
  gradient: (x: readonly number[], value: number, g: readonly number[]) => number[];
}

/** The sizes of the other standard deviations, relative to those of the estimate or to 1 on the bases */
const SIZES = [0.2, 1, 5];

/**
 * {@link HeldCoordinates} of a target of the terms. With the effect of a standard deviation v first in its term the first row of T
 * is (v, 0, ...) and all its other elements are free; for a correlation see the header. A standard deviation of 0 or a
 * correlation of 1 among the others is a point like others in these coordinates
 */
export function heldCoordinates(given: MixedModelStructure, thetaGiven: readonly number[], target: Extract<ProfileTarget, { kind: "sd" | "cor" }>): HeldCoordinates {
  const correlation = target.kind === "cor";
  const t0 = given.terms[target.term]!;
  const nc = t0.columns.length;
  const leading = correlation ? [target.first, target.second] : [target.row];
  const order = [...leading, ...t0.columns.map((_, j) => j).filter((j) => !leading.includes(j))];
  const place = (i: number, j: number): number => t0.thetaOffset + j * nc - (j * (j - 1)) / 2 + (i - j);
  const T0 = order.map((i) => Array.from({ length: nc }, (_, j) => (j <= i ? thetaGiven[place(i, j)]! : 0)));
  const lower = lowerFactor(T0).L;
  const withBlock = (base: readonly number[], L: readonly (readonly number[])[]): number[] => {
    const out = base.slice();
    for (let j = 0; j < nc; j++) for (let i = j; i < nc; i++) out[place(i, j)] = L[i]![j]!;
    return out;
  };
  const s: MixedModelStructure = { ...given, terms: given.terms.map((t, k) => (k === target.term ? { ...t, columns: order.map((j) => t.columns[j]!), matrix: t.matrix.map((row) => order.map((j) => row[j]!)) } : t)) };
  const normal = normalised(s);
  const hat = toNormalised(s, normal, withBlock(thetaGiven, lower));
  const heldRows = correlation ? 2 : 1;
  const effects = Array.from({ length: heldRows }, (_, i) => inverseRow(normal.bases[target.term], nc, i));
  const apart = nc > 2 ? heldApart(effects) : undefined;
  const r = apart?.r ?? normal.bases[target.term]?.r ?? T0.map((_, i) => T0.map((_, j) => (i === j ? 1 : 0)));
  const others = hat.map((_, j) => j).filter((j) => j < t0.thetaOffset || j >= t0.thetaOffset + (nc * (nc + 1)) / 2);
  const m = r.length > 1 ? r[0]![1]! : 0;
  // (a slope on a covariate far from 0 beside an intercept: the first row of R T, the effect at the middle of the covariate, in the
  // place of coordinates, since a small change of the slope is a large one of that)
  const far = r.length === 2 && Math.abs(m) > r[1]![1]!;
  // (beside an effect of standard deviation 0 the other of two has one parameter, not a row of two)
  const nil = nc === 2 && !correlation ? 2 * NEAR_ZERO * sizeOf(given, target.term, target.row, 1) : -Infinity;
  /** The rows of U' T at the estimate, with the rows of the held effects a triangle */
  const restOfHat = (U: readonly (readonly number[])[]): number[][] => {
    const L = Array.from({ length: nc }, (_, i) => Array.from({ length: nc }, (_, j) => (j <= i ? hat[place(i, j)]! : 0)));
    const times = (w: readonly number[]): number[] => L.map((_, j) => w.reduce((sum, v, i) => sum + v * L[i]![j]!, 0));
    return lowerFactor([...effects, ...U.map((_, k) => U.map((u) => u[k]!)).slice(heldRows)].map(times)).L;
  };
  /** The rows of T that are free, in the units of the basis, and the other terms */
  const tail = [...(apart === undefined ? lower.map((line, i) => line.map((w) => w * (r[i]?.[i] ?? 1))) : restOfHat(apart.U)).flatMap((line, i) => (i < heldRows ? [] : line.slice(0, i + 1))), ...others.map((j) => hat[j]!)];
  /** The block of the bases, R T, at the coordinates, a polynomial of degree 2 in them, and the number of coordinates it takes */
  const blockAt = (x: readonly number[], value: number): { M: number[][]; k: number; inside: boolean } => {
    const T = Array.from({ length: nc }, () => new Array<number>(nc).fill(0));
    let k = 0;
    let inside = true;
    if (correlation) {
      // (squares: a minimum at a standard deviation of 0 is then one of a smooth function)
      const e = x[1]! ** 2 / r[1]![1]!;
      const v = far ? (x[0]! - value * m * e) / r[0]![0]! : x[0]! ** 2 / r[0]![0]!;
      inside = v >= 0;
      T[0]![0] = v;
      T[1]![0] = value * e;
      T[1]![1] = Math.sqrt((1 - value) * (1 + value)) * e;
      k = 2;
    } else T[0]![0] = value;
    const alone = value <= nil;
    if (alone) T[1]![1] = x[k++]! / r[1]![1]!;
    else if (!correlation && far) {
      T[1]![0] = (x[k++]! - r[0]![0]! * value) / m;
      T[1]![1] = x[k++]! / m;
    } else for (let i = heldRows; i < nc; i++) for (let j = 0; j <= i; j++) T[i]![j] = x[k++]! / (r[i]?.[i] ?? 1);
    const M = T.map((free, i) => (i < r.length ? free.map((_, j) => r[i]!.reduce((sum, w, q) => (q < i ? sum : sum + w * T[q]![j]!), 0)) : free));
    // (without the difference of large numbers)
    if (far && !alone) M[0] = M[0]!.map((_, j) => (j === 0 ? x[0]! : j > 1 ? 0 : correlation ? m * T[1]![1]! : x[1]!));
    return { M: apart === undefined ? M : apart.U.map((u) => M.map((_, j) => u.reduce((sum, w, q) => sum + w * M[q]![j]!, 0))), k, inside };
  };
  const at = (x: readonly number[], value: number): number[] | undefined => {
    const { M, k, inside } = blockAt(x, value);
    if (!inside) return undefined;
    const theta = hat.slice();
    others.forEach((j, i) => { theta[j] = x[k + i]!; });
    return withBlock(theta, lowerFactor(M).L);
  };
  const starts = (value: number): number[][] => {
    if (correlation) {
      const from = (v: number, e: number, rest = tail): number[] => [far ? r[0]![0]! * v + value * m * e : Math.sqrt(r[0]![0]! * v), Math.sqrt(r[1]![1]! * e), ...rest];
      const [vHat, eHat] = [Math.hypot(...T0[0]!), Math.hypot(...T0[1]!)];
      const [vUnit, eUnit] = [1 / r[0]![0]!, 1 / r[1]![1]!];
      // (the other effects of the size they have at the estimate, with the two or against them in either direction, and none in their
      // span alone; far from 0 the effect at the middle keeps its sign beside theirs)
      const free = tail.length - others.length;
      const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]].slice(0, apart === undefined ? 0 : 4).map((signs) => {
        let k = 0;
        const rows = Array.from({ length: nc - heldRows }, (_, i) => {
          const row = tail.slice(k, (k += i + heldRows + 1));
          const size = Math.max(1, Math.hypot(...row));
          return row.map((w, j) => (signs[j] ?? 1) * Math.max(Math.abs(w), 0.3 * (j < 2 ? size : 1)));
        }).flat();
        const start = from(vHat || vUnit, eHat || eUnit, [...rows, ...tail.slice(free)]);
        return far ? [Math.abs(start[0]!) * (start[0]! * tail[0]! < 0 ? -1 : 1) * signs[0]!, ...start.slice(1)] : start;
      });
      return [
        from(vHat || 0.1 * vUnit, eHat || 0.1 * eUnit),
        ...(apart === undefined ? SIZES.flatMap((a) => SIZES.map((b) => from((vHat || vUnit) * a, (eHat || eUnit) * b))) : directions),
        // (at the middle of a covariate far from 0: standard deviations there, and not at 0, of the size of the residual)
        ...(far ? SIZES.flatMap((a) => SIZES.map((b) => [a, Math.sqrt(b), ...tail])) : []),
      ];
    }
    if (nc === 1) return [tail, ...(tail.length === 0 ? [] : [0.3, 3].map((c) => tail.map((v) => c * (v || 0.3))))];
    const own = tail.slice();
    // (the estimate's other rows; far from 0 the estimate's first row of R T)
    if (far) [own[0], own[1]] = [r[0]![0]! * lower[0]![0]! + m * lower[1]![0]!, m * lower[1]![1]!];
    if (nc !== 2) return [own, ...[0.3, 3].map((c) => own.map((v, j) => c * (v || (j % 2 ? 0.1 : 0.3))))];
    const rest = own.slice(2);
    if (value <= nil) return [Math.hypot(tail[0]!, tail[1]!), 0.1, 1, 4].map((v) => [v, ...rest]);
    // (the last: the other effect nearly proportional to this one, of its size, however large that is)
    const large = r[0]![0]! * value;
    return [own, ...[-2, -0.5, 0, 0.5, 2].flatMap((a) => [0.1, 1].map((b) => [a, b, ...rest])), ...[-1, -0.3, 0.3, 1].map((c) => [c * large, 0.1, ...rest]), ...(rest.length === 0 ? [] : [own.map((v, j) => (j < 2 ? v : 3 * (v || 0.3)))])];
  };
  // With M = R T and L = M Q its lower triangle, Q a rotation: dL = dM Q + L A for the antisymmetric A that keeps L a triangle
  const gradient = (x: readonly number[], value: number, g: readonly number[]): number[] => {
    const { M, k } = blockAt(x, value);
    const { L, Q } = lowerFactor(M);
    return x.map((v, c) => {
      if (c >= k) return g[others[c - k]!]!;
      const h = 2 ** -6 * Math.max(1, Math.abs(v));
      const [plus, minus] = [h, -h].map((d) => blockAt(x.map((w, i) => (i === c ? w + d : w)), value).M);
      const D = M.map((_, i) => Array.from({ length: nc }, (_, j) => Q.reduce((sum, row, q) => sum + ((plus![i]![q]! - minus![i]![q]!) / (2 * h)) * row[j]!, 0)));
      const A = M.map(() => new Array<number>(nc).fill(0));
      for (let i = 0; i < nc; i++) {
        for (let q = i + 1; q < nc; q++) {
          let sum = D[i]![q]!;
          for (let j = 0; j < i; j++) sum += L[i]![j]! * A[j]![q]!;
          const a = L[i]![i] === 0 ? 0 : -sum / L[i]![i]!;
          A[i]![q] = a;
          A[q]![i] = -a;
        }
      }
      let out = 0;
      for (let j = 0; j < nc; j++) for (let i = j; i < nc; i++) out += g[place(i, j)]! * L[i]!.reduce((sum, w, q) => sum + w * A[q]![j]!, D[i]![j]!);
      return out;
    });
  };
  return { normal, hat, at, starts, gradient };
}

function correlationProfile(given: MixedModelStructure, thetaGiven: readonly number[], sigma: number, target: Extract<ProfileTarget, { kind: "cor" }>): Profile {
  const held = heldCoordinates(given, thetaGiven, target);
  const { structure } = held.normal;
  const parts = criterionParts(structure, false);
  const criterion = criterionOf(structure, false, undefined, parts);
  const criterionAt = (c: number): Criterion => (x, gradient) => {
    const theta = held.at(x, c);
    const e = theta === undefined ? undefined : criterion(theta, gradient);
    return e?.g === undefined ? e : { f: e.f, g: held.gradient(x, c, e.g) };
  };
  // the model without one of the two effects, whatever the correlation
  let without: number | undefined;
  const ceiling = (): number => (without ??= Math.min(...[target.first, target.second].map((row) => withoutOne(given, target.term, row).f)));
  const kept: number[][] = [];
  return Object.assign((c: number): number => {
    if (!(Math.abs(c) <= 1)) return Infinity;
    const f = criterionAt(c);
    const none = ceiling();
    let best: { theta: number[]; f: number } | undefined;
    const see = (e: { theta: number[]; f: number }): void => { if (e.f < (best?.f ?? Infinity)) best = e; };
    const points = [...held.starts(c), ...kept].flatMap((theta) => {
      const value = f(theta, false)?.f;
      return value === undefined || !Number.isFinite(value) ? [] : [{ theta, f: value }];
    });
    points.sort((a, b) => a.f - b.f);
    const seen: { theta: number[]; f: number }[] = [];
    for (const p of points.slice(0, 5)) {
      const e = descend(f, p.theta, seen, (x) => x.slice());
      if (e !== undefined) seen.push(e);
      see(e ?? p);
    }
    if (best !== undefined) {
      const { theta: start } = best;
      try {
        see(minimiseWithRestarts(problemOf({ ...structure, terms: [], lower: start.map(() => -Infinity) }, f), start, [], { bestOnFailure: true }));
      } catch {
        // (the lowest point reached stands)
      }
      kept.unshift(best.theta);
      if (kept.length > KEPT) kept.pop();
    }
    return Math.min(none, best?.f ?? Infinity);
  }, { ceiling });
}

/** The residual standard deviation `sigma` in the unit of the column of an effect */
export function sizeOf(s: MixedModelStructure, term: number, row: number, sigma: number): number {
  return sigma / (Math.sqrt(s.terms[term]!.matrix.reduce((sum, line) => sum + line[row]! ** 2, 0) / s.y.length) || 1);
}
