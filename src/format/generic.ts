// The generic walk of format(): any object field by field, with a few rules instead of a layout per function:
// - names: an array of names (coefNames, names, levels, ...) labels the vectors and the rows and columns of matrices
//   known to be about what it names (rows.ts);
// - parallel columns: vectors known to be about the same rows (with names, or three or more) make one table;
// - suffix groups: scalars named "base.suffix" (TE.common, lower.random) make a table of suffixes by bases;
// - tables: tables given by columns, arrays of row objects, analysis-of-variance tables and named matrices;
// - long vectors, big tables and deep objects are listed by name (shown with `full`).
// Nothing here throws on an unexpected value: a property that cannot be shown is listed by name. Written for
// rStats.js (no ported code).
import { STATE_FIELDS } from "../internal/fitState.js";
import type { Block, Text } from "./ir.js";
import { type Label, labelOf } from "./sense.js";
import { type Ctx, type Obj, columnTable, isBoolArray, isMatrix, isNumArray, isObj, isPName, isScalar, isStrArray, namedMatrix, namesByLength, NAME_ARRAYS, sameArray, scalarText } from "./shape.js";
import { isMarkedData, markData } from "../internal/dataMark.js";
import { RATIO_MEASURES } from "./exponentiation.js";
import { matrixNames, rowSets } from "./rows.js";
import type { DataDrop, DataDropReason, DataUsage, DataUsageUnit } from "../internal/dataUsage.js";

type TableBlock = Extract<Block, { type: "table" }>;

/** Names of properties that only label others (shown through them) */
const LABEL_KEYS = new Set([...NAME_ARRAYS, "statisticName", "parameterName", "nullValueName", "colNames", "columnNames"]);
// (a name that starts with "_" is internal: never a column, and shown only with `full`)
const internal = (k: string): boolean => k.startsWith("_");
/** Pairs that hold the same scalar under two names (the second is not shown when it equals the first) */
const ALIASES: Readonly<Record<string, string>> = { stdError: "stdErr", stdErr: "stdError", PVAL: "pValue", STATISTIC: "statistic", nObs: "nobs", AIC: "aic", BIC: "bic", logLik: "loglik", pAdjusted: "pAdj" };
/** Whether two properties are one quantity under two names (se and stdError, z and zValue) */
const canonical = (k: string): string => k.toLowerCase().replace(/\.f$/, "").replace(/error$/, "err").replace(/^stderr$/, "se").replace(/^(?:p|z|t)val(?:ue)?$/, (m) => m[0]!).replace(/^padj(?:usted)?$/, "padj");
const synonyms = (a: string, b: string): boolean => ALIASES[a] === b || ALIASES[b] === a || canonical(a) === canonical(b);
/** Lists of sentences shown as lists */
export const LIST_KEYS = new Set(["warnings", "messages", "notes"]);
/** Vectors shown on one line up to this length; tables up to `MAX_ROWS` rows (more with `full`) */
const SHORT = 10;
const MAX_ROWS = 20;

export interface GenericOptions {
  /** A family's layout came first: show only scalars, short vectors and small tables of what is left */
  brief: boolean;
  /** Show only these properties (the rest listed by name), unless `full` */
  only?: ReadonlySet<string>;
  /** Depth of nesting (0 at the top) */
  depth: number;
  /**
   * The result's counts of the observations used and left out (dataUsage, 1.46.0) are shown in a line of their own by
   * the walk (usageLine): the line of R's naprint (naDeleted) is then not shown, as the counts' line says it too
   */
  usageShown?: boolean;
}

