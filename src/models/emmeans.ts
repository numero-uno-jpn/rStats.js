// Estimated marginal means and contrasts (1.23.0): emmeans, contrast, pairs, the summaries with their intervals,
// tests and multiplicity adjustments, joint tests, joint_tests and regrid, as R's emmeans package.
//
// Written for rStats.js (no ported code) from oracle/emmeans-behaviour.md (log 0-6) and emmeans' documentation
// (emmeans, contrast, emmc-functions, summary.emmGrid, joint_tests, regrid; R. V. Lenth).

// generated: na-normalize.mjs (import)
import { naOptions } from "../internal/missing.js";
import { matchMethod, pAdjust } from "../htest/pAdjust.js";
import { pf1, qf1 } from "../distributions/f.js";
import { pgamma1 } from "../distributions/gamma.js";
import { equicorrelatedExceedance, equicorrelatedQuantile, mvtProbability, mvtQuantile } from "../distributions/mvt.js";
import { pt1, qt1 } from "../distributions/t.js";
import { ptukey1, qtukey1 } from "../distributions/tukey.js";
import { studentizedDf } from "../internal/roundingTies.js";
import { stateOf } from "../internal/fitState.js";
import { rowOnBasis } from "./designBasis.js";
import { levelIndex, COV_BASIS, type CovBasis, gridVariables, REFERENCE_GRIDS, buildGrid, combinedTransform, gridHooks, isEmmGrid, keyText, linkDerivatives, transformDerivatives, type CounterfactualVar, type EmmModel, type EmmGrid, type EmmTransform, type GridValue, type LmerDfMethod, type RefGridOptions, type RegridTransform } from "./emmGrid.js";
import { NO_NULL, nullComponents } from "./emmEstimable.js";
import { dot, householderComplement, rowBasis, symInverse } from "./emmLinalg.js";
import { ldexp } from "../internal/summary.js";
import { formatDigits } from "../htest/core/simulate.js";
import { reported } from "../internal/warnings.js";
import type { DataFrame } from "./modelFrame.js";

// ---------------------------------------------------------------------------------------------------------------
// emmeans

/**
 * The weights of the averaging (R's `weights`)
 *
 * @category Estimated marginal means
 */
export type EmmWeights = "equal" | "proportional" | "outer" | "cells" | "flat" | readonly number[];

/**
 * Options of {@link emmeans}: those of {@link refGrid} (when given a fit) and the averaging.
 *
 * @category Estimated marginal means
 */
export interface EmmeansOptions extends RefGridOptions {
  /** The `by` variables (conditioning, simple effects). */
  by?: string | readonly string[];
  /** The weights of the averaging. Default "equal". */
  weights?: EmmWeights;
  /**
   * The default multiplicity adjustment of the summaries: of the contrasts with a two-sided formula
   * (`"pairwise ~ A"`), else of the means (as R's `adjust` given to emmeans).
   */
  adjust?: string;
}

/**
 * The result of {@link emmeans} with a two-sided formula `"method ~ specs"` (R's emm_list): the means and their
 * contrasts by the method. The list has no `dataUsage` of its own (a field beside the grids could be taken for one of
 * them): each grid has the fit's counts.
 *
 * @category Estimated marginal means
 */
export interface EmmList {
  /** The estimated marginal means. */
  emmeans: EmmGrid;
  /** Their contrasts (`contrast(emmeans, method)`). */
  contrasts: EmmGrid;
}

/**
 * The result of {@link emtrends} with a two-sided formula `"method ~ specs"` (R's emm_list): the trends and their
 * contrasts by the method. The list has no `dataUsage` of its own (a field beside the grids could be taken for one of
 * them): each grid has the fit's counts.
 *
 * @category Estimated marginal means
 */
export interface EmtrendsList {
  /** The trends. */
  emtrends: EmmGrid;
  /** Their contrasts (`contrast(emtrends, method)`). */
  contrasts: EmmGrid;
}

const CONTRAST_METHODS: readonly ContrastMethod[] = ["pairwise", "revpairwise", "trt.vs.ctrl", "trt.vs.ctrl1", "trt.vs.ctrlk", "dunnett", "consec", "poly", "eff", "del.eff", "mean_chg", "identity"];

/**
 * The contrast method of a two-sided formula "method ~ specs" (log135 2.1) and its right-hand side, or undefined for
 * one-sided specs
 */
function twoSidedSpecs(fn: string, specs: string | readonly string[]): { method: ContrastMethod; rhs: string } | undefined {
  if (typeof specs !== "string") return undefined;
  const k = specs.indexOf("~");
  if (k < 0) return undefined;
  const lhs = specs.slice(0, k).trim();
  if (lhs === "") return undefined;
  if (!(CONTRAST_METHODS as readonly string[]).includes(lhs)) throw new RangeError(`${fn}: unknown contrast method '${lhs}' on the left of the formula (${CONTRAST_METHODS.join(", ")})`);
  return { method: lhs as ContrastMethod, rhs: specs.slice(k) };
}

/** Parses specs: "A", "~ A", "~ A * B | C", ["A", "B"], "~ 1" */
function parseSpecs(fn: string, specs: string | readonly string[]): { specs: string[]; by: string[] } {
  if (Array.isArray(specs)) return { specs: [...specs], by: [] };
  let s = (specs as string).trim();
  if (s.startsWith("~")) s = s.slice(1).trim();
  else if (s.includes("~")) throw new RangeError(`${fn}: a two-sided formula is not allowed here`);
  const [left, right] = s.split("|");
  const names = (t: string | undefined): string[] => (t === undefined ? [] : t.split(/[*:+]/).map((x) => x.trim()).filter((x) => x !== "" && x !== "1"));
  return { specs: names(left), by: names(right) };
}

/** The combination index of a row in a list of variables (first fastest) */
function indexIn(g: EmmGrid, vars: readonly { name: string; levels: GridValue[] }[], r: number): number {
  let idx = 0;
  let mult = 1;
  for (const v of vars) {
    idx += levelIndex(v, g.grid[v.name]![r]!) * mult;
    mult *= v.levels.length;
  }
  return idx;
}

/** The rows of a grid of variables (first fastest) */
function gridRows(vars: readonly { name: string; levels: GridValue[] }[]): Record<string, GridValue[]> {
  const n = vars.reduce((k, v) => k * v.levels.length, 1);
  const grid: Record<string, GridValue[]> = Object.fromEntries(vars.map((v) => [v.name, new Array<GridValue>(n)]));
  for (let r = 0; r < n; r++) {
    let k = r;
    for (const v of vars) {
      grid[v.name]![r] = v.levels[k % v.levels.length]!;
      k = Math.floor(k / v.levels.length);
    }
  }
  return grid;
}

/**
 * Estimated marginal means: the predictions of the reference grid averaged over the variables not in `specs` (and
 * `by`), as R's `emmeans(fit, specs, by = by, weights = weights)`. `specs` is a variable name, an array of names or
 * a formula `"~ A"`, `"~ A * B"`, `"~ A | B"` (B the `by` variable), `"~ 1"` (the overall mean). The summaries
 * ({@link emmSummary}) give the means with their standard errors, df and confidence intervals; {@link contrast} and
 * {@link pairs} compare them. A two-sided formula `"pairwise ~ A"` (any method of {@link contrast} on the left) gives
 * the means and their contrasts together ({@link EmmList}, R's emm_list).
 *
 * Weights: "equal" (default), "proportional" (the frequencies of the combinations averaged over), "outer" (the
 * product of each factor's marginal frequencies), "cells" (the cell frequencies of each mean), "flat" (the cells with
 * data equally) or a vector, one weight per combination averaged over. A variable nested in the means' variables (a
 * covariate at two values or more of `y ~ A + B + A:x`) is averaged within each of their levels: the frequencies of
 * "proportional" and "outer" are those within the levels, as R. On a counterfactual grid (the option
 * `counterfactuals`) the weights are always the cells' and the counterfactual variables outside `specs` are kept at
 * their actual levels, as R. Equivalent to `emmeans::emmeans()` in R.
 *
 * @param object A fitted model from a formula (lm, aov, glm, manova, lmer, glmer, clm, clmm, polr, coxph or
 *   coxme), the result of {@link emmprep}, or a grid ({@link refGrid}, an earlier result).
 * @param specs The variables of the means.
 * @param options `by`, `weights` and, for a fitted model, the options of {@link refGrid}.
 * @returns The grid of the means.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10, 8, 12], g: ["a", "a", "b", "b", "c", "c", "a", "c"], h: ["u", "v", "u", "v", "u", "v", "v", "u"] };
 * const emm = emmeans(lm("y ~ g + h", d), "g");
 * emmSummary(emm).data.emmean; // the means of g averaged over h
 * ```
 *
 * @category Estimated marginal means
 */
export function emmeans(object: object, specs: `~${string}` | readonly string[], options?: EmmeansOptions): EmmGrid;
/**
 * Estimated marginal means and their contrasts, with a two-sided formula `"method ~ specs"` or `"method ~ specs | by"`
 * (R's `emmeans(fit, pairwise ~ A)`): {@link emmeans} of the right-hand side and {@link contrast} of the means by the
 * method on the left; `adjust` is the contrasts' default adjustment.
 *
 * @param object Supported fitted-model result, prepared emmeans object, or existing marginal-means grid.
 * @param specs Variables defining the marginal means; a two-sided formula supplies the contrast method on the left and factors on the right.
 * @param options Reference-grid construction, averaging weights, and contrast adjustment settings.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"] };
 * const { emmeans: means, contrasts } = emmeans(lm("y ~ g", d), "pairwise ~ g");
 * emmSummary(contrasts).data.contrast; // ["a - b", "a - c", "b - c"]
 * ```
 */
export function emmeans(object: object, specs: `${string}~${string}`, options?: EmmeansOptions): EmmList;
/**
 * Estimated marginal means of the variables named in `specs` (see the first form).
 *
 * @param object Supported fitted-model result, prepared emmeans object, or existing marginal-means grid.
 * @param specs Variables defining the marginal means; a two-sided formula supplies the contrast method on the left and factors on the right.
 * @param options Reference-grid construction, averaging weights, and contrast adjustment settings.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"] };
 * emmSummary(emmeans(lm("y ~ g", d), "g")).data.emmean; // [6, 7.5, 10.5]
 * ```
 */
export function emmeans(object: object, specs: string | readonly string[], options?: EmmeansOptions): EmmGrid;
export function emmeans(object: object, specs: string | readonly string[], options: EmmeansOptions = {}): EmmGrid | EmmList {
  if (options === null || (typeof options !== "object" && options !== undefined)) options = notOptions(options, arguments[3], "emmeans", ["covKeep","by","biasAdjust"]); // generated: option-keys.mjs
  checkOptions(options, EMMEANS_KEYS, "emmeans"); // generated: option-keys.mjs
  checkOptionChoice(options, "covReduce", EMMEANS_COV_REDUCE_VALUES, "emmeans"); // generated: option-keys.mjs
  checkOptionChoice(options, "wtNuis", EMMEANS_WT_NUIS_VALUES, "emmeans"); // generated: option-keys.mjs
  checkOptionChoice(options, "lmerDf", EMMEANS_LMER_DF_VALUES, "emmeans", []); // generated: option-keys.mjs
  checkOptionChoice(options, "type", EMMEANS_TYPE_VALUES, "emmeans", []); // generated: option-keys.mjs
  options = naOptions(options, ["weights", "rescale"]); // generated: na-normalize.mjs
  const fn = "emmeans";
  const two = twoSidedSpecs(fn, specs);
  if (two !== undefined) {
    const { adjust, ...rest } = options;
    // (a list of grids has no counts of its own: each grid has them, the means' from the fit and the contrasts' from
    // the means, dataUsage 1.46.0)
    const means = inheritUsage(emmeansOf(fn, object, two.rhs, rest), [object]);
    return { emmeans: means, contrasts: contrast(means, two.method, adjust === undefined ? {} : { adjust }) };
  }
  const out = emmeansOf(fn, object, specs, options);
  return inheritUsage(options.adjust === undefined ? out : { ...out, adjust: options.adjust }, [object]);
}

/** emmeans with one-sided specs */
function emmeansOf(fn: string, object: object, specs: string | readonly string[], options: EmmeansOptions): EmmGrid {
  // (the nesting of a grid is fixed when it is built from the fit: given with a grid it would be ignored, Choice 17)
  if (isEmmGrid(object) && options.nesting !== undefined) throw new RangeError(`${fn}: 'nesting' is given when the grid is built from the fit (refGrid or emmeans of the fit), not with a grid`);
  // (the other options of the grid would be ignored too: experiments/debug144-log.md E7)
  if (isEmmGrid(object)) {
    const gridKeys = Object.keys(options).filter((k) => !["by", "weights", "adjust"].includes(k) && (options as Record<string, unknown>)[k] !== undefined);
    if (gridKeys.length > 0) throw new RangeError(`${fn}: ${gridKeys.map((k) => `'${k}'`).join(", ")} ${gridKeys.length === 1 ? "is an option" : "are options"} of the grid: give ${gridKeys.length === 1 ? "it" : "them"} to refGrid (or to emmeans of the fit), not with a grid`);
  }
  const g = isEmmGrid(object) ? object : buildGrid(fn, object, options);
  const parsed = parseSpecs(fn, specs);
  const byGiven = options.by === undefined ? [] : typeof options.by === "string" ? [options.by] : [...options.by];
  const by = [...parsed.by, ...byGiven.filter((b) => !parsed.by.includes(b))];
  const target = [...parsed.specs, ...by.filter((b) => !parsed.specs.includes(b))];
  for (const t of target) if (!g.variables.some((v) => v.name === t)) throw new RangeError(`${fn}: '${t}' is not a variable of the grid (${g.variables.map((v) => v.name).join(", ")})`);
  // (its value depends on the row: R has no such variable in the grid either)
  for (const t of target) if (g.predicted?.includes(t)) throw new RangeError(`${fn}: no means at the values of '${t}', which a formula of 'covReduce' predicts`);
  const nest = g.nesting ?? {};
  const nested = Object.keys(nest).length > 0;
  // (a nested factor carries its grouping factors along, after specs and by; log124 2.4)
  for (let i = 0; i < target.length; i++) for (const gr of nest[target[i]!] ?? []) if (!target.includes(gr)) target.push(gr);
  const overall = target.length === 0;
  const cf = g.counterfactuals;
  // (a counterfactual grid: cells weights whatever is given, as R's documentation; log135 3.1)
  const w = cf !== undefined ? "cells" : options.weights ?? "equal";
  if (nested && typeof w !== "string") throw new RangeError(`${fn}: a vector of weights is not supported with nested factors`);
  const ovars = g.variables.filter((v) => !target.includes(v.name));
  // the averaging: in one stage, or with nesting in stages (log124 2.6, 2b.1): first the factors averaged over that
  // group no other averaged factor, then their grouping factors, ...
  let cur = g;
  if (cf !== undefined) {
    // the counterfactual variables outside the means stay at their actual levels: the rows where a counterfactual
    // variable not among the means differs from its "actual_" factor are left out (R's documentation; log135 3.2)
    const pairsOut = Object.entries(cf.actual).filter(([v, a]) => !target.includes(v) && g.grid[v] !== undefined && g.grid[a] !== undefined);
    if (pairsOut.length > 0) {
      const keep = g.linfct.map((_, r) => r).filter((r) => pairsOut.every(([v, a]) => String(g.grid[v]![r]) === String(g.grid[a]![r])));
      cur = subsetRows(g, keep);
    }
  }
  const order: string[] = [];
  if (!nested) {
    cur = averageStage(fn, cur, target, w);
    order.push(...ovars.map((v) => v.name));
  } else {
    let remaining = ovars.map((v) => v.name);
    while (remaining.length > 0) {
      let L = remaining.filter((f) => !remaining.some((o) => o !== f && (nest[o] ?? []).includes(f)));
      if (L.length === 0) L = remaining;
      const keep = cur.variables.map((v) => v.name).filter((n) => !L.includes(n));
      cur = averageStage(fn, cur, keep, w);
      order.push(...L);
      remaining = remaining.filter((n) => !L.includes(n));
    }
    // the target's order (no averaging left: one row per combination)
    cur = averageStage(fn, cur, target, "equal");
  }
  // R's message: a variable averaged over that interacts with one of the means' variables
  const averaged = ovars.filter((v) => g.variables.length > 0 && v.levels.length > 1).map((v) => v.name);
  const messages: string[] = [];
  // (a counterfactual grid: the model's variables averaged over the observations too; log135 3.3)
  if (cf !== undefined) averaged.push(...cf.averaged);
  // (and the factors the grid was averaged over before: the nuisance factors, a previous emmeans' factors, as R; R
  // leaves the note out for a nuisance factor when `by` is given, which this does not follow: the factor is averaged
  // over all the same. The user's decision E13 2026-12-12, experiments/debug144-s12e13-probe.txt)
  averaged.push(...g.avgdOver.filter((a) => !averaged.includes(a) && !target.includes(a)));
  const interactionNote = "NOTE: Results may be misleading due to involvement in interactions";
  if ((!g.regridded || cf !== undefined) && !(g.messages ?? []).includes(interactionNote) && averaged.some((a) => g.model.terms.some((t) => t.variables.includes(a) && t.variables.some((x) => target.includes(x))))) {
    messages.push(interactionNote);
  }
  // the variables averaged over that have more than one value: factors, and covariates given several values in `at`
  // (a factor given one level in `at` and covariates at one value are not listed; 1.34.1, BUG-emmixed-5: the factors
  // were listed, the covariates not)
  const avgFactors = order.filter((n) => (g.variables.find((v) => v.name === n)?.levels.length ?? 0) > 1);
  const outVars = overall ? [{ name: "1", levels: ["overall"] as GridValue[] }] : cur.variables;
  const famVars = cur.variables.filter((v) => !by.includes(v.name)).map((v) => v.name);
  const result = {
    ...g,
    variables: outVars,
    grid: overall ? { "1": ["overall"] as GridValue[] } : cur.grid,
    weights: cur.weights,
    offset: cur.offset,
    linfct: cur.linfct,
    by,
    estName: g.estName === "prediction" ? "emmean" : g.estName,
    estType: "prediction",
    adjust: "none",
    famSize: nested ? byGroups(cur, by)[0]?.rows.length ?? 0 : cur.variables.filter((v) => famVars.includes(v.name)).reduce((k, v) => k * v.levels.length, 1),
    avgdOver: [...g.avgdOver, ...avgFactors.filter((a) => !g.avgdOver.includes(a))],
    messages: [...(g.messages ?? []), ...messages],
  } as EmmGrid;
  const keptNest = nestingWithin(nest, outVars.map((v) => v.name));
  if (keptNest === undefined) delete result.nesting;
  else result.nesting = keptNest;
  delete result.rowFam;
  delete result.simpleParts;
  delete result.predicted;
  return result;
}

/** Some rows of a grid */
function subsetRows(g: EmmGrid, rows: readonly number[]): EmmGrid {
  return {
    ...g,
    grid: Object.fromEntries(Object.entries(g.grid).map(([n, c]) => [n, rows.map((r) => c[r]!)])),
    weights: rows.map((r) => g.weights[r]!),
    offset: rows.map((r) => g.offset[r]!),
    linfct: rows.map((r) => g.linfct[r]!),
  };
}

