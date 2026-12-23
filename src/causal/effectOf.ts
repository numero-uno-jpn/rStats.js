// Whether the coefficient of a column of a model (a mediator, a treatment, a predictor) is the effect of that column, and
// the effect through the fitted function where another spelling of the model hides it. Decided from the values of the
// model matrix on changed data, that is, from the functions that its columns span, never from the names of the terms:
// `pre * G` and `G + G:pre`, or `C + pre` and `I(C - pre) + C`, are one case. Written for rStats.js (no ported code).
//
// The definition. The column m is a function of columns of the data (I(M - pre) of M and pre). Its effect is the change of
// the prediction for one unit more of m, brought about by one column of the data that m reads, its carrier, with all other
// columns of the data held. The carriers are tried in this order: those in which m increases (M of M - pre, w of w / h^2),
// then the others. The first for which the change of the prediction is the same in every row is taken (rows of one value of
// m and of the moderator are compared). Then
// - where no other column of the model changes with the carrier, the effect is the coefficient of m;
// - where others change in proportion (I(C - M) beside M, M beside M - pre), it is the sum of the coefficients with these
//   proportions, the same number as in the spelling where none does (C beside M, pre beside M - pre);
// - where others change as another function of m alone (I(M^2)), it depends on m: the caller decides.
// No effect: the change differs between rows through a column of the data that m does not read (X:M, M:G, I(M / Z)): an
// interaction. Where it differs through m's own columns only (w beside w / h^2), the next carrier is tried (h); and if
// none is left, the coefficient is the effect if some change of the data leaves all other columns of the model as they are
// and changes m (I(w0 / h^2) and w beside I(w / h^2)), else there is none.
// Two models whose columns span the same functions have the same answer, also with aliased terms in any order.

import { evaluateCalls } from "../models/modelMatrix.js";
import { dataRows, fitColumns, type FormulaModelInfo } from "../models/formulaPredict.js";
import type { DataFrame } from "../models/modelFrame.js";
import { maxOf, minOf } from "../internal/extremes.js";

/** A model as the functions of the data that its columns are */
export interface EffectModel {
  info: FormulaModelInfo;
  /** The data on the rows of the fit */
  data: DataFrame;
  n: number;
  columns: ReturnType<typeof fitColumns>;
  /** The columns with an estimated coefficient, in order */
  kept: number[];
}

export function effectModel(info: FormulaModelInfo, data: DataFrame, rows: readonly number[], coefficients: ArrayLike<number>): EffectModel {
  const own = dataRows(data, rows);
  const columns = fitColumns(info, own, rows.map((_, i) => i));
  return { info, data: own, n: rows.length, columns, kept: columns.parts.map((_, j) => j).filter((j) => !Number.isNaN(coefficients[j]!)) };
}

/** Whether a column of the data holds numbers (booleans and strings are the levels of factors) */
export const isNumeric = (model: EffectModel, name: string): boolean => {
  const column = (Object.hasOwn(model.data, name) ? model.data[name] : undefined) as ArrayLike<unknown> | undefined;
  return column !== undefined && Array.from({ length: model.n }, (_, i) => column[i]).every((v) => typeof v === "number");
};
const numbers = (model: EffectModel, name: string): number[] => Array.from({ length: model.n }, (_, i) => (model.data[name] as ArrayLike<number>)[i]!);

/** The model matrix with other values of some columns of the data */
function matrixAt(model: EffectModel, change: Readonly<Record<string, readonly unknown[]>>): number[][] {
  return fitColumns(model.info, { ...model.data, ...change } as DataFrame, Array.from({ length: model.n }, (_, i) => i)).x;
}

