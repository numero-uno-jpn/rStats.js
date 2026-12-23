// Whether the coefficient of a column of a model (a mediator, a treatment, a predictor) is the effect of that column, and
// the effect through the fitted function where another spelling of the model hides it. Decided from the values of the
// model matrix on changed data, that is, from the functions that its columns span, never from the names of the terms:
// `pre * G` and `G + G:pre`, or `C + pre` and `I(C - pre) + C`, are one case. Written for rStats.js (no ported code).
//
// The definition. The column m is a quantity of its own, whatever its spelling. Its effect is the change of the linear
// predictor for one unit more of m with every covariate held: those of its model and those of a second model (the mediator
// model for a mediator of the outcome model). The offset is a column with the coefficient 1.
// - A column contains m when it is a function of m and of columns of the data that m does not read: all that read M for
//   M or log(M); X:I(M - pre) for I(M - pre), but neither M nor pre. Those that change in proportion with m are counted in
//   the effect (I(C - M) beside M); those that are another function of m alone (I(M^2)) are left to the caller; where the
//   change depends on another column (X:M), there is no effect: an interaction.
// - The others are covariates, and are held: the effect is the coefficient of m, as for a column of the data with the
//   numbers of m. That holds with the same covariates in both models. Where they differ there is no effect if the covariates
//   beside m fix it (w and h beside I(w / h^2)), or if one of them is m and what the second model holds (M beside I(M - pre)
//   with pre in the second model): with that one held, or pre, the effect is another.
// - A covariate in which a column of m interacts with something else (M:G beside I(M - pre)) is held where the second model
//   reads that column. Otherwise there is no effect for a column in which m increases (M), and pre:G is a covariate.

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
  /** The columns, and last the offset where the model has one */
  columns: ReturnType<typeof fitColumns>;
  /** The columns with an estimated coefficient, in order */
  kept: number[];
  /** The place of the offset among the columns (-1 without one) */
  offset: number;
}

export function effectModel(info: FormulaModelInfo, data: DataFrame, rows: readonly number[], coefficients: ArrayLike<number>): EffectModel {
  const own = dataRows(data, rows);
  const fitted = fitColumns(info, own, rows.map((_, i) => i));
  const offsets = offsetsOf(fitted, info);
  const kept = fitted.parts.map((_, j) => j).filter((j) => !Number.isNaN(coefficients[j]!));
  if (offsets.length === 0) return { info, data: own, n: rows.length, columns: fitted, kept, offset: -1 };
  const label = `offset(${offsets.join(" + ")})`;
  const columns = {
    ...fitted,
    x: withOffset(fitted, info, own),
    parts: [...fitted.parts, [{ variable: label, name: label, index: 0 }]],
    columnsOf: (variable: string) => (variable === label ? offsets.flatMap(fitted.columnsOf) : fitted.columnsOf(variable)),
  };
  return { info, data: own, n: rows.length, columns, kept, offset: fitted.parts.length };
}

/** The offsets of a model that are functions of columns of the data */
const offsetsOf = (columns: ReturnType<typeof fitColumns>, info: FormulaModelInfo): string[] =>
  [...columns.offsets, ...(info.offsetColumn === undefined ? [] : [info.offsetColumn])];

/** The model matrix with the offset as the last column */
function withOffset(columns: ReturnType<typeof fitColumns>, info: FormulaModelInfo, data: DataFrame): number[][] {
  const values = offsetsOf(columns, info).map((variable) => {
    const call = columns.calls.get(variable);
    return (call === undefined ? data[variable] : evaluateCalls(new Map([[variable, call]]), data, info.state, columns.columnsOf(variable)).data[variable]) as ArrayLike<number>;
  });
  return columns.x.map((r, i) => [...r, values.reduce((t, v) => t + v[i]!, 0)]);
}

/** Whether a column of the data holds numbers (booleans and strings are the levels of factors) */
export const isNumeric = (model: EffectModel, name: string): boolean => {
  const column = (Object.hasOwn(model.data, name) ? model.data[name] : undefined) as ArrayLike<unknown> | undefined;
  return column !== undefined && Array.from({ length: model.n }, (_, i) => column[i]).every((v) => typeof v === "number");
};
const numbers = (model: EffectModel, name: string): number[] => Array.from({ length: model.n }, (_, i) => (model.data[name] as ArrayLike<number>)[i]!);