/** The entries of a nesting whose factor and grouping factors are all among some variables */
function nestingWithin(nest: Record<string, string[]>, names: readonly string[]): Record<string, string[]> | undefined {
  const out = Object.fromEntries(Object.entries(nest).filter(([n, gs]) => names.includes(n) && gs.every((x) => names.includes(x))));
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * One stage of averaging: the grid's rows averaged over the variables not in `keep`, with the weights rule, giving
 * one row per combination of `keep` that occurs in the grid (the first variable fastest). On a complete grid the
 * arithmetic is that of 1.23.0's single stage.
 */
function averageStage(fn: string, g: EmmGrid, keep: readonly string[], w: EmmWeights): EmmGrid {
  const tvars = keep.map((t) => g.variables.find((v) => v.name === t)!);
  const ovars = g.variables.filter((v) => !keep.includes(v.name));
  const nT = tvars.reduce((k, v) => k * v.levels.length, 1);
  const nO = ovars.reduce((k, v) => k * v.levels.length, 1);
  const p = g.linfct[0]?.length ?? 0;
  // the weights of each (t, o) cell; cells without a row of the grid (outside the nests) get no weight
  const cell = Array.from({ length: nT }, () => new Array<number>(nO).fill(0));
  const rowOf = Array.from({ length: nT }, () => new Array<number>(nO).fill(-1));
  // (the frequencies divided by the power of two of the largest: sums and products of weights of 1e±300 stay in range;
  // exact, so the weights' ratios are unchanged)
  const wTop = Math.max(0, maxOf(g.weights.filter(Number.isFinite)));
  const wShift = wTop > 0 ? -Math.floor(Math.log2(wTop)) : 0;
  g.linfct.forEach((_, r) => {
    const t = indexIn(g, tvars, r);
    const o = indexIn(g, ovars, r);
    rowOf[t]![o] = r;
    cell[t]![o] = ldexp(g.weights[r]!, wShift);
  });
  const present = (t: number, o: number): number => (rowOf[t]![o]! >= 0 ? 1 : 0);
  const W: number[][] = Array.from({ length: nT }, (_, t) => Array.from({ length: nO }, (_, o) => present(t, o)));
  if (typeof w === "string") {
    // (a variable averaged over that is nested in kept ones is a different variable within each combination of those:
    // the frequencies are summed, and the margins taken, within those combinations: x at two values nested in A
    // (y ~ A + B + A:x), the means of A have each level's own frequencies of B with "proportional" and "outer", as R;
    // 1.35.0, NEW-emmixed-6, feat135-emmfix log 1.2. With nested factors the proportional sums are the same)
    const nest = g.nesting ?? {};
    const groupVars = tvars.filter((tv) => ovars.some((ov) => (nest[ov.name] ?? []).includes(tv.name)));
    const groupOfRow = (r: number): string => groupVars.map((v) => String(g.grid[v.name]![r])).join("\u0000");
    const groupOf = (t: number): string => {
      const r = rowOf[t]!.find((x) => x >= 0);
      return r === undefined ? "" : groupOfRow(r);
    };
    if (w === "proportional") {
      // (the frequencies of the combinations averaged over, summed over the kept variables)
      const margs = new Map<string, number[]>();
      for (let t = 0; t < nT; t++) {
        const k = groupOf(t);
        const marg = margs.get(k) ?? margs.set(k, new Array<number>(nO).fill(0)).get(k)!;
        for (let o = 0; o < nO; o++) marg[o]! += cell[t]![o]!;
      }
      for (let t = 0; t < nT; t++) W[t] = margs.get(groupOf(t))!.map((m, o) => m * present(t, o));
    } else if (w === "outer") {
      // each averaged variable's marginal frequencies, multiplied
      const prodOf = new Map<string, number[]>();
      const prodFor = (key: string): number[] => {
        const margs = ovars.map((v) => {
          const m = new Array<number>(v.levels.length).fill(0);
          g.linfct.forEach((_, r) => {
            if (groupVars.length > 0 && groupOfRow(r) !== key) return;
            m[levelIndex(v, g.grid[v.name]![r]!)]! += ldexp(g.weights[r]!, wShift);
          });
          // (each margin by the power of two of its largest: the product of several margins stays in range)
          const top = maxOf(m);
          return top > 0 ? m.map((x) => ldexp(x, -Math.floor(Math.log2(top)))) : m;
        });
        return Array.from({ length: nO }, (_, o) => {
          let k = o;
          let x = 1;
          ovars.forEach((v, j) => {
            x *= margs[j]![k % v.levels.length]!;
            k = Math.floor(k / v.levels.length);
          });
          return x;
        });
      };
      for (let t = 0; t < nT; t++) {
        const key = groupOf(t);
        const prod = prodOf.get(key) ?? prodOf.set(key, prodFor(key)).get(key)!;
        W[t] = prod.map((m, o) => m * present(t, o));
      }
    } else if (w === "cells") {
      // (a single combination averaged over -- none, or variables at one value, as a covariate at its mean: the row
      // itself, also a cell without data, as R; 1.49.3: NaN)
      if (nO > 1) for (let t = 0; t < nT; t++) W[t] = [...cell[t]!];
    } else if (w === "flat") {
      // (a single combination: the row itself, as "cells"; 1.34.1, BUG-emmixed-12, and 1.49.3 for a covariate: NaN. A mean
      // over cells none of which has data stays NaN, as R's NA)
      if (nO > 1) for (let t = 0; t < nT; t++) W[t] = cell[t]!.map((c) => (c > 0 ? 1 : 0));
    } else if (w !== "equal") throw new RangeError(`${fn}: invalid weights '${w}'`);
  } else {
    if (w.length !== nO) throw new RangeError(`${fn}: 'weights' must have ${nO} elements (one per combination averaged over)`);
    for (let t = 0; t < nT; t++) W[t] = [...w];
  }
  const linfct: number[][] = [];
  const offset: number[] = [];
  const wts: number[] = [];
  const kept: number[] = [];
  for (let t = 0; t < nT; t++) {
    if (!rowOf[t]!.some((r) => r >= 0)) continue;
    kept.push(t);
    const lin = new Array<number>(p).fill(0);
    let off = 0;
    let wt = 0;
    let s = 0;
    for (let o = 0; o < nO; o++) s += W[t]![o]!;
    for (let o = 0; o < nO; o++) {
      const r = rowOf[t]![o]!;
      if (r < 0) continue;
      const a = W[t]![o]! / s;
      wt += g.weights[r]!;
      if (a === 0) continue;
      const row = g.linfct[r]!;
      for (let j = 0; j < p; j++) lin[j]! += a * row[j]!;
      off += a * g.offset[r]!;
    }
    if (!(s > 0)) {
      lin.fill(NaN);
      off = NaN;
    }
    linfct.push(lin);
    offset.push(off);
    wts.push(wt);
  }
  const full = gridRows(tvars);
  const grid: Record<string, GridValue[]> = Object.fromEntries(tvars.map((v) => [v.name, kept.map((t) => full[v.name]![t]!)]));
  const out = { ...g, variables: tvars, grid, weights: wts, offset, linfct } as EmmGrid;
  const kn = nestingWithin(g.nesting ?? {}, keep);
  if (kn === undefined) delete out.nesting;
  else out.nesting = kn;
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// contrast

/**
 * The contrast methods of {@link contrast} (R's `.emmc` families)
 *
 * @category Estimated marginal means
 */
export type ContrastMethod =
  | "pairwise"
  | "revpairwise"
  | "trt.vs.ctrl"
  | "trt.vs.ctrl1"
  | "trt.vs.ctrlk"
  | "dunnett"
  | "consec"
  | "poly"
  | "eff"
  | "del.eff"
  | "mean_chg"
  | "identity";

/**
 * Options of {@link contrast}.
 *
 * @category Estimated marginal means
 */
export interface ContrastOptions {
  /** The `by` variables (default: those of the grid). */
  by?: string | readonly string[] | null;
  /** The default adjustment of the summaries (default: the method's). */
  adjust?: string;
  /** The reference level of trt.vs.ctrl, trt.vs.ctrl1, trt.vs.ctrlk and dunnett (1-based position or a label); given, it
   * overrides trt.vs.ctrl1's first level and trt.vs.ctrlk's last, as emmeans. Default 1 (trt.vs.ctrlk: the last). */
  ref?: number | string;
  /**
   * Reverse the direction of the comparisons: pairwise differences (pairs, and also pairwise and revpairwise here,
   * where emmeans' contrast ignores it), the control minus each treatment (trt.vs.ctrl, trt.vs.ctrl1, trt.vs.ctrlk,
   * dunnett), each level minus the next (consec), the mean changes negated (mean_chg), as emmeans. Ignored by eff,
   * del.eff, poly and identity, as in emmeans.
   */
  reverse?: boolean;
  /** Interaction contrasts: one method per variable (or one for all). */
  interaction?: ContrastMethod | readonly ContrastMethod[];
  /**
   * Simple contrasts: the variable(s) contrasted, the others becoming `by` variables (a given `by` is then ignored, as
   * emmeans). `"each"`: the simple contrasts of each variable in turn, bound into one grid as emmeans' data frame of
   * its list of them (the `by` columns of all of them, "." where a part has none); each part keeps its families and
   * adjustment, and the notes of only some parts follow "The following messages apply only to some rows:".
   * A list of sets of variables (an array with an array in it, as `[["A", "B"], "C"]`, R's `simple = list(c("A", "B"),
   * "C")`) gives the simple contrasts of each set in the same way, bound into one grid.
   */
  simple?: string | readonly (string | readonly string[])[];
  /**
   * With `simple` as a list or `"each"`: the parts as one family (R's `combine = TRUE`, the rbind of the list): the
   * adjustment is `adjust` (default "bonferroni") over all the rows, with no `by` groups. Otherwise no effect.
   */
  combine?: boolean;
  /**
   * Levels left out of the contrasts (weight 0 in all of them): 1-based positions among the means of a `by` group,
   * or their labels (R's `exclude`). Not with `include`, "poly", given coefficients or `interaction`.
   */
  exclude?: readonly (number | string)[] | number | string;
  /** The levels contrasted, the others left out (R's `include`, the complement of `exclude`). */
  include?: readonly (number | string)[] | number | string;
}

/** The number of estimable rows among some rows of a grid */
function famOf(g: EmmGrid, rows: readonly number[]): number {
  // (the group's rows only, not the inference of the whole grid per group: experiments/debug144-log.md E10)
  return rows.filter((r) => !notEstimable(g.nullBasis, g.linfct[r]!)).length;
}

/**
 * The positions (0-based, increasing) of the levels kept by `exclude` or `include` among a group's labels, or
 * undefined when neither is given. Positions are 1-based integers or labels; anything else is an error (R ignores
 * unknown labels and invalid positions silently, log124 3.5); duplicates count once.
 */
function includedLevels(fn: string, labels: readonly string[], opts: ContrastOptions, allLabels: ReadonlySet<string> = new Set(labels), maxPos = labels.length): number[] | undefined {
  if (opts.exclude !== undefined && opts.include !== undefined) throw new RangeError(`${fn}: cannot give both 'exclude' and 'include'`);
  const given = opts.exclude ?? opts.include;
  if (given === undefined) return undefined;
  const list = Array.isArray(given) ? given : [given as number | string];
  const idx = new Set<number>();
  for (const v of list) {
    if (typeof v === "number") {
      if (!(Number.isInteger(v) && v >= 1 && v <= maxPos)) throw new RangeError(`${fn}: invalid position ${v} in '${opts.exclude !== undefined ? "exclude" : "include"}' (1 to ${maxPos})`);
      if (v <= labels.length) idx.add(v - 1);
    } else if (typeof v === "string") {
      const i = labels.indexOf(v);
      // (a label of another by group, as in nests of different levels, does not apply to this group)
      if (i < 0 && !allLabels.has(v)) throw new RangeError(`${fn}: '${v}' in '${opts.exclude !== undefined ? "exclude" : "include"}' is not one of the levels (${[...allLabels].join(", ")})`);
      if (i >= 0) idx.add(i);
    } else throw new TypeError(`${fn}: 'exclude' and 'include' take positions or labels`);
  }
  return labels.map((_, i) => i).filter((i) => (opts.exclude !== undefined ? !idx.has(i) : idx.has(i)));
}

/**
 * The coefficients of a method over the included levels (positions `inc` among `labels`), zero for the others
 * (exclude/include; trt.vs.ctrl's ref is a position or label among all the levels and must be included).
 */
function subsetCoefficients(fn: string, method: ContrastMethod | Record<string, readonly number[]>, labels: string[], inc: number[], options: ContrastOptions): ReturnType<typeof methodCoefficients> {
  if (typeof method !== "string" || method === "poly") throw new RangeError(`${fn}: 'exclude' and 'include' are not supported with ${typeof method === "string" ? "poly" : "given coefficients"}`);
  const minLevels = method === "identity" ? 1 : 2;
  if (inc.length < minLevels) throw new RangeError(`${fn}: fewer than ${minLevels} levels left after 'exclude'/'include'`);
  // trt.vs.ctrl's ref: a position among all the levels, or a label; it must be included (log124 3.3)
  let ref: number | string | undefined = options.ref;
  const all = labels.length;
  // (a given ref overrides trt.vs.ctrl1's first level and trt.vs.ctrlk's last, as emmeans; 1.45.1)
  const refAll = ref !== undefined ? (typeof ref === "number" ? ref - 1 : labels.indexOf(ref)) : method === "trt.vs.ctrlk" ? all - 1 : method === "trt.vs.ctrl" || method === "trt.vs.ctrl1" || method === "dunnett" ? 0 : -1;
  if (method.startsWith("trt.vs.ctrl") || method === "dunnett") {
    if (!(Number.isInteger(refAll) && refAll >= 0 && refAll < all)) throw new RangeError(`${fn}: invalid 'ref' ${String(ref)}`);
    if (!inc.includes(refAll)) throw new RangeError(`${fn}: the 'ref' level ${labels[refAll]} is excluded`);
    ref = inc.indexOf(refAll) + 1;
  }
  const sub = methodCoefficients(fn, method === "trt.vs.ctrlk" || method === "trt.vs.ctrl1" ? "trt.vs.ctrl" : method, inc.map((i) => labels[i]!), { ...options, ...(ref === undefined ? {} : { ref }) });
  return { ...sub, K: sub.K.map((row) => labels.map((_, i) => (inc.includes(i) ? row[inc.indexOf(i)]! : 0))) };
}

/** The coefficients (one row per contrast, one column per mean), labels, default adjustment and kind of a method */
function methodCoefficients(fn: string, method: ContrastMethod | Record<string, readonly number[]>, labels: string[], opts: ContrastOptions): { K: number[][]; names: string[]; adjust: string; pairs: boolean; desc: string } {
  const k = labels.length;
  if (typeof method === "object") {
    const names = Object.keys(method);
    const K = names.map((nm) => {
      const v = method[nm]!;
      if (v.length !== k) throw new RangeError(`${fn}: the coefficients '${nm}' must have ${k} elements`);
      return [...v];
    });
    return { K, names, adjust: "none", pairs: false, desc: "contrasts" };
  }
  const unit = (i: number): number[] => Array.from({ length: k }, (_, j) => (j === i ? 1 : 0));
  // (built once per contrast, O(k): experiments/debug144-log.md E8)
  const diff = (i: number, j: number): number[] => {
    const v = new Array<number>(k).fill(0);
    v[i] = 1;
    v[j] = v[j]! - 1;
    return v;
  };
  switch (method) {
    case "pairwise":
    case "revpairwise": {
      const rev = method === "revpairwise" ? !opts.reverse : opts.reverse === true;
      const K: number[][] = [];
      const names: string[] = [];
      if (!rev) {
        for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) {
          K.push(diff(i, j));
          names.push(`${labels[i]} - ${labels[j]}`);
        }
      } else {
        // (log 2.1: by the second index, then the first)
        for (let j = 1; j < k; j++) for (let i = 0; i < j; i++) {
          K.push(diff(j, i));
          names.push(`${labels[j]} - ${labels[i]}`);
        }
      }
      return { K, names, adjust: "tukey", pairs: true, desc: "pairwise differences" };
    }
    case "trt.vs.ctrl":
    case "trt.vs.ctrl1":
    case "trt.vs.ctrlk":
    case "dunnett": {
      let ref = method === "trt.vs.ctrlk" ? k - 1 : 0;
      // a given ref overrides trt.vs.ctrl1's first level and trt.vs.ctrlk's last, as emmeans (1.45.1: it was ignored
      // silently there; experiments/levels/06-order.txt)
      if (opts.ref !== undefined) {
        ref = typeof opts.ref === "number" ? opts.ref - 1 : labels.indexOf(opts.ref);
        // 1.45.0 (LB5): a fractional position is an error, as emmeans' ("'ref' levels are out of range"); it gave
        // contrasts against an undefined level
        if (!(Number.isInteger(ref) && ref >= 0 && ref < k)) throw new RangeError(`${fn}: invalid 'ref' ${String(opts.ref)}`);
      }
      const K: number[][] = [];
      const names: string[] = [];
      // reverse: the control minus each treatment, as emmeans' trt.vs.ctrl.emmc (and dunnett, trt.vs.ctrl1, trt.vs.ctrlk
      // through it): experiments/w147/w4/10-contrast-reverse.txt (1.47.0 W4; reverse was ignored here)
      const rev = opts.reverse === true;
      for (let i = 0; i < k; i++) {
        if (i === ref) continue;
        K.push(rev ? diff(ref, i) : diff(i, ref));
        names.push(rev ? `${labels[ref]} - ${labels[i]}` : `${labels[i]} - ${labels[ref]}`);
      }
      return { K, names, adjust: "dunnettx", pairs: false, desc: "differences from control" };
    }
    case "consec": {
      const K: number[][] = [];
      const names: string[] = [];
      // reverse: each level minus the next, as emmeans' consec.emmc (1.47.0 W4, experiments/w147/w4/10-contrast-reverse.txt)
      const rev = opts.reverse === true;
      for (let i = 1; i < k; i++) {
        K.push(rev ? diff(i - 1, i) : diff(i, i - 1));
        names.push(rev ? `${labels[i - 1]} - ${labels[i]}` : `${labels[i]} - ${labels[i - 1]}`);
      }
      return { K, names, adjust: "mvt", pairs: false, desc: "changes between consecutive levels" };
    }
    case "poly": {
      const { K, names } = polyCoefficients(k);
      return { K, names, adjust: "none", pairs: false, desc: "polynomial contrasts" };
    }
    case "eff":
    case "del.eff": {
      // (del.eff of a single mean: the mean of the others does not exist, NA as R; 1.34.1, BUG-emmixed-7: the mean itself)
      const K = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (method === "eff" ? (i === j ? 1 - 1 / k : -1 / k) : k === 1 ? NaN : i === j ? 1 : -1 / (k - 1))));
      return { K, names: labels.map((l) => `${l} effect`), adjust: "fdr", pairs: false, desc: method === "eff" ? "differences from grand mean" : "differences from mean of others" };
    }
    case "mean_chg": {
      const K: number[][] = [];
      const names: string[] = [];
      // reverse: the coefficients negated and the names kept, as emmeans' mean_chg.emmc (1.47.0 W4,
      // experiments/w147/w4/10-contrast-reverse.txt)
      const sign = opts.reverse === true ? -1 : 1;
      for (let j = 1; j < k; j++) {
        K.push(Array.from({ length: k }, (_, i) => sign * (i < j ? -1 / j : 1 / (k - j))));
        names.push(`${labels[j - 1]}|${labels[j]}`);
      }
      return { K, names, adjust: "mvt", pairs: false, desc: "mean changes" };
    }
    case "identity":
      return { K: labels.map((_, i) => unit(i)), names: [...labels], adjust: "none", pairs: false, desc: "identity" };
    default:
      throw new RangeError(`${fn}: unknown contrast method '${String(method)}'`);
  }
}

const POLY_NAMES = ["linear", "quadratic", "cubic", "quartic"];

/**
 * The orthogonal polynomial of degree d on k equally spaced points in its smallest integers, exactly, by the recurrence
 * of the discrete Chebyshev polynomials, (n + 1) t[n+1](x) = (2n + 1) (2x - k + 1) t[n](x) - n (k^2 - n^2) t[n-1](x);
 * undefined where the largest is above 1e9
 */
function exactPolynomial(k: number, d: number): number[] | undefined {
  const N = BigInt(k);
  let before = Array.from({ length: k }, () => 0n);
  let t = Array.from({ length: k }, () => 1n);
  for (let n = 0n; n < BigInt(d); n++) {
    const next = t.map((v, x) => ((2n * n + 1n) * (2n * BigInt(x) - N + 1n) * v - n * (N * N - n * n) * before[x]!) / (n + 1n));
    before = t;
    t = next;
  }
  const size = (v: bigint): bigint => (v < 0n ? -v : v);
  let divisor = 0n;
  for (const v of t) for (let a = size(v), b = divisor; ; [a, b] = [b, a % b]) if (b === 0n) { divisor = a; break; }
  const out = t.map((v) => Number(v / divisor));
  return out.every((v) => Math.abs(v) <= 1e9) ? out : undefined;
}

/** Orthogonal polynomial coefficients for k equally spaced levels, scaled to the smallest integers (log 2.1) */
export function polyCoefficients(k: number): { K: number[][]; names: string[] } {
  const K: number[][] = [];
  const basis: number[][] = [];
  const x = Array.from({ length: k }, (_, i) => i + 1 - (k + 1) / 2);
  for (let d = 1; d < k; d++) {
    // x times the polynomial before, orthogonalised: the powers of x themselves are dependent in double arithmetic from
    // about degree 25 (the contrasts of constant means were not 0)
    const last = basis[d - 2] ?? x.map(() => 1);
    let v = x.map((t, i) => t * last[i]!);
    for (let pass = 0; pass < 2; pass++) {
      for (const b of [Array.from({ length: k }, () => 1 / Math.sqrt(k)), ...basis]) {
        const c = dot(v, b);
        v = v.map((t, i) => t - c * b[i]!);
      }
    }
    const n = Math.hypot(...v);
    const u = v.map((t) => t / n);
    basis.push(u);
    // (a polynomial of high degree with entries far below the others has no small integers: it stays at length 1;
    // dividing by the smallest entry, or zeroing the tiny ones, gave a vector that is no contrast)
    // unless its exact integers are moderate (k = 23, degree 22: the binomial coefficients)
    if (u.some((t) => Math.abs(t) > 1e-13 && Math.abs(t) < 1e-6)) {
      K.push(exactPolynomial(k, d) ?? u);
      continue;
    }
    // the integer version: divide by the smallest non-zero magnitude, then the smallest multiplier giving integers
    const nz = u.map(Math.abs).filter((t) => t > 1e-9);
    const m = minOf(nz);
    const r = u.map((t) => (Math.abs(t) > 1e-9 ? t / m : 0));
    let best: number[] | undefined;
    for (let f = 1; f <= 1000; f++) {
      const s = r.map((t) => t * f);
      if (s.every((t) => Math.abs(t - Math.round(t)) < 1e-6)) {
        best = s.map((t) => Math.round(t));
        break;
      }
    }
    K.push(best ?? exactPolynomial(k, d) ?? r);
  }
  return { K, names: K.map((_, d) => POLY_NAMES[d] ?? `degree ${d + 1}`) };
}

