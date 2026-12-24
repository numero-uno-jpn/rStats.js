// Whether the coefficient of a column of a model (a mediator, a treatment, a predictor) is the effect of that column, and
// the effect through the fitted function where another spelling of the model hides it. Decided from the values of the
// model matrix on changed data, never from the names of the terms. Written for rStats.js (no ported code).
//
// - A mediator, treatment or predictor written as an expression (`I(M - pre)`, `log(ldl/hdl)`, `scale(M)`) is a column of
//   the data with its numbers ({@link asColumns}): each place of the model with that same expression reads the column, and
//   all other terms, also those that read M or pre, are other columns, which are held. The coefficient is then the one of
//   the model fitted with the column.
// - The effect of a column of the data is the change of the linear predictor for one unit more of it, the other columns
//   of the data held. Terms that change in proportion with it (I(C - M) beside M) count; those that are another function
//   of it alone (I(M^2)) are left to the caller; where the change depends on another column (X:M) there is no single
//   effect. The offset is a column of the model with the coefficient 1.

import { evaluateCalls } from "../models/modelMatrix.js";
import { deparseExpr, type Expr, type FormulaState } from "../models/formulaExpr.js";
import type { FormulaNode } from "../models/formula.js";
import { dataRows, fitColumns, predictionMatrix, type FormulaModelInfo } from "../models/formulaPredict.js";
import type { DataFrame } from "../models/modelFrame.js";
import { maxOf, minOf } from "../internal/extremes.js";

/** An expression without the I() and the parentheses around it */
const bare = (e: Expr): Expr =>
  (e.t === "paren" ? bare(e.arg) : e.t === "call" && e.fn === "I" && e.args.length === 1 ? bare(e.args[0]!.value) : e);

/**
 * The model with the coefficients' variables `names` that are expressions as columns of the data, under their names. A
 * place of the model has the expression where it stands by itself: as a term or in a product of terms, as the argument of
 * a call, or in its own parentheses (`I((M - pre) * G)`, `offset(M - pre)`), but not as a part of a longer sum or product
 * (`I(M - pre + C)`). Column names, `I(M)` and `factor(M)` are spellings of the column M and stay, as do the columns of
 * poly(), ns() and bs()
 */
export function asColumns(info: FormulaModelInfo, data: DataFrame, rows: readonly number[], names: readonly string[]): { info: FormulaModelInfo; data: DataFrame } {
  const { parts, calls } = fitColumns(info, data, rows);
  const added: Record<string, unknown[]> = {}, columns = new Map<string, string>(), state: FormulaState = { ...info.state };
  for (const name of names) {
    const variable = parts.find((p) => p.length === 1 && p[0]!.name === name)?.[0]!.variable ?? name, call = calls.get(variable);
    if (call === undefined) continue;
    const e = bare(call), isFactor = e.t === "call" && (e.fn === "factor" || e.fn === "as.factor");
    if (e.t === "name" || (isFactor && bare(e.args[0]!.value).t === "name")) continue;
    const values = evaluateCalls(new Map([[variable, call]]), dataRows(data, rows), info.state, [variable]).data[variable] as ArrayLike<unknown> | undefined;
    if (values === undefined) continue;
    columns.set(deparseExpr(e), variable);
    added[variable] = [];
    rows.forEach((r, i) => { added[variable]![r] = values[i]; });
  }
  if (columns.size === 0) return { info, data };
  const inExpr = (e: Expr, alone = true): Expr => {
    const column = alone || e.t === "call" || e.t === "paren" ? columns.get(deparseExpr(bare(e))) : undefined;
    if (column !== undefined) return { t: "name", v: column };
    if (e.t === "paren") return { ...e, arg: inExpr(e.arg) };
    if (e.t === "un") return { ...e, arg: inExpr(e.arg, false) };
    if (e.t === "bin") return { ...e, l: inExpr(e.l, false), r: inExpr(e.r, false) };
    if (e.t !== "call") return e;
    const out = { ...e, args: e.args.map((a) => ({ ...a, value: inExpr(a.value) })) }, learned = info.state[deparseExpr(e)];
    if (learned !== undefined) state[deparseExpr(out)] = learned;
    return out;
  };
  const inFormula = (n: FormulaNode): FormulaNode => {
    if (n.type === "binary") return { ...n, left: inFormula(n.left), right: inFormula(n.right) };
    if (n.type === "unary" || n.type === "paren") return { ...n, arg: inFormula(n.arg) };
    if (n.type !== "var" || n.expr === undefined) return n;
    return Object.hasOwn(added, n.name) ? { type: "var", name: n.name } : { ...n, expr: inExpr(n.expr) };
  };
  return { info: { ...info, rhs: inFormula(info.rhs), state }, data: { ...data, ...added } as DataFrame };
}