/** The model matrix with other values of some columns of the data */
function matrixAt(model: EffectModel, change: Readonly<Record<string, readonly unknown[]>>): number[][] {
  const data = { ...model.data, ...change } as DataFrame;
  const columns = fitColumns(model.info, data, Array.from({ length: model.n }, (_, i) => i));
  return model.offset < 0 ? columns.x : withOffset(columns, model.info, data);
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

const length = (v: readonly number[]): number => Math.sqrt(v.reduce((t, x) => t + x * x, 0));

/** The size of the part of `target` outside the span of `vectors`, relative to that of `target` */
function outside(target: readonly number[], vectors: readonly (readonly number[])[], drop: number): number {
  return length(residual(target, vectors, drop).part);
}

/** The part of `target`, in units of its size, outside the span of `vectors` (Gram-Schmidt, each step twice) */
function residual(target: readonly number[], vectors: readonly (readonly number[])[], drop: number): { part: number[]; size: number } {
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
  for (const v of vectors) {
    const u = unit(v);
    if (u === undefined) continue;
    const r = reduce(u);
    if (length(r) > drop) basis.push(unit(r)!);
  }
  const t = unit(target);
  return t === undefined ? { part: target.map(() => 0), size: 0 } : { part: reduce(t), size: length(target) };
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

/**
 * The derivatives of the columns of a model in each row, with respect to the columns `names` of the data, in units of
 * their ranges: by row, then column of the model, then name
 */
function gradients(model: EffectModel, names: readonly string[]): number[][][] {
  const slopes = names.map((v) => {
    if (!Object.hasOwn(model.data, v)) return undefined;
    const raw = numbers(model, v), range = maxOf(raw) - minOf(raw);
    // (steps that the rounding of values near 1e8 with a range of 1 does not blur)
    const h = Math.max(1e-5 * range, 2e-9 * Math.max(Math.abs(maxOf(raw)), Math.abs(minOf(raw))));
    const [up, down] = [h, -h].map((d) => matrixAt(model, { [v]: raw.map((u) => u + d) }));
    return up!.map((r, i) => r.map((u, k) => ((u - down![i]![k]!) / h) * range));
  });
  return model.columns.x.map((r, i) => r.map((_, k) => slopes.map((d) => d?.[i]![k] ?? 0)));
}

const isZero = (v: readonly number[]): boolean => v.every((u) => u === 0);

/**
 * The result of {@link effectOf}: the other columns that change with the column in proportion, with these proportions,
 * those that are another function of it alone, and the column of the data through which they were changed (undefined where
 * there are none); or the terms that forbid an effect: interactions, or (`open`) covariates that cannot be held
 */
export type Effect = { ok: true; carrier: string | undefined; proportions: Map<number, number>; curved: number[] } | { ok: false; open?: true; terms: number[] };

/**
 * The effect of the column j by the definition at the top of the file. `apart` are columns that the caller accounts for
 * itself (the interaction with the moderator) or that are held (those that contain the mediator, in the effect of the
 * treatment); `held` is a column of the data that is held (the moderator): an interaction with it is none. `second` is the
 * second model, on the same data
 */
export function effectOf(model: EffectModel, j: number, options: { apart?: readonly number[]; held?: string; second?: EffectModel | undefined } = {}): Effect {
  const { apart = [], held, second } = options;
  const coefficientAlone: Effect = { ok: true, carrier: undefined, proportions: new Map(), curved: [] };
  const reads = readsOf(model, j).filter((v) => v !== held);
  const carriers = reads.length === 1 ? reads : reads.filter((v) => isNumeric(model, v));
  if (carriers.length === 0) return coefficientAlone;
  // (the columns of the other levels of a factor are contrasts beside j, no covariates)
  const own = model.columns.parts[j]!.length === 1 ? model.columns.parts[j]![0]! : undefined;
  const isSibling = (k: number): boolean => own?.factor !== undefined && model.columns.parts[k]!.length === 1 && model.columns.parts[k]![0]!.variable === own.variable;
  const others = [...model.kept, ...(model.offset < 0 ? [] : [model.offset])].filter((k) => k !== j && !apart.includes(k) && !isSibling(k));
  const constant = (name: string): Record<string, readonly unknown[]> => {
    const raw = model.data[name] as ArrayLike<unknown>;
    const v = isNumeric(model, name) ? median(numbers(model, name)) : raw[0];
    return { [name]: model.columns.x.map(() => v) };
  };
  const fixed = held !== undefined && Object.hasOwn(model.data, held) ? constant(held) : {};
  const changedWith = new Map(carriers.map((s) => [s, changedBy(model, s, others)]));
  const changing = others.filter((k) => carriers.some((s) => changedWith.get(s)!.has(k)));
  if (changing.length === 0) return coefficientAlone;

  // the derivatives with respect to the columns that j reads
  const ownGradients = reads.length === 1 ? undefined : gradients(model, carriers);
  const containing = ownGradients === undefined ? changing : reads.length > carriers.length ? [] : changing.filter((k) =>
    model.columns.parts[k]!.some((q) => q.variable === own?.variable) || ownGradients.every((g) => isZero(g[j]!) || outside(g[k]!, [g[j]!], 1e-9) < 1e-7));
  let effect = coefficientAlone;
  if (containing.length > 0) {
    const [carrier] = carriers as [string];
    const changes = changesOf(model, j, carrier, containing, fixed);
    const terms = containing.filter((k) => changes.get(k)!.kind === "varies");
    if (terms.length > 0) return { ok: false, terms };
    const proportions = new Map<number, number>();
    for (const [k, c] of changes) if (c.kind === "linear") proportions.set(k, c.slope);
    effect = { ok: true, carrier, proportions, curved: containing.filter((k) => changes.get(k)!.kind === "curved") };
  }
  const covariates = changing.filter((k) => !containing.includes(k));
  if (covariates.length === 0) return effect;

  // functions of what the second model holds
  const secondOwn = second === undefined ? undefined : gradients(second, carriers);
  if (secondOwn !== undefined && ownGradients!.every((g, i) => {
    const holds = second!.kept.map((k) => secondOwn[i]![k]!);
    return covariates.every((k) => outside(g[k]!, holds, 1e-6) < 1e-5);
  })) return effect;

  // a column of j in interaction with something that j does not read
  const readBySecond = new Set(second?.kept.flatMap((k) => readsOf(second, k)));
  const free = carriers.filter((v) => !readBySecond.has(v));
  const base = columnAt(model, j, {});
  const rising = free.filter((v) => {
    const raw = numbers(model, v), h = 1e-3 * (maxOf(raw) - minOf(raw));
    return columnAt(model, j, { [v]: raw.map((u) => u + h) }).reduce((t, u, i) => t + (Number(u) - Number(base[i]!) || 0), 0) > 0;
  });
  for (const s of rising.length > 0 ? rising : free) {
    const inS = covariates.filter((k) => changedWith.get(s)!.has(k));
    const varies = (ks: readonly number[], at: Readonly<Record<string, readonly unknown[]>>): number[] => {
      const changes = changesOf(model, j, s, ks, at);
      return ks.filter((k) => changes.get(k)!.kind === "varies");
    };
    // with the other columns that j reads at one value in all rows, only what j does not read can make a difference
    const alike = Object.assign({}, fixed, ...reads.filter((v) => v !== s).map(constant)) as Record<string, readonly unknown[]>;
    const terms = varies(varies(inS, fixed), alike);
    if (terms.length > 0) return { ok: false, terms };
  }
  // a covariate that is m and what the second model holds: M = m + pre beside m = M - pre, with pre in the second model
  if (secondOwn !== undefined) {
    const holds = secondOwn.map((g) => second!.kept.map((k) => g[k]!));
    const alike = covariates.filter((k) => {
      const ratios = ownGradients!.map((g, i) => {
        const [a, b] = [residual(g[k]!, holds[i]!, 1e-6), residual(g[j]!, holds[i]!, 1e-6)];
        const size = b.part.reduce((t, v) => t + v * v, 0), ratio = b.part.reduce((t, v, c) => t + v * a.part[c]!, 0) / size;
        return size > 1e-10 && a.part.every((v, c) => Math.abs(v - ratio * b.part[c]!) <= 1e-6) ? (ratio * a.size) / b.size : NaN;
      });
      const most = maxOf(ratios.map(Math.abs));
      return most > 1e-6 && ratios.every((v) => Math.abs(v - ratios[0]!) <= 1e-6 * most);
    });
    if (alike.length > 0) return { ok: false, open: true, terms: alike };
  }
  return canChangeAlone(model, j, others.filter((k) => !containing.includes(k)), held) ? effect : { ok: false, open: true, terms: covariates };
}

/** Whether some change of the data changes the column j in every row, and leaves the columns `others` as they are */
function canChangeAlone(model: EffectModel, j: number, others: readonly number[], held: string | undefined): boolean {
  const read = [...new Set([j, ...others].flatMap((k) => readsOf(model, k)))].filter((v) => v !== held && isNumeric(model, v));
  return gradients(model, read).every((row) => isZero(row[j]!) || outside(row[j]!, others.map((k) => row[k]!), 1e-6) > 1e-5);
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
 * The change of the columns `ks` of the model for one unit of the column j through the column s of the data, with `fixed`
 * at given values: the weights of the coefficients in the effect of j, 0 for all other columns. Undefined where it differs
 * between rows or between values of j
 */
export function effectWeights(model: EffectModel, j: number, s: string, ks: readonly number[], fixed: Readonly<Record<string, number>>): number[] | undefined {
  const at = Object.fromEntries(Object.entries(fixed).map(([k, v]) => [k, model.columns.x.map(() => v)]));
  const { x, value, rows } = atCommonValues(model, j, s, at);
  if (rows.length === 0 || value.length < 2) return undefined;
  const last = value.length - 1, step = value[last]! - value[0]!;
  const weights = model.columns.parts.map((_, k): number => (k === j ? 1 : 0));
  for (const k of ks) {
    if (k === j) continue;
    const size = maxOf(x.flatMap((m) => rows.map((i) => Math.abs(m[i]![k]!))));
    const w = (x[last]![rows[0]!]![k]! - x[0]![rows[0]!]![k]!) / step;
    for (let v = 1; v <= last; v++) for (const i of rows) {
      const expected = w * (value[v]! - value[0]!);
      if (!(Math.abs(x[v]![i]![k]! - x[0]![i]![k]! - expected) <= TOLERANCE * 100 * Math.max(size, Math.abs(expected)))) return undefined;
    }
    // (weights of 0 and 1 without the rounding of the differences)
    weights[k] = Math.abs(w - Math.round(w)) <= 1e-9 * Math.max(1, maxOf(rows.map((i) => Math.abs(x[0]![i]![k]!))) / Math.abs(step)) ? Math.round(w) : w;
  }
  return weights;
}