/** The tests' scale of contrasts of a transformation (log 3.1-3.2, 3.6): ratios for log scales, odds ratios for logit */
function contrastTransform(t: EmmTransform | undefined, sumsZero: boolean): { tran?: EmmTransform; invLabel?: string; stillOn?: string } {
  if (t === undefined) return {};
  if (!sumsZero) return { tran: t };
  if (t.ratio === "odds.ratio") return { tran: { name: "log odds ratio", linkinv: Math.exp, muEta: Math.exp, d2: Math.exp, d3: Math.exp, ratio: "odds.ratio" }, invLabel: "odds.ratio" };
  if (t.ratio === "ratio") {
    // a difference d of logs of base b is the ratio b^d
    const base = t.logBase ?? Math.E;
    if (base === Math.E) return { tran: { name: t.name, linkinv: Math.exp, muEta: Math.exp, d2: Math.exp, d3: Math.exp, ratio: "ratio" }, invLabel: "ratio" };
    const ln = base === 2 ? Math.LN2 : base === 10 ? Math.LN10 : Math.log(base);
    const pow = (x: number): number => base ** x;
    return { tran: { name: t.name, linkinv: pow, muEta: (x) => ln * pow(x), d2: (x) => ln ** 2 * pow(x), d3: (x) => ln ** 3 * pow(x), ratio: "ratio", logBase: base }, invLabel: "ratio" };
  }
  return { stillOn: t.name };
}

/** The rows of each `by` group of a grid (in the order of the groups) */
function byGroups(g: EmmGrid, by: readonly string[]): { key: Record<string, GridValue>; rows: number[] }[] {
  const bvars = by.map((b) => g.variables.find((v) => v.name === b)!);
  const nB = bvars.reduce((k, v) => k * v.levels.length, 1);
  const groups = Array.from({ length: nB }, (_, i) => {
    let k = i;
    const key: Record<string, GridValue> = {};
    for (const v of bvars) {
      key[v.name] = v.levels[k % v.levels.length]!;
      k = Math.floor(k / v.levels.length);
    }
    return { key, rows: [] as number[] };
  });
  g.linfct.forEach((_, r) => groups[indexIn(g, bvars, r)]!.rows.push(r));
  return groups;
}

/** Whether every value of a grid variable reads as a number (R labels such levels with the variable's name) */
function numericLevels(g: EmmGrid, p: string): boolean {
  const vals = g.grid[p]!;
  return vals.length > 0 && vals.every((v) => typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)));
}

/** The label of a mean: its primary variables' values joined by spaces */
function rowLabel(g: EmmGrid, primary: readonly string[], r: number): string {
  // (a numeric level gets its variable's name, as R: "dose0.5 - dose1", "cyl4 - cyl6"; guide 2)
  return primary.map((p) => {
    const v = g.grid[p]![r]!;
    // (a factor whose levels all read as numbers too: "ecog0 - ecog1", log 7.5)
    return typeof v === "number" || numericLevels(g, p) ? `${p}${v}` : String(v);
  }).join(" ");
}

/**
 * Contrasts of estimated marginal means, as R's `contrast(emm, method)`: "pairwise" ("a - b" for every pair),
 * "revpairwise", "trt.vs.ctrl" (each level minus the reference `ref`, default the first; "trt.vs.ctrlk" the last;
 * "dunnett" the same), "consec" (each level minus the previous), "poly" (orthogonal polynomials, integer
 * coefficients), "eff" (each level minus the mean of all), "del.eff" (minus the mean of the others), "mean_chg"
 * (the mean of the later levels minus the mean of the earlier ones), "identity", or named coefficient vectors. Each
 * `by` group is a family. `interaction` makes interaction contrasts of several variables (products of the methods);
 * `simple` contrasts one variable within the levels of the others (`"each"`: every variable in turn).
 *
 * The default p-value adjustment depends on the method: tukey for pairwise, dunnettx for trt.vs.ctrl, mvt for consec
 * and mean_chg, fdr for eff and del.eff, none otherwise. Equivalent to `emmeans::contrast()` in R.
 *
 * @param grid A grid from {@link emmeans} (or any grid).
 * @param method The method, or coefficients by name (one per mean of a `by` group).
 * @param options `by`, `adjust`, `ref`, `reverse`, `interaction`, `simple`, `exclude`, `include`.
 * @returns The grid of the contrasts.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"] };
 * const c = contrast(emmeans(lm("y ~ g", d), "g"), "trt.vs.ctrl");
 * emmSummary(c).data.contrast; // ["b - a", "c - a"]
 * ```
 *
 * @category Estimated marginal means
 */
export function contrast(grid: EmmGrid, method: ContrastMethod | Record<string, readonly number[]> = "eff", options: ContrastOptions = {}): EmmGrid {
  if (options === null || (typeof options !== "object" && options !== undefined)) options = notOptions(options, arguments[3], "contrast", ["ref","by","reverse"]); // generated: option-keys.mjs
  checkOptions(options, CONTRAST_KEYS, "contrast"); // generated: option-keys.mjs
  const fn = "contrast";
  if (!isEmmGrid(grid)) throw new TypeError(`${fn}: the first argument must be a grid from emmeans or refGrid`);
  let by = options.by === undefined ? [...grid.by] : options.by === null ? [] : typeof options.by === "string" ? [options.by] : [...options.by];
  if (options.simple !== undefined) {
    const names = grid.variables.map((v) => v.name).filter((n) => grid.predicted?.includes(n) !== true);
    // a list of sets of variables (an array in the array): the simple contrasts of each set, bound into one grid
    if (typeof options.simple !== "string" && options.simple.some((x) => typeof x !== "string")) {
      const sets = options.simple.map((x) => (typeof x === "string" ? [x] : [...x]));
      if (sets.length === 0 || sets.some((st) => st.length === 0)) throw new RangeError(`${fn}: 'simple' needs at least one variable in each set`);
      const bound = bindSimple(sets.map((st) => contrast(grid, method, { ...omitCombine(options), simple: st })));
      return inheritUsage(options.combine === true ? combineParts(bound, options.adjust) : bound, [grid]);
    }
    const simple = typeof options.simple === "string" ? [options.simple] : [...(options.simple as readonly string[])];
    // simple = "each" (unless a variable has that name, as emmeans): the simple contrasts of each variable within the
    // levels of the others, bound into one grid as emmeans' data frame of its list of them (experiments/w147/w4/
    // 12-contrast-simple-each.txt); one variable: its contrasts. It was an error, an empty table before 1.47.0
    if (simple.length === 1 && simple[0] === "each" && !names.includes("each")) {
      if (names.length <= 1 && options.combine !== true) return contrast(grid, method, { ...options, simple: names });
      const bound = bindSimple(names.map((v) => contrast(grid, method, { ...omitCombine(options), simple: v })));
      return inheritUsage(options.combine === true ? combineParts(bound, options.adjust) : bound, [grid]);
    }
    // (a name that is not a variable of the grid: an error, not the empty table of R, whose by is then all the
    // variables; "all" too, which emmeans does not document; 1.47.0 W4, fuzz1351-gaps-emm)
    for (const s of simple) if (!names.includes(s)) throw new RangeError(`${fn}: '${s}' in 'simple' is not a variable of the grid`);
    by = names.filter((n) => !simple.includes(n));
  }
  for (const b of by) if (!grid.variables.some((v) => v.name === b)) throw new RangeError(`${fn}: '${b}' is not a variable of the grid`);
  for (const b of by) if (grid.predicted?.includes(b)) throw new RangeError(`${fn}: '${b}', which a formula of 'covReduce' predicts, cannot be a 'by' variable`);
  const primary = grid.variables.map((v) => v.name).filter((n) => !by.includes(n));
  const groups = byGroups(grid, by);
  const p = grid.linfct[0]?.length ?? 0;
  const out: { lin: number[]; off: number; labels: string[]; key: Record<string, GridValue>; fam: number }[] = [];
  let adjust = "none";
  let pairsKind = false;
  let desc = "";
  let labelVars = ["contrast"];
  let sumsZero = true;
  // interaction contrasts: exclude/include apply to each variable's own levels, positions beyond a variable's levels
  // and labels that are not its levels leaving it as it is (experiments/w148/b5/01-interaction-exclude.txt)
  if (options.interaction !== undefined && options.exclude !== undefined && options.include !== undefined && ![options.interaction].flat().includes("poly")) throw new RangeError(`${fn}: cannot give both 'exclude' and 'include'`);
  const intAll = options.interaction === undefined ? undefined : primary.flatMap((pv) => grid.variables.find((x) => x.name === pv)!.levels.map(String));
  const intMax = options.interaction === undefined ? 0 : Math.max(0, ...primary.map((pv) => grid.variables.find((x) => x.name === pv)!.levels.length));
  const intOpts = (levels: readonly string[]): ContrastOptions => {
    const key = options.exclude !== undefined ? "exclude" : "include";
    const given = options.exclude ?? options.include;
    if (given === undefined) return options;
    const list = Array.isArray(given) ? given : [given as number | string];
    const kept = list.filter((v) => typeof v === "number" ? v <= levels.length : levels.includes(v as string));
    return { ...options, [key]: kept };
  };
  const allLabels = new Set(groups.flatMap((grp) => grp.rows.map((r) => rowLabel(grid, primary, r))));
  for (const grp of groups) {
    const rows = grp.rows;
    let famRows: number[] | undefined;
    let K: number[][];
    let names: string[][];
    if (options.interaction !== undefined) {
      const methods = typeof options.interaction === "string" ? primary.map(() => options.interaction as ContrastMethod) : [...options.interaction];
      if (methods.length !== primary.length) throw new RangeError(`${fn}: 'interaction' needs one method per variable (${primary.join(", ")})`);
      // per variable coefficients over its levels; the product over the rows of the group
      const perVar = primary.map((pv, j) => {
        const v = grid.variables.find((x) => x.name === pv)!;
        const lv = v.levels.map(String);
        if (options.exclude === undefined && options.include === undefined) return methodCoefficients(fn, methods[j]!, lv, options);
        const inc = includedLevels(fn, lv, options.exclude !== undefined ? { exclude: options.exclude } : { include: options.include! }, new Set(intAll), intMax);
        return inc === undefined ? methodCoefficients(fn, methods[j]!, lv, options) : subsetCoefficients(fn, methods[j]!, lv, inc, intOpts(lv));
      });
      labelVars = primary.map((pv, j) => `${pv}_${methods[j]}`);
      // combinations of the variables' contrasts, the first variable fastest
      const counts = perVar.map((m) => m.K.length);
      const total = counts.reduce((a, b) => a * b, 1);
      K = [];
      names = [];
      for (let c = 0; c < total; c++) {
        let kk = c;
        const idx = counts.map((n) => {
          const i = kk % n;
          kk = Math.floor(kk / n);
          return i;
        });
        K.push(rows.map((r) => primary.reduce((prod, pv, j) => {
          const v = grid.variables.find((x) => x.name === pv)!;
          return prod * perVar[j]!.K[idx[j]!]![levelIndex(v, grid.grid[pv]![r]!)]!;
        }, 1)));
        names.push(idx.map((i, j) => perVar[j]!.names[i]!));
      }
      adjust = "none";
      desc = "interaction contrasts";
    } else {
      const labels = rows.map((r) => rowLabel(grid, primary, r));
      const inc = includedLevels(fn, labels, options, allLabels);
      let m: ReturnType<typeof methodCoefficients>;
      // (a group whose levels are all kept, a nest of one level among others: as without exclude/include)
      if (inc === undefined || (inc.length === labels.length && labels.length < 2)) m = methodCoefficients(fn, method, labels, options);
      else {
        m = subsetCoefficients(fn, method, labels, inc, options);
        famRows = inc.map((i) => rows[i]!);
      }
      K = m.K;
      names = m.names.map((n) => [n]);
      adjust = m.adjust;
      pairsKind = m.pairs;
      desc = m.desc;
    }
    if (K.some((row) => Math.abs(row.reduce((a, b) => a + b, 0)) > 1e-8 * Math.max(maxOf(row.map(Math.abs)), 1))) sumsZero = false;
    // (tukey's family: the estimable means of the group, log 7.5; of the included levels, log124 3.2)
    const fam = famOf(grid, famRows ?? rows);
    K.forEach((row, c) => {
      const lin = new Array<number>(p).fill(0);
      let off = 0, offSize = 0;
      row.forEach((kv, i) => {
        if (kv === 0) return;
        const lr = grid.linfct[rows[i]!]!;
        for (let j = 0; j < p; j++) lin[j]! += kv * lr[j]!;
        off += kv * grid.offset[rows[i]!]!;
        offSize += Math.abs(kv * grid.offset[rows[i]!]!);
      });
      off = contrastOffset(off, offSize);
      out.push({ lin, off, labels: names[c]!, key: grp.key, fam });
    });
  }
  // the grid of the contrasts: the label variables, then the by variables
  // (the labels of every group: with nests the groups have different contrasts)
  const labelLevels = labelVars.map((_, j) => [...new Set(out.map((o) => o.labels[j]!))]);
  const bvars = by.map((b) => grid.variables.find((v) => v.name === b)!);
  const gridOut: Record<string, GridValue[]> = Object.fromEntries([...labelVars, ...by].map((n) => [n, [] as GridValue[]]));
  for (const o of out) {
    labelVars.forEach((lv, j) => gridOut[lv]!.push(o.labels[j]!));
    for (const b of by) gridOut[b]!.push(o.key[b]!);
  }
  // (no contrasts at all, the "(nothing)" of a single mean (D0848): R's note that they are still on the scale)
  const ct = out.length === 0 && grid.tran !== undefined ? { stillOn: grid.tran.name } as ReturnType<typeof contrastTransform> : contrastTransform(grid.tran, sumsZero);
  // (a contrast within the nests of its by variables: the by columns first, log124 2.7)
  const nestedIn = grid.nesting !== undefined && primary.some((pv) => (grid.nesting![pv] ?? []).some((x) => by.includes(x)));
  const lvars = labelVars.map((n, j) => ({ name: n, levels: labelLevels[j]! as GridValue[] }));
  const result: EmmGrid = {
    ...grid,
    variables: nestedIn ? [...bvars, ...lvars] : [...lvars, ...bvars],
    grid: gridOut,
    weights: out.map(() => NaN),
    offset: out.map((o) => o.off),
    linfct: out.map((o) => o.lin),
    by,
    estName: "estimate",
    estType: pairsKind ? "pairs" : "contrast",
    adjust: options.adjust ?? adjust,
    famSize: out[0]?.fam ?? famOf(grid, groups[0]?.rows ?? []),
    rowFam: out.map((o) => o.fam),
    methDesc: desc,
    labelVars,
    messages: [],
    // (contrasts have no sigma: a bias adjustment of their back-transformation needs one given, as R: log135 1.3)
    sigma: NaN,
  } as EmmGrid;
  delete (result as Partial<EmmGrid>).tran;
  delete result.nesting;
  delete result.counterfactuals;
  delete result.simpleParts;
  if (ct.tran !== undefined) result.tran = ct.tran;
  if (ct.invLabel !== undefined) result.invLabel = ct.invLabel;
  if (ct.stillOn !== undefined) result.stillOn = ct.stillOn;
  else delete (result as Partial<EmmGrid>).stillOn;
  return inheritUsage(result, [grid]);
}

/** The options without `combine` */
function omitCombine(o: ContrastOptions): ContrastOptions {
  const { combine: _c, ...rest } = o;
  return rest;
}

/**
 * The parts of a bound list as one family (contrast's `combine`, R's rbind of the list): no `by` groups, one
 * adjustment over all the rows ("bonferroni" unless given; tukey is changed to sidak in the summaries, as R)
 */
function combineParts(bound: EmmGrid, adjust: string | undefined): EmmGrid {
  const out: EmmGrid = { ...bound, by: [], adjust: adjust ?? "bonferroni", famSize: bound.linfct.length, rowFam: bound.linfct.map(() => bound.linfct.length), combined: true };
  delete out.simpleParts;
  return out;
}

/**
 * The simple contrasts of each variable (contrast's `simple: "each"`) as one grid, as emmeans' data frame of its list
 * of them: the `by` variables of all of them (in order of appearance) with "." where a part has none, then the label
 * variables, the rows of each part in turn; each part's `by` groups stay its families (`simpleParts` for the
 * summaries' notes)
 */
function bindSimple(parts: readonly EmmGrid[]): EmmGrid {
  const first = parts[0]!;
  const byNames: string[] = [];
  const labelNames: string[] = [];
  for (const g of parts) {
    for (const b of g.by) if (!byNames.includes(b)) byNames.push(b);
    for (const l of g.labelVars ?? []) if (!labelNames.includes(l)) labelNames.push(l);
  }
  const names = [...byNames, ...labelNames];
  const grid: Record<string, GridValue[]> = Object.fromEntries(names.map((nm) => [nm, [] as GridValue[]]));
  const levels: Record<string, GridValue[]> = Object.fromEntries(names.map((nm) => [nm, [] as GridValue[]]));
  const simpleParts: number[][] = [];
  let r0 = 0;
  for (const g of parts) {
    const n = g.linfct.length;
    for (const nm of names) {
      const v = g.variables.find((x) => x.name === nm);
      pushAll(grid[nm]!, v === undefined ? new Array<GridValue>(n).fill(".") : g.grid[nm]!);
      for (const x of v?.levels ?? ["."]) if (!levels[nm]!.includes(x)) levels[nm]!.push(x);
    }
    simpleParts.push(Array.from({ length: n }, (_, i) => r0 + i));
    r0 += n;
  }
  const cat = <T>(f: (g: EmmGrid) => readonly T[]): T[] => parts.flatMap((g) => [...f(g)]);
  return {
    ...first,
    variables: names.map((nm) => ({ name: nm, levels: levels[nm]! })),
    grid,
    weights: cat((g) => g.weights),
    offset: cat((g) => g.offset),
    linfct: cat((g) => g.linfct),
    by: byNames,
    rowFam: cat((g) => g.rowFam ?? g.linfct.map(() => g.famSize)),
    labelVars: labelNames,
    simpleParts,
  };
}

/**
 * Pairwise comparisons of estimated marginal means: {@link contrast} with "pairwise" ("revpairwise" with `reverse`),
 * as R's `pairs(emm)`. Default adjustment tukey. Equivalent to `emmeans::pairs.emmGrid()` in R.
 *
 * @param grid An estimated-marginal-means grid.
 * @param options See {@link ContrastOptions} (without `interaction`).
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"] };
 * emmSummary(pairs(emmeans(lm("y ~ g", d), "g"))).data["p.value"];
 * ```
 *
 * @category Estimated marginal means
 */
export function pairs(grid: EmmGrid, options: Omit<ContrastOptions, "interaction"> = {}): EmmGrid {
  if (options === null || (typeof options !== "object" && options !== undefined) || arguments[2] instanceof Set) options = notOptions(options, arguments, "pairs", ["ref","by","reverse"]); // generated: option-keys.mjs
  checkOptions(options, PAIRS_KEYS, "pairs"); // generated: option-keys.mjs
  return inheritUsage(contrast(grid, "pairwise", options), [grid]);
}

// ---------------------------------------------------------------------------------------------------------------
// summaries

/**
 * Options of {@link emmSummary}, {@link emmConfint} and {@link emmTest}.
 *
 * @category Estimated marginal means
 */
export interface EmmSummaryOptions {
  /** [intervals, tests] (one value for both). Defaults: intervals for means, tests for contrasts. */
  infer?: boolean | readonly [boolean, boolean];
  /** The confidence level. Default 0.95. */
  level?: number;
  /** The multiplicity adjustment: tukey, scheffe, sidak, bonferroni, dunnettx, mvt, none, holm, hochberg, hommel, BH, BY, fdr. tukey is changed to sidak where a family joins several sets of pairwise comparisons (`by: null`). */
  adjust?: string;
  /** The `by` variables of the families (null: one family). Default: the grid's. */
  by?: string | readonly string[] | null;
  /** "response" back-transforms (the link and the response transformation); "link" does not. */
  type?: "link" | "response";
  /** The null value(s) on the linear-predictor scale. Default 0. */
  null?: number | readonly number[];
  /**
   * -1 (left-tailed: "<", "-", "left", "nonsuperiority"), 0 (two-sided: 2, "=", "!=", "two-sided", "both",
   * "equivalence") or 1 (right-tailed: ">", "+", "right", "noninferiority"). Default 0.
   */
  side?: -1 | 0 | 1 | 2 | "<" | ">" | "=" | "!=" | "-" | "+" | "two-sided" | "both" | "left" | "right" | "equivalence" | "noninferiority" | "nonsuperiority";
  /**
   * The threshold δ of equivalence (side 0), non-inferiority (side 1) and non-superiority (side −1) tests, on the
   * linear-predictor scale (R's `delta`). Default 0 (the ordinary tests). A negative value is taken as |δ| (as R).
   */
  delta?: number;
  /** A fixed df for every row (Infinity for asymptotic results). */
  df?: number;
  /**
   * An adjustment of the p values across `by` groups of equal size: one of pAdjust's methods or "sidak". Confidence
   * intervals do not change. No effect with one group, with groups of unequal sizes or on a joint test.
   */
  crossAdjust?: string;
  /**
   * Adjust back-transformed estimates (`type: "response"`) for bias (R's `bias.adjust`): h(η) + h''(η) σ²/2 with h
   * the inverse transformation, its SE |h'(η) + h'''(η) σ²/2| × SE and the interval limits the same function of the
   * limits on the linear-predictor scale (the tests are unchanged). σ is `sigma`, else the grid's (the fit's residual
   * SD for lm, lmer and gaussian glm fits); without a valid σ the adjustment is skipped with R's warning. Default: the
   * grid's `biasAdjust`, else false.
   */
  biasAdjust?: boolean;
  /** The error SD σ of the bias adjustment, one value or one per row (recycled). */
  sigma?: number | readonly number[];
}

/**
 * A summary table: the columns by R's names and R's annotations.
 *
 * @category Estimated marginal means
 */
