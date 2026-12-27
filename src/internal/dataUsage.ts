// The report of the observations a test or a fit used and left out (1.46.0, the field `dataUsage`; the design:
// briefs/levels/design-b-datausage.ja.md). Not an R object: R has nobs(), naprint(na.action) and the like, each for
// some functions, with different meanings; dataUsage gives the same counts for every test and fit.
//
// How the counts are collected, as the warnings are (src/internal/warnings.ts): a function makes a sink (`Usage`)
// for its input and gives it to the functions that leave out rows (dropNaN, completePairs, labelledGroups,
// completeRows take it as an argument); code far from the function's body (modelFrame inside design) records into
// the sink set by `withUsage`, as `warn` into the sink of `withWarnings`. The function puts the sink's counts in its
// result at its end (`attachUsage`, or recordNaAction for a fit, whose rows used decide what was left out). A public
// function called inside another one through `unreported` records nothing into the outer sink (its rows are not the
// outer function's input rows), as its warnings are not passed to the handler. A result made from a fit or a test it
// was given (`reported(source, result, fit)`: summary, anova, confint, predict, emmeans, ...) gets the given object's
// dataUsage, or one part per object when it was given several (a comparison of fits).
//
// Written for rStats.js (1.46.0), no ported code.

/**
 * What a result's {@link DataUsage} counts: input rows (`"row"`), pairs of a paired test (`"pair"`), blocks of a
 * blocked design (`"block"`), studies of a meta-analysis (`"study"`), subjects (`"subject"`: those of a survival fit
 * in the counting process form, or of a repeated measures design), series (`"series"`), the cells of a table of counts
 * (`"cell"`: a contingency table, the counts of a goodness-of-fit test), or groups (`"group"`: the groups of counts of
 * successes and trials or of events, as `propTest`'s, one for `binomTest(7, 20)`; the levels of a mixed model's
 * grouping factor). For a table or groups of counts, the units are the counts given, not the observations they count.
 *
 * @category Hypothesis tests
 */
export type DataUsageUnit = "row" | "pair" | "block" | "study" | "subject" | "series" | "cell" | "group";

/**
 * Why units were left out of a computation:
 * - `"missing"`: a missing value (NaN, or `null` / `undefined` in a data frame) in a variable;
 * - `"missingWeight"`: a missing weight;
 * - `"zeroWeight"`: a weight of 0 (the row stays in a fit's rows and per-row outputs, as in R, but is not counted as
 *   used: R's `nobs()` and degrees of freedom leave it out);
 * - `"nonFinite"`: an infinite value where only finite values are used;
 * - `"missingLabel"`: a missing group label;
 * - `"notInLevels"`: a value that is not among the levels given by the option `levels` (R's `factor(x, levels)`
 *   makes it NA);
 * - `"incompletePair"`: a pair with a missing value in either member;
 * - `"incompleteBlock"`: a block with a missing value in one of its cells;
 * - `"emptyGroup"`: the unit's group was left out as a whole;
 * - `"noEvents"`: a study with no events, or only events, in both groups, which has no estimate of the measure
 *   (`metabin`);
 * - `"invalidValue"`: a value outside the range the computation takes;
 * - `"unmatched"`: a unit to be matched (`match`) that found no match (within the caliper, or none left without
 *   replacement) and is in no pair.
 *
 * @category Hypothesis tests
 */
export type DataDropReason =
  | "missing"
  | "missingWeight"
  | "zeroWeight"
  | "nonFinite"
  | "missingLabel"
  | "notInLevels"
  | "incompletePair"
  | "incompleteBlock"
  | "emptyGroup"
  | "noEvents"
  | "invalidValue"
  | "unmatched";

/**
 * Units left out for one reason (and one set of variables), in {@link DataUsage}'s `dropped`.
 *
 * @category Hypothesis tests
 */
export interface DataDrop {
  /** Why the units were left out. */
  reason: DataDropReason;
  /** The variable whose value left them out, when known (the first one when several). */
  variable?: string;
  /** All the variables whose values left them out, when there are more than one. */
  variables?: string[];
  /** How many units were left out. */
  count: number;
  /** The 0-based indices of the units left out, in the input (the rows of the data, the elements of a sample). */
  rows: number[];
}