/** One column of the model of one variable, on changed data */
function columnAt(model: EffectModel, j: number, change: Readonly<Record<string, readonly unknown[]>>): number[] {
  const part = model.columns.parts[j]!.length === 1 ? model.columns.parts[j]![0]! : undefined;
  const call = part === undefined || part.factor !== undefined ? undefined : model.columns.calls.get(part.variable);
  if (part === undefined || call === undefined) return matrixAt(model, change).map((r) => r[j]!);
  const e = evaluateCalls(new Map([[part.variable, call]]), { ...model.data, ...change } as DataFrame, model.info.state, model.columns.columnsOf(part.variable));
  return Array.from((e.matrices[part.variable]?.cols[part.index] ?? e.data[part.variable]) as ArrayLike<number>);
}

/** The columns of the data that a column of the model reads */
export const readsOf = (model: EffectModel, j: number): string[] =>
  [...new Set(model.columns.parts[j]!.flatMap((q) => model.columns.columnsOf(q.variable)))].filter((v) => Object.hasOwn(model.data, v));

/** The rounding of the values of a column, relative to the largest */
const TOLERANCE = 1e-11;

/** The part of `target` outside the span of `vectors`, relative to its size (Gram-Schmidt, each step twice) */
function outside(target: readonly number[], vectors: readonly (readonly number[])[], drop: number): number {
  const basis: number[][] = [];
  const unit = (v: readonly number[]): number[] | undefined => {
    const size = Math.max(...v.map(Math.abs), 0);
    if (!(size > 0 && size < Infinity)) return undefined;
    const s = v.map((x) => x / size), norm = Math.sqrt(s.reduce((t, x) => t + x * x, 0));
    return s.map((x) => x / norm);
  };
  const reduce = (v: readonly number[]): number[] => {
    let r = v.slice();
    for (let pass = 0; pass < 2; pass++) for (const q of basis) {
      const dot = q.reduce((t, x, i) => t + x * r[i]!, 0);
      r = r.map((x, i) => x - dot * q[i]!);
    }
    return r;
  };
  const length = (v: readonly number[]): number => Math.sqrt(v.reduce((t, x) => t + x * x, 0));
  for (const v of vectors) {
    const u = unit(v);
    if (u === undefined) continue;
    const r = reduce(u);
    if (length(r) > drop) basis.push(unit(r)!);
  }
  const t = unit(target);
  return t === undefined ? 0 : length(reduce(t));
}

const median = (v: readonly number[]): number => v.slice().sort((a, b) => a - b)[v.length >> 1]!;

/**
 * The model matrix with the column j at two or more common values in all rows, changed through the column `s` of the data
 * (and `fixed` at given values): the values of j, and the rows where the value was reached
 */
function atCommonValues(model: EffectModel, j: number, s: string, fixed: Readonly<Record<string, readonly unknown[]>>): { x: number[][][]; value: number[]; rows: number[] } {
  const all = Array.from({ length: model.n }, (_, i) => i);
  const raw = Array.from({ length: model.n }, (_, i) => (model.data[s] as ArrayLike<unknown>)[i]);
  const numeric = isNumeric(model, s);
  const several = readsOf(model, j).filter((v) => !Object.hasOwn(fixed, v)).length > 1;
  const at = (value: unknown): number[][] => matrixAt(model, { ...fixed, [s]: raw.map(() => value) });
  const part = model.columns.parts[j]![0]!;
  if (!several || !numeric || part.factor !== undefined) {
    const distinct = [...new Set(raw)];
    let values: unknown[] = distinct;
    if (numeric) {
      const sorted = (distinct as number[]).sort((a, b) => a - b);
      values = sorted.length <= 5 ? sorted : [0, 0.25, 0.5, 0.75, 1].map((p) => sorted[Math.round(p * (sorted.length - 1))]!);
    } else if (part.factor === undefined) values = distinct.slice(0, 6);
    const x = values.map(at);
    return { x, value: x.map((m) => m[0]![j]!), rows: all };
  }
  // the value of s in each row that gives the column the value t, by the secant method (one step for I(M - pre))
  const start = raw as number[], m0 = columnAt(model, j, fixed);
  const spread = maxOf(start) - minOf(start) || Math.abs(start[0]!) || 1;
  const sorted = m0.filter(Number.isFinite).sort((a, b) => a - b);
  const range = sorted.at(-1)! - sorted[0]! || Math.abs(sorted[0]!) || 1;
  const targets = [0.2, 0.5, 0.8].map((p) => sorted[Math.round(p * (sorted.length - 1))]!);
  const reached = all.map(() => true);
  const x = targets.map((t) => {
    let a = start.slice(), fa = m0.slice(), b = start.map((v) => v + 0.01 * spread);
    let fb = columnAt(model, j, { ...fixed, [s]: b });
    for (let k = 0; k < 40; k++) {
      const next = b.map((v, i) => {
        const d = fb[i]! - fa[i]!;
        const u = d === 0 || Math.abs(fb[i]! - t) <= 1e-15 * range ? v : v - ((fb[i]! - t) * (v - a[i]!)) / d;
        return Number.isFinite(u) ? u : v;
      });
      if (next.every((v, i) => v === b[i])) break;
      [a, fa] = [b, fb];
      b = next;
      fb = columnAt(model, j, { ...fixed, [s]: b });
    }
    fb.forEach((v, i) => { if (!(Math.abs(v - t) <= 1e-10 * Math.max(range, Math.abs(t)))) reached[i] = false; });
    return matrixAt(model, { ...fixed, [s]: b });
  });
  return { x, value: targets, rows: all.filter((i) => reached[i]) };
}