export interface EmmSummary extends DataUsageResult {
  /** The column names in order. */
  columns: string[];
  /** The columns (one value per row). */
  data: Record<string, (number | string)[]>;
  /** R's annotations (averaging, confidence level, adjustments, scales). */
  messages: string[];
  /**
   * R's warnings, each once, in R's order (an empty array when there are none): those of the grid (the fit's).
   * The summaries give none of their own (experiments/emmeans123-*.json, emmeans124-*.json, check134-C2-log.md).
   */
  warnings: string[];
}

const P_ADJUST = ["holm", "hochberg", "hommel", "BH", "BY", "fdr", "bonferroni", "none"];

function sideOf(side: EmmSummaryOptions["side"]): -1 | 0 | 1 {
  if (side === undefined || side === 0 || side === 2 || side === "=" || side === "!=" || side === "two-sided" || side === "both" || side === "equivalence") return 0;
  if (side === -1 || side === "<" || side === "-" || side === "left" || side === "nonsuperiority") return -1;
  if (side === 1 || side === ">" || side === "+" || side === "right" || side === "noninferiority") return 1;
  throw new RangeError(`invalid 'side': ${String(side)}`);
}

/**
 * An unknown crossAdjust is an error also where no p value is adjusted (intervals only, one group, a joint test): it was
 * accepted there without a message (1.49.3)
 */
function checkCrossAdjust(fn: string, method: string | undefined): void {
  if (method === undefined || method === "sidak") return;
  if (typeof method !== "string") throw new TypeError(`${fn}: 'crossAdjust' must be a string`);
  try {
    matchMethod(method);
  } catch {
    throw new RangeError(`${fn}: unknown cross-group adjustment '${method}'`);
  }
}

/**
 * The covariance of linear functions l_i of the coefficients as V_ij = s_i s_j W_ij: each row is divided by the power
 * of two of its largest term l_a 2^(−e_a) (e the grid's column exponents), so that W is of order one and the scales
 * s_i = sd 2^K_i carry the magnitudes (a covariate of 1e−300 gives coefficient variances of 1e600, whose products
 * overflow, while the standard errors are in range).
 */
export function rowsCovariance(g: Pick<EmmGrid, "cov" | "covExp" | "sd">, rows: readonly (readonly number[])[]): { W: number[][]; s: number[] } {
  const e = g.covExp;
  const basis = stateOf<CovBasis>(g.cov, COV_BASIS);
  if (basis !== undefined) {
    const inBasis = rows.map((l) => rowOnBasis(basis.r, l.map((v, a) => (v === 0 ? 0 : ldexp(v, -e[a]!)))));
    return rowsCovariance({ cov: basis.unit, covExp: e.map(() => 0), sd: g.sd }, inBasis);
  }
  // (a column of covariance 0, such as an aliased coefficient's, adds nothing and does not set the scale: a constant
  // covariate of 1e294 aliased with the intercept otherwise scaled the other columns of its row to 0, check1351
  // emmixed log)
  const K = rows.map((l) => {
    let k = -Infinity;
    l.forEach((v, a) => {
      if (v !== 0 && Number.isFinite(v) && g.cov[a]![a]! !== 0) k = Math.max(k, Math.floor(Math.log2(Math.abs(v))) - e[a]!);
    });
    return k === -Infinity ? 0 : k;
  });
  const scaled = rows.map((l, r) => l.map((v, a) => (v === 0 ? 0 : ldexp(v, -e[a]! - K[r]!))));
  const p = e.length;
  // C m̃ for each row, then l̃ · (C m̃)
  const Cm = scaled.map((m) => {
    const out = new Array<number>(p).fill(0);
    for (let a = 0; a < p; a++) {
      const ca = g.cov[a]!;
      let t = 0;
      for (let b = 0; b < p; b++) if (m[b] !== 0) t += ca[b]! * m[b]!;
      out[a] = t;
    }
    return out;
  });
  const W = scaled.map((l) => Cm.map((cm) => dot(l, cm)));
  const s = K.map((k) => ldexp(g.sd, k));
  return { W, s };
}

/**
 * The covariance of new coefficients D_i (l_i · β) (regrid, emtrends on the response scale) as a grid's scaled
 * covariance with sd 1: cov_ij = W_ij u_i u_j and covExp_i = −f_i, D_i s_i = u_i 2^f_i
 */
function scaledCovariance(g: Pick<EmmGrid, "cov" | "covExp" | "sd">, rows: readonly (readonly number[])[], D: readonly number[]): { cov: number[][]; covExp: number[] } {
  const { W, s } = rowsCovariance(g, rows);
  const t = s.map((si, i) => D[i]! * si);
  const f = t.map((v) => (v !== 0 && Number.isFinite(v) ? Math.floor(Math.log2(Math.abs(v))) : 0));
  const u = t.map((v, i) => ldexp(v, -f[i]!));
  return { cov: W.map((row, i) => row.map((w, j) => w * u[i]! * u[j]!)), covExp: f.map((v) => -v) };
}

/** A row over a grid's values times their Jacobian (values × p): the row in the model's p coefficients */
function timesJacobian(l: readonly number[], jac: readonly (readonly number[])[], p: number): number[] {
  const row = new Array<number>(p).fill(0);
  l.forEach((v, j) => {
    if (v !== 0) for (let k = 0; k < p; k++) row[k]! += v * jac[j]![k]!;
  });
  return row;
}

/**
 * A grid whose estimates are values with their Jacobian (`valueBase`: an ordinal fit's probability modes, a regridded
 * grid) made linear in the model's coefficients at the values: rows L = linfct × Jacobian and offsets value − Lβ, so
 * that the differences and means of its rows are those of the values with their delta-method covariance (emtrends:
 * the difference quotients of the values; 1.47.0 W4)
 */
function linearAtValues(g: EmmGrid): EmmGrid {
  const vb = g.valueBase!;
  const p = vb.bhat.length;
  const linfct = g.linfct.map((l) => timesJacobian(l, vb.jac, p));
  const offset = linfct.map((l, r) => dot(g.linfct[r]!, g.bhat) + g.offset[r]! - dot(l, vb.bhat));
  const out: EmmGrid = { ...g, linfct, offset, bhat: vb.bhat, cov: vb.cov, covExp: vb.covExp, sd: vb.sd, nullBasis: vb.nullBasis, regridded: false };
  delete out.rowDf;
  delete out.valueBase;
  return out;
}

/** The estimate, SE and df of each row (NaN for non-estimable rows) */
export function rowInference(g: EmmGrid, dfFixed?: number): { est: number[]; se: number[]; df: number[]; nonEst: boolean[] } {
  const n = g.linfct.length;
  const nonEst = g.linfct.map((l) => notEstimable(g.nullBasis, l));
  const est = g.linfct.map((l, i) => (nonEst[i] ? NaN : dot(l, g.bhat) + (Number.isNaN(g.offset[i]!) ? 0 : g.offset[i]!)));
  const se = g.linfct.map((l, i) => {
    if (nonEst[i]) return NaN;
    const { W, s } = rowsCovariance(g, [l]);
    return s[0]! * Math.sqrt(W[0]![0]!);
  });
  let df: number[];
  if (dfFixed !== undefined) df = new Array<number>(n).fill(dfFixed);
  else if (g.df !== undefined) df = new Array<number>(n).fill(g.df);
  else if (g.rowDf !== undefined) {
    df = g.linfct.map((l) => {
      let m = Infinity;
      l.forEach((v, j) => {
        if (v !== 0) m = Math.min(m, g.rowDf![j]!);
      });
      return m;
    });
  } else df = g.model.df(g.linfct.map((l, i) => (nonEst[i] ? l.map(() => 0) : l)), g.lmerDf);
  return { est, se, df: df.map((d, i) => (nonEst[i] ? NaN : d)), nonEst };
}

/** Whether a linear function is not estimable (NaN, or not orthogonal to the null basis in the scaled columns) */
function notEstimable(nullBasis: EmmGrid["nullBasis"], l: readonly number[]): boolean {
  if (l.some((v) => Number.isNaN(v))) return true;
  return nullBasis.basis.length > 0 && nullComponents(nullBasis, l).some((v) => v !== 0);
}

/** The two-sided p value of t with df, or one-sided by side */
function pValue(t: number, df: number, side: -1 | 0 | 1): number {
  if (Number.isNaN(t)) return NaN;
  if (side === 0) return 2 * pt1(-Math.abs(t), df, true, false);
  return side === 1 ? pt1(t, df, false, false) : pt1(t, df, true, false);
}

/** The rank of the rows of a matrix (Gram-Schmidt) */
function rankOf(rows: readonly (readonly number[])[]): number {
  return rowBasis(rows.filter((r) => r.every(Number.isFinite)), 1e-7).basis.length;
}

/** The correlation of the estimates of a family */
function familyCorrelation(g: EmmGrid, rows: readonly number[]): number[][] {
  const { W } = rowsCovariance(g, rows.map((r) => g.linfct[r]!));
  const sdv = W.map((row, i) => Math.sqrt(row[i]!));
  return W.map((row, i) => row.map((v, j) => (i === j ? 1 : v / sdv[i]! / sdv[j]!)));
}

/** The method actually used (R replaces inappropriate ones, log 2.4) */
function effectiveAdjust(adjust: string, g: EmmGrid, side: -1 | 0 | 1, forCI: boolean): string {
  let a = adjust;
  if (a === "tukey" && (g.estType !== "pairs" || side !== 0)) a = "sidak";
  if ((a === "scheffe" || a === "dunnettx") && side !== 0) a = "sidak";
  if (forCI && P_ADJUST.includes(a) && a !== "none") a = "bonferroni";
  return a;
}

const MVT_EPS = 1e-5;
const MVT_MAXPTS = 25000;
/** Below this the mvt p value is taken from the sum of the unadjusted ones (see the summary) */
const MVT_TINY = 1e-4;

/**
 * The summary of a grid: one row per row of the grid with the estimate (back-transformed with `type: "response"`),
 * its standard error, df, confidence interval and/or test, as R's `summary(emm, infer, level, adjust, type, null,
 * side)` (columns named as R's). Adjustments apply within each `by` group. Intervals are computed on the
 * linear-predictor scale and back-transformed; tests stay on that scale. Equivalent to `emmeans::summary.emmGrid()` in R.
 *
 * @param grid A grid from {@link refGrid}, {@link emmeans}, {@link contrast}, {@link emtrends} or {@link regrid}.
 * @param options See {@link EmmSummaryOptions}.
 * @returns The table and R's annotations.
 *
 * @category Estimated marginal means
 */
export function emmSummary(grid: EmmGrid, options: EmmSummaryOptions = {}): EmmSummary {
  if (options === null || (typeof options !== "object" && options !== undefined) || arguments[2] instanceof Set) options = notOptions(options, arguments, "emmSummary", ["level","adjust","infer"]); // generated: option-keys.mjs
  checkOptions(options, EMM_SUMMARY_KEYS, "emmSummary"); // generated: option-keys.mjs
  checkOptionChoice(options, "type", EMM_SUMMARY_TYPE_VALUES, "emmSummary", []); // generated: option-keys.mjs
  options = naOptions(options, ["null", "sigma"]); // generated: na-normalize.mjs
  // (the warnings it adds, the bias adjustment's, go to the handler; the grid's were passed by the fit)
  return inheritUsage(reported("emmSummary", summaryOf("emmSummary", grid, options), grid), [grid]);
}

/** The `by` variables of a summary: the option, or the grid's; a name that is not in the grid is an error, as R's */
function byOf(fn: string, grid: EmmGrid, given: string | readonly string[] | null | undefined): string[] {
  if (given === undefined) return grid.by;
  const by = given === null ? [] : typeof given === "string" ? [given] : [...given];
  for (const b of by) if (!grid.variables.some((v) => v.name === b) || grid.predicted?.includes(b)) throw new RangeError(`${fn}: '${b}' in 'by' is not a variable of the grid (${grid.variables.map((v) => v.name).join(", ")})`);
  return by;
}

/** The summary of a grid (emmSummary, emmConfint, emmTest; `fn` names the caller in messages) */
function summaryOf(fn: string, grid: EmmGrid, options: EmmSummaryOptions): EmmSummary {
  if (!isEmmGrid(grid)) throw new TypeError(`${fn}: the first argument must be a grid`);
  // (a reference grid: neither, as R's summary(ref_grid(fit)))
  const defaultInfer: [boolean, boolean] = REFERENCE_GRIDS.has(grid) ? [false, false] : grid.estType === "prediction" ? [true, false] : [false, true];
  const infer: [boolean, boolean] = options.infer === undefined ? defaultInfer : typeof options.infer === "boolean" ? [options.infer, options.infer] : [options.infer[0], options.infer[1]];
  const level = options.level ?? grid.level;
  if (!(level > 0 && level < 1)) throw new RangeError(`${fn}: 'level' must be between 0 and 1`);
  const side = sideOf(options.side);
  checkCrossAdjust(fn, options.crossAdjust);
  if (options.delta !== undefined && (typeof options.delta !== "number" || Number.isNaN(options.delta) || options.delta === -Infinity)) throw new RangeError(`${fn}: 'delta' must be a single number`);
  // (R takes a negative delta as |delta|, log124 1.7)
  const delta = Math.abs(options.delta ?? 0);
  // the tail of the tests: the equivalence test (delta > 0, side 0) is left-tailed (log124 1.3), the intervals keep `side`
  const tSide: -1 | 0 | 1 = delta > 0 && side === 0 ? -1 : side;
  const type = options.type ?? grid.type ?? "link";
  const by = byOf(fn, grid, options.by);
  const adjustGiven = options.adjust ?? grid.adjust;
  const { est, se, df: dfShown, nonEst } = rowInference(grid, options.df);
  // (a row whose df is missing is tested with the normal distribution, as R, while its df is shown as NaN; the
  // columns are asymptotic only where every df is infinite or missing: experiments/w148/b5/12-df-nan.txt)
  const df = dfShown.map((d) => (Number.isNaN(d) ? Infinity : d));
  const n = est.length;
  const nulls = options.null === undefined ? new Array<number>(n).fill(0) : typeof options.null === "number" ? new Array<number>(n).fill(options.null) : Array.from({ length: n }, (_, i) => (options.null as readonly number[])[i % (options.null as readonly number[]).length]!);
  const tran = grid.tran;
  const back = type === "response" && tran !== undefined;
  // the bias adjustment (log135 1): h(η) + h''(η) σ²/2, its SE by the derivative of that function
  const warnings = grid.warnings.slice();
  const bias = back ? biasOf(tran!, options.biasAdjust ?? grid.biasAdjust ?? false, options.sigma ?? grid.sigma, n, warnings) : undefined;
  // (no finite df: asymptotic columns, also when every df is NaN as R, log124 2.8)
  const asymp = df.every((d) => d === Infinity);
  const groups = familyGroups(grid, by.filter((b) => grid.variables.some((v) => v.name === b)), options.by !== undefined);
  const messages: string[] = [];
  const avg = grid.avgdOver.filter((a) => !grid.variables.some((v) => v.name === a));
  // (the nuisance factors counted in place of the first of them, as emmeans: "1 nuisance factors, x";
  // experiments/fuzz1351-gaps-emm.R, 1.47.0 W4)
  const nuis = avg.filter((a) => grid.nuisance?.includes(a));
  const avgText = avg.flatMap((a) => (!nuis.includes(a) ? [a] : a === nuis[0] ? [`${nuis.length} nuisance factors`] : []));
  if (avg.length > 0) messages.push(`Results are averaged over the levels of: ${avgText.join(", ")}`);
  // (with either type, after the averaging note, as R; 1.34.1, BUG-emmixed-3: only with type "response", before it)
  if (grid.stillOn !== undefined) {
    messages.push(`Note: contrasts are still on the ${grid.stillOn} scale. Consider using\n      regrid() if you want contrasts of back-transformed estimates.`);
  }
  if (grid.model.kind === "lmer" && grid.df === undefined && options.df === undefined) {
    messages.push(grid.regridded ? `Degrees-of-freedom method: inherited from ${grid.lmerDf} when re-gridding` : `Degrees-of-freedom method: ${grid.lmerDf}`);
  } else if (grid.df !== undefined || options.df !== undefined) {
    // (a df given, to the grid or to the summary: emmeans' note, for every model; 1.47.0 W4, fuzz1351-gaps-emm)
    messages.push("Degrees-of-freedom method: user-specified");
  }
  if (tran !== undefined && !back) messages.push(`Results are given on the ${tran.name} (not the response) scale.`);

  const lower = new Array<number>(n).fill(NaN);
  const upper = new Array<number>(n).fill(NaN);
  // (the help page's statistics: (Q − θ₀ − δ)/SE, (Q − θ₀ + δ)/SE, (|Q − θ₀| − δ)/SE; δ = 0 the ordinary test)
  const tRatio = est.map((e, i) => {
    const q = e - nulls[i]!;
    if (delta === 0) return q / se[i]!;
    return (side === -1 ? q - delta : side === 1 ? q + delta : Math.abs(q) - delta) / se[i]!;
  });
  const pv = new Array<number>(n).fill(NaN);
  // tukey's family of a row: its contrast group's (log124 2b.2)
  const famOfRow = (r: number): number => grid.rowFam?.[r] ?? grid.famSize;
  // tukey holds for one set of pairwise comparisons (those of one combination of the grid's by variables): a summary
  // whose families join several sets (by: null, or other by variables) takes sidak, as R's (with R's note)
  const setOf = (r: number): string => grid.by.map((b) => String(grid.grid[b]?.[r])).join("\u0000");
  const joined = adjustGiven === "tukey" && grid.estType === "pairs" && (grid.combined === true || groups.some((g) => new Set(g.rows.map(setOf)).size > 1));
  const adjustUsed = joined ? "sidak" : adjustGiven;
  if (joined) messages.push('Note: adjust = "tukey" was changed to "sidak"\nbecause "tukey" is only appropriate for one set of pairwise comparisons');
  // each family's facts for the annotations of the adjustment (below)
  const famStats: FamilyFacts[] = [];
  const alpha = 1 - level;
  for (const grp of groups) {
    const rows = grp.rows.filter((r) => !nonEst[r]);
    const m = rows.length;
    // (a family without estimable rows: R's "varying family sizes" for tukey, log124 5b)
    const st: FamilyFacts = { multi: grp.rows.length > 1, gap: m < grp.rows.length || grp.rows.length === 0, count: Math.max(1, m), fam: m === 0 ? "varying" : famOfRow(rows[0]!), part: grp.part };
    famStats.push(st);
    if (m === 0) continue;
    const rank = rankOf(rows.map((r) => grid.linfct[r]!));
    st.rank = rank;
    // intervals
    if (infer[0]) {
      const a = m === 1 && adjustUsed !== "scheffe" ? "none" : effectiveAdjust(adjustUsed, grid, side, true);
      let mvtCrit: number | undefined;
      if (a === "mvt") {
        const corr = familyCorrelation(grid, rows);
        const d = minOf(rows.map((r) => df[r]!));
        // (between the unadjusted and the Bonferroni critical values)
        const two = side === 0 ? 2 : 1;
        const bracket: [number, number] = [qt1(1 - alpha / two, d, true, false), qt1(1 - alpha / (two * m), d, true, false) * 1.0001];
        mvtCrit = mvtQuantile(fn, level, d, corr, side === 0 ? "both.tails" : "lower.tail", MVT_EPS, MVT_MAXPTS, bracket);
      }
      for (const r of rows) {
        const d = df[r]!;
        let crit: number;
        const oneSided = side !== 0;
        switch (a) {
          case "tukey":
            crit = qtukey1(level, famOfRow(r), studentizedDf(d), 1, true, false) / Math.SQRT2;
            break;
          case "sidak":
            crit = oneSided ? qt1(1 - (1 - level ** (1 / m)), d, true, false) : qt1(1 - (1 - level ** (1 / m)) / 2, d, true, false);
            break;
          case "bonferroni":
            crit = qt1(1 - alpha / ((oneSided ? 1 : 2) * m), d, true, false);
            break;
          case "scheffe":
            crit = Math.sqrt(rank * qf1(level, rank, d, true, false));
            break;
          case "mvt":
            crit = mvtCrit!;
            break;
          case "dunnettx":
            // (Dunnett's distribution with correlations 1/2, computed exactly: R's dunnettx is its own approximation)
            crit = equicorrelatedQuantile(m, d, alpha);
            break;
          default:
            // (an unknown method, as for the tests: experiments/debug144-log.md E6)
            if (a !== "none") throw new RangeError(`${fn}: unknown adjustment '${a}'`);
            crit = qt1(1 - alpha / (oneSided ? 1 : 2), d, true, false);
        }
        lower[r] = side === 1 || side === 0 ? est[r]! - crit * se[r]! : -Infinity;
        upper[r] = side === -1 || side === 0 ? est[r]! + crit * se[r]! : Infinity;
      }
    }
    // tests
    if (infer[1]) {
      const a = m === 1 && adjustUsed !== "scheffe" ? "none" : effectiveAdjust(adjustUsed, grid, tSide, false);
      const raw = rows.map((r) => pValue(tRatio[r]!, df[r]!, tSide));
      let adj: number[];
      switch (a) {
        case "tukey":
          adj = rows.map((r) => ptukey1(Math.SQRT2 * Math.abs(tRatio[r]!), famOfRow(r), studentizedDf(df[r]!), 1, false, false));
          break;
        case "sidak":
          adj = raw.map((p) => -Math.expm1(m * Math.log1p(-Math.min(p, 1))));
          break;
        case "scheffe":
          adj = rows.map((r) => pf1((tRatio[r]! * tRatio[r]!) / rank, rank, df[r]!, false, false));
          break;
        case "dunnettx":
          adj = rows.map((r) => (Number.isNaN(tRatio[r]!) ? NaN : Math.min(1, equicorrelatedExceedance(m, df[r]!, Math.abs(tRatio[r]!)))));
          break;
        case "mvt": {
          let corr = familyCorrelation(grid, rows);
          if (delta > 0 && side === 0) {
            // (Choice 15, R's error not imitated: the statistics (|Q_j − θ₀| − δ)/SE_j are s_j (Q_j − θ_j)/SE_j near the
            // boundary, s_j the sign of Q_j − θ₀, so their correlation is s_i s_j ρ_ij; R uses ρ_ij, which can make the
            // adjusted p values too small when ρ_ij > 0 and the signs differ (log124 1b.2, 9)
            const sg = rows.map((r) => (est[r]! - nulls[r]! < 0 ? -1 : 1));
            corr = corr.map((row, i) => row.map((v, j) => sg[i]! * sg[j]! * v));
          }
          const d = minOf(rows.map((r) => df[r]!));
          adj = rows.map((r, i) => {
            const t = tRatio[r]!;
            if (Number.isNaN(t)) return NaN;
            const q = tSide === 0 ? Math.abs(t) : tSide === 1 ? t : -t;
            const lowerL = rows.map(() => (tSide === 0 ? -q : -Infinity));
            const upperL = rows.map(() => q);
            const pr = 1 - mvtProbability({ lower: lowerL, upper: upperL, corr }, d, MVT_EPS, MVT_MAXPTS).value;
            // below MVT_TINY, 1 − P has lost its digits: the sum of the unadjusted p values (Bonferroni's bound, close to
            // the exceedance probability there unless the estimates are almost perfectly correlated: each |T_j| exceeds |t|
            // with the unadjusted p value); never below the unadjusted p value
            const v = pr < MVT_TINY ? m * raw[i]! : pr;
            return Math.min(1, Math.max(raw[i]!, v));
          });
          break;
        }
        case "none":
          adj = raw;
          break;
        default:
          if (!P_ADJUST.includes(a)) throw new RangeError(`${fn}: unknown adjustment '${a}'`);
          adj = pAdjust(raw, a);
      }
      rows.forEach((r, i) => {
        pv[r] = adj[i]!;
      });
    }
  }
  // cross.adjust: across by groups of equal size, row by row
  let crossed = false;
  if (infer[1] && options.crossAdjust !== undefined && options.crossAdjust !== "none" && groups.length > 1) {
    const size = groups[0]!.rows.length;
    if (groups.every((g) => g.rows.length === size)) {
      crossed = true;
      for (let i = 0; i < size; i++) {
        const idx = groups.map((g) => g.rows[i]!);
        const ps = idx.map((r) => pv[r]!);
        const adj = options.crossAdjust === "sidak" ? ps.map((p) => -Math.expm1(ps.length * Math.log1p(-p))) : pAdjust(ps, options.crossAdjust);
        idx.forEach((r, k) => {
          pv[r] = adj[k]!;
        });
      }
    }
  }

  // the table
  const columns: string[] = [];
  const data: Record<string, (number | string)[]> = {};
  const labelVars = grid.labelVars ?? [];
  for (const v of grid.variables) {
    columns.push(v.name);
    let col = grid.grid[v.name]!.map((x) => x as number | string);
    if (back && tran!.ratio !== undefined && labelVars.includes(v.name)) col = col.map((x) => String(x).replaceAll(" - ", " / "));
    data[v.name] = col;
  }
  const estCol = back ? grid.invLabel : grid.estName;
  // (a variable with the name of a column the summary makes would be overwritten by it in `data`, and the readers of
  // the summary would take one for the other: an error, 1.44.2. R's data frame keeps both columns under one name)
  const variableNames = new Set(grid.variables.map((v) => v.name));
  const put = (name: string, col: (number | string)[]): void => {
    if (variableNames.has(name)) throw new RangeError(`the variable '${name}' has the name of a column of the summary of the estimated marginal means; rename it in the data`);
    data[name] = col;
  };
  const backEst = (x: number, i: number): number => (!back ? x : bias === undefined ? tran!.linkinv(x) : bias.value(x, i));
  put(estCol, est.map(backEst));
  put("SE", se.map((s, i) => (!back ? s : s * Math.abs(bias === undefined ? tran!.muEta(est[i]!) : bias.slope(est[i]!, i)))));
  put("df", dfShown);
  columns.push(estCol, "SE", "df");
  if (infer[0]) {
    const [lo, hi] = asymp ? ["asymp.LCL", "asymp.UCL"] : ["lower.CL", "upper.CL"];
    let L = lower.map(backEst);
    let U = upper.map(backEst);
    // (decreasing inverses swap the limits; with a bias adjustment, every row's when the first row's back-transformed
    // limits are in decreasing order, as R: log135 1.2, a logit with σ = 3, where the adjusted function is not
    // monotone and R swaps all three rows, two of them into decreasing order)
    const first = Array.from({ length: n }, (_, i) => i).find((i) => !Number.isNaN(L[i]!) && !Number.isNaN(U[i]!));
    if (back && (bias === undefined ? tran!.decreasing === true : first !== undefined && L[first]! > U[first]!)) [L, U] = [U, L];
    put(lo, L);
    put(hi, U);
    columns.push(lo, hi);
  }
  if (infer[1]) {
    // (on the response scale only where the back-transformed null is not 0, as R: not for the sqrt link; 1.34.1,
    // BUG-emmixed-10; and only where a null is not 0, given or not, as R: 1.35.1, check1351 emmixed log)
    if (nulls.some((v, i) => (back ? backEst(v, i) : v) !== 0)) {
      put("null", nulls.map(backEst));
      columns.push("null");
    }
    const tName = asymp ? "z.ratio" : "t.ratio";
    put(tName, tRatio);
    put("p.value", pv);
    columns.push(tName, "p.value");
  }
  // (non-estimable rows: NaN, without a note column, as R's data frame; log 7.5)
  // the annotations (R's order)
  const ciMethod = effectiveAdjust(adjustUsed, grid, side, true);
  const pMethod = effectiveAdjust(adjustUsed, grid, tSide, false);
  // The annotation of the adjustment (R's, 1.34.1, BUG-emmixed-4: experiments/check135-fixemmixed-log.md): given when a
  // family has more than one row (non-estimable rows included), scheffe's only when a family has a rank above 1. Its
  // count is the last family's estimable rows (at least 1; tukey: the means it compares, log124 2b.2), "varying" when
  // there are several families and one of them has a non-estimable row or no row (log124 5b). Of each part of the
  // simple contrasts of simple = "each" (one part otherwise): the notes of only some parts listed at the end, as
  // emmeans' data frame of its list of them (experiments/w147/w4/12-contrast-simple-each.txt; 1.47.0 W4)
  const notesOf = (st: readonly FamilyFacts[]): { ci?: string; p?: string } => {
    const ranks = new Set(st.flatMap((x) => (x.rank === undefined ? [] : [x.rank])));
    const ranked = st.filter((x) => x.rank !== undefined);
    const rankText: number | string = ranks.size > 1 ? "(varies)" : ranked[ranked.length - 1]?.rank ?? 0;
    const last = st[st.length - 1];
    const varying = st.length > 1 && st.some((x) => x.gap);
    const count: number | string = varying ? "varying" : last?.count ?? 1;
    const fam: number | string = varying ? "varying" : last?.fam ?? grid.famSize;
    const noteOf = (method: string): boolean => method !== "none" && st.some((x) => x.multi) && (method !== "scheffe" || [...ranks].some((r) => r > 1));
    return {
      ...(noteOf(ciMethod) ? { ci: adjustMessage("Conf-level adjustment", ciMethod, fam, count, rankText, "estimates") } : {}),
      ...(noteOf(pMethod) ? { p: adjustMessage("P value adjustment", pMethod, fam, count, rankText, "tests") } : {}),
    };
  };
  const nParts = options.by === undefined ? grid.simpleParts?.length ?? 1 : 1;
  const partNotes = Array.from({ length: nParts }, (_, k) => notesOf(famStats.filter((x) => x.part === k)));
  const someRows: string[] = [];
  const commonNote = (kind: "ci" | "p"): string | undefined => {
    const v = partNotes.map((x) => x[kind]);
    if (v.every((x) => x === v[0])) return v[0];
    for (const x of v) if (x !== undefined && !someRows.includes(x)) someRows.push(x);
    return undefined;
  };
  if (infer[0]) {
    messages.push(`Confidence level used: ${level}`);
    const ciNote = commonNote("ci");
    if (ciNote !== undefined) messages.push(ciNote);
    if (back) messages.push(`Intervals are back-transformed from the ${tran!.name} scale`);
  }
  if (infer[1]) {
    const pNote = commonNote("p");
    if (pNote !== undefined) messages.push(pNote);
    if (crossed) messages.push(`Cross-group P-value adjustment: ${options.crossAdjust} method for ${groups.length} tests`);
    if (delta > 0) messages.push(`Statistics are tests of ${side === 0 ? "equivalence" : side === 1 ? "noninferiority" : "nonsuperiority"} with a threshold of ${formatDigits(delta, 5)}`);
    // (R's order: the tail, then the scale; log124 1b.1)
    if (tSide !== 0) messages.push(`P values are ${tSide === 1 ? "right" : "left"}-tailed`);
    if (back) messages.push(`Tests are performed on the ${tran!.name} scale`);
  }
  // (last, as R: log135 1.1)
  if (bias !== undefined) messages.push(`Bias adjustment applied based on sigma = ${bias.label}`);
  if (someRows.length > 0) pushAll(messages, ["The following messages apply only to some rows:", ...someRows.map((m) => `* ${m}`)]);
  return { columns, data, messages, warnings };
}