/**
 * The observations a test or a fit used and left out (1.46.0; not an R object). `nInput` is `nUsed` plus the sum of
 * the counts of `dropped` (the rows of weight 0 included). Present on every test and fit and on the results made from
 * a fit, also when nothing was left out (`dropped` is then `[]`); a summary that returns a number (`mean` with `naRm`)
 * cannot carry it.
 *
 * R's counts: for a linear or generalized linear model (and `nls`), `nUsed` is R's `nobs()` (rows of weight 0 not
 * counted), and the rows of `dropped` other than those of weight 0 are R's `na.action` (the count of `naprint`). For a
 * Cox model, `nUsed` is the rows used (R's `fit$n`), not R's `nobs()`, which is the number of events; the part
 * `subject` is R's `n.id`. For a mixed model, the part of a grouping factor is R's `ngrps()`. For a meta-analysis,
 * `nUsed` and `nInput` are R's `k` and `k.all`. R's `quade.test` counts a block with a missing value among its blocks;
 * here it is left out (`"incompleteBlock"`). `format()` shows the counts in a line of their own, in place of R's
 * `naprint` line.
 *
 * @category Hypothesis tests
 */
export interface DataUsage {
  /** What is counted. */
  unit: DataUsageUnit;
  /** The number of units in the input. */
  nInput: number;
  /** The number of units the computation used. */
  nUsed: number;
  /** The units left out, by reason (`[]` when none was). */
  dropped: DataDrop[];
  /**
   * The counts of each sample (`x` and `y` of a two-sample test), each group (by its label), each fit of a comparison
   * (by its position, `"1"`, `"2"`, ...), or of the subjects or groups of a fit (`"subject"`; a grouping factor's name,
   * with the unit `"group"`).
   */
  parts?: Record<string, DataUsage>;
}

/**
 * The field of a result that reports the observations used and left out.
 *
 * @category Hypothesis tests
 */
export interface DataUsageResult {
  /** The observations used and left out (1.46.0). */
  dataUsage?: DataUsage;
}

/** A unit left out: its first reason and the variables that left it out */
interface Left {
  reason: DataDropReason;
  variables: string[];
}

/**
 * The sink of the units a function leaves out of its input (`nInput` units of `unit`). A unit left out for several
 * variables keeps its first reason and lists every variable.
 */
export class Usage {
  private readonly left = new Map<number, Left>();
  /** The parts (samples, groups, fits, subjects), by name, in order */
  readonly parts = new Map<string, Usage | DataUsage>();
  /**
   * Whether the input is the parts together (samples given apart: x and y, a list of samples), each part with its own
   * row numbers: the counts are then the sums of the parts' and `dropped` lists the parts' (each with its variable)
   */
  private combined = false;

  constructor(
    readonly unit: DataUsageUnit,
    public nInput: number,
  ) {}

  /** The counts of samples given apart (x and y, a list): one part per sample, named, with its own row numbers */
  static ofSamples(unit: DataUsageUnit, samples: Readonly<Record<string, number>>): Usage {
    const u = new Usage(unit, 0);
    u.combined = true;
    for (const [name, n] of Object.entries(samples)) u.part(name, unit, n);
    return u;
  }

  /** The part named `name` made by part or ofSamples (undefined when there is none) */
  sample(name: string): Usage | undefined {
    const p = this.parts.get(name);
    return p instanceof Usage ? p : undefined;
  }

  /** Records that unit `row` (0-based) was left out for `reason`, by `variable` when known */
  drop(row: number, reason: DataDropReason, variable?: string): void {
    const had = this.left.get(row);
    if (had === undefined) this.left.set(row, { reason, variables: variable === undefined ? [] : [variable] });
    else if (variable !== undefined && !had.variables.includes(variable)) had.variables.push(variable);
  }

  /** Whether unit `row` was left out */
  has(row: number): boolean {
    return this.left.has(row);
  }

  /** The reason unit `row` was left out (undefined when it was not) */
  reasonOf(row: number): Left | undefined {
    return this.left.get(row);
  }

  /** The number of units left out */
  get count(): number {
    return this.left.size;
  }

  /** A new part (a sample, a group), kept in order */
  part(name: string, unit: DataUsageUnit, nInput: number): Usage {
    const p = new Usage(unit, nInput);
    this.parts.set(name, p);
    return p;
  }