/** The blocks of the properties of `x` not in `used` */
export function generic(x: Obj, used: ReadonlySet<string>, ctx: Ctx, g: GenericOptions): Block[] {
  const { o } = ctx;
  const fields: { label: Text; value: Text }[] = [];
  const tables: Block[] = [];
  const lists: Block[] = [];
  const hidden: string[] = [];
  const shownScalars = new Map<string, unknown>();
  const shownArrays: { k: string; v: ArrayLike<number> }[] = [];
  const done = new Set<string>(used);
  // (the keys of the user's data, and of a Map such as split()'s groups, are its names: shown as they are, and no
  // column of it names the others; 1.44.2)
  const dataNames = isMarkedData(x);
  // (a property with more than one sense is labelled by the one meant, src/format/sense.ts)
  const key = (k: string): Label => (dataNames ? { label: k } : labelOf(x, k));
  const name = (k: string): Text => (dataNames ? k : key(k));
  const titled = <T extends Block>(b: T): T => (dataNames && "title" in b ? { ...b, title: (b as { title?: Text }).title === undefined ? undefined : name((b as { title: { label?: string } }).title.label ?? "") } : b);
  const showAll = o.full;
  const room = (n: number): boolean => showAll || n <= MAX_ROWS;

  // Lists of sentences (warnings, messages, notes)
  for (const k of dataNames ? [] : LIST_KEYS) {
    if (done.has(k)) continue;
    const v = x[k];
    done.add(k);
    if (Array.isArray(v)) {
      const items = v.filter((w): w is string => typeof w === "string" && w !== "");
      if (items.length > 0) lists.push({ type: "list", title: { label: k }, items });
    } else if (typeof v === "string" && v !== "") lists.push({ type: "list", title: { label: k }, items: [v] });
  }
  // The rows a fit left out for a missing value (its field naAction, 1.43.0): one line, as R's naprint in summaries
  let naLine: Block | undefined;
  if (!dataNames && !done.has("naAction")) {
    done.add("naAction");
    const na = x.naAction as { omitted?: unknown } | undefined;
    const k = Array.isArray(na?.omitted) ? na.omitted.length : 0;
    if (k > 0 && g.usageShown !== true) naLine = { type: "line", text: { msg: k === 1 ? "naDeleted1" : "naDeleted", params: { n: String(k) } } };
  }
  // The counts of the observations used and left out (the field dataUsage, 1.46.0) are a known field: not shown as a
  // generic field (their own line, usageLine, is added by the walk for the result at the top)
  if (!dataNames) done.add("dataUsage");
  // (the fields of state that later functions use, src/internal/fitState.ts, are not shown)
  const skip = (k: string, v: unknown): boolean => done.has(k) || v === undefined || v === null || typeof v === "function" || (!dataNames && ((LABEL_KEYS.has(k) && isStrArray(v)) || STATE_FIELDS.has(k)));
  const restricted = (k: string): boolean => (g.only !== undefined && !showAll && !g.only.has(k)) || (!dataNames && !showAll && internal(k));

  // Parallel columns: the vectors of one length that belong to the same rows (rows.ts) make one table (with the names of
  // the rows, or three or more vectors); the columns of the user's data all belong together
  // (clogit, crr and coxph's array form: the limits are those of exp(coef), and stand beside it in a table of their own,
  // not beside the coefficients; one coefficient has its tables too)
  const nExp = !dataNames && isObj(x.logtest) && isNumArray(x.coefficients) && isNumArray(x.lower) && isNumArray(x.upper) ? x.coefficients.length : 0;
  const byLength = new Map<number, string[]>();
  for (const [k, v] of Object.entries(x)) {
    if (skip(k, v) || restricted(k)) continue;
    if ((isNumArray(v) && !isMatrix(v)) || isStrArray(v) || isBoolArray(v)) {
      const n = (v as ArrayLike<unknown>).length;
      if (n >= (nExp === 1 ? 1 : 2) && (dataNames || !internal(k))) byLength.set(n, [...(byLength.get(n) ?? []), k]);
    }
  }
  for (const [n, vectors] of byLength) {
    for (const { keys: keys0, names } of dataNames ? [{ keys: vectors, names: undefined }] : rowSets(x, vectors, n)) {
      // the same values under two names (se and stdError) once
      // (two quantities that happen to be equal, as the common and the random weights without heterogeneity, are both shown)
      const keys: string[] = [];
      const twice: string[] = [];
      for (const k of keys0) {
        const v = x[k];
        const same = isNumArray(v) && keys.some((j) => synonyms(j, k) && isNumArray(x[j]) && sameArray(x[j] as ArrayLike<number>, v));
        (same ? twice : keys).push(k);
      }
      const numeric = keys.filter((k) => isNumArray(x[k]));
      // (without names, two numeric vectors make a table when one holds p-values, or when a vector names the rows, as
      // rma.mv's s.names beside sigma2 and s.nlevels)
      const related = keys.some((k) => (isStrArray(x[k]) && /names$/i.test(k)) || (numeric.includes(k) && isPValueName(x, k)));
      if (numeric.length === 0 || (names === undefined && numeric.length < (related ? 2 : 3)) || (n === 1 && !keys.includes("lower"))) continue;
      for (const k of keys0) done.add(k);
      if ((g.depth > 0 && !showAll) || !room(n) || (g.brief && names === undefined && !showAll)) {
        for (const k of keys) hidden.push(k);
        continue;
      }
      if (n === nExp && keys.includes("lower") && keys.includes("upper")) {
        const limits = new Set(["lower", "upper", "expCoef"]);
        tables.push(columnsBlock(x, keys.filter((k) => !limits.has(k)), n, names, ctx));
        tables.push(columnsBlock({ ...x, expCoef: x.expCoef ?? Array.from(x.coefficients as ArrayLike<number>, Math.exp) }, ["expCoef", "lower", "upper"], n, names, ctx));
        continue;
      }
      tables.push(columnsBlock(x, keys, n, names, ctx));
    }
  }

  for (const [k, v0] of Object.entries(x)) {
    if (skip(k, v0)) continue;
    done.add(k);
    if (restricted(k)) {
      hidden.push(k);
      continue;
    }
    try {
      let v = v0 instanceof Map ? markData(Object.fromEntries(v0)) : v0 instanceof Set ? Array.from(v0) : v0;
      // scalars
      if (isScalar(v) || typeof v === "bigint") {
        const alias = dataNames ? undefined : ALIASES[k];
        if (alias !== undefined && shownScalars.has(alias) && shownScalars.get(alias) === v) continue;
        if (g.brief && g.depth === 0 && typeof v === "string" && v.length > 80) continue;
        // (the sides of an interval are its limits, not directions: binomCI's and the two-by-two tables' "left", "right")
        const limits = k === "sides" && !dataNames && (v === "left" || v === "right") ? { msg: v === "left" ? "sidesLeft" : "sidesRight" } : undefined;
        // (blandAltman's ciMethod "package" is BlandAltmanLeh's approximation; the word "package" elsewhere is a package)
        const approximation = k === "ciMethod" && !dataNames && v === "package" ? { msg: "ciMethodPackage" } : undefined;
        fields.push({ label: name(k), value: limits ?? approximation ?? (typeof v === "string" ? { term: v } : scalarText(v, ctx)) });
        shownScalars.set(k, v);
        continue;
      }
      if (Array.isArray(v) && v.length === 0) continue;
      // matrices, with the names of their sizes
      if (isMatrix(v)) {
        const r = v.length;
        const c = v[0]!.length;
        if ((room(r) && c <= 12 && !g.brief) || showAll) {
          const rn = dataNames ? undefined : explicitNames(x, "rowNames", r) ?? matrixNames(x, k, r, "rows");
          const cn = dataNames ? undefined : explicitNames(x, "colNames", c) ?? matrixNames(x, k, c, "columns");
          tables.push(titled(matrixBlock(v, rn, cn, ctx, key(k))));
        } else hidden.push(k);
        continue;
      }
      // vectors not in a table of parallel columns
      if (isNumArray(v)) {
        if (shownArrays.some((a) => synonyms(a.k, k) && sameArray(a.v, v))) continue;
        shownArrays.push({ k, v });
        if ((v.length <= SHORT && !(g.brief && v.length > 4)) || showAll) fields.push({ label: name(k), value: Array.from(v, ctx.num).join(", ") });
        else hidden.push(k);
        continue;
      }
      if (Array.isArray(v) && v.every((y) => y === null || isScalar(y))) {
        if (v.length <= SHORT || showAll) fields.push({ label: name(k), value: { join: v.map((y) => scalarText(y, ctx)), sep: ", " } });
        else hidden.push(k);
        continue;
      }
      // arrays of row objects
      if (Array.isArray(v) && v.every(isObj)) {
        if (room(v.length) && (!g.brief || v.length <= 6 || showAll) && (g.depth === 0 || showAll)) tables.push(titled(rowsBlock(v as Obj[], ctx, key(k))));
        else hidden.push(k);
        continue;
      }
      if (isObj(v0) && namedByUser(x, k)) markData(v = { ...v0 });
      if (isObj(v)) {
        if (ctx.seen.has(v)) {
          fields.push({ label: name(k), value: "<circular>" });
          continue;
        }
        // (betareg's coefficients: those of the mean and those of the precision, of different terms)
        const t0 = k === "coefficients" && !dataNames && x.meanNames !== undefined ? undefined : objectTable(v, ctx, key(k));
        const t = t0 === undefined ? undefined : titled(t0);
        if (t !== undefined) {
          if ((room(t.cells.length) && (!g.brief || t.cells.length <= 8) && (g.depth === 0 || showAll)) || showAll) tables.push(t);
          else hidden.push(k);
          continue;
        }
        const scalarsOnly = Object.values(v).every((y) => y === null || y === undefined || isScalar(y));
        const flat = Object.values(v).every((y) => y === null || y === undefined || isScalar(y) || isNumArray(y) || isStrArray(y));
        if ((scalarsOnly && Object.keys(v).length <= 12) || (showAll && g.depth < 3) || (!g.brief && g.depth < 1 && flat && Object.keys(v).length <= 12)) {
          ctx.seen.add(v);
          const sub = generic(v, new Set(), ctx, { brief: g.brief, depth: g.depth + 1 });
          ctx.seen.delete(v);
          if (sub.length > 0) {
            const first = sub[0]!;
            if (first.type === "fields" && first.title === undefined) tables.push({ ...first, title: name(k) });
            else tables.push({ type: "fields", title: name(k), rows: [] }, first);
            for (const b of sub.slice(1)) tables.push(b);
          }
        } else hidden.push(k);
        continue;
      }
      hidden.push(k);
    } catch {
      hidden.push(k);
    }
  }

  // Suffix groups: scalar fields named "base.suffix" sharing bases make tables (rows by suffix)
  const blocks: Block[] = [];
  const rest = suffixTables(fields, x, ctx, blocks);
  if (rest.length > 0) blocks.unshift({ type: "fields", rows: rest });
  if (naLine !== undefined) blocks.push(naLine);
  // (one at a time: an object can hold more tables than a call takes arguments)
  for (const b of tables) blocks.push(b);
  for (const b of lists) blocks.push(b);
  // (a hint for the programmer, in English: not translated, left out of format's text; print writes it after)
  if (hidden.length > 0 && g.depth === 0) blocks.push({ type: "note", developer: true, text: `Not shown: ${hidden.join(", ")} (format(x, { full: true }) shows them)` });
  return blocks;
}