/** The facts of a family of a summary for the annotation of its adjustment */
interface FamilyFacts { multi: boolean; gap: boolean; count: number; fam: number | string; rank?: number; part: number }

/**
 * The families of a summary, the groups of its `by` variables, each with its part (0, or the part of contrast's
 * simple = "each" unless `by` is given to the summary: its groups in order of the parts, without the empty
 * combinations of the variables of other parts)
 */
function familyGroups(grid: EmmGrid, by: readonly string[], byGiven: boolean): { key: Record<string, GridValue>; rows: number[]; part: number }[] {
  const groups = byGroups(grid, by);
  const parts = byGiven ? undefined : grid.simpleParts;
  if (parts === undefined) return groups.map((g) => ({ ...g, part: 0 }));
  const partOf = new Map<number, number>();
  parts.forEach((rows, k) => rows.forEach((r) => partOf.set(r, k)));
  return groups.filter((g) => g.rows.length > 0).map((g) => ({ ...g, part: partOf.get(g.rows[0]!) ?? 0 })).sort((a, b) => a.part - b.part);
}

/** R's warning when the bias adjustment has no valid sigma (log135 1.1) */
const NO_SIGMA = "Bias adjustment skipped: No valid 'sigma' provided\n(And perhaps bias.adjust should NOT be used; see ? summary.emmGrid)";

/**
 * The bias-adjusted back-transformation h(η) + h''(η) σ²/2 and its derivative for each row (σ recycled), or undefined
 * when not asked for or when σ is not valid (non-negative numbers; R's warning added to `warnings`)
 */
function biasOf(t: EmmTransform, adjust: boolean, sigma: number | readonly number[], n: number, warnings: string[]): { value: (eta: number, i: number) => number; slope: (eta: number, i: number) => number; label: string } | undefined {
  if (!adjust) return undefined;
  const sg = typeof sigma === "number" ? [sigma] : [...sigma];
  if (sg.length === 0 || !sg.every((v) => typeof v === "number" && v >= 0 && Number.isFinite(v))) {
    if (!warnings.includes(NO_SIGMA)) warnings.push(NO_SIGMA);
    return undefined;
  }
  // (σ recycled over the rows: R's warning when the rows are not a multiple of its length, log135 4.2)
  const RECYCLE = "longer object length is not a multiple of shorter object length";
  if (n % sg.length !== 0 && !warnings.includes(RECYCLE)) warnings.push(RECYCLE);
  const [d2, d3] = transformDerivatives(t);
  const half = (i: number): number => (sg[i % sg.length]! ** 2) / 2;
  return {
    value: (eta, i) => t.linkinv(eta) + half(i) * d2(eta),
    slope: (eta, i) => t.muEta(eta) + half(i) * d3(eta),
    label: sg.length > 1 ? "(various values)" : formatDigits(sg[0]!, 5),
  };
}

function adjustMessage(what: string, method: string, fam: number | string, m: number | string, rank: number | string, noun: string): string {
  if (method === "tukey") return fam === "varying" ? `${what}: tukey method for varying family sizes` : `${what}: tukey method for comparing a family of ${fam} estimates`;
  if (method === "scheffe") return `${what}: scheffe method with rank ${rank}`;
  return m === "varying" ? `${what}: ${method} method for varying numbers of ${noun}` : `${what}: ${method} method for ${m} ${noun}`;
}

/**
 * The intervals of a grid: {@link emmSummary} with `infer: [true, false]`, as R's `confint(emm)`. Equivalent to `emmeans::confint.emmGrid()` in R.
 *
 * @category Estimated marginal means
 * @param grid An estimated-marginal-means grid.
 * @param options Summary options other than `infer`; see {@link EmmSummaryOptions}.
 */
export function emmConfint(grid: EmmGrid, options: Omit<EmmSummaryOptions, "infer"> = {}): EmmSummary {
  if (options === null || (typeof options !== "object" && options !== undefined) || arguments[2] instanceof Set) options = notOptions(options, arguments, "emmConfint", ["level","adjust","biasAdjust"]); // generated: option-keys.mjs
  checkOptions(options, EMM_CONFINT_KEYS, "emmConfint"); // generated: option-keys.mjs
  checkOptionChoice(options, "type", EMM_CONFINT_TYPE_VALUES, "emmConfint", []); // generated: option-keys.mjs
  options = naOptions(options, ["null", "sigma"]); // generated: na-normalize.mjs
  return inheritUsage(reported("emmConfint", summaryOf("emmConfint", grid, { ...options, infer: [true, false] }), grid), [grid]);
}

/**
 * Options of {@link emmTest}.
 *
 * @category Estimated marginal means
 */
export interface EmmTestOptions extends Omit<EmmSummaryOptions, "infer"> {
  /** The joint (F or chi-square) test of all rows of each `by` group instead of row-wise tests. */
  joint?: boolean;
}

/**
 * Tests of a grid's rows (as {@link emmSummary} with `infer: [false, true]`), or with `joint: true` the joint Wald
 * test of each `by` group (linearly dependent rows reduced), as R's `test(emm, joint = TRUE)`: F with df2 (the
 * residual df; for lmer the smallest df of an orthonormal basis of the rows, as emmeans), or chi-square when the df
 * are infinite. Equivalent to `emmeans::test.emmGrid()` in R.
 *
 * @category Estimated marginal means
 * @param grid An estimated-marginal-means grid returned by {@link emmeans} or another grid constructor.
 * @param options See {@link EmmTestOptions}; `joint` requests a joint test within each `by` group.
 */
export function emmTest(grid: EmmGrid, options: EmmTestOptions = {}): EmmSummary {
  if (options === null || (typeof options !== "object" && options !== undefined) || arguments[2] instanceof Set) options = notOptions(options, arguments, "emmTest", ["level","adjust","joint"]); // generated: option-keys.mjs
  checkOptions(options, EMM_TEST_KEYS, "emmTest"); // generated: option-keys.mjs
  checkOptionChoice(options, "type", EMM_TEST_TYPE_VALUES, "emmTest", []); // generated: option-keys.mjs
  options = naOptions(options, ["null", "sigma"]); // generated: na-normalize.mjs
  const { joint, ...rest } = options;
  if (joint !== true) return inheritUsage(reported("emmTest", summaryOf("emmTest", grid, { ...rest, infer: [false, true] }), grid), [grid]);
  checkCrossAdjust("emmTest", options.crossAdjust);
  const by = byOf("emmTest", grid, options.by);
  const groups = familyGroups(grid, by, options.by !== undefined);
  // (a group with non-estimable rows is tested on its estimable part, note "e", as emmeans' test(joint = TRUE) and
  // jointTests: experiments/fuzz1351-gaps-emm.R, 1.47.0 W4; it was NaN with the note "nonEst")
  const rows = groups.map((grp) => jointTestOf(grid, grp.rows, options.null, options.df, true));
  const columns = [...by, "df1", "df2", "F.ratio"];
  const anyChisq = rows.some((r) => r.df2 === Infinity);
  if (anyChisq) columns.push("Chisq");
  columns.push("p.value");
  const data: Record<string, (number | string)[]> = {};
  for (const b of by) data[b] = groups.map((g) => g.key[b]! as number | string);
  data.df1 = rows.map((r) => r.df1);
  data.df2 = rows.map((r) => r.df2);
  data["F.ratio"] = rows.map((r) => r.F);
  if (anyChisq) data.Chisq = rows.map((r) => r.df1 * r.F);
  data["p.value"] = rows.map((r) => r.p);
  const notes = rows.some((r) => r.note !== "") ? rows.map((r) => r.note) : undefined;
  const messages: string[] = [];
  if (notes !== undefined) {
    data.note = notes;
    columns.push("note");
    if (notes.some((n) => n.includes("d"))) messages.push("d: df1 reduced due to linear dependence");
    if (notes.some((n) => n.includes("e"))) messages.push("e: df1 reduced due to non-estimability");
  }
  return inheritUsage({ columns, data, messages, warnings: grid.warnings.slice() }, [grid]);
}

/**
 * The offset of a contrast of rows: offsets that cancel (equal offsets of averaged means) leave a rounding residue of
 * the size of the terms' last bits, which is no offset (a joint test of dependent contrasts refused it: 1.49.2)
 */
function contrastOffset(off: number, size: number): number {
  return Math.abs(off) <= 1e-12 * size ? 0 : off;
}

/** Whether the linear functions of a grid's rows depend on a variable (not so for a covariate of offset() alone) */
function movesLinfct(g: EmmGrid, name: string): boolean {
  // (a predicted covariate differs between the rows because the factors do)
  const rest = g.variables.map((v) => v.name).filter((n) => n !== name && g.predicted?.includes(n) !== true);
  const first = new Map<string, readonly number[]>();
  return g.linfct.some((l, r) => {
    const key = keyText(rest.map((n) => g.grid[n]![r]!));
    const seen = first.get(key);
    if (seen === undefined) first.set(key, l);
    return seen !== undefined && seen.some((v, j) => !Object.is(v, l[j]));
  });
}

/**
 * Another basis of the span of independent rows, each coefficient in as few rows as possible (Gauss-Jordan elimination
 * with complete pivoting), with the rows' values e (q · bhat plus a constant) for it; the rows given when one is too
 * close to the others.
 */
function separatedRows(Q: number[][], e: number[], bhat: readonly number[]): { Q: number[][]; e: number[] } {
  const r = Q.length, p = Q[0]?.length ?? 0;
  if (r < 2) return { Q, e };
  const A = Q.map((q) => [...q]);
  // (the constants apart: an offset or a null value)
  const c = e.map((v, i) => { const own = v - dot(Q[i]!, bhat); return Math.abs(own) > 1e-14 * Math.abs(v) ? own : 0; });
  const used = new Set<number>();
  for (let k = 0; k < r; k++) {
    let pr = k, pc = -1, best = 0;
    for (let i = k; i < r; i++) for (let j = 0; j < p; j++) if (!used.has(j) && Math.abs(A[i]![j]!) > best) { best = Math.abs(A[i]![j]!); pr = i; pc = j; }
    if (!(best > 1e-9)) return { Q, e };
    used.add(pc);
    [A[k], A[pr]] = [A[pr]!, A[k]!]; [c[k], c[pr]] = [c[pr]!, c[k]!];
    const d = A[k]![pc]!;
    A[k] = A[k]!.map((v) => v / d); c[k] = c[k]! / d;
    for (let i = 0; i < r; i++) {
      const f = A[i]![pc]!;
      if (i === k || f === 0) continue;
      // (what is left of a cancelled coefficient is rounding)
      A[i] = A[i]!.map((v, j) => { const w = f * A[k]![j]!; const u = v - w; return j === pc || Math.abs(u) <= 1e-13 * (Math.abs(v) + Math.abs(w)) ? 0 : u; });
      c[i] = c[i]! - f * c[k]!;
    }
  }
  return { Q: A, e: A.map((a, i) => dot(a, bhat) + c[i]!) };
}

/**
 * An orthonormal basis of the rows. With a covariate in large units (1e10 and more) its column is all there is of
 * every row, and the means of 4 groups had the rank 1 (df1 1 for 4, as emmeans: 1.52.3,
 * experiments/fuzz-judge-1523/emm-joint-units.R): the rank is counted again with each coefficient in units of its
 * standard error, and that basis taken where it has more rows. (What is below 1e-12 is left out there: the rounding of a
 * cancelled intercept or factor level is no direction. A covariate in small units keeps the first basis.)
 */
function spanOf(g: EmmGrid, L: readonly (readonly number[])[]): number[][] {
  const { basis } = rowBasis(L);
  if (basis.length === L.length) return basis;
  const unit = g.cov.map((c, j) => ldexp(Math.sqrt(c[j]!), -g.covExp[j]!));
  const top = Math.max(...unit.filter(Number.isFinite));
  if (!(top > 0)) return basis;
  const own = rowBasis(L.map((l) => l.map((v, j) => (Math.abs(v) > 1e-12 && unit[j]! > 0 ? v * (unit[j]! / top) : 0)))).basis;
  return own.length > basis.length ? own.map((q) => q.map((v, j) => (v === 0 ? 0 : v / (unit[j]! / top)))) : basis;
}