  /** The counts as a result's field */
  build(): DataUsage {
    if (this.combined) {
      const parts = Object.fromEntries([...this.parts].map(([k, p]) => [k, p instanceof Usage ? p.build() : p]));
      const all = Object.entries(parts);
      const dropped = all.flatMap(([k, p]) => p.dropped.map((d) => (d.variable === undefined ? { reason: d.reason, variable: k, count: d.count, rows: d.rows } : d)));
      const sum = (f: (p: DataUsage) => number): number => all.reduce((a, [, p]) => a + f(p), 0);
      return { unit: this.unit, nInput: sum((p) => p.nInput), nUsed: sum((p) => p.nUsed), dropped, parts };
    }
    const rows = [...this.left.keys()].sort((a, b) => a - b);
    const groups = new Map<string, { left: Left; rows: number[] }>();
    for (const r of rows) {
      const left = this.left.get(r)!;
      const key = [left.reason, ...left.variables].join("\u0000");
      let g = groups.get(key);
      if (g === undefined) groups.set(key, (g = { left, rows: [] }));
      g.rows.push(r);
    }
    const dropped = [...groups.values()].map(({ left: { reason, variables }, rows: r }): DataDrop => ({
      reason,
      ...(variables.length > 0 ? { variable: variables[0]! } : {}),
      ...(variables.length > 1 ? { variables: [...variables] } : {}),
      count: r.length,
      rows: r,
    }));
    const out: DataUsage = { unit: this.unit, nInput: this.nInput, nUsed: this.nInput - rows.length, dropped };
    if (this.parts.size > 0) out.parts = Object.fromEntries([...this.parts].map(([k, p]) => [k, p instanceof Usage ? p.build() : p]));
    return out;
  }
}

/**
 * A sink for the rows of vectors or a matrix given without a data frame: row `i` (of `n`) is left out for the first of
 * `variables` that is missing there (`missing(i)`), then for a missing weight; a row kept with a weight of 0 is
 * recorded as such.
 */
export function rowUsage(
  n: number,
  variables: readonly { name: string; missing: (i: number) => boolean; reason?: DataDropReason }[],
  weights?: ArrayLike<number>,
  weightName = "(weights)",
): Usage {
  const u = new Usage("row", n);
  for (let i = 0; i < n; i++) {
    for (const v of variables) if (v.missing(i)) u.drop(i, v.reason ?? "missing", v.name);
    if (weights === undefined) continue;
    if (Number.isNaN(weights[i]!)) u.drop(i, "missingWeight", weightName);
    else if (!u.has(i) && weights[i] === 0) u.drop(i, "zeroWeight", weightName);
  }
  return u;
}

/**
 * The values of a sample that `keep` keeps (default: those not NaN); the others are recorded in `sink` for `variable`:
 * a NaN as missing, an infinite value as not finite, any other as invalid
 */
export function keptValues(x: ArrayLike<number>, sink: Usage | undefined, variable?: string, keep: (v: number) => boolean = (v) => !Number.isNaN(v)): number[] {
  const out: number[] = [];
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!;
    if (keep(v)) out.push(v);
    else sink?.drop(i, Number.isNaN(v) ? "missing" : Number.isFinite(v) ? "invalidValue" : "nonFinite", variable);
  }
  return out;
}

/**
 * The counts of two variables observed together (x[i] with y[i]): a unit is left out when either is missing (unit
 * "row" and reason "missing" for the rows of two variables; unit "pair" and "incompletePair" for a paired test)
 */
export function pairUsage(x: ArrayLike<number>, y: ArrayLike<number>, unit: DataUsageUnit = "row", names: readonly [string, string] = ["x", "y"]): Usage {
  const u = new Usage(unit, x.length);
  const reason: DataDropReason = unit === "pair" ? "incompletePair" : "missing";
  for (let i = 0; i < x.length; i++) {
    if (Number.isNaN(x[i]!)) u.drop(i, reason, names[0]);
    if (Number.isNaN(y[i]!)) u.drop(i, reason, names[1]);
  }
  return u;
}

/**
 * The counts of the samples of a one- or two-sample test that leaves out missing values (NaN): pairs when `paired`
 * (an incomplete pair left out), one sample, or the two samples apart (parts x and y). `keep` decides which values are
 * used (default: those not NaN).
 */