/** A model as the functions of the data that its columns are */
export interface EffectModel {
  info: FormulaModelInfo;
  /** The data on the rows of the fit */
  data: DataFrame;
  n: number;
  /** The columns by row, and last the offset where the model has one */
  x: number[][];
  parts: ReturnType<typeof fitColumns>["parts"];
  columnsOf: (variable: string) => readonly string[];
  /** The columns with an estimated coefficient, in order */
  kept: number[];
  /** The place of the offset among the columns (-1 without one) */
  offset: number;
}

export function effectModel(info: FormulaModelInfo, data: DataFrame, rows: readonly number[], coefficients: ArrayLike<number>): EffectModel {
  const own = dataRows(data, rows), { parts, columnsOf, offsets } = fitColumns(info, own, rows.map((_, i) => i));
  const kept = parts.map((_, j) => j).filter((j) => !Number.isNaN(coefficients[j]!));
  const { offsetColumn } = info, isOffset = offsets.length > 0 || offsetColumn !== undefined;
  const label = [...offsets, ...(offsetColumn === undefined ? [] : [`offset(${offsetColumn})`])].join(" + ");
  const model: EffectModel = {
    info, data: own, n: rows.length, x: [], kept, offset: isOffset ? parts.length : -1,
    parts: isOffset ? [...parts, [{ variable: label, name: label, index: 0 }]] : parts,
    columnsOf: (v) => (isOffset && v === label ? [...offsets.flatMap(columnsOf), ...(offsetColumn === undefined ? [] : [offsetColumn])] : columnsOf(v)),
  };
  return { ...model, x: matrixAt(model, {}) };
}

/** Whether a column of the data holds numbers (booleans and strings are the levels of factors) */
export const isNumeric = (model: EffectModel, name: string): boolean => {
  const column = (Object.hasOwn(model.data, name) ? model.data[name] : undefined) as ArrayLike<unknown> | undefined;
  return column !== undefined && Array.from({ length: model.n }, (_, i) => column[i]).every((v) => typeof v === "number");
};
const valuesOf = (model: EffectModel, name: string): unknown[] => Array.from({ length: model.n }, (_, i) => (model.data[name] as ArrayLike<unknown>)[i]);

/** The model matrix with other values of some columns of the data (NaN in a row where a term has no value) */
function matrixAt(model: EffectModel, change: Readonly<Record<string, readonly unknown[]>>): number[][] {
  const data = { ...model.data, ...change } as DataFrame, { x, offset } = predictionMatrix(model.info, data);
  if (model.offset < 0) return x;
  const more = model.info.offsetColumn === undefined ? undefined : (data[model.info.offsetColumn] as ArrayLike<number>);
  return x.map((r, i) => [...r, offset[i]! + (more?.[i] ?? 0)]);
}

/** The columns of the data that a column of the model reads */
export const readsOf = (model: EffectModel, j: number): string[] =>
  [...new Set(model.parts[j]!.flatMap((q) => model.columnsOf(q.variable)))].filter((v) => Object.hasOwn(model.data, v));

/** The name of a column of the model, by its variables */
export const labelOf = (model: EffectModel, j: number | undefined): string => (j === undefined ? "" : model.parts[j]!.map((q) => q.variable).join(":"));

/** The rounding of the values of a column, relative to the largest */
const TOLERANCE = 1e-11;

const length = (v: readonly number[]): number => Math.sqrt(v.reduce((t, x) => t + x * x, 0));