/** Which of `others` change with the column s of the data, the rest held */
function changedBy(model: EffectModel, s: string, others: readonly number[]): Set<number> {
  const out = new Set<number>(), base = model.columns.x;
  const raw = Array.from({ length: model.n }, (_, i) => (model.data[s] as ArrayLike<unknown>)[i]);
  let changes: unknown[][];
  if (isNumeric(model, s) && new Set(raw).size > 2) {
    const spread = maxOf(raw as number[]) - minOf(raw as number[]);
    changes = [0.01, 0.13, 0.61, -0.13, -0.61].map((h) => (raw as number[]).map((v) => v + h * spread));
  } else changes = [...new Set(raw)].slice(0, 8).map((v) => raw.map(() => v));
  for (const change of changes) {
    const x = matrixAt(model, { [s]: change });
    for (const k of others) {
      if (!out.has(k) && x.some((r, i) => Number.isNaN(r[k]!) !== Number.isNaN(base[i]![k]!) || Math.abs(r[k]! - base[i]![k]!) > TOLERANCE * Math.max(Math.abs(r[k]!), Math.abs(base[i]![k]!)))) out.add(k);
    }
  }
  return out;
}

/** How a column changes with j through a carrier: in proportion (`slope`), as another function of j alone, or otherwise */
type Change = { kind: "linear"; slope: number } | { kind: "curved" | "varies" };

function changesOf(model: EffectModel, j: number, s: string, ks: readonly number[], fixed: Readonly<Record<string, readonly unknown[]>>): Map<number, Change> {
  const { x, value, rows } = atCommonValues(model, j, s, fixed);
  const out = new Map<number, Change>();
  for (const k of ks) {
    const at = x.map((m) => rows.map((i) => m[i]![k]!));
    const used = rows.map((_, r) => r).filter((r) => at.every((v) => Number.isFinite(v[r]!)));
    const size = at.reduce((t, v) => used.reduce((u, r) => Math.max(u, Math.abs(v[r]!)), t), 0);
    const steps = at.slice(1).map((v) => used.map((r) => v[r]! - at[0]![r]!));
    if (used.length === 0 || steps.some((v) => maxOf(v) - minOf(v) > TOLERANCE * size)) {
      out.set(k, { kind: "varies" });
      continue;
    }
    const last = value.reduce((best, v, i) => (Math.abs(v - value[0]!) > Math.abs(value[best]! - value[0]!) ? i : best), 0);
    const slope = last === 0 ? 0 : steps[last - 1]![0]! / (value[last]! - value[0]!);
    const linear = steps.every((v, i) => Math.abs(v[0]! - slope * (value[i + 1]! - value[0]!)) <= 100 * TOLERANCE * size);
    out.set(k, linear ? { kind: "linear", slope } : { kind: "curved" });
  }
  return out;
}