export function sampleUsage(x: ArrayLike<number>, y?: ArrayLike<number>, paired = false, keep?: (v: number) => boolean): Usage {
  if (paired && y !== undefined) return pairUsage(x, y, "pair");
  if (y === undefined) {
    const u = new Usage("row", x.length);
    keptValues(x, u, "x", keep);
    return u;
  }
  const u = Usage.ofSamples("row", { x: x.length, y: y.length });
  keptValues(x, u.sample("x"), "x", keep);
  keptValues(y, u.sample("y"), "y", keep);
  return u;
}

/**
 * The counts of two factors observed together (x[i] with y[i], labels): a row is left out when either label is
 * missing (null, undefined or NaN)
 */
export function labelPairUsage(x: ArrayLike<unknown>, y: ArrayLike<unknown>, names: readonly [string, string] = ["x", "y"]): Usage {
  const u = new Usage("row", x.length);
  const missing = (v: unknown): boolean => v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));
  for (let i = 0; i < x.length; i++) {
    if (missing(x[i])) u.drop(i, "missing", names[0]);
    if (missing(y[i])) u.drop(i, "missing", names[1]);
  }
  return u;
}

/**
 * The number of counts given (the cells of a table, nested to any depth; a number is one): the units of dataUsage for
 * a test of counts, which are the counts given, not the observations they count
 */
export function countEntries(x: unknown): number {
  if (Array.isArray(x) || ArrayBuffer.isView(x)) {
    let n = 0;
    for (const v of Array.from(x as ArrayLike<unknown>)) n += Array.isArray(v) || ArrayBuffer.isView(v) ? countEntries(v) : 1;
    return n;
  }
  return 1;
}

/** The counts of a table of counts given as `x` (nested to any depth): its cells, none left out (unit "cell") */
export function cellUsage(x: unknown): DataUsage {
  return fullUsage(countEntries(x), "cell");
}

/**
 * The counts of variables observed together (one value per unit in each; a unit given as an array of values is
 * missing when one of them is): a unit is left out when a value is missing (NaN), for each variable that has one
 */
export function columnsUsage(n: number, columns: Readonly<Record<string, ArrayLike<number | readonly number[]> | undefined>>, unit: DataUsageUnit = "row"): Usage {
  const u = new Usage(unit, n);
  const missing = (v: unknown): boolean =>
    v === null || v === undefined || (typeof v === "number" && Number.isNaN(v)) || (Array.isArray(v) && v.some((t) => Number.isNaN(t)));
  for (const [name, col] of Object.entries(columns)) {
    if (col === undefined) continue;
    for (let i = 0; i < n; i++) if (missing(col[i])) u.drop(i, "missing", name);
  }
  return u;
}

/** Whether a value is missing: null, undefined or NaN, or an array (a row) holding one */
function isMissingValue(v: unknown): boolean {
  if (v === null || v === undefined || (typeof v === "number" && Number.isNaN(v))) return true;
  return (Array.isArray(v) || ArrayBuffer.isView(v)) && Array.from(v as ArrayLike<unknown>).some(isMissingValue);
}

/**
 * The counts of a fit of parallel arrays whose rows used are known (`kept`, 0-based): each row left out gets the
 * variables of `variables` missing there (with the reason given, default "missing"; a row without one: "missing"
 * without a variable). With `id` (the subject of each row, counting process data), the part `subject` counts the
 * subjects: those with no row used are left out (their indices in the order of first appearance). A row used with a
 * weight of 0 (`weights`) is recorded as such.
 */
export function keptUsage(
  n: number,
  kept: Iterable<number>,
  variables: readonly { name: string; values: ArrayLike<unknown> | undefined; reason?: DataDropReason }[],
  id?: ArrayLike<unknown>,
  weights?: ArrayLike<unknown>,
): DataUsage {
  const used = new Set(kept);
  const u = new Usage("row", n);
  for (let i = 0; i < n; i++) {
    if (used.has(i)) {
      // a row of weight 0 is kept but not counted as used
      if (weights?.[i] === 0) u.drop(i, "zeroWeight", "(weights)");
      continue;
    }
    for (const v of variables) if (v.values !== undefined && isMissingValue(v.values[i])) u.drop(i, v.reason ?? "missing", v.name);
    if (!u.has(i)) u.drop(i, "missing");
  }
  if (id !== undefined) u.parts.set("subject", subjectUsage(id, used));
  return u.build();
}