/** The joint Wald test of some rows of a grid */
export function jointTestOf(g: EmmGrid, rowsGiven: readonly number[], nullValue?: number | readonly number[], dfFixed?: number, dropNonEst = false): { df1: number; df2: number; F: number; p: number; note: string; tested?: number[][] } {
  // (only the estimability, not the inference of every row: experiments/debug144-log.md E9)
  const nonEst = g.linfct.map((l) => notEstimable(g.nullBasis, l));
  // (only the estimable contrasts, noted "e", log 7.5; test(joint) too since 1.47.0 W4, as emmeans; without
  // dropNonEst: NaN, noted "nonEst")
  const someNonEst = rowsGiven.some((r) => nonEst[r]);
  if (someNonEst && !dropNonEst) return { df1: NaN, df2: NaN, F: NaN, p: NaN, note: "nonEst" };
  const rows0 = rowsGiven.filter((r) => !nonEst[r]);
  let L = rows0.map((r) => g.linfct[r]!);
  let off = rows0.map((r) => (Number.isNaN(g.offset[r]!) ? 0 : g.offset[r]!));
  // (joint_tests: the estimable part of the span of the rows, as R, not only its estimable rows: 1.34.1,
  // BUG-emmixed-16, a term of y ~ A * B * C with an empty cell lost every row)
  if (someNonEst) ({ L, off } = estimablePart(g, rowsGiven));
  if (L.length === 0) return { df1: 0, df2: NaN, F: NaN, p: NaN, note: "e" };
  const nulls = L.map((_, i) => (nullValue === undefined ? 0 : typeof nullValue === "number" ? nullValue : nullValue[i % nullValue.length]!));
  const basis = spanOf(g, L);
  const r = basis.length;
  if (r === 0) return { df1: 0, df2: NaN, F: NaN, p: NaN, note: "" };
  const reduced = r < L.length;
  let Q: number[][];
  let e: number[];
  if (r < L.length) {
    if (nulls.some((v) => v !== 0) || off.some((o) => Math.abs(o) > 0)) throw new RangeError("emmTest: linearly dependent rows need null = 0 (and no offsets)");
    Q = basis;
    e = Q.map((q) => dot(q, g.bhat));
  } else {
    Q = L;
    e = L.map((l, i) => dot(l, g.bhat) + off[i]! - nulls[i]!);
  }
  // (F is the same for every basis of the rows' span. The orthonormal one mixes the covariate's direction with those of
  // the factors: with a covariate near 1e8 its effect and standard error are 1e-10 of theirs, and were lost in the
  // rounding, F 0.375 for 0.441: 1.52.3, experiments/fuzz-judge-1523/joint-tests-direct.R)
  const F0 = separatedRows(Q, e, g.bhat);
  e = F0.e;
  // (V = S W S with the rows' scales S: F = (S⁻¹e)' W⁻¹ (S⁻¹e) / r)
  const { W, s: sc } = rowsCovariance(g, F0.Q);
  const Vi = symInverse(W);
  if (Vi === undefined) return { df1: r, df2: NaN, F: NaN, p: NaN, note: "" };
  const es = e.map((v, i) => v / sc[i]!);
  let F = 0;
  for (let i = 0; i < r; i++) for (let j = 0; j < r; j++) F += es[i]! * Vi[i]![j]! * es[j]!;
  F /= r;
  let df2: number;
  if (dfFixed !== undefined) df2 = dfFixed;
  else if (g.df !== undefined) df2 = g.df;
  else if (g.rowDf !== undefined) df2 = minOf(Q.map((q) => minOf(q.map((v, j) => (Math.abs(v) > 1e-12 ? g.rowDf![j]! : Infinity)))));
  else {
    // (log 5.5: the smallest df of the orthonormal basis of the rows, in their order)
    const ortho = basis;
    df2 = minOf(g.model.df(ortho, g.lmerDf));
  }
  const p = df2 === Infinity ? pgamma1((r * F) / 2, r / 2, 1, false, false) : pf1(F, r, df2, false, false);
  return { df1: r, df2, F, p, note: `${reduced ? "d" : ""}${someNonEst ? "e" : ""}`, tested: Q };
}

/**
 * The estimable part of the span of some rows of a grid: the combinations c'L of the rows (finite ones) with
 * (c'L / scale) · n = 0 for every vector n of the null basis: the c's the orthonormal basis of the complement of M's
 * columns (M the rows' products with the null vectors) of its Householder QR, applied to the rows
 */
function estimablePart(g: EmmGrid, rowsGiven: readonly number[]): { L: number[][]; off: number[] } {
  const rows = rowsGiven.filter((r) => g.linfct[r]!.every(Number.isFinite));
  // M (rows × null vectors): the non-estimable components of each row; the c's are orthogonal to M's columns
  const M = rows.map((r) => nullComponents(g.nullBasis, g.linfct[r]!));
  // (the c's: the complement of M's columns from its Householder QR, as R: the basis decides the df of a joint test
  // of an lmer fit, R's "(confounded)" df2 6.52 where the projections of the unit vectors gave 6.29; 1.35.0,
  // NEW-emmeans-3, feat135-emmfix log 2.1. The QR's complement is exactly orthogonal to M's columns: no rounding
  // residue of a vector in their span is left to be normalised to a direction, log135 3.4)
  const C = householderComplement(M);
  const p = g.linfct[0]?.length ?? 0;
  const L = C.map((c) => {
    const l = new Array<number>(p).fill(0);
    c.forEach((ci, i) => {
      if (ci !== 0) g.linfct[rows[i]!]!.forEach((v, j) => (l[j]! += ci * v));
    });
    return l;
  });
  const off = C.map((c) => c.reduce((acc, ci, i) => acc + ci * (Number.isNaN(g.offset[rows[i]!]!) ? 0 : g.offset[rows[i]!]!), 0));
  return { L, off };
}

// ---------------------------------------------------------------------------------------------------------------
// joint_tests

/**
 * Options of {@link jointTests}.
 *
 * @category Estimated marginal means
 */
export interface JointTestsOptions extends RefGridOptions {
  /**
   * `by` variables: separate tables for each of their combinations. With nesting, a `by` variable may not be nested
   * or group a nested variable.
   */
  by?: string | readonly string[];
  /**
   * Add the row "(confounded)" where the terms' tests do not account for every estimable contrast of the grid (empty
   * cells): the joint test of the rest (R's `showconf`). Default true.
   */
  showconf?: boolean;
}

/**
 * Joint tests of the terms of a model: for each term, the joint test of its (interaction) contrasts among the
 * estimated marginal means of the reference grid (covariates at their mean ± 1, so that their terms are tested),
 * as R's `joint_tests(fit)`. Every set of the grid's variables within a term is tested (`y ~ A:x` tests A, x and
 * A:x), by the number of variables, then in the grid's order; a nested variable with its grouping factors (x %in% A of
 * `y ~ A + B + A:x`: A, B and A:x). With only factors and equal weights these are type III tests. Equivalent to `emmeans::joint_tests()` in R.
 *
 * @param fit A fitted model from a formula (lm, aov, glm, manova, lmer, glmer, clm, clmm, polr, coxph or coxme),
 *   the result of {@link emmprep}, or a grid.
 * @param options `by` and the options of {@link refGrid}; with a grid only `by` and `showconf`, the others an error.
 * @returns The table: model term, df1, df2, F.ratio (Chisq), p.value.
 *
 * @category Estimated marginal means
 */
export function jointTests(fit: object, options: JointTestsOptions = {}): EmmSummary {
  if (options === null || (typeof options !== "object" && options !== undefined) || arguments[2] instanceof Set) options = notOptions(options, arguments, "jointTests", ["covKeep","by","showconf"]); // generated: option-keys.mjs
  checkOptions(options, JOINT_TESTS_KEYS, "jointTests"); // generated: option-keys.mjs
  checkOptionChoice(options, "covReduce", JOINT_TESTS_COV_REDUCE_VALUES, "jointTests"); // generated: option-keys.mjs
  checkOptionChoice(options, "wtNuis", JOINT_TESTS_WT_NUIS_VALUES, "jointTests"); // generated: option-keys.mjs
  checkOptionChoice(options, "lmerDf", JOINT_TESTS_LMER_DF_VALUES, "jointTests", []); // generated: option-keys.mjs
  checkOptionChoice(options, "type", JOINT_TESTS_TYPE_VALUES, "jointTests", []); // generated: option-keys.mjs
  checkOptionChoice(options, "regrid", JOINT_TESTS_REGRID_VALUES, "jointTests"); // generated: option-keys.mjs
  checkOptionChoice(options, "mode", JOINT_TESTS_MODE_VALUES, "jointTests"); // generated: option-keys.mjs
  options = naOptions(options, ["rescale"]); // generated: na-normalize.mjs
  const fn = "jointTests";
  const by = options.by === undefined ? [] : typeof options.by === "string" ? [options.by] : [...options.by];
  let g: EmmGrid;
  if (isEmmGrid(fit)) {
    if (options.nesting !== undefined) throw new RangeError(`${fn}: 'nesting' is given when the grid is built from the fit (refGrid or emmeans of the fit), not with a grid`);
    // (the other options of the grid would be ignored too, as emmeans' refusal of them)
    const gridKeys = Object.keys(options).filter((k) => !["by", "showconf"].includes(k) && (options as Record<string, unknown>)[k] !== undefined);
    if (gridKeys.length > 0) throw new RangeError(`${fn}: ${gridKeys.map((k) => `'${k}'`).join(", ")} ${gridKeys.length === 1 ? "is an option" : "are options"} of the grid: give ${gridKeys.length === 1 ? "it" : "them"} to refGrid (or to jointTests of the fit), not with a grid`);
    g = fit;
  }
  else {
    const covReduce = options.covReduce ?? ((x: number[]): number[] => {
      const m = x.reduce((a, b) => a + b, 0) / x.length;
      return [m - 1, m + 1];
    });
    g = buildGrid(fn, fit, { ...options, covReduce });
  }
  const multi = g.variables.filter((v) => v.levels.length > 1).map((v) => v.name);
  // (`by` with nesting: only `by` variables outside the nesting (neither nested nor grouping), as x %in% A of
  // y ~ A + B + A:x with by = "B" (1.35.0, R's tests); with a nested or grouping `by` variable R gives only
  // "(confounded)" rows of NA (log124 3.3, its help: "flaky"), rStats.js an error)
  const nest = g.nesting ?? {};
  if (by.some((b) => nest[b] !== undefined || Object.values(nest).some((gs) => gs.includes(b)))) throw new RangeError(`${fn}: 'by' is not supported with nested factors (a 'by' variable is nested or groups a nested one)`);
  const names = g.variables.map((v) => v.name);
  // a term with a nested factor: with its grouping factors (log124 2b.3)
  const closure = (vs: readonly string[]): string[] => {
    const out = new Set(vs);
    for (const v of vs) for (const x of nest[v] ?? []) out.add(x);
    return names.filter((n) => out.has(n));
  };
  // the effects tested: every set of the grid's variables (two values or more, not `by`) within a model term, by their
  // number of variables, then in the grid's order (R's combinations: y ~ A:x tests A, x and A:x, y ~ A:x + B tests A,
  // x, B, A:x; 1.35.0, feat135-emmfix log 1.1 and 2.2. 1.34.1 tested the model's terms only, a factor of a term without
  // its complement as a term by its levels, BUG-emmixed-9). A nested variable is tested with its grouping factors
  // (log124 2b.3): with x %in% A (y ~ A + B + A:x, x at two values) the effect x is A:x
  // (a multivariate response: the terms of (model terms) * M1 * M2 ... for its factors M (one, or those of multLevs):
  // log 6.4, log135 3.5)
  const multNames = (g.multVars ?? []).filter((m) => g.variables.some((v) => v.name === m));
  let terms = g.model.terms;
  for (const m of multNames) terms = [...terms, { label: m, variables: [m] }, ...terms.map((t) => ({ label: `${t.label}:${m}`, variables: [...t.variables, m] }))];
  const testable = names.filter((n) => multi.includes(n) && !by.includes(n));
  const sets = new Map<string, number[]>();
  for (const t of terms) {
    if (t.variables.some((v) => !names.includes(v))) continue;
    const idx = testable.map((n, i) => (t.variables.includes(n) ? i : -1)).filter((i) => i >= 0);
    for (let mask = 1; mask < 1 << idx.length; mask++) {
      const sub = idx.filter((_, j) => (mask >> j) & 1);
      sets.set(sub.join(","), sub);
    }
  }
  const lex = (a: number[], b: number[]): number => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! - b[i]!;
    return 0;
  };
  // (an effect with a nested variable is placed by the number of its variables with their grouping factors, as R:
  // A, B, A:B, A:B:C for C %in% (A*B), log124 2b.3)
  const closed = [...sets.values()].map((sub) => {
    const vars = sub.map((i) => testable[i]!);
    const ordered = vars.some((v) => nest[v] !== undefined) ? closure(vars) : vars;
    return { ordered, idx: ordered.map((v) => names.indexOf(v)) };
  });
  const seen = new Map<string, string[]>();
  for (const { ordered } of closed.sort((a, b) => a.idx.length - b.idx.length || lex(a.idx, b.idx))) {
    const key = [...ordered].sort().join(":");
    if (!seen.has(key)) seen.set(key, ordered);
  }
  const labels: string[] = [];
  const res: { df1: number; df2: number; F: number; p: number; note: string; key: Record<string, GridValue> }[] = [];
  /** The rows tested for each by group (keyed by its levels), for the "(confounded)" row */
  const testedIn = new Map<string, number[][]>();
  const keyOf = (key: Record<string, GridValue>): string => by.map((b) => String(key[b])).join("\u0000");
  const addTested = (key: Record<string, GridValue>, rows: number[][] | undefined): void => {
    const k = keyOf(key);
    testedIn.set(k, [...(testedIn.get(k) ?? []), ...(rows ?? [])]);
  };
  for (const vars of seen.values()) {
    if (vars.some((v) => nest[v] !== undefined)) {
      for (const { key, test: t } of nestedTermTest(g, vars, nest, by)) {
        if (t.df1 === 0) continue;
        labels.push(vars.join(":"));
        res.push({ ...t, key });
        addTested(key, t.tested);
      }
      continue;
    }
    const emm = emmeans(g, vars, { by });
    const con = vars.length === 1 ? contrast(emm, "consec", { by }) : contrast(emm, "eff", { by, interaction: vars.map((): ContrastMethod => "consec") });
    for (const grp of byGroups(con, by)) {
      const t = jointTestOf(con, grp.rows, undefined, g.df, true);
      if (t.df1 === 0) continue;
      labels.push(vars.join(":"));
      res.push({ ...t, key: grp.key });
      addTested(grp.key, t.tested);
    }
  }
  // "(confounded)" (log135 3.4, R's vignette xplanations): per by group, with F_all the joint test of all the estimable
  // contrasts of the grid and F_terms that of the rows the terms tested together, the remaining r_all − r_terms > 0
  // df have F = (r_all F_all − r_terms F_terms) / (r_all − r_terms). R computes it from its rounded F values (3
  // decimals), rStats.js from the unrounded ones (Choice 8)
  let confoundedSkipped = 0;
  if (options.showconf ?? true) {
    // (a covariate only in offset() moves no coefficient: it is averaged over, or its two values would be a contrast
    // of offsets alone, which is no test: 1.49.2. Only such a one: no two rows of the grid differ in g alone where each
    // level of h is one of g, and both factors were left out, with the row: 1.52.3, joint-aliased-covariate.R)
    const inTerms = new Set(terms.flatMap((t) => t.variables));
    const others = g.variables.map((v) => v.name).filter((n) => !by.includes(n) && ((inTerms.has(n) && g.predicted?.includes(n) !== true) || movesLinfct(g, n)));
    if (others.length > 0) {
      // (the consecutive differences of the means built row by row, as contrast "consec" computes them, without its
      // cells × cells coefficient matrix: experiments/debug144-log.md E9)
      const emmAll = emmeans(g, others, { by });
      const pAll = emmAll.linfct[0]?.length ?? 0;
      for (const grp of byGroups(emmAll, by)) {
        const rr = grp.rows;
        const lin = rr.slice(1).map((r, i) => {
          const a = emmAll.linfct[rr[i]!]!;
          const b = emmAll.linfct[r]!;
          const l = new Array<number>(pAll).fill(0);
          for (let j = 0; j < pAll; j++) {
            l[j]! += -1 * a[j]!;
            l[j]! += 1 * b[j]!;
          }
          return l;
        });
        const off = rr.slice(1).map((r, i) => {
          const a = emmAll.offset[rr[i]!]!, b = emmAll.offset[r]!;
          return contrastOffset(0 + -1 * a + 1 * b, Math.abs(a) + Math.abs(b));
        });
        // (with non-estimable means, the estimable part of the span of n contrasts costs n² p: beyond CONFOUNDED_MAX
        // means the row is left out with a note, experiments/debug144-log.md E9)
        if (lin.length >= CONFOUNDED_MAX && lin.some((l) => notEstimable(emmAll.nullBasis, l))) {
          confoundedSkipped = lin.length + 1;
          continue;
        }
        const conAll = { ...emmAll, linfct: lin, offset: off, weights: lin.map(() => NaN) } as EmmGrid;
        const all = jointTestOf(conAll, lin.map((_, i) => i), undefined, g.df, true);
        if (!(all.df1 > 0) || Number.isNaN(all.F)) continue;
        const rows = testedIn.get(keyOf(grp.key)) ?? [];
        let rTop = 0;
        let FTop = 0;
        if (rows.length > 0) {
          const tg = { ...conAll, linfct: rows, offset: rows.map(() => 0), weights: rows.map(() => NaN), grid: {}, variables: [] } as EmmGrid;
          const top = jointTestOf(tg, rows.map((_, i) => i), undefined, g.df, true);
          rTop = top.df1;
          FTop = top.F;
        }
        const r = all.df1 - rTop;
        if (r < 1) continue;
        const F = (all.df1 * all.F - rTop * FTop) / r;
        // (df2: that of the joint test of all the contrasts; for lmer fits R's differs, not explained by three
        // candidates: D1047, log135 4.6)
        const df2 = all.df2;
        const p = df2 === Infinity ? pgamma1((r * F) / 2, r / 2, 1, false, false) : pf1(F, r, df2, false, false);
        labels.push("(confounded)");
        res.push({ df1: r, df2, F, p, note: "", key: grp.key });
      }
    }
  }
  // (an empty table has the column Chisq, as R's: 1.35.1, fuzz1351-emmeans-new)
  const anyChisq = res.length === 0 || res.some((r) => r.df2 === Infinity);
  const anyE = res.some((r) => r.note.includes("e"));
  const columns = ["model term", ...by, "df1", "df2", "F.ratio", ...(anyChisq ? ["Chisq"] : []), "p.value", ...(anyE ? ["note"] : [])];
  const data: Record<string, (number | string)[]> = { "model term": labels };
  for (const b of by) data[b] = res.map((r) => r.key[b]! as number | string);
  data.df1 = res.map((r) => r.df1);
  data.df2 = res.map((r) => r.df2);
  data["F.ratio"] = res.map((r) => r.F);
  if (anyChisq) data.Chisq = res.map((r) => r.df1 * r.F);
  data["p.value"] = res.map((r) => r.p);
  if (anyE) data.note = res.map((r) => (r.note.includes("e") ? "e" : ""));
  // (rows ordered by the terms, then the by groups, as R: log 6.2)
  const jtMessages = anyE ? ["e: df1 reduced due to non-estimability"] : [];
  if (confoundedSkipped > 0) jtMessages.push(`The "(confounded)" row is not computed: ${confoundedSkipped} means, some not estimable (at most ${CONFOUNDED_MAX}); use showconf: false`);
  return inheritUsage({ columns, data, messages: jtMessages, warnings: g.warnings.slice() }, [fit]);
}

/** The most means of a by group for the "(confounded)" row when some are not estimable (experiments/debug144-log.md E9) */
const CONFOUNDED_MAX = 2000;

/**
 * The joint test of a term with nested factors N (grouping factors G, other factors X): within each combination of
 * G, the consecutive contrasts of the combinations of N that occur, times the consecutive interaction contrasts of X
 */
function nestedTermTest(g: EmmGrid, vars: readonly string[], nest: Record<string, string[]>, by: readonly string[]): { key: Record<string, GridValue>; test: ReturnType<typeof jointTestOf> }[] {
  const emm = emmeans(g, vars, { by });
  return byGroups(emm, by).map((bg) => ({ key: bg.key, test: nestedTermTestIn(g, emm, new Set(bg.rows), vars, nest) }));
}