/** The size of the part of `target` outside the span of `vectors`, relative to that of `target` (Gram-Schmidt, each step twice) */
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
  for (const v of vectors) {
    const u = unit(v);
    if (u === undefined) continue;
    const r = reduce(u);
    if (length(r) > drop) basis.push(unit(r)!);
  }
  const t = unit(target);
  return t === undefined ? 0 : length(reduce(t));
}

/**
 * The model matrix with the column s of the data, which the column j reads alone, at two or more common values in all rows
 * (observed ones, so that a factor made from s has its level), and the values of j there; `fixed` at given values
 */
function atCommonValues(model: EffectModel, j: number, s: string, fixed: Readonly<Record<string, readonly unknown[]>>): { x: number[][][]; value: number[] } {
  let values = [...new Set(valuesOf(model, s))];
  if (isNumeric(model, s)) {
    const sorted = (values as number[]).sort((a, b) => a - b);
    if (sorted.length > 5) values = [0, 0.25, 0.5, 0.75, 1].map((p) => sorted[Math.round(p * (sorted.length - 1))]!);
  } else if (model.parts[j]![0]!.factor === undefined) values = values.slice(0, 6);
  const x = values.map((value) => matrixAt(model, { ...fixed, [s]: model.x.map(() => value) }));
  return { x, value: x.map((m) => m[0]![j]!) };
}

/**
 * The result of {@link effectOf}: the other columns that change with the column in proportion, with these proportions, and
 * those that are another function of it alone; or the terms with which it has no single effect
 */
export type Effect = { ok: true; proportions: Map<number, number>; curved: number[] } | { ok: false; terms: number[] };

/**
 * The effect of the column j by the definition at the top of the file. `apart` are columns that the caller accounts for
 * itself (the interaction with the moderator); `held` is a column of the data that is held (the moderator): an interaction
 * with it is none
 */
export function effectOf(model: EffectModel, j: number, options: { apart?: readonly number[]; held?: string } = {}): Effect {
  const { apart = [], held } = options, proportions = new Map<number, number>(), curved: number[] = [], terms: number[] = [];
  const reads = readsOf(model, j).filter((v) => v !== held), own = model.parts[j]!.length === 1 ? model.parts[j]![0]! : undefined;
  // (the columns of the other levels of a factor are contrasts beside j, no covariates)
  const isSibling = (k: number): boolean => own?.factor !== undefined && model.parts[k]!.length === 1 && model.parts[k]![0]!.variable === own.variable;
  const others = [...model.kept, ...(model.offset < 0 ? [] : [model.offset])].filter((k) => k !== j && !apart.includes(k) && !isSibling(k));
  const [s] = reads;
  if (s === undefined) return { ok: true, proportions, curved };
  if (reads.length > 1) {
    // (a column of poly() and the like of several columns of the data: its products are the interactions)
    terms.push(...others.filter((k) => model.parts[k]!.some((q) => q.variable === own?.variable && q.index === own.index)));
    return terms.length > 0 ? { ok: false, terms } : { ok: true, proportions, curved };
  }
  const free = atCommonValues(model, j, s, {});
  const changing = others.filter((k) => free.x.some((m) => m.some((r, i) => !(Math.abs(r[k]! - model.x[i]![k]!) <= TOLERANCE * Math.max(Math.abs(r[k]!), Math.abs(model.x[i]![k]!))))));
  if (changing.length === 0) return { ok: true, proportions, curved };
  let at = free, inData: readonly (readonly number[])[] = model.x;
  if (held !== undefined && Object.hasOwn(model.data, held)) {
    const raw = valuesOf(model, held), one = isNumeric(model, held) ? (raw as number[]).slice().sort((a, b) => a - b)[raw.length >> 1] : raw[0];
    at = atCommonValues(model, j, s, { [held]: raw.map(() => one) });
    inData = matrixAt(model, { [held]: raw.map(() => one) });
  }
  const { x, value } = at, last = value.reduce((best, v, i) => (Math.abs(v - value[0]!) > Math.abs(value[best]! - value[0]!) ? i : best), 0);
  for (const k of changing) {
    const rows = model.x.map((_, i) => i).filter((i) => x.every((m) => Number.isFinite(m[i]![k]!)));
    const size = maxOf([0, ...x.flatMap((m) => rows.map((i) => Math.abs(m[i]![k]!)))]);
    const steps = x.map((m) => rows.map((i) => m[i]![k]! - x[0]![i]![k]!));
    if (rows.length === 0 || steps.some((v) => maxOf(v) - minOf(v) > TOLERANCE * size)) {
      terms.push(k);
      continue;
    }
    const slope = last === 0 ? 0 : steps[last]![0]! / (value[last]! - value[0]!);
    // (and at the values of the rows, for a step between the common ones: I(M == 0))
    const inRows = rows.every((i) => !Number.isFinite(inData[i]![k]!) || Math.abs(inData[i]![k]! - x[0]![i]![k]! - slope * (inData[i]![j]! - value[0]!)) <= 100 * TOLERANCE * Math.max(size, Math.abs(inData[i]![k]!)));
    if (inRows && steps.every((v, i) => Math.abs(v[0]! - slope * (value[i]! - value[0]!)) <= 100 * TOLERANCE * size)) proportions.set(k, slope);
    else curved.push(k);
  }
  return terms.length > 0 ? { ok: false, terms } : { ok: true, proportions, curved };
}