/**
 * The counts of the subjects of counting process data: the subjects (distinct ids, not missing, in the order of first
 * appearance) with a row among `usedRows` are used, the others left out (their indices in that order); a row without
 * an id belongs to no subject. With `unit` "group", the levels of a grouping factor (`id` its values) are counted the
 * same way.
 */
export function subjectUsage(id: ArrayLike<unknown>, usedRows: ReadonlySet<number> | Iterable<number>, unit: DataUsageUnit = "subject"): DataUsage {
  const used = usedRows instanceof Set ? (usedRows as ReadonlySet<number>) : new Set(usedRows);
  const order = new Map<string, number>();
  const hasUsed = new Set<number>();
  for (let i = 0; i < id.length; i++) {
    const v = id[i];
    if (isMissingValue(v)) continue;
    const key = `${typeof v}:${String(v)}`;
    let k = order.get(key);
    if (k === undefined) order.set(key, (k = order.size));
    if (used.has(i)) hasUsed.add(k);
  }
  const u = new Usage(unit, order.size);
  for (let k = 0; k < order.size; k++) if (!hasUsed.has(k)) u.drop(k, "missing");
  return u.build();
}

/**
 * Adds to a fit's counts (unit "row") the part `subject` of the subjects given by `id` (one per input row), from the
 * rows the counts say were used; the fit is returned
 */
export function withSubjects<T extends object>(fit: T, id: ArrayLike<unknown> | undefined): T {
  const u = usageOf(fit);
  if (id === undefined || u === undefined || u.unit !== "row" || id.length !== u.nInput) return fit;
  const out = new Set(u.dropped.filter((d) => d.reason !== "zeroWeight").flatMap((d) => d.rows));
  const used = Array.from({ length: u.nInput }, (_, i) => i).filter((i) => !out.has(i));
  return attachUsage(fit, { ...u, parts: { ...u.parts, subject: subjectUsage(id, used) } });
}

/**
 * Gives a meta-analysis of the meta package's kind (the studies' TE and seTE, as given, NaN for a study without
 * weight) the counts of its studies: a study with a missing estimate or standard error, or a standard error that is
 * not positive, is left out of the pooling (R's k against k.all). A study with a missing value (NaN) in one of the
 * `inputs` (the function's data vectors by their names: e1, n1, ...) is left out as missing in those variables (1.47.0,
 * D1425); the others by their TE and seTE as before. Returns the result.
 */
export function withStudies<T extends { TE?: readonly number[]; seTE?: readonly number[] }>(result: T, inputs?: Readonly<Record<string, ArrayLike<number>>>, noEvents: readonly number[] = []): T {
  const te = result.TE ?? [];
  const se = result.seTE ?? [];
  const u = new Usage("study", te.length);
  // (their TE and seTE are NaN or Inf, but no input of theirs is missing)
  for (const i of noEvents) u.drop(i, "noEvents");
  if (inputs !== undefined) for (const [name, v] of Object.entries(inputs)) for (let i = 0; i < te.length; i++) if (Number.isNaN(v[i]!)) u.drop(i, "missing", name);
  for (let i = 0; i < te.length; i++) {
    if (u.has(i)) continue;
    // a standard error given as 0 (metagen puts NaN in its place in the result) is a value, not a missing one
    if (inputs?.seTE !== undefined && inputs.seTE[i] === 0) u.drop(i, "invalidValue", "seTE");
    else if (Number.isNaN(te[i]!)) u.drop(i, "missing", "TE");
    else if (!Number.isFinite(te[i]!)) u.drop(i, "nonFinite", "TE");
    if (noEvents.includes(i)) continue;
    const s = se[i];
    // (a given standard error of 0 is in the result as NaN: it was counted as missing)
    if (inputs?.["seTE"]?.[i] === 0) u.drop(i, "invalidValue", "seTE");
    else if (s === undefined || Number.isNaN(s)) u.drop(i, "missing", "seTE");
    else if (!Number.isFinite(s)) u.drop(i, "nonFinite", "seTE");
    else if (!(s > 0)) u.drop(i, "invalidValue", "seTE");
  }
  return attachUsage(result, u);
}

/**
 * The counts of the comparisons (rows) of a network meta-analysis: a comparison with a missing estimate or standard
 * error, or a standard error of 0, is left out
 */