/** nestedTermTest within the rows of one `by` group of the means */
function nestedTermTestIn(g: EmmGrid, emm: EmmGrid, inGroup: ReadonlySet<number>, vars: readonly string[], nest: Record<string, string[]>): ReturnType<typeof jointTestOf> {
  // N: the nested factors of the term that group no other of them (city, not state, in a hierarchy)
  const nestedVars = vars.filter((v) => nest[v] !== undefined);
  const Nset = nestedVars.filter((v) => !nestedVars.some((w) => w !== v && nest[w]!.includes(v)));
  const G = vars.filter((v) => Nset.some((n) => nest[n]!.includes(v)));
  const X = vars.filter((v) => !Nset.includes(v) && !G.includes(v));
  const p = emm.linfct[0]?.length ?? 0;
  const L: number[][] = [];
  const off: number[] = [];
  const consec = (k: number): number[][] => Array.from({ length: k - 1 }, (_, i) => Array.from({ length: k }, (_, j) => (j === i + 1 ? 1 : j === i ? -1 : 0)));
  for (const grp0 of byGroups(emm, G)) {
    const grp = { ...grp0, rows: grp0.rows.filter((r) => inGroup.has(r)) };
    const nKey = (r: number): string => Nset.map((v) => String(emm.grid[v]![r])).join("\u0000");
    const nCombos = [...new Set(grp.rows.map(nKey))];
    if (nCombos.length < 2) continue;
    const cN = consec(nCombos.length);
    const xVars = X.map((x) => emm.variables.find((v) => v.name === x)!);
    const cX = xVars.map((v) => consec(v.levels.length));
    const xCounts = cX.map((c) => c.length);
    const nx = xCounts.reduce((a, b) => a * b, 1);
    for (const kn of cN) {
      for (let c = 0; c < nx; c++) {
        let kk = c;
        const idx = xCounts.map((n) => {
          const i = kk % n;
          kk = Math.floor(kk / n);
          return i;
        });
        const lin = new Array<number>(p).fill(0);
        let o = 0;
        for (const r of grp.rows) {
          let coef = kn[nCombos.indexOf(nKey(r))]!;
          xVars.forEach((v, j) => {
            coef *= cX[j]![idx[j]!]![v.levels.indexOf(emm.grid[v.name]![r]!)]!;
          });
          if (coef === 0) continue;
          const lr = emm.linfct[r]!;
          for (let j = 0; j < p; j++) lin[j]! += coef * lr[j]!;
          o += coef * emm.offset[r]!;
        }
        L.push(lin);
        off.push(o);
      }
    }
  }
  if (L.length === 0) return { df1: 0, df2: NaN, F: NaN, p: NaN, note: "" };
  const tg = { ...emm, linfct: L, offset: off, weights: L.map(() => NaN), grid: {}, variables: [] } as EmmGrid;
  return jointTestOf(tg, L.map((_, i) => i), undefined, g.df, true);
}

// ---------------------------------------------------------------------------------------------------------------
// regrid

/**
 * Options of {@link regrid}.
 *
 * @category Estimated marginal means
 */
export interface RegridOptions {
  /** The new scale: "response" (default), "log", "logit", "probit", "cloglog", "sqrt" or "identity". */
  transform?: RegridTransform;
  /**
   * Bias-adjust the back-transformed estimates (R's `bias.adjust`): h(η) + h''(η) σ²/2 and its derivative, before any
   * new scale. Default false.
   */
  biasAdjust?: boolean;
  /** The error SD σ of the bias adjustment (default the grid's), one value or one per row. */
  sigma?: number | readonly number[];
}

const NEW_SCALES: Record<Exclude<RegridTransform, "response" | "identity">, EmmTransform & { link: (mu: number) => number; dlink: (mu: number) => number }> = {
  log: { name: "log", link: Math.log, dlink: (m) => 1 / m, linkinv: Math.exp, muEta: Math.exp, d2: Math.exp, d3: Math.exp, ratio: "ratio" },
  logit: { name: "logit", link: (m) => Math.log(m / (1 - m)), dlink: (m) => 1 / (m * (1 - m)), linkinv: (e) => 1 / (1 + Math.exp(-e)), muEta: (e) => Math.exp(-Math.abs(e)) / (1 + Math.exp(-Math.abs(e))) ** 2, ...linkDerivatives("logit"), ratio: "odds.ratio" },
  probit: { name: "probit", link: (m) => qnormStd(m), dlink: (m) => 1 / dnormStd(qnormStd(m)), linkinv: (e) => pnormStd(e), muEta: (e) => dnormStd(e), ...linkDerivatives("probit") },
  cloglog: { name: "cloglog", link: (m) => Math.log(-Math.log1p(-m)), dlink: (m) => -1 / ((1 - m) * Math.log1p(-m)), linkinv: (e) => -Math.expm1(-Math.exp(e)), muEta: (e) => Math.exp(e - Math.exp(e)), ...linkDerivatives("cloglog") },
  sqrt: { name: "sqrt", link: Math.sqrt, dlink: (m) => 0.5 / Math.sqrt(m), linkinv: (e) => e * e, muEta: (e) => 2 * e, d2: () => 2, d3: () => 0 },
};

import { pnorm1, qnorm1 } from "../distributions/normal.js";

const pnormStd = (x: number): number => pnorm1(x, 0, 1, true, false);
const qnormStd = (p: number): number => qnorm1(p, 0, 1, true, false);
const dnormStd = (x: number): number => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);

/**
 * A grid re-expressed on a new scale, as R's `regrid(emm, transform)`: the estimates are back-transformed (the link
 * and the response transformation) and become the new linear scale, their covariance by the delta method, so that
 * later means and contrasts are of the back-transformed values (differences of probabilities, for instance).
 * `transform: "log"` puts them on the log scale (then ratios with `type: "response"`), "logit" on the logit scale. Equivalent to `emmeans::regrid()` in R.
 *
 * @category Estimated marginal means
 * @param grid An estimated-marginal-means grid to re-express on another scale.
 * @param options See {@link RegridOptions}.
 */
export function regrid(grid: EmmGrid, options: RegridOptions = {}): EmmGrid {
  if (options === null || (typeof options !== "object" && options !== undefined) || arguments[2] instanceof Set) options = notOptions(options, arguments, "regrid", ["sigma","transform","biasAdjust"]); // generated: option-keys.mjs
  checkOptions(options, REGRID_KEYS, "regrid"); // generated: option-keys.mjs
  options = naOptions(options, ["sigma"]); // generated: na-normalize.mjs
  if (!isEmmGrid(grid)) throw new TypeError("regrid: the first argument must be a grid");
  const transform = options.transform ?? "response";
  const { est, df, nonEst: nonEst0 } = rowInference(grid);
  const n = est.length;
  const t = grid.tran;
  let nonEst = nonEst0;
  // (bias-adjusted with biasAdjust: log135 1.4; without a valid sigma R's warning and no adjustment)
  const warnings = grid.warnings.slice();
  const bias = t === undefined ? undefined : biasOf(t, options.biasAdjust ?? false, options.sigma ?? grid.sigma, n, warnings);
  const mu = est.map((e, i) => (t === undefined ? e : bias === undefined ? t.linkinv(e) : bias.value(e, i)));
  let D = est.map((e, i) => (t === undefined ? 1 : bias === undefined ? t.muEta(e) : bias.slope(e, i)));
  let bhat = mu;
  let tran: EmmTransform | undefined;
  if (transform !== "response" && transform !== "identity") {
    const s = NEW_SCALES[transform];
    if (s === undefined) throw new RangeError(`regrid: unknown transform '${String(transform)}'`);
    // (the stable forms of the grid's link where it has them: log of a probability of 1e−348, log 1 − 4e−18)
    const direct = bias !== undefined ? undefined : transform === "log" && t?.logInv !== undefined ? [t.logInv, t.dLogInv!] : transform === "logit" && t?.logitInv !== undefined ? [t.logitInv, t.dLogitInv!] : undefined;
    if (direct !== undefined) {
      bhat = est.map((e) => direct[0]!(e));
      D = est.map((e) => direct[1]!(e));
    } else {
      bhat = mu.map((m) => s.link(m));
      D = D.map((d, i) => d * s.dlink(mu[i]!));
    }
    tran = { name: s.name, linkinv: s.linkinv, muEta: s.muEta, d2: s.d2!, d3: s.d3!, ...(s.ratio === undefined ? {} : { ratio: s.ratio }) };
    // (a value outside the new scale's domain, the log of a negative mean of an inverse link: the row is NA, its
    // standard error and df too, as R)
    nonEst = nonEst.map((ne, i) => ne || !Number.isFinite(bhat[i]!) || !Number.isFinite(D[i]!));
  }
  // (a non-estimable row: D 0, not muEta(NaN), whose NaN reached every row's covariance through the products; 1.34.1,
  // BUG-emmixed-8)
  const { cov, covExp } = scaledCovariance(grid, grid.linfct.map((l, i) => (nonEst[i] ? l.map(() => 0) : l)), D.map((v, i) => (nonEst[i] ? 0 : v)));
  const out: EmmGrid = {
    ...grid,
    linfct: Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? (nonEst[i] ? NaN : 1) : 0))),
    offset: new Array<number>(n).fill(0),
    bhat: bhat.map((b, i) => (nonEst[i] ? 0 : b)),
    cov,
    covExp,
    sd: 1,
    nullBasis: NO_NULL,
    regridded: true,
    rowDf: df,
    // (the back-transformed label where there was a transformation: prob; else the name stays, log 7.10)
    estName: grid.estType === "prediction" && t !== undefined ? grid.invLabel : grid.estName,
    // (a regridded grid has no sigma, as R: log135 2.6)
    sigma: NaN,
    warnings,
  };
  delete (out as Partial<EmmGrid>).tran;
  delete (out as Partial<EmmGrid>).stillOn;
  // (for emtrends with regrid: the new values' Jacobian in the model's coefficients, D times the rows, through the
  // grid's own Jacobian when its estimates are values already; none for another regridded grid; 1.47.0 W4)
  const vb = grid.valueBase;
  if (!grid.regridded || vb !== undefined) {
    const p = (vb?.bhat ?? grid.bhat).length;
    const jac = grid.linfct.map((l, i) => {
      if (nonEst[i]) return new Array<number>(p).fill(NaN);
      const row = vb === undefined ? l.slice() : timesJacobian(l, vb.jac, p);
      return row.map((v) => v * D[i]!);
    });
    out.valueBase = vb === undefined ? { bhat: grid.bhat, jac, cov: grid.cov, covExp: grid.covExp, sd: grid.sd, nullBasis: grid.nullBasis } : { ...vb, jac };
  } else delete out.valueBase;
  // (the back-transformed estimates of a new scale are named "response", as R; 1.34.1, BUG-emmixed-11: prob, rate)
  if (tran !== undefined) {
    out.tran = tran;
    out.invLabel = "response";
  }
  if (REFERENCE_GRIDS.has(grid)) REFERENCE_GRIDS.add(out);
  return inheritUsage(out, [grid]);
}

/**
 * The counterfactual grid of refGrid's `counterfactuals` (G-computation; R's documentation of ref_grid and emmeans,
 * vignette messy-data; log135 3): for each combination c of the counterfactual variables' levels and each combination
 * a of the actual levels of those that are factors ("actual_A", first in the grid), the mean over the observations
 * with actual levels a of h(x_i(c) β), x_i(c) observation i's model-matrix row with the counterfactual variables set
 * to c and h the inverse of the link and the response transformation; its gradient J the mean of h'(η) x_i(c), the
 * covariance J V J' (the grid is regridded: the response scale, no transformation left). The weights (`.wgt.`) are
 * the observations' summed prior weights (lm's and glm's `weights`; their numbers without), each observation counted
 * once in its group's mean, as R's estimates (log135 3.6; R's SEs with prior weights are not those of its estimates,
 * D1046).
 */
function counterfactualGrid(fn: string, model: EmmModel, vars: CounterfactualVar[], gridNames: readonly string[], options: RefGridOptions, warnings: string[]): EmmGrid {
  const data = model.data;
  const n = Object.values(data)[0]?.length ?? 0;
  const tran = combinedTransform(model);
  const cfCombos = vars.reduce((k, v) => k * v.levels.length, 1);
  const actualVars = vars.filter((v) => v.actual !== undefined);
  const nA = actualVars.reduce((k, v) => k * v.actual!.length, 1);
  // each observation's actual combination (first fastest)
  const actualOf = Array.from({ length: n }, (_, i) => {
    let a = 0;
    let mult = 1;
    for (const v of actualVars) {
      const k = v.actual!.findIndex((l) => String(l) === keyText(data[v.name]![i]));
      if (k < 0) return -1;
      a += k * mult;
      mult *= v.actual!.length;
    }
    return a;
  });
  // the data repeated for every combination c, the counterfactual columns set to c
  const cfValue = (v: CounterfactualVar, c: number): unknown => {
    let k = c;
    for (const u of vars) {
      const j = k % u.levels.length;
      if (u === v) {
        const lv = u.levels[j]!;
        const orig = data[u.name]!;
        const isBool = !(orig instanceof Float64Array) && Array.from(orig as ArrayLike<unknown>).some((x) => typeof x === "boolean");
        return u.numeric ? Number(lv) : isBool ? lv === "TRUE" : String(lv);
      }
      k = Math.floor(k / u.levels.length);
    }
    return undefined;
  };
  const newdata: DataFrame = Object.fromEntries(Object.entries(data).map(([name, col]) => {
    const v = vars.find((u) => u.name === name);
    const out: unknown[] = new Array(n * cfCombos);
    for (let c = 0; c < cfCombos; c++) {
      const val = v === undefined ? undefined : cfValue(v, c);
      for (let i = 0; i < n; i++) out[c * n + i] = v === undefined ? (col as ArrayLike<unknown>)[i] : val;
    }
    return [name, out];
  })) as DataFrame;
  const { x, offset } = model.rowsOf(newdata);
  const p = model.bhat.length;
  const nRows = nA * cfCombos;
  const values = new Array<number>(nRows).fill(NaN);
  const J: number[][] = Array.from({ length: nRows }, () => new Array<number>(p).fill(0));
  const nonEst = new Array<boolean>(nRows).fill(false);
  const counts = new Array<number>(nA).fill(0);
  const wsum = new Array<number>(nA).fill(0);
  const wt = (i: number): number => model.rowWeights?.[i] ?? 1;
  for (let i = 0; i < n; i++) {
    // (a row of weight 0 is not in the fit: 1.49.2)
    if (wt(i) === 0) actualOf[i] = -1;
    if (actualOf[i]! < 0) continue;
    counts[actualOf[i]!]! += 1;
    wsum[actualOf[i]!]! += wt(i);
  }
  for (let c = 0; c < cfCombos; c++) {
    const sum = new Array<number>(nA).fill(0);
    for (let i = 0; i < n; i++) {
      const a = actualOf[i]!;
      if (a < 0) continue;
      const r = a + nA * c;
      const xi = x[c * n + i]!;
      if (notEstimable(model.nullBasis, xi)) {
        nonEst[r] = true;
        continue;
      }
      // each observation's own offset (the mean of the offset argument only where the rows' values are not kept)
      const eta = dot(xi, model.bhat) + (options.offset ?? offset[c * n + i]! + (model.rowOffsets?.[i] ?? model.staticOffset));
      const mu = tran === undefined ? eta : tran.linkinv(eta);
      const dmu = tran === undefined ? 1 : tran.muEta(eta);
      sum[a]! += mu;
      const Jr = J[r]!;
      for (let j = 0; j < p; j++) Jr[j]! += dmu * xi[j]!;
    }
    for (let a = 0; a < nA; a++) {
      const r = a + nA * c;
      if (counts[a] === 0) nonEst[r] = true;
      if (nonEst[r]) {
        J[r]!.fill(0);
        continue;
      }
      values[r] = sum[a]! / counts[a]!;
      for (let j = 0; j < p; j++) J[r]![j]! /= counts[a]!;
    }
  }
  const lmerDf = options.lmerDf ?? "kenward-roger";
  const base = model.covFor(lmerDf);
  const { cov, covExp } = scaledCovariance(base, J, J.map(() => 1));
  const rowDf = model.df(J, lmerDf).map((d, r) => (nonEst[r] ? NaN : d));
  // the grid's variables: the actual factors, then the counterfactual variables (log135 3.1)
  const actualName = (v: CounterfactualVar): string => `actual_${v.name}`;
  const gvars: { name: string; levels: GridValue[] }[] = [...actualVars.map((v) => ({ name: actualName(v), levels: v.actual! })), ...vars.map((v) => ({ name: v.name, levels: v.levels }))];
  const grid: Record<string, GridValue[]> = Object.fromEntries(gvars.map((v) => [v.name, new Array<GridValue>(nRows)]));
  for (let r = 0; r < nRows; r++) {
    let k = r;
    for (const v of gvars) {
      grid[v.name]![r] = v.levels[k % v.levels.length]!;
      k = Math.floor(k / v.levels.length);
    }
  }
  return {
    emmGrid: true,
    variables: gvars,
    grid,
    weights: Array.from({ length: nRows }, (_, r) => wsum[r % nA]!),
    offset: new Array<number>(nRows).fill(0),
    linfct: Array.from({ length: nRows }, (_, i) => Array.from({ length: nRows }, (__, j) => (i === j ? (nonEst[i] ? NaN : 1) : 0))),
    by: [],
    estName: tran === undefined ? "prediction" : model.invLabel,
    estType: "prediction",
    adjust: "none",
    famSize: nRows,
    invLabel: model.invLabel,
    avgdOver: [],
    lmerDf,
    level: 0.95,
    notes: [],
    warnings,
    model,
    bhat: values.map((v, r) => (nonEst[r] ? 0 : v)),
    cov,
    covExp,
    sd: 1,
    nullBasis: NO_NULL,
    regridded: true,
    rowDf,
    sigma: NaN,
    factorVars: [...actualVars.map(actualName), ...vars.filter((v) => v.actual !== undefined).map((v) => v.name)],
    counterfactuals: {
      vars: vars.map((v) => v.name),
      actual: Object.fromEntries(actualVars.map((v) => [v.name, actualName(v)])),
      averaged: gridNames.filter((nm) => !vars.some((v) => v.name === nm)),
    },
  };
}

gridHooks.counterfactuals = counterfactualGrid;

// (buildGrid's `regrid` option: src/models/emmGrid.ts)
gridHooks.regrid = (g, transform, biasAdjust) => regrid(g, { transform, ...(biasAdjust === undefined ? {} : { biasAdjust }) });

export type { EmmGrid, LmerDfMethod };

// ---------------------------------------------------------------------------------------------------------------
// emtrends

/**
 * Options of {@link emtrends}.
 *
 * @category Estimated marginal means
 */
export interface EmtrendsOptions extends EmmeansOptions {
  /** The numeric variable of the trends, or a monotone function of one such as "log(x)" (the chain rule). */
  var: string;
  /** The step h of the difference quotient (f(x + h) − f(x)) / h. Default 0.001 × the range of the variable. */
  deltaVar?: number;
  /** The highest degree of the trends (1 to 5): more than 1 adds the factor "degree" (Newton divided differences). */
  maxDegree?: number;
}

import { buildGrid as gridOf } from "./emmGrid.js";
import { evalExpr, parseExpr, exprVariables, type Expr } from "./formulaExpr.js";
import { maxOf, minOf, pushAll } from "../internal/extremes.js";
import { inheritUsage } from "../internal/dataUsage.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
// Generated by `node scripts/option-keys.mjs --write` from the option types; do not edit (begin)
import { checkOptions, notOptions, checkOptionChoice } from "../internal/checkOptions.js";
const EMMEANS_KEYS = /* @__PURE__ */ new Set([
  "by", "weights", "adjust", "at", "covReduce", "covKeep", "nuisance", "wtNuis", "offset", "lmerDf", "df", "type",
  "regrid", "multName", "mode", "rescale", "nesting", "sigma", "biasAdjust", "multLevs", "counterfactuals",
]);
const EMMEANS_COV_REDUCE_VALUES = ["mean", "median", "range"] as const;
const EMMEANS_WT_NUIS_VALUES = ["equal", "proportional"] as const;
const EMMEANS_LMER_DF_VALUES = ["asymptotic", "kenward-roger", "satterthwaite"] as const;
const EMMEANS_TYPE_VALUES = ["link", "response"] as const;
const CONTRAST_KEYS = /* @__PURE__ */ new Set([
  "by", "adjust", "ref", "reverse", "interaction", "simple", "combine", "exclude", "include",
]);
const PAIRS_KEYS = ["by", "adjust", "ref", "reverse", "simple", "combine", "exclude", "include"] as const;
const EMTRENDS_KEYS = /* @__PURE__ */ new Set([
  "var", "deltaVar", "maxDegree", "at", "covReduce", "covKeep", "nuisance", "wtNuis", "offset", "lmerDf", "df", "type",
  "regrid", "multName", "mode", "rescale", "nesting", "sigma", "biasAdjust", "multLevs", "counterfactuals", "by",
  "weights", "adjust",
]);
const EMTRENDS_WT_NUIS_VALUES = ["equal", "proportional"] as const;
const EMTRENDS_LMER_DF_VALUES = ["asymptotic", "kenward-roger", "satterthwaite"] as const;
const EMTRENDS_TYPE_VALUES = ["link", "response"] as const;
const JOINT_TESTS_KEYS = /* @__PURE__ */ new Set([
  "by", "showconf", "at", "covReduce", "covKeep", "nuisance", "wtNuis", "offset", "lmerDf", "df", "type", "regrid",
  "multName", "mode", "rescale", "nesting", "sigma", "biasAdjust", "multLevs", "counterfactuals",
]);
const JOINT_TESTS_COV_REDUCE_VALUES = ["mean", "median", "range"] as const;
const JOINT_TESTS_WT_NUIS_VALUES = ["equal", "proportional"] as const;
const JOINT_TESTS_LMER_DF_VALUES = ["asymptotic", "kenward-roger", "satterthwaite"] as const;
const JOINT_TESTS_TYPE_VALUES = ["link", "response"] as const;
const JOINT_TESTS_REGRID_VALUES = ["cloglog", "identity", "log", "logit", "probit", "response", "sqrt"] as const;
const JOINT_TESTS_MODE_VALUES = [
  "cum.prob", "exc.prob", "latent", "linear.predictor", "mean.class", "prob", "scale",
] as const;
const REGRID_KEYS = ["transform", "biasAdjust", "sigma"] as const;
const EMM_SUMMARY_KEYS = /* @__PURE__ */ new Set([
  "infer", "level", "adjust", "by", "type", "null", "side", "delta", "df", "crossAdjust", "biasAdjust", "sigma",
]);
const EMM_SUMMARY_TYPE_VALUES = ["link", "response"] as const;
const EMM_CONFINT_KEYS = /* @__PURE__ */ new Set([
  "level", "adjust", "by", "type", "null", "side", "delta", "df", "crossAdjust", "biasAdjust", "sigma",
]);
const EMM_CONFINT_TYPE_VALUES = ["link", "response"] as const;
const EMM_TEST_KEYS = /* @__PURE__ */ new Set([
  "joint", "level", "adjust", "by", "type", "null", "side", "delta", "df", "crossAdjust", "biasAdjust", "sigma",
]);
const EMM_TEST_TYPE_VALUES = ["link", "response"] as const;
// Generated by `node scripts/option-keys.mjs --write` (end)