// Properties whose own keys are the names of coefficients, variables or groups of the user's model, not properties of
// the result: rq's, rlm's and polr's coefficients, clm's alpha, beta and zeta, the levels of each factor, ...
const NAMED_BY_USER = new Set(["coefficients", "alpha", "beta", "zeta", "factorLevels", "xlevels", "contrasts"]);
/** Whether the keys of property k of x are the user's names (betareg's coefficients are { mean, precision }) */
const namedByUser = (x: Obj, k: string): boolean => (NAMED_BY_USER.has(k) && x.meanNames === undefined && !(k === "coefficients" && fixedColumns(x))) || (k === "coef" && isStrArray(x.free));
/** Coefficients that are properties of the result: clmConvergence's columns (its rows are the names) and rmst2's three models */
const fixedColumns = (x: Obj): boolean => isObj(x.coefficients) && ((isStrArray(x.rows) && isNumArray(x.coefficients.stdErr)) || isObj(x.coefficients.rmtlRatio));

/** The message keys of the units of dataUsage (with "1" for one unit) */
const UNIT_KEYS: Readonly<Record<DataUsageUnit, string>> = {
  row: "usageUnitRow",
  pair: "usageUnitPair",
  block: "usageUnitBlock",
  study: "usageUnitStudy",
  subject: "usageUnitSubject",
  series: "usageUnitSeries",
  cell: "usageUnitCell",
  group: "usageUnitGroup",
};
/** The message keys of the reasons of dataUsage's drops, in the order they are shown (weights of 0 last: those rows
 * stay in a fit's rows) */