export function comparisonUsage(TE: ArrayLike<number>, seTE: ArrayLike<number>): Usage {
  const u = new Usage("row", TE.length);
  for (let i = 0; i < TE.length; i++) {
    if (Number.isNaN(TE[i]!)) u.drop(i, "missing", "TE");
    if (Number.isNaN(seTE[i]!)) u.drop(i, "missing", "seTE");
    else if (seTE[i] === 0) u.drop(i, "invalidValue", "seTE");
  }
  return u;
}

/**
 * The counts of the `n` studies (or rows) of a meta-analysis of which those in `kept` were used; the others are left
 * out for `reason` (default "missing"), with the variable `variableOf` names when it does
 */
export function studyUsage(
  n: number,
  kept: Iterable<number>,
  unit: DataUsageUnit = "study",
  variableOf?: (i: number) => string | undefined,
  reason: DataDropReason = "missing",
): Usage {
  const used = new Set(kept);
  const u = new Usage(unit, n);
  for (let i = 0; i < n; i++) if (!used.has(i)) u.drop(i, reason, variableOf?.(i));
  return u;
}

/**
 * Adds to a mixed model's counts (unit "row") one part per grouping factor (by its name, `g` or `g1:g2` of the data's
 * columns; a name that is not made of columns, such as a nested term's, gets none), with the unit "group": the
 * levels (distinct values, not missing, in the order of first appearance) with a row used are used, those all of
 * whose rows were left out are left out (R's ngrps after its model frame). The fit is returned.
 */
export function withGroups<T extends object>(fit: T, data: object, groups: readonly string[]): T {
  const u = usageOf(fit);
  if (u === undefined || u.unit !== "row") return fit;
  const out = new Set(u.dropped.filter((d) => d.reason !== "zeroWeight").flatMap((d) => d.rows));
  const cols = data as Record<string, ArrayLike<unknown> | undefined>;
  const parts: Record<string, DataUsage> = {};
  for (const g of new Set(groups)) {
    const names = g.split(":");
    const columns = names.map((nm) => (Object.hasOwn(cols, nm) ? cols[nm] : undefined));
    if (columns.some((c) => c === undefined || c.length !== u.nInput)) continue;
    const id = Array.from({ length: u.nInput }, (_, i) => {
      const vals = columns.map((c) => c![i]);
      return vals.some(isMissingValue) ? null : vals.map((v) => `${typeof v}:${String(v)}`).join("\u0000");
    });
    parts[g] = subjectUsage(id, Array.from({ length: u.nInput }, (_, i) => i).filter((i) => !out.has(i)), "group");
  }
  if (Object.keys(parts).length === 0) return fit;
  return attachUsage(fit, { ...u, parts: { ...u.parts, ...parts } });
}

/**
 * A hook for the contract audit (test/helpers/contract.ts): it is told of each result that gets counts (attachUsage,
 * inheritUsage) and of each public function's result as it reports its warnings (`source` its name; warnings.ts's
 * `reported` outside `unreported`). Not set in normal use.
 */
export type UsageHook = (result: object, source?: string) => void;
let usageHook: UsageHook | undefined;

/** Sets the hook of the contract audit (undefined: none) and returns the previous one */
export function setUsageHook(hook: UsageHook | undefined): UsageHook | undefined {
  const previous = usageHook;
  usageHook = hook;
  return previous;
}

/** Tells the hook of the contract audit, when one is set, of a result (and of the public function that made it) */
export function noteUsage(result: unknown, source?: string): void {
  if (usageHook !== undefined && typeof result === "object" && result !== null) usageHook(result, source);
}

/** The counts of an input of `n` units of which none was left out */
export function fullUsage(n: number, unit: DataUsageUnit = "row"): DataUsage {
  return { unit, nInput: n, nUsed: n, dropped: [] };
}

/**
 * Puts the counts in a result's field `dataUsage` (replacing any: the counts of an inner call on the rows kept are
 * not the input's) and returns the result. `usage` is a sink, the counts, or the number of input units (none left
 * out).
 */
export function attachUsage<T extends object>(result: T, usage: Usage | DataUsage | number, unit: DataUsageUnit = "row"): T {
  const u = typeof usage === "number" ? fullUsage(usage, unit) : usage instanceof Usage ? usage.build() : usage;
  (result as DataUsageResult).dataUsage = u;
  noteUsage(result);
  return result;
}

/**
 * The counts of a test's formula form whose inner call counts other units (the blocks of a matrix made from the rows):
 * the rows of the data, with the inner counts as the part named by their unit
 */