/** g'(x) of a function of one variable by the same difference quotient */
function exprSlope(e: Expr, name: string, x: number, h: number): number {
  return (exprValue(e, name, x + h) - exprValue(e, name, x)) / h;
}

/** The value of `var` (an expression in the variable `name`) at x */
function exprValue(e: Expr, name: string, x: number): number {
  const val = evalExpr(e, { data: { [name]: [x] }, n: 1, state: {}, predicting: false, warnings: [] });
  if (val.k !== "num") throw new RangeError("emtrends: 'var' must be a numeric function of its variable");
  return val.v[0]!;
}

/**
 * Estimated marginal means of linear trends: the slopes of the linear predictor with respect to a numeric variable
 * (of the values on the scale of `regrid`, and of an ordinal fit's values in its `mode`, with their delta-method
 * standard errors), by difference quotients of the reference-grid predictions, averaged as {@link emmeans}, as R's
 * `emtrends(fit, specs, var)`. Use {@link pairs} or {@link contrast} to compare the slopes, or a two-sided formula
 * `"pairwise ~ A"` for the trends and their contrasts together ({@link EmtrendsList}). Equivalent to `emmeans::emtrends()` in R.
 *
 * @param fit A fitted model from a formula (lm, aov, glm, manova, lmer, glmer, clm, clmm, polr, coxph or coxme) or
 *   the result of {@link emmprep}.
 * @param specs The variables over which the trends are given (as in {@link emmeans}).
 * @param options `var` (required), `deltaVar`, `maxDegree` and the options of {@link emmeans}.
 * @returns The grid of the trends (estimate name `<var>.trend`).
 *
 * @example
 * ```ts
 * const d = { y: [1, 2, 3, 2, 5, 8], g: ["a", "a", "a", "b", "b", "b"], x: [1, 2, 3, 1, 2, 3] };
 * emmSummary(emtrends(lm("y ~ g * x", d), "g", { var: "x" })).data["x.trend"]; // [1, 3]
 * ```
 *
 * @category Estimated marginal means
 */
export function emtrends(fit: object, specs: `~${string}` | readonly string[], options: EmtrendsOptions): EmmGrid;
/**
 * Trends and their contrasts, with a two-sided formula `"method ~ specs"` (R's `emtrends(fit, pairwise ~ A, var)`):
 * {@link emtrends} of the right-hand side and {@link contrast} of the trends by the method on the left; `adjust` is
 * the contrasts' default adjustment.
 *
 * @param fit Supported fitted-model result used to estimate the marginal trends.
 * @param specs Variables defining the groups over which trends are estimated; a two-sided formula also requests contrasts.
 * @param options Required trend variable (`var`), finite-difference settings, and reference-grid options.
 *
 * @example
 * ```ts
 * const d = { y: [1, 2, 3, 2, 5, 8], g: ["a", "a", "a", "b", "b", "b"], x: [1, 2, 3, 1, 2, 3] };
 * emmSummary(emtrends(lm("y ~ g * x", d), "pairwise ~ g", { var: "x" }).contrasts).data.estimate; // [-2]
 * ```
 */
export function emtrends(fit: object, specs: `${string}~${string}`, options: EmtrendsOptions): EmtrendsList;
/**
 * Trends over the variables named in `specs` (see the first form).
 *
 * @param fit Supported fitted-model result used to estimate the marginal trends.
 * @param specs Variables defining the groups over which trends are estimated; a two-sided formula also requests contrasts.
 * @param options Required trend variable (`var`), finite-difference settings, and reference-grid options.
 *
 * @example
 * ```ts
 * const d = { y: [1, 2, 3, 2, 5, 8], g: ["a", "a", "a", "b", "b", "b"], x: [1, 2, 3, 1, 2, 3] };
 * emmSummary(emtrends(lm("y ~ g * x", d), "g", { var: "x" })).data["x.trend"]; // [1, 3]
 * ```
 */
export function emtrends(fit: object, specs: string | readonly string[], options: EmtrendsOptions): EmmGrid;
export function emtrends(fit: object, specs: string | readonly string[], options: EmtrendsOptions): EmmGrid | EmtrendsList {
  if (options === null || (typeof options !== "object" && options !== undefined)) options = notOptions(options, arguments[3], "emtrends", ["deltaVar","var","biasAdjust"]); // generated: option-keys.mjs
  checkOptions(options, EMTRENDS_KEYS, "emtrends"); // generated: option-keys.mjs
  checkOptionChoice(options, "wtNuis", EMTRENDS_WT_NUIS_VALUES, "emtrends"); // generated: option-keys.mjs
  checkOptionChoice(options, "lmerDf", EMTRENDS_LMER_DF_VALUES, "emtrends", []); // generated: option-keys.mjs
  checkOptionChoice(options, "type", EMTRENDS_TYPE_VALUES, "emtrends", []); // generated: option-keys.mjs
  options = naOptions(options, ["rescale", "weights"]); // generated: na-normalize.mjs
  const fn = "emtrends";
  const two = twoSidedSpecs(fn, specs);
  if (two !== undefined) {
    const { adjust, ...rest } = options;
    // (a list of grids has no counts of its own: each grid has them, the trends' from the fit and the contrasts' from
    // the trends, dataUsage 1.46.0)
    const trends = inheritUsage(emtrendsOf(fn, fit, two.rhs, rest), [fit]);
    return { emtrends: trends, contrasts: contrast(trends, two.method, adjust === undefined ? {} : { adjust }) };
  }
  const out = emtrendsOf(fn, fit, specs, options);
  return inheritUsage(options.adjust === undefined ? out : { ...out, adjust: options.adjust }, [fit]);
}

/** emtrends with one-sided specs */
function emtrendsOf(fn: string, fit: object, specs: string | readonly string[], options: EmtrendsOptions): EmmGrid {
  if (isEmmGrid(fit)) throw new TypeError(`${fn}: the first argument must be a fitted model (not a grid)`);
  if (typeof options?.var !== "string") throw new TypeError(`${fn}: 'var' (the variable of the trends) is required`);
  const varExpr = parseExpr(options.var);
  const vars = exprVariables(varExpr);
  if (vars.length !== 1) throw new RangeError(`${fn}: 'var' must involve exactly one variable`);
  const name = vars[0]!;
  const isPlain = varExpr.t === "name";
  const { regrid: rgGiven, adjust: _adjust, ...restGiven } = options;
  // ("identity" is "response", as regrid's)
  const rg = rgGiven === "identity" ? "response" : rgGiven;
  // (their degree ≥ 2 on the response scale divided by a zero step: experiments/debug144-log.md E5; another scale's
  // likewise not)
  if (rg !== undefined && (options.maxDegree ?? 1) > 1) throw new RangeError(`${fn}: 'regrid' is not supported with 'maxDegree' above 1`);
  // (the counterfactual grid has no covariate values to shift: experiments/debug144-log.md E12)
  if (options.counterfactuals !== undefined) throw new RangeError(`${fn}: 'counterfactuals' is not supported for trends`);
  // (a scale other than the response's: the trends of the regridded values, as emmeans; it was an error, and ignored
  // before that: experiments/debug144-log.md E4; 1.47.0 W4, fuzz1351-gaps-emm)
  const rest = rg === undefined || rg === "response" ? restGiven : { ...restGiven, regrid: rg };
  // (a variable kept as a factor stays one: the trend at each of its values, averaged; log 7.12)
  const g0 = gridOf(fn, fit, rest);
  const v0 = g0.variables.find((v) => v.name === name);
  if (v0 === undefined && (options.nuisance?.length ?? 0) > 0 && Object.hasOwn(g0.model.data, name)) throw new RangeError(`${fn}: 'nuisance' is not supported with a formula of 'covReduce' for '${name}'`);
  if (v0 === undefined) throw new RangeError(`${fn}: '${name}' is not a variable of the model`);
  if (typeof v0.levels[0] !== "number") throw new RangeError(`${fn}: '${name}' must be numeric`);
  // (a factor of numbers has no slope: its grid does not move with deltaVar, and the trends were 0)
  if (g0.model.xlevels?.[name] !== undefined || gridVariables(g0.model.rhs).some((v) => v.name === name && v.factorCall)) {
    throw new RangeError(`${fn}: '${name}' is a factor in the model, which has no trend`);
  }
  const col = Array.from(g0.model.data[name] as ArrayLike<number>).filter((x) => Number.isFinite(x));
  const range = maxOf(col) - minOf(col);
  // (a constant covariate: an error that says so, as R's; with a step given, NA where its slope is aliased:
  // experiments/debug144-log.md E11)
  if (options.deltaVar === undefined && range === 0) throw new RangeError(`${fn}: '${name}' is constant in the fit's data: give a non-zero 'deltaVar' (its trend is then NA where its coefficient is not estimable)`);
  const h = options.deltaVar ?? 0.001 * range;
  if (!(h !== 0 && Number.isFinite(h))) throw new RangeError(`${fn}: the step 'deltaVar' must be finite and non-zero`);
  const maxDegree = options.maxDegree ?? 1;
  if (!(Number.isInteger(maxDegree) && maxDegree >= 1 && maxDegree <= 5)) throw new RangeError(`${fn}: 'maxDegree' must be an integer from 1 to 5`);
  // (with predicted covariates the step is taken from the values of the grid's rows, as R)
  const fromRows = g0.predicted !== undefined;
  const levels0 = (fromRows ? g0.grid[name]! : v0.levels) as number[];
  // the step: h, raised to twice the spacing of floating-point numbers at the largest |x0| where it is below it (x of
  // 1e15 + a few units: x0 + h rounds to x0 and R's quotient is 0, log 7.8); the quotients divide by the steps actually
  // taken, (x0 + t h) − x0 (exact), so that a rounded x0 + t h does not bias them
  const top = maxOf(levels0.map(Math.abs));
  const spacing = top > 0 && Number.isFinite(top) ? 2 ** (Math.floor(Math.log2(top)) - 52) : 0;
  const hUse = Math.abs(h) < 2 * spacing ? Math.sign(h) * 2 * spacing : h;
  // the points x0 + t h: t = 0, 1 for the linear trend; with maxDegree D > 1, t = j − ⌊D/2⌋ (j = 0, …, D), and the
  // trend of degree m the divided difference over the m + 1 consecutive points from j = ⌊(D − m)/2⌋, the middle entry
  // (the lower one of two) of its column of the difference table, as R (?emtrends: "degree + 1 fitted values centered at
  // x_0 and spaced h apart"; experiments/check135-fixemmixed-probe1.json: D = 3 takes x0, x0 + h for the linear trend, D =
  // 4 x0 − h, x0; 1.34.1, BUG-emmixed-2: the first m + 1 points of t = j − D/2)
  const ts = maxDegree === 1 ? [0, 1] : Array.from({ length: maxDegree + 1 }, (_, j) => j - Math.floor(maxDegree / 2));
  const gridAt = (t: number): EmmGrid => gridOf(fn, fit, rest, fromRows ? { covShift: { [name]: t * hUse } } : { covAt: { [name]: levels0.map((x) => x + t * hUse) } });
  // (grids whose estimates are values, the probability modes of an ordinal fit, every mode of a clm with a scale model
  // but scale, a regrid: linear in the model's coefficients at the values, so that their divided differences are those
  // of the values with the delta-method covariance; their rows were the identity, trends of 0 with standard errors 0,
  // then an error; 1.47.0 W4, fuzz1351-gaps-emm)
  const grids = ts.map((t) => {
    const g = gridAt(t);
    return g.valueBase === undefined ? g : linearAtValues(g);
  });
  // (the shifted grids give their variable values; the frequencies and the factors are those of the base grid)
  for (const g of grids) {
    g.factorVars = g0.factorVars ?? [];
    g.weights = g0.weights;
  }
  const n = grids[0]!.linfct.length;
  const p = grids[0]!.linfct[0]?.length ?? 0;
  const tran = grids[0]!.tran;
  const response = rg === "response" && tran !== undefined;
  // the grid at the points asked for (t = 0; the first one is at x0 - floor(D/2) h)
  const base = grids[ts.indexOf(0)]!;
  const x0 = (r: number): number => base.grid[name]![r] as number;
  // var = g(x) with maxDegree above 1: the differences are taken in g itself (in x, and divided by g'(x)^m, they lack
  // the terms in g'': a quadratic trend for y linear in log(x))
  const inG = !isPlain && maxDegree > 1;
  const steps = (r: number): number[] => ts.map((t) => (inG ? exprValue(varExpr, name, x0(r) + t * hUse) - exprValue(varExpr, name, x0(r)) : x0(r) + t * hUse - x0(r)));
  const slopeOf = (r: number): number => (isPlain || inG ? 1 : exprSlope(varExpr, name, x0(r), hUse));
  // the m-th Newton divided difference over the points from ⌊(D − m)/2⌋ (log 6.1), by the difference table at the
  // steps taken: the differences of a column linear in the variable are then exactly its slope, and its higher ones
  // exactly 0, as R's
  const divided = (m: number, r: number, rows: readonly (readonly number[])[]): number[] => {
    const d = steps(r);
    const i0 = Math.floor((maxDegree - m) / 2);
    let col = rows.slice(i0, i0 + m + 1).map((v) => [...v]);
    for (let k = 1; k <= m; k++) col = col.slice(1).map((v, j) => v.map((x, c) => (x - col[j]![c]!) / (d[i0 + j + k]! - d[i0 + j]!)));
    return col[0]!;
  };
  /** For each degree m, the rows (n × p) and offsets of the m-th divided difference (divided by g'(x)^m for var = g(x)) */
  const rowsOfDegree = (m: number): { L: number[][]; off: number[] } => {
    const L = Array.from({ length: n }, (_, r) => {
      const s = slopeOf(r);
      return divided(m, r, grids.map((g) => g.linfct[r]!)).map((v) => v / s ** m);
    });
    const off = Array.from({ length: n }, (_, r) => divided(m, r, grids.map((g) => [g.offset[r]!]))[0]! / slopeOf(r) ** m);
    return { L, off };
  };
  let out: EmmGrid;
  const estName = `${options.var}.trend`;
  const emmOpts: Pick<EmtrendsOptions, "by" | "weights"> = { ...(options.by === undefined ? {} : { by: options.by }), ...(options.weights === undefined ? {} : { weights: options.weights }) };
  if (response) {
    // the difference quotient of the response-scale predictions, its covariance by the delta method
    const r0 = rowInference(grids[0]!);
    const r1 = rowInference(grids[1]!);
    // a row that is not estimable: zeros in the Jacobian and NaN on the diagonal of its identity row, as regrid's (its
    // NaN reached every row through the products)
    const nonEst = grids[0]!.linfct.map((l) => notEstimable(grids[0]!.nullBasis, l));
    const mu0 = r0.est.map((e) => tran!.linkinv(e));
    const mu1 = r1.est.map((e) => tran!.linkinv(e));
    const J = Array.from({ length: n }, (_, r) => {
      const a = tran!.muEta(r1.est[r]!);
      const b = tran!.muEta(r0.est[r]!);
      // (divided by g'(x) for var = g(x), as the link-scale branch: dμ/dg, not dμ/dx; experiments/debug144-log.md E14)
      const st = steps(r)[1]! * slopeOf(r);
      return grids[1]!.linfct[r]!.map((v, k) => (nonEst[r] ? 0 : (a * v - b * grids[0]!.linfct[r]![k]!) / st));
    });
    const trend = mu1.map((m, r) => (m - mu0[r]!) / (steps(r)[1]! * slopeOf(r)));
    const { cov, covExp } = scaledCovariance(grids[0]!, J, J.map(() => 1));
    const df = grids[0]!.model.df(J, grids[0]!.lmerDf);
    out = {
      ...grids[0]!,
      linfct: Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? (nonEst[i] ? NaN : 1) : 0))),
      offset: new Array<number>(n).fill(0),
      bhat: trend.map((v, r) => (nonEst[r] ? 0 : v)),
      cov,
      covExp,
      sd: 1,
      nullBasis: NO_NULL,
      regridded: true,
      rowDf: df,
      estName,
    };
    delete (out as Partial<EmmGrid>).tran;
  } else if (maxDegree === 1) {
    const { L, off } = rowsOfDegree(1);
    out = { ...base, linfct: L, offset: off, estName };
    delete (out as Partial<EmmGrid>).tran;
  } else {
    // a factor "degree" (the last variable of the grid, varying slowest)
    const degreeNames = Array.from({ length: maxDegree }, (_, d) => POLY_NAMES[d] ?? `degree ${d + 1}`);
    const parts = degreeNames.map((_, d) => rowsOfDegree(d + 1));
    const g = base;
    const variables = [...g.variables, { name: "degree", levels: degreeNames as GridValue[] }];
    const stack = <T>(rowsOf: (r: number, d: number) => T): T[] => parts.flatMap((_, d) => Array.from({ length: n }, (__, r) => rowsOf(r, d)));
    const grid: Record<string, GridValue[]> = Object.fromEntries(g.variables.map((v) => [v.name, stack((r) => g.grid[v.name]![r]!)]));
    grid.degree = stack((_, d) => degreeNames[d]!);
    out = {
      ...g, variables, grid, linfct: stack((r, d) => parts[d]!.L[r]!), offset: stack((r, d) => parts[d]!.off[r]!),
      weights: stack((r) => g.weights[r]!), estName, factorVars: [...(g.factorVars ?? []), "degree"],
    };
    delete (out as Partial<EmmGrid>).tran;
    // unless specs or by name it, "degree" is a `by` variable after the others, as R (one family per degree, the means'
    // columns, then the by variables, then degree; 1.34.1, BUG-emmixed-2: the trends were averaged over the degrees);
    // with specs "~ 1" the column "1" stays
    const parsed = parseSpecs(fn, specs);
    const byGiven = options.by === undefined ? [] : typeof options.by === "string" ? [options.by] : [...options.by];
    if (![...parsed.specs, ...parsed.by, ...byGiven].includes("degree")) {
      if (parsed.specs.length === 0) {
        const parts1 = degreeNames.map((_, d) => {
          const gd: EmmGrid = { ...g, linfct: parts[d]!.L, offset: parts[d]!.off, estName };
          delete (gd as Partial<EmmGrid>).tran;
          return emmeans(gd, specs, emmOpts);
        });
        const first = parts1[0]!;
        const vars1 = [...first.variables, { name: "degree", levels: degreeNames as GridValue[] }];
        const m = first.linfct.length;
        const pick = <T>(f: (part: EmmGrid, r: number) => T): T[] => parts1.flatMap((part) => Array.from({ length: m }, (_, r) => f(part, r)));
        const grid1: Record<string, GridValue[]> = Object.fromEntries(first.variables.map((v) => [v.name, pick((part, r) => part.grid[v.name]![r]!)]));
        grid1.degree = degreeNames.flatMap((name) => new Array<GridValue>(m).fill(name));
        return {
          ...first, variables: vars1, grid: grid1, linfct: pick((part, r) => part.linfct[r]!), offset: pick((part, r) => part.offset[r]!),
          weights: pick((part, r) => part.weights[r]!), by: [...first.by, "degree"], estName,
        };
      }
      const res = emmeans(out, specs, { ...emmOpts, by: [...byGiven, "degree"] });
      return { ...degreeLast(res), estName };
    }
  }
  const res = emmeans(out, specs, emmOpts);
  return { ...res, estName };
}

/**
 * A grid with its variable "degree" moved to the end (the grouping factors that nesting carries along come before it,
 * as R's columns), the rows reordered so that the first variable still varies fastest
 */
function degreeLast(g: EmmGrid): EmmGrid {
  const k = g.variables.findIndex((v) => v.name === "degree");
  if (k < 0 || k === g.variables.length - 1) return g;
  const variables = [...g.variables.slice(0, k), ...g.variables.slice(k + 1), g.variables[k]!];
  const n = g.linfct.length;
  const code = (r: number): number[] => variables.map((v) => v.levels.indexOf(g.grid[v.name]![r]!)).reverse();
  const order = Array.from({ length: n }, (_, r) => r).sort((a, b) => {
    const ca = code(a);
    const cb = code(b);
    for (let j = 0; j < ca.length; j++) if (ca[j] !== cb[j]) return ca[j]! - cb[j]!;
    return 0;
  });
  const pick = <T>(x: readonly T[]): T[] => order.map((r) => x[r]!);
  const out: EmmGrid = {
    ...g, variables, grid: Object.fromEntries(Object.entries(g.grid).map(([name, col]) => [name, pick(col)])),
    linfct: pick(g.linfct), offset: pick(g.offset), weights: pick(g.weights),
  };
  if (g.rowFam !== undefined) out.rowFam = pick(g.rowFam);
  return out;
}