/** Whether some change of the data leaves all the columns `others` as they are and changes the column j, in every row */
function canChangeAlone(model: EffectModel, j: number, others: readonly number[], fixed: readonly string[]): boolean {
  const read = [...new Set([j, ...others].flatMap((k) => readsOf(model, k)))].filter((v) => isNumeric(model, v) && !fixed.includes(v));
  const slopes = read.map((v) => {
    const raw = numbers(model, v), h = 1e-5 * (maxOf(raw) - minOf(raw));
    const [up, down] = [h, -h].map((d) => matrixAt(model, { [v]: raw.map((u) => u + d) }));
    return up!.map((r, i) => r.map((u, k) => u - down![i]![k]!));
  });
  for (let i = 0; i < model.n; i++) {
    const gradient = (k: number): number[] => slopes.map((d) => d[i]![k]!);
    if (gradient(j).every((v) => v === 0)) continue;
    if (!(outside(gradient(j), others.map(gradient), 1e-6) > 1e-5)) return false;
  }
  return true;
}

/**
 * The result of {@link effectOf}: the carrier (undefined where the coefficient is the effect without one), the other
 * columns that change with it in proportion, with these proportions, and those that are another function of the column
 * alone; or the terms that forbid an effect
 */
export type Effect = { ok: true; carrier: string | undefined; proportions: Map<number, number>; curved: number[] } | { ok: false; terms: number[] };

/**
 * The effect of the column j by the definition at the top of the file. `apart` are columns that the caller accounts for
 * itself (the interaction with the moderator); `held` is a column of the data that the caller holds (the moderator): an
 * interaction with it is none, and it is no carrier.
 */
export function effectOf(model: EffectModel, j: number, options: { apart?: readonly number[]; held?: string } = {}): Effect {
  const { apart = [], held } = options;
  const coefficientAlone: Effect = { ok: true, carrier: undefined, proportions: new Map(), curved: [] };
  const reads = readsOf(model, j).filter((v) => v !== held);
  // (the columns of the other levels of a factor are contrasts beside j, no covariates)
  const own = model.columns.parts[j]!.length === 1 ? model.columns.parts[j]![0]! : undefined;
  const isSibling = (k: number): boolean => own?.factor !== undefined && model.columns.parts[k]!.length === 1 && model.columns.parts[k]![0]!.variable === own.variable;
  const others = model.kept.filter((k) => k !== j && !apart.includes(k) && !isSibling(k));
  const constant = (name: string): Record<string, readonly unknown[]> => {
    const raw = model.data[name] as ArrayLike<unknown>;
    const v = isNumeric(model, name) ? median(numbers(model, name)) : raw[0];
    return { [name]: model.columns.x.map(() => v) };
  };
  const fixed = held !== undefined && Object.hasOwn(model.data, held) ? constant(held) : {};
  const carriers = reads.length === 1 ? reads : reads.filter((v) => isNumeric(model, v));
  if (carriers.length === 0) return coefficientAlone;
  let terms: number[] = [];
  const through = (s: string): Effect | "interaction" | undefined => {
    const changed = changedBy(model, s, others);
    const inW = others.filter((k) => changed.has(k));
    const changes = changesOf(model, j, s, inW, fixed);
    const bad = inW.filter((k) => changes.get(k)!.kind === "varies");
    if (bad.length === 0) {
      const proportions = new Map<number, number>();
      for (const [k, c] of changes) if (c.kind === "linear") proportions.set(k, c.slope);
      return { ok: true, carrier: s, proportions, curved: inW.filter((k) => changes.get(k)!.kind === "curved") };
    }
    if (terms.length === 0) terms = bad;
    if (reads.length === 1) return "interaction";
    // with the other columns that j reads at one value in all rows, only what j does not read can make a difference
    const alike = Object.assign({}, fixed, ...reads.filter((v) => v !== s).map(constant)) as Record<string, readonly unknown[]>;
    const outer = bad.filter((k) => changesOf(model, j, s, [k], alike).get(k)!.kind === "varies");
    if (outer.length === 0) return undefined;
    terms = outer;
    return "interaction";
  };
  let first = carriers;
  if (carriers.length > 1) {
    const base = columnAt(model, j, {});
    const rises = carriers.filter((v) => {
      const raw = numbers(model, v), h = 1e-3 * (maxOf(raw) - minOf(raw));
      return columnAt(model, j, { [v]: raw.map((u) => u + h) }).reduce((t, u, i) => t + (Number(u) - Number(base[i]!) || 0), 0) > 0;
    });
    if (rises.length > 0) first = rises;
  }
  for (const s of first) {
    const effect = through(s);
    if (effect === "interaction") return { ok: false, terms };
    if (effect !== undefined) return effect;
  }
  for (const s of carriers.filter((v) => !first.includes(v))) {
    const effect = through(s);
    if (typeof effect === "object") return effect;
  }
  return canChangeAlone(model, j, others, held === undefined ? [] : [held]) ? coefficientAlone : { ok: false, terms };
}