/**
 * Whether the columns `js` are combinations of the model's estimated columns as functions of the data, not only on the
 * rows of the fit: x beside I(x - z) and z, but not x:z where z is constant in the data
 */
export function isCombination(model: EffectModel, js: readonly number[]): boolean {
  const all = model.parts.map((_, k) => k), read = [...new Set(all.flatMap((k) => readsOf(model, k)))].filter((v) => isNumeric(model, v));
  const inFactors = new Set(model.parts.flat().filter((q) => q.factor !== undefined).flatMap((q) => model.columnsOf(q.variable)));
  const moved = matrixAt(model, Object.fromEntries(read.map((v, c) => {
    const raw = valuesOf(model, v) as number[], size = Math.max(maxOf(raw) - minOf(raw), Math.abs(raw[0]!)) || 1;
    // (other changes in each row and column, of the size of the values, so that x:z with z near 1e8 is not 1e8 x: multiples of the golden ratio modulo 1; the levels of a factor in another order)
    return [v, raw.map((u, i) => (inFactors.has(v) ? raw[(i + c + 1) % raw.length]! : u + 0.5 * size * (((i + 1) * (c + 1) * 0.6180339887498949) % 1)))];
  }))).filter((r) => r.every(Number.isFinite));
  const both = (k: number): number[] => [...model.x, ...moved].map((r) => r[k]!), kept = model.kept.map(both);
  return js.every((j) => outside(both(j), kept, 1e-9) < 1e-8);
}

/**
 * The change of the columns `ks` of the model for one unit of the column j, with `fixed` at given values: the weights of
 * the coefficients in the effect of j, 0 for all other columns. Undefined where it differs between rows or values of j
 */
export function effectWeights(model: EffectModel, j: number, ks: readonly number[], fixed: Readonly<Record<string, number>>): number[] | undefined {
  const { x, value } = atCommonValues(model, j, readsOf(model, j)[0]!, Object.fromEntries(Object.entries(fixed).map(([k, v]) => [k, model.x.map(() => v)])));
  const last = value.length - 1, step = value[last]! - value[0]!, weights = model.parts.map((_, k): number => (k === j ? 1 : 0));
  if (last < 1) return undefined;
  for (const k of ks) {
    if (k === j) continue;
    const size = maxOf(x.flatMap((m) => m.map((r) => Math.abs(r[k]!)))), w = (x[last]![0]![k]! - x[0]![0]![k]!) / step;
    for (let v = 1; v <= last; v++) {
      const expected = w * (value[v]! - value[0]!);
      if (x[v]!.some((r, i) => !(Math.abs(r[k]! - x[0]![i]![k]! - expected) <= TOLERANCE * 100 * Math.max(size, Math.abs(expected))))) return undefined;
    }
    // (weights of 0 and 1 without the rounding of the differences)
    weights[k] = Math.abs(w - Math.round(w)) <= 1e-9 * Math.max(1, maxOf(x[0]!.map((r) => Math.abs(r[k]!))) / Math.abs(step)) ? Math.round(w) : w;
  }
  return weights;
}