const REASON_KEYS: Readonly<Record<DataDropReason, string>> = {
  missing: "usageMissing",
  missingLabel: "usageMissingLabel",
  notInLevels: "usageNotInLevels",
  nonFinite: "usageNonFinite",
  invalidValue: "usageInvalidValue",
  incompletePair: "usageIncompletePair",
  incompleteBlock: "usageIncompleteBlock",
  emptyGroup: "usageEmptyGroup",
  noEvents: "usageNoEvents",
  unmatched: "usageUnmatched",
  missingWeight: "usageMissingWeight",
  zeroWeight: "usageZeroWeight",
};
/** The reasons that name their variable (the weights): shown without it */
const NAMED_BY_REASON = new Set<DataDropReason>(["missingWeight", "zeroWeight"]);

/** The counts of a result's field dataUsage (1.46.0), when it has that shape (a property of the user's data does not count) */
export function dataUsageOf(x: Obj): DataUsage | undefined {
  if (isMarkedData(x) || !Object.hasOwn(x, "dataUsage")) return undefined;
  const u = x.dataUsage;
  if (!isObj(u) || !Object.hasOwn(UNIT_KEYS, u.unit as string) || typeof u.nUsed !== "number" || !Array.isArray(u.dropped)) return undefined;
  const ok = u.dropped.every((d: unknown) => isObj(d) && Object.hasOwn(REASON_KEYS, d.reason as string) && typeof d.count === "number");
  return ok ? (u as unknown as DataUsage) : undefined;
}

