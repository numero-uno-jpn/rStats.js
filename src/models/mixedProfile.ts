// The points of the likelihood profiles of a linear mixed model (confintLmer): -2 log L maximised over everything but one
// parameter. Written for rStats.js (no ported code).
//
// A point is a fit with one parameter fixed, and is found as the fit is, by the search for the global minimum over theta
// (src/models/mixedGlobal.ts), on the same normalised structure:
// - a fixed effect at b: the model without its column, fitted to y - b x;
// - sigma, or the standard deviation of a random effect: the criterion as a function of theta alone, with sigma given,
//   or sigma = v / |row T|, which needs no constraint;
// - a correlation c of the effects i and j of a term: their rows of T are (v, 0) and e (c, sqrt(1 - c^2)), which is linear in
//   the standard deviations v and e (relative to sigma). For a covariate far from 0 the minimum is a narrow valley in v and
//   e, so that in the place of v stands the first row of R T, the standard deviation at the middle of the covariate. Where v
//   or e is 0 at the minimum the correlation is no matter: the point is then that of the model without that effect.
// The solutions of the points before are further starts.

import { lowerFactor, solveUpper, type ColumnBasis } from "./mixedBasis.js";
import { criterionParts } from "./mixedCondensed.js";
import { criterionOf, descend, globalMinimum, normalised, problemOf, toNormalised, type Criterion, type Target } from "./mixedGlobal.js";
import { minimiseWithRestarts } from "./mixedMinimiser.js";
import type { MixedModelStructure } from "./mixedStructure.js";

/** The parameter of a profile: a fixed effect (`column` of X, `origin` what is subtracted from it already), sigma, a
 * standard deviation, or the correlation of the effects `first` < `second` of a term */
export type ProfileTarget =
  | { kind: "beta"; column: number; origin: number }
  | { kind: "sigma" }
  | { kind: "sd"; term: number; row: number }
  | { kind: "cor"; term: number; first: number; second: number };

/** The solutions kept as further starts */
const KEPT = 3;
/** A standard deviation of 0, as a part of its scale: the criterion there differs from that at 0 by its square */
const NEAR_ZERO = 1e-6;

/**
 * -2 log L profiled over everything but the target, as a function of the target's value (Infinity where no minimum was
 * found). `theta` and `sigma` are the ML estimate, `scale` the size of the target where it is a standard deviation
 */