export function rowsWithInner<T extends object>(result: T, rows: Usage | DataUsage): T {
  const inner = usageOf(result);
  const u = rows instanceof Usage ? rows.build() : rows;
  return attachUsage(result, inner === undefined ? u : { ...u, parts: { ...u.parts, [inner.unit]: inner } });
}

/** The dataUsage of an object (a fit or a test given to a function), or undefined */
export function usageOf(x: unknown): DataUsage | undefined {
  if (typeof x !== "object" || x === null || Array.isArray(x)) return undefined;
  const u = (x as DataUsageResult).dataUsage;
  return typeof u === "object" && u !== null ? u : undefined;
}

/**
 * The counts of a result made from the objects it was given (fits, tests): the one object's, or, for several, the
 * first one's with one part per object (`"1"`, `"2"`, ...). Undefined when none has counts.
 */
export function usageFromGiven(given: readonly unknown[]): DataUsage | undefined {
  const all = given.map(usageOf);
  const some = all.filter((u): u is DataUsage => u !== undefined);
  if (some.length === 0) return undefined;
  if (some.length === 1) return some[0];
  const parts: Record<string, DataUsage> = {};
  all.forEach((u, i) => {
    if (u !== undefined) parts[String(i + 1)] = u;
  });
  const { parts: _, ...first } = some[0]!;
  return { ...first, parts };
}

/**
 * Gives a result the counts of the objects it was made from (usageFromGiven), unless it has counts of its own or is
 * not a plain object (an array of values, a number). Returns the result.
 */
export function inheritUsage<T>(result: T, given: readonly unknown[]): T {
  if (typeof result !== "object" || result === null || Array.isArray(result) || ArrayBuffer.isView(result)) return result;
  if (Object.hasOwn(result, "dataUsage") || Object.isFrozen(result)) return result;
  const u = usageFromGiven(given);
  if (u !== undefined) {
    (result as DataUsageResult).dataUsage = u;
    noteUsage(result);
  }
  return result;
}

/**
 * The counts of a fit: the rows of the input (`nInput`) not among `rows` (the 0-based input rows the fit used) were
 * left out, for the reasons recorded in `sink` (a row without one: `"missing"`); the rows of `rows` that the sink
 * records with a weight of 0 (or listed in `zeroWeightRows`) are kept in the fit but not counted as used. `naAction`
 * (R's na.action) lists the same rows left out, so that the two cannot disagree.
 */
export function fitUsage(rows: readonly number[], nInput: number, given?: Usage, zeroWeightRows?: readonly number[]): DataUsage {
  // (a sink of another input, such as an outer call's, says nothing of these rows)
  const sink = given?.nInput === nInput ? given : undefined;
  const u = new Usage("row", nInput);
  // nothing left out, the usual case: every row used once, in order
  if ((sink === undefined || (sink.count === 0 && sink.parts.size === 0)) && zeroWeightRows === undefined && rows.length === nInput) {
    let i = 0;
    while (i < nInput && rows[i] === i) i++;
    if (i === nInput) return u.build();
  }
  const used = new Set(rows);
  for (let i = 0; i < nInput; i++) {
    const why = sink?.reasonOf(i);
    if (!used.has(i)) {
      if (why === undefined || why.reason === "zeroWeight") u.drop(i, "missing");
      else for (const v of why.variables.length === 0 ? [undefined] : why.variables) u.drop(i, why.reason, v);
    } else if (why?.reason === "zeroWeight") u.drop(i, "zeroWeight", why.variables[0]);
  }
  for (const i of zeroWeightRows ?? []) if (used.has(i) && !u.has(i)) u.drop(i, "zeroWeight", "(weights)");
  if (sink !== undefined) for (const [k, p] of sink.parts) u.parts.set(k, p);
  return u.build();
}

/** The sink of the code running under withUsage (none outside it) */
let current: Usage | undefined;

/**
 * Runs f with `sink` as the sink of the units left out by code far from the function's body (modelFrame), as
 * withWarnings sets the sink of `warn`. `undefined` runs f with no sink (an inner public call, `unreported`).
 */
export function withUsage<T>(sink: Usage | undefined, f: () => T): T {
  const saved = current;
  current = sink;
  try {
    return f();
  } finally {
    current = saved;
  }
}

/** The sink set by withUsage, or undefined */
export function currentUsage(): Usage | undefined {
  return current;
}