/**
 * The line of a result's counts (dataUsage, 1.46.0), in the words of the locale: "n = 48 (2 rows left out for missing
 * values: 1 row in x, 1 row in group)", "n = 50 (none left out)". The number used comes first (with its unit unless the
 * units are rows), then the units left out by reason, each with the variables that left them out (their counts when
 * there are several). Only the counts at the top are shown (not the parts: the samples, groups, fits or subjects).
 */
export function usageLine(u: DataUsage): Block {
  const units = (n: number): Text => ({ msg: `${UNIT_KEYS[u.unit]}${n === 1 ? "1" : ""}`, params: { n: String(n) } });
  const sep = (items: Text[], key: string): Text => (items.length === 1 ? items[0]! : { join: items.flatMap((t, i) => (i === 0 ? [t] : [{ msg: key }, t])), sep: "" });
  const vars = (d: DataDrop): Text => sep(d.variables ?? [d.variable!], "usageVarSep");
  const n: Text = u.unit === "row" ? { msg: "usageN", params: { n: String(u.nUsed) } } : { msg: "usageNUnit", params: { units: units(u.nUsed) } };
  let detail: Text = { msg: "usageNone" };
  if (u.dropped.length > 0) {
    // by reason, in the order of REASON_KEYS (each drop is one reason and one set of variables, in the order given)
    const byReason = new Map<DataDropReason, DataDrop[]>();
    for (const reason of Object.keys(REASON_KEYS) as DataDropReason[]) {
      const drops = u.dropped.filter((d) => d.reason === reason);
      if (drops.length > 0) byReason.set(reason, drops);
    }
    const reasons = [...byReason].map(([reason, drops]): Text => {
      const drop: Text = { msg: REASON_KEYS[reason], params: { units: units(drops.reduce((a, d) => a + d.count, 0)) } };
      if (NAMED_BY_REASON.has(reason) || drops.every((d) => d.variable === undefined)) return drop;
      // one set of variables: the variables alone (the count is the reason's); several: each with its count
      const list = drops.length === 1 ? vars(drops[0]!) : sep(drops.map((d): Text => (d.variable === undefined ? units(d.count) : { msg: "usageVar", params: { vars: vars(d), units: units(d.count) } })), "usageItemSep");
      return { msg: "usageDetail", params: { drop, vars: list } };
    });
    detail = sep(reasons, "usageReasonSep");
  }
  return { type: "line", text: { msg: "usageLine", params: { n, detail } } };
}

/** Names given explicitly for a matrix's rows or columns (rowNames, colNames), when their length fits */
function explicitNames(x: Obj, key: string, n: number): string[] | undefined {
  const v = x[key];
  return isStrArray(v) && v.length === n ? v : undefined;
}