export function lmerProfile(s: MixedModelStructure, theta: readonly number[], sigma: number, target: ProfileTarget, scale: number): (value: number) => number {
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
    const hat = toNormalised(rest, n, theta);
    return (value) => {
      const structure = { ...n.structure, y: s.y.map((y, i) => y - own[i]! * (value - origin)) };
      const e = globalMinimum(structure, undefined, [hat, ...kept]);
      if (e === undefined) return Infinity;
      keep(e.theta);
      return e.f;
    };
  }
  if (target.kind === "cor") return correlationProfile(s, theta, sigma, target);
  const n = normalised(s);
  const parts = criterionParts(n.structure, false);
  const hat = toNormalised(s, n, theta);
  const row = target.kind === "sd" ? inverseRow(n.bases[target.term], s.terms[target.term]!.columns.length, target.row) : [];
  return (value) => {
    const v = Math.max(value, NEAR_ZERO * scale);
    const own: Target = target.kind === "sigma" ? { kind: "sigma", value: v } : { kind: "sd", value: v, term: target.term, row };
    // (sigma = v / |row T|: the same groups' standard deviations with another sigma)
    const starts = target.kind === "sigma" ? [hat.map((t) => (t * sigma) / v)] : [];
    const e = globalMinimum(n.structure, own, [hat, ...starts, ...kept], parts);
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

function correlationProfile(given: MixedModelStructure, thetaGiven: readonly number[], sigma: number, target: Extract<ProfileTarget, { kind: "cor" }>): (value: number) => number {
  // the two effects first in their term
  const t0 = given.terms[target.term]!;
  const nc = t0.columns.length;
  const order = [target.first, target.second, ...t0.columns.map((_, j) => j).filter((j) => j !== target.first && j !== target.second)];
  const place = (i: number, j: number): number => t0.thetaOffset + j * nc - (j * (j - 1)) / 2 + (i - j);
  const T0 = order.map((i) => Array.from({ length: nc }, (_, j) => (j <= i ? thetaGiven[place(i, j)]! : 0)));
  const thetaOf = (base: readonly number[], T: readonly (readonly number[])[]): number[] => {
    const out = base.slice();
    const { L } = lowerFactor(T);
    for (let j = 0; j < nc; j++) for (let i = j; i < nc; i++) out[place(i, j)] = L[i]![j]!;
    return out;
  };
  const s: MixedModelStructure = { ...given, terms: given.terms.map((t, k) => (k === target.term ? { ...t, columns: order.map((j) => t.columns[j]!), matrix: t.matrix.map((row) => order.map((j) => row[j]!)) } : t)) };
  const n = normalised(s);
  const parts = criterionParts(n.structure, false);
  const criterion = criterionOf(n.structure, false, undefined, parts);
  const r = n.bases[target.term]?.r ?? T0.map((_, i) => T0.map((_, j) => (i === j ? 1 : 0)));
  const hat = toNormalised(s, n, thetaOf(thetaGiven, T0));
  // the other elements: the rows of the term's other effects in the units of the basis, then the other terms' theta
  const others = hat.map((_, j) => j).filter((j) => j < t0.thetaOffset || j >= t0.thetaOffset + (nc * (nc + 1)) / 2);
  const lower = lowerFactor(T0).L;
  const m = r[0]![1]!;
  /** theta of the normalised structure from (P, E, the other rows, the other terms) at the correlation c */
  const at = (x: readonly number[], c: number): number[] | undefined => {
    const E = x[1]!;
    const e = E / r[1]![1]!;
    const v = (x[0]! - c * m * e) / r[0]![0]!;
    if (!(v >= 0 && e >= 0)) return undefined;
    const T = Array.from({ length: nc }, () => new Array<number>(nc).fill(0));
    T[0]![0] = v;
    T[1]![0] = c * e;
    T[1]![1] = Math.sqrt((1 - c) * (1 + c)) * e;
    let k = 2;
    for (let i = 2; i < nc; i++) for (let j = 0; j <= i; j++) T[i]![j] = x[k++]! / r[i]![i]!;
    const M = r.map((line, i) => Array.from({ length: nc }, (_, j) => line.reduce((sum, w, q) => (q < i ? sum : sum + w * T[q]![j]!), 0)));
    // (the first row without the difference of large numbers)
    if (nc === 2) M[0] = [x[0]!, m * T[1]![1]!];
    const theta = hat.slice();
    for (const j of others) theta[j] = x[k++]!;
    return thetaOf(theta, M);
  };
  /** (P, E, ...) of standard deviations v and e of the two effects, the others as estimated */
  const from = (v: number, e: number, c: number): number[] => [
    r[0]![0]! * v + c * m * e,
    r[1]![1]! * e,
    ...lower.flatMap((line, i) => (i < 2 ? [] : line.slice(0, i + 1).map((w) => w * r[i]![i]!))),
    ...others.map((j) => hat[j]!),
  ];
  const criterionAt = (c: number): Criterion => (x, gradient) => {
    const theta = at(x, c);
    const e = theta === undefined ? undefined : criterion(theta, gradient);
    if (theta === undefined || e?.g === undefined) return e === undefined ? undefined : { f: e.f };
    const g = x.map((v, i) => {
      const h = 1e-6 * Math.max(1e-3, Math.abs(v));
      const [plus, minus] = [h, -h].map((d) => at(x.map((w, k) => (k === i ? w + d : w)), c));
      if (plus === undefined && minus === undefined) return NaN;
      return e.g!.reduce((sum, w, k) => sum + w * ((plus ?? theta)[k]! - (minus ?? theta)[k]!), 0) / (plus !== undefined && minus !== undefined ? 2 * h : h);
    });
    return { f: e.f, g };
  };
  // the model without one of the two effects, whatever the correlation
  let without: number | undefined;
  const withoutOne = (): number => (without ??= Math.min(...[target.first, target.second].map((row) => {
    const own = inverseRow(n.bases[target.term], nc, order.indexOf(row));
    const size = sigma / Math.max(1e-300, Math.hypot(...given.terms[target.term]!.matrix.map((line) => line[row]!)) / Math.sqrt(given.y.length));
    return globalMinimum(n.structure, { kind: "sd", value: NEAR_ZERO * size, term: target.term, row: own }, [hat], parts)?.f ?? Infinity;
  })));
  const [vHat, eHat] = [Math.hypot(...T0[0]!), Math.hypot(...T0[1]!)];
  const [vUnit, eUnit] = [1 / r[0]![0]!, 1 / r[1]![1]!];
  const kept: { x: number[]; c: number }[] = [];
  return (c) => {
    if (!(Math.abs(c) <= 1)) return Infinity;
    const f = criterionAt(c);
    const none = withoutOne();
    let best: { theta: number[]; f: number } | undefined;
    const see = (e: { theta: number[]; f: number } | undefined): void => { if (e !== undefined && e.f < (best?.f ?? Infinity)) best = e; };
    const sizes = [0.2, 1, 5];
    const points = [
      from(vHat || 0.1 * vUnit, eHat || 0.1 * eUnit, c),
      ...sizes.flatMap((a) => sizes.map((b) => from((vHat || vUnit) * a, (eHat || eUnit) * b, c))),
      // (at the middle of a covariate far from 0: standard deviations there, and not at 0, of the size of the residual)
      ...(m === 0 ? [] : sizes.flatMap((a) => sizes.map((b) => [a, b, ...from(vHat, eHat, c).slice(2)]))),
      ...kept.map((k) => k.x),
    ].flatMap((theta) => {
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
      try {
        const start = best;
        const structure = { ...n.structure, terms: [], lower: start.theta.map(() => -Infinity) };
        see(minimiseWithRestarts(problemOf(structure, f), start.theta, [], { bestOnFailure: true }));
      } catch {
        // (the lowest point reached stands)
      }
      kept.unshift({ x: best.theta, c });
      if (kept.length > KEPT) kept.pop();
    }
    return Math.min(none, best?.f ?? Infinity);
  };
}