/**
 * Whether the columns `js` are combinations of the model's estimated columns as functions of the data, not only on the
 * rows of the fit: x beside I(x - z) and z, but not x:z where z is constant in the data
 */
export function isCombination(model: EffectModel, js: readonly number[]): boolean {
  const read = [...new Set(model.columns.parts.flatMap((_, k) => readsOf(model, k)))].filter((v) => isNumeric(model, v));
  const moved = matrixAt(model, Object.fromEntries(read.map((v, c) => {
    const raw = numbers(model, v), size = Math.max(maxOf(raw) - minOf(raw), Math.abs(raw[0]!)) || 1;
    // (other changes in each row and column, of the size of the values, so that x:z with z near 1e8 is not 1e8 x: multiples of the golden ratio modulo 1)
    return [v, raw.map((u, i) => u + 0.5 * size * (((i + 1) * (c + 1) * 0.6180339887498949) % 1))];
  })));
  const both = (k: number): number[] => [...model.columns.x.map((r) => r[k]!), ...moved.map((r) => r[k]!)];
  const kept = model.kept.map(both);
  return js.every((j) => outside(both(j), kept, 1e-9) < 1e-8);
}

/**
 * The change of every column of the model for one unit of the column j through the column s of the data, with `fixed` at
 * given values: the weights of the coefficients in the effect of j. Undefined where it differs between rows or between
 * values of j
 */
export function effectWeights(model: EffectModel, j: number, s: string, fixed: Readonly<Record<string, number>>): number[] | undefined {
  const at = Object.fromEntries(Object.entries(fixed).map(([k, v]) => [k, model.columns.x.map(() => v)]));
  const { x, value, rows } = atCommonValues(model, j, s, at);
  if (rows.length === 0 || value.length < 2) return undefined;
  const last = value.length - 1, step = value[last]! - value[0]!;
  const weights = model.columns.parts.map((_, k) => (x[last]![rows[0]!]![k]! - x[0]![rows[0]!]![k]!) / step);
  for (const k of model.kept) {
    const size = Math.max(...x.flatMap((m) => rows.map((i) => Math.abs(m[i]![k]!))));
    for (let v = 1; v <= last; v++) for (const i of rows) {
      const expected = weights[k]! * (value[v]! - value[0]!);
      if (!(Math.abs(x[v]![i]![k]! - x[0]![i]![k]! - expected) <= TOLERANCE * 100 * Math.max(size, Math.abs(expected)))) return undefined;
    }
  }
  // (weights of 0 and 1 without the rounding of the differences)
  return weights.map((w, k) => (Math.abs(w - Math.round(w)) <= 1e-9 * Math.max(1, Math.max(...rows.map((i) => Math.abs(x[0]![i]![k]!))) / Math.abs(step)) ? Math.round(w) : w));
}