// Analysis-of-variance and model-comparison tables (R's class "anova": anova, drop1, step, the comparisons of fits):
// R's print.anova leaves a missing cell empty (the first model's test, drop1's "<none>" row, the residuals' F), where
// rStats.js printed NaN or NA (1.45.1). They are recognised by their columns: two rows or more, a degrees-of-freedom
// column beside a p-value or AIC column, and no estimate column (a coefficient table with df, as lmerTest's, keeps
// its NaN; so do the one-row fit summaries with AIC and df).
const DF_COLUMN = /^\s*(?:Df|df|Res\.Df|Resid\. Df|Resid\. df|residDf|dfResidual|npar|no\.par|enp)\s*$/;
const ESTIMATE_COLUMN = /^(?:estimate|Estimate|TE|coef|stdError|se|seTE|Std\. Error)$/;
export function anovaColumns(keys: readonly string[], rows: number): boolean {
  return rows >= 2 && keys.some((k) => DF_COLUMN.test(k)) && keys.some((k) => isPName(k) || k === "AIC" || k === "aic") &&
    !keys.some((k) => ESTIMATE_COLUMN.test(k));
}
/** A missing cell of an analysis-of-variance table: NaN, null, undefined or the string "NA" (nlsAnova, polrAnova) */
const missingCell = (v: unknown): boolean => v === null || v === undefined || v === "NA" || (typeof v === "number" && Number.isNaN(v));

/** Whether property k of x holds p-values: by its name, and for a plain "p" by what stands beside it (sense.ts) */
const isPValueName = (x: Obj, k: string): boolean => isPName(k) && labelOf(x, k).sense !== "symbolP";

function cell(v: unknown, ctx: Ctx, p: boolean): Text {
  if (typeof v === "number") return p && !Number.isNaN(v) ? ctx.pval(v) : ctx.num(v);
  return scalarText(v, ctx);
}

/** Whether the numbers of v are all in [0, 1] or missing (a column or a row that can be shown as p-values) */
function probabilities(v: unknown): boolean {
  if (!Array.isArray(v) && !ArrayBuffer.isView(v)) return true;
  return Array.from(v as ArrayLike<unknown>).every((y) => typeof y !== "number" || Number.isNaN(y) || (y >= 0 && y <= 1));
}

/** netmeta with its estimates shown as ratios (`sm` "OR"): the contrasts of the data beside them stay on the log scale */
const logRatios = (x: Obj): boolean => typeof x.sm === "string" && RATIO_MEASURES.has(x.sm) && isObj(x["TE.common"]);

/** A table of parallel columns */
export function columnsBlock(x: Obj, keys: readonly string[], n: number, rowNames: string[] | undefined, ctx: Ctx, title?: Text): TableBlock {
  // (the user's data shows its own names: a column "df" or "p" is neither translated nor printed as a p-value)
  const data = isMarkedData(x);
  const cols = keys.map((k) => ({ k, v: x[k] as ArrayLike<unknown>, p: !data && isPValueName(x, k) && probabilities(x[k]) }));
  const blank = !data && anovaColumns(keys, n);
  return {
    type: "table",
    ...(title !== undefined && { title }),
    columns: keys.map((k): Text => (data ? k : k === "TE" && logRatios(x) ? { term: `ln${x.sm as string}` } : labelOf(x, k))),
    rowNames: rowNames ?? Array.from({ length: n }, (_, i) => String(i + 1)),
    cells: Array.from({ length: n }, (_, i) => cols.map((c) => (blank && missingCell(c.v[i]) ? "" : cell(c.v[i], ctx, c.p)))),
  };
}

export function matrixBlock(v: readonly ArrayLike<number>[], rowNames: readonly string[] | undefined, colNames: readonly string[] | undefined, ctx: Ctx, title?: string | Label): TableBlock {
  const c = v[0]!.length;
  // (a matrix named as p-values, all in [0, 1])
  // (a matrix "P" is a permutation, or kalmanLike's covariance, never p-values)
  const name = typeof title === "string" ? title : title?.label;
  const p = name !== undefined && name !== "P" && isPName(name) && v.every(probabilities);
  // (an analysis-of-variance table as a named matrix, clmAnova's: its missing cells empty, as R's print.anova)
  const blank = colNames !== undefined && anovaColumns(colNames, v.length);
  return {
    type: "table",
    ...(title !== undefined && { title: typeof title === "string" ? { label: title } : title }),
    columns: colNames !== undefined ? colNames.map((s) => s) : Array.from({ length: c }, (_, j) => `[,${j + 1}]`),
    rowNames: rowNames !== undefined ? [...rowNames] : v.map((_, i) => `[${i + 1},]`),
    // (a matrix of p-values leaves the cells not computed blank, as R's pairwise tests print "-")
    cells: v.map((r) => Array.from(r, (y) => (blank && Number.isNaN(y) ? "" : p && Number.isNaN(y) ? "-" : p ? ctx.pval(y) : ctx.num(y)))),
  };
}

/** A table from an object: an analysis-of-variance table, a named matrix, or a table given by columns */
export function objectTable(v: Obj, ctx: Ctx, title?: string | Label): TableBlock | undefined {
  const t: Text | undefined = typeof title === "string" ? { label: title } : title;
  if (isStrArray(v.colNames) && isMatrix(v.table)) {
    const rows = v.table;
    const rn = isStrArray(v.rowNames) ? v.rowNames : undefined;
    // (the rows are the table's rows, or its columns when the names say so)
    const byRow = rows[0]!.length === v.colNames.length;
    const cells = byRow ? rows.map((r) => Array.from(r)) : Array.from({ length: rows[0]!.length }, (_, i) => rows.map((r) => r[i]!));
    const ps = (v.colNames as string[]).map(isPName);
    return {
      type: "table",
      ...(t !== undefined && { title: t }),
      columns: (v.colNames as string[]).map((c): Text => ({ label: c })),
      ...(rn !== undefined && rn.length === cells.length && { rowNames: rn }),
      cells: cells.map((r) => r.map((y, j) => (Number.isNaN(y) ? "" : ps[j] ? ctx.pval(y) : ctx.num(y)))),
    };
  }
  // Labelled tables may contain text cells too (summary.ca's first column contains point names and its displayed
  // numbers are pre-rounded strings). Numeric matrices keep the namedMatrix path: their column names are data labels,
  // not translatable property names (as for nlsSummary and nlsConfint).
  const tableRows = v.rows, tableColumns = v.cols, tableValues = v.values;
  if (isStrArray(tableRows) && isStrArray(tableColumns) && Array.isArray(tableValues) &&
      tableValues.length === tableRows.length &&
      tableValues.some((row) => Array.isArray(row) && row.some((y) => typeof y === "string")) &&
      tableValues.every((row) => Array.isArray(row) && row.length === tableColumns.length &&
        row.every((y) => y === null || y === undefined || isScalar(y)))) {
    let rowNames = tableRows;
    let columns = tableColumns;
    let values = tableValues as unknown[][];
    // Correspondence-analysis summaries store the actual point labels in a leading "name" column.
    if (columns[0] === "name" && values.every((row) => typeof row[0] === "string")) {
      rowNames = values.map((row) => row[0] as string);
      columns = columns.slice(1);
      values = values.map((row) => row.slice(1));
    }
    return {
      type: "table",
      ...(t !== undefined && { title: t }),
      columns: [...columns],
      rowNames: [...rowNames],
      cells: values.map((row) => row.map((y, j) => (y === null || y === undefined ? "" : cell(y, ctx, isPName(columns[j]!) && probabilities([y]))))),
    };
  }
  const m = namedMatrix(v);
  if (m !== undefined) return { ...matrixBlock(m.rows, m.rowNames, m.colNames, ctx), ...(t !== undefined && { title: t }) };
  const cols = columnTable(v);
  if (cols !== undefined && cols.keys.some((k) => isNumArray(v[k]) || isStrArray(v[k]))) {
    // (in the user's data a column "names" or "levels" is a column, not the row names; 1.44.2)
    const names = isMarkedData(v) ? undefined : namesByLength(v).get(cols.n);
    const namedKeys = names !== undefined ? cols.keys.filter((k) => k !== names.key) : cols.keys;
    // Public result aliases (for example TukeyHSD's pAdjusted of pAdj) are one value, not two table columns.
    // Keep both when they differ; omit only the declared alias when its primary column is present and identical
    // (of a pair declared both ways, stdError and stdErr, the later column: both were omitted; 1.47.0's review)
    const keys = namedKeys.filter((k) => {
      const primary = ALIASES[k];
      return primary === undefined || !namedKeys.includes(primary) ||
        (ALIASES[primary] === k && namedKeys.indexOf(primary) > namedKeys.indexOf(k)) ||
        !isNumArray(v[k]) || !isNumArray(v[primary]) || !sameArray(v[k] as ArrayLike<number>, v[primary] as ArrayLike<number>);
    });
    if (keys.length === 0) return undefined;
    return columnsBlock(v, keys, cols.n, names?.names, ctx, t);
  }
  return undefined;
}

/** A table from an array of row objects (the union of their keys; nested values shortly) */
export function rowsBlock(rows: readonly Obj[], ctx: Ctx, title?: string | Label): TableBlock {
  const keys: string[] = [];
  for (const r of rows) for (const k of Object.keys(r)) if (!keys.includes(k) && typeof r[k] !== "function") keys.push(k);
  const data = isMarkedData(rows);
  const ps = keys.map((k) => !data && rows.every((r) => probabilities([r[k]]) && (r[k] === undefined || isPValueName(r, k))));
  const blank = !data && anovaColumns(keys, rows.length);
  return {
    type: "table",
    ...(title !== undefined && { title: typeof title === "string" ? { label: title } : title }),
    columns: keys.map((k): Text => (data ? k : rows.length > 0 ? labelOf(rows[0]!, k) : { label: k })),
    cells: rows.map((r) => keys.map((k, j) => (r[k] === undefined || (blank && missingCell(r[k])) ? "" : cell(r[k], ctx, ps[j]!)))),
  };
}

/**
 * Scalars named "base.suffix" (meta's TE.common, lower.random, pval.Q) grouped by suffix: suffixes sharing two or more
 * bases make one table (a plain scalar named as the suffix, as tau2 beside lower.tau2, is its estimate). Returns the
 * fields left.
 */
function suffixTables(fields: { label: Text; value: Text }[], x: Obj, ctx: Ctx, out: Block[]): { label: Text; value: Text }[] {
  const re = /^([A-Za-z][A-Za-z0-9]*)\.([A-Za-z][A-Za-z0-9]*)$/;
  const bySuffix = new Map<string, Map<string, string>>();
  for (const f of fields) {
    const k = typeof f.label === "object" && "label" in f.label ? f.label.label : undefined;
    const m = k !== undefined && typeof x[k] === "number" ? re.exec(k) : null;
    if (m === null) continue;
    const s = bySuffix.get(m[2]!) ?? new Map<string, string>();
    s.set(m[1]!, k!);
    bySuffix.set(m[2]!, s);
  }
  // clusters of suffixes that share at least two bases
  const suffixes = [...bySuffix.keys()];
  const clusters: string[][] = [];
  for (const s of suffixes) {
    const bases = new Set(bySuffix.get(s)!.keys());
    const own = typeof x[s] === "number";
    const c = clusters.find((cl) => (typeof x[cl[0]!] === "number") === own && cl.some((t) => [...bySuffix.get(t)!.keys()].filter((b) => bases.has(b)).length >= 2));
    if (c !== undefined) c.push(s);
    else clusters.push([s]);
  }
  const taken = new Set<string>();
  for (const cl of clusters) {
    if (cl.length < 2) continue;
    const withValue = cl.some((s) => typeof x[s] === "number");
    const bases: string[] = withValue ? ["estimate"] : [];
    for (const s of cl) for (const b of bySuffix.get(s)!.keys()) if (!bases.includes(b)) bases.push(b);
    const cells = cl.map((s) =>
      bases.map((b) => {
        if (b === "estimate" && withValue) {
          if (typeof x[s] !== "number") return "";
          taken.add(s);
          return ctx.num(x[s] as number);
        }
        const k = bySuffix.get(s)!.get(b);
        if (k === undefined) return "";
        taken.add(k);
        return cell(x[k], ctx, isPName(b));
      }),
    );
    out.push({ type: "table", columns: bases.map((b) => ({ label: b })), rowNames: cl.map((s) => ({ label: s })), cells });
  }
  return fields.filter((f) => !(typeof f.label === "object" && "label" in f.label && taken.has(f.label.label)));
}
