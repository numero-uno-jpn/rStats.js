// From a result object to the blocks of the intermediate form: layouts for the families that have one (tests, fitted
// models with a coefficient table, analysis-of-variance tables), recognised by their shape, and a generic walk for
// everything else. Nothing is tagged on the results: any plain object can be formatted. Written for rStats.js (no
// ported code).
import type { Block, Text } from "./ir.js";
import { formatNumber, P_FLOOR } from "./number.js";

export interface WalkOptions {
  /** Significant digits of numbers (default 4) */
  digits: number;
  /** Show long vectors and nested objects too (default false: they are listed under "not shown") */
  full: boolean;
  /** Add the properties' explanations where the locale has them (default false) */
  explain: boolean;
}

type Obj = Record<string, unknown>;

/** Names whose values are labels of other properties: used by the layouts, not shown on their own */
const NAME_KEYS = new Set(["statisticName", "parameterName", "estimateNames", "nullValueName", "coefNames", "colNames", "rowNames", "columnNames"]);
/** Pairs that hold the same value under two names (the second is not shown when it equals the first) */
const ALIASES: Readonly<Record<string, string>> = { stdError: "stdErr", stdErr: "stdError", PVAL: "pValue", STATISTIC: "statistic", nObs: "nobs", AIC: "aic", BIC: "bic", logLik: "loglik" };

const isObj = (v: unknown): v is Obj => v !== null && typeof v === "object" && !Array.isArray(v) && !ArrayBuffer.isView(v);
const isNumArray = (v: unknown): v is number[] => (Array.isArray(v) || ArrayBuffer.isView(v)) && Array.from(v as ArrayLike<unknown>).every((x) => typeof x === "number");
const isMatrix = (v: unknown): v is number[][] => Array.isArray(v) && v.length > 0 && v.every((r) => isNumArray(r));

/** A short vector shown on one line; a longer one only with `full` */
const SHORT = 10;

export function walk(x: unknown, o: WalkOptions): Block[] {
  const num = (v: number): string => formatNumber(v, o.digits);
  const pval = (p: number): Text => (p < P_FLOOR ? { msg: "pLess", params: { value: num(P_FLOOR) } } : num(p));
  if (isMatrix(x)) return [{ type: "table", columns: x[0]!.map((_, j) => String(j + 1)), rowNames: x.map((_, i) => String(i + 1)), cells: x.map((r) => Array.from(r, num)) }];
  if (isNumArray(x)) return [{ type: "line", text: Array.from(x, num).join("  ") }];
  if (!isObj(x)) return [{ type: "line", text: scalar(x, num) }];
  const blocks: Block[] = [];
  const used = new Set<string>();
  if (isHtest(x)) htestLayout(x, blocks, used, num, pval);
  else if (isAnovaTable(x)) {
    blocks.push(table(x, num));
    for (const k of ["colNames", "rowNames", "table"]) used.add(k);
  } else if (isModel(x)) modelLayout(x, blocks, used, num, pval);
  generic(x, blocks, used, o, num, 0, isHtest(x) || isModel(x), isModel(x) && !o.full ? MODEL_FIELDS : undefined);
  const warnings = Array.isArray(x.warnings) ? (x.warnings as unknown[]).filter((w): w is string => typeof w === "string") : [];
  if (warnings.length > 0) blocks.push({ type: "list", title: { msg: "warnings" }, items: warnings });
  if (o.explain && isHtest(x)) blocks.push(htestExplanations(x));
  return blocks;
}

// ---------------------------------------------------------------------------------------------------------------
// Families recognised by their shape

/** A test: a statistic, a p-value and a method (R's htest) */
const isHtest = (x: Obj): boolean => typeof x.pValue === "number" && typeof x.method === "string" && (typeof x.statistic === "number" || x.statistic === undefined);

/** An analysis-of-variance or other table given as column names, row names and rows */
const isAnovaTable = (x: Obj): boolean => Array.isArray(x.colNames) && Array.isArray(x.table) && isMatrix(x.table);

/** A fitted model: coefficients with their names (a coefficient table where there is one) */
const isModel = (x: Obj): boolean => Array.isArray(x.coefNames) && (isNumArray(x.coefficients) || isObj(x.coefTable));

function htestLayout(x: Obj, blocks: Block[], used: Set<string>, num: (v: number) => string, pval: (p: number) => Text): void {
  for (const k of ["method", "statistic", "statisticName", "parameter", "parameterName", "pValue", "alternative", "nullValue", "nullValueName", "confInt", "confLevel", "estimate", "estimateNames"]) used.add(k);
  blocks.push({ type: "title", text: { term: x.method as string } });
  // "t = 3.327, df = 14, p-value = 0.004987"
  const parts: Text[] = [];
  if (typeof x.statistic === "number") parts.push(`${(x.statisticName as string | undefined) ?? "statistic"} = ${num(x.statistic)}`);
  if (typeof x.parameter === "number") parts.push(`${(x.parameterName as string | undefined) ?? "parameter"} = ${num(x.parameter)}`);
  else if (isNumArray(x.parameter)) parts.push(`${(x.parameterName as string | undefined) ?? "parameter"} = ${x.parameter.map(num).join(", ")}`);
  parts.push({ join: [{ label: "pValue" }, " = ", pval(x.pValue as number)], sep: "" });
  blocks.push({ type: "line", text: { join: parts, sep: ", " } });
  if (typeof x.alternative === "string") {
    const alt = x.alternative;
    if (typeof x.nullValueName === "string" && typeof x.nullValue === "number")
      blocks.push({ type: "line", text: { msg: `alternative.${alt}`, params: { name: { term: x.nullValueName }, value: num(x.nullValue) } } });
    else blocks.push({ type: "line", text: { msg: `alternative.${alt}.plain` } });
  }
  if (isNumArray(x.confInt) && x.confInt.length === 2) {
    const level = typeof x.confLevel === "number" ? num(100 * x.confLevel) : "95";
    blocks.push({ type: "fields", title: { msg: "confInt", params: { level } }, rows: [{ label: "", value: x.confInt.map(num).join("  ") }] });
  }
  const est = x.estimate;
  if (typeof est === "number" || isNumArray(est)) {
    const values = typeof est === "number" ? [est] : Array.from(est);
    const names = Array.isArray(x.estimateNames) ? (x.estimateNames as string[]) : typeof x.estimateNames === "string" ? [x.estimateNames] : [];
    blocks.push({ type: "fields", title: { msg: "estimates" }, rows: values.map((v, i) => ({ label: names[i] !== undefined ? { term: names[i]! } : { label: "estimate" }, value: num(v) })) });
  }
}

/** The explanations of the properties a test's layout shows */
function htestExplanations(x: Obj): Block {
  const shown = ["statistic", "parameter", "pValue", "alternative", "confInt", "estimate"].filter((k) => x[k] !== undefined);
  return { type: "fields", title: { msg: "explanations" }, rows: shown.map((k) => ({ label: { label: k }, value: { explain: k, family: "htest" } })) };
}

function modelLayout(x: Obj, blocks: Block[], used: Set<string>, num: (v: number) => string, pval: (p: number) => Text): void {
  const names = x.coefNames as string[];
  used.add("coefNames");
  if (typeof x.formula === "string") {
    blocks.push({ type: "line", text: { msg: "formula", params: { formula: x.formula } } });
    used.add("formula");
  }
  if (typeof x.family === "string" && typeof x.link === "string") {
    blocks.push({ type: "line", text: { msg: "familyLink", params: { family: x.family, link: x.link } } });
    used.add("family").add("link");
  }
  if (isObj(x.coefTable)) {
    const cols = Object.keys(x.coefTable).filter((k) => isNumArray((x.coefTable as Obj)[k]));
    const cells = names.map((_, i) => cols.map((c) => {
      const v = ((x.coefTable as Obj)[c] as number[])[i]!;
      return /^p/i.test(c) ? pval(v) : num(v);
    }));
    blocks.push({ type: "table", title: { msg: "coefficients" }, columns: cols.map((c) => ({ label: c })), rowNames: names, cells });
    used.add("coefTable").add("coefficients");
  } else if (isNumArray(x.coefficients)) {
    blocks.push({ type: "table", title: { msg: "coefficients" }, columns: [{ label: "estimate" }], rowNames: names, cells: Array.from(x.coefficients, (v) => [num(v)]) });
    used.add("coefficients");
  }
  if (isObj(x.fStatistic) && typeof x.fPValue === "number") {
    const f = x.fStatistic;
    blocks.push({ type: "line", text: { msg: "fStatistic", params: { value: num(f.value as number), numdf: num(f.numdf as number), dendf: num(f.dendf as number), p: pval(x.fPValue) } } });
    used.add("fStatistic").add("fPValue");
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The generic walk

/** The scalars a fitted model shows without `full` (the rest is listed by name) */
const MODEL_FIELDS = new Set(["dfResidual", "sigma", "rSquared", "adjRSquared", "deviance", "nullDeviance", "dfNull", "aic", "bic", "loglik", "logLik", "nObs", "nobs", "converged", "iter", "rss", "theta", "scale", "dispersion"]);

function generic(x: Obj, blocks: Block[], used: Set<string>, o: WalkOptions, num: (v: number) => string, depth: number, brief: boolean, only?: ReadonlySet<string>): void {
  const rows: { label: Text; value: Text }[] = [];
  const hidden: string[] = [];
  const shownNumbers = new Map<string, unknown>();
  const coefNames = Array.isArray(x.coefNames) ? (x.coefNames as string[]) : undefined;
  for (const [k, v] of Object.entries(x)) {
    if (used.has(k) || k === "warnings" || NAME_KEYS.has(k) || v === undefined || typeof v === "function") continue;
    // the same value under another name already shown
    const alias = ALIASES[k];
    if (alias !== undefined && shownNumbers.has(alias) && shownNumbers.get(alias) === v) continue;
    if (only !== undefined && !only.has(k)) {
      hidden.push(k);
      continue;
    }
    if (typeof v === "number" || typeof v === "string" || typeof v === "boolean") {
      if (brief && depth === 0 && typeof v === "string" && v.length > 80) continue;
      rows.push({ label: { label: k }, value: typeof v === "boolean" ? { msg: v ? "yes" : "no" } : typeof v === "number" ? num(v) : v });
      shownNumbers.set(k, v);
      continue;
    }
    if (isNumArray(v)) {
      const a = Array.from(v);
      if (a.length === 0) continue;
      if ((a.length <= SHORT && !brief) || o.full) {
        if (coefNames !== undefined && a.length === coefNames.length && a.length > 1) {
          blocks.push({ type: "table", title: { label: k }, columns: [{ label: k }], rowNames: coefNames, cells: a.map((y) => [num(y)]) });
        } else rows.push({ label: { label: k }, value: a.map(num).join(", ") });
      } else hidden.push(k);
      continue;
    }
    if (Array.isArray(v) && v.length > 0 && v.every((y) => typeof y === "string" || typeof y === "boolean")) {
      if ((v.length <= SHORT && !brief) || o.full) rows.push({ label: { label: k }, value: v.map(String).join(", ") });
      else hidden.push(k);
      continue;
    }
    if (isMatrix(v)) {
      if (((v.length <= 20 && v[0]!.length <= 10) && !brief) || o.full) blocks.push({ type: "table", title: { label: k }, columns: v[0]!.map((_, j) => String(j + 1)), rowNames: v.map((_, i) => String(i + 1)), cells: v.map((r) => Array.from(r, num)) });
      else hidden.push(k);
      continue;
    }
    if (isObj(v)) {
      if (isAnovaTable(v) && (!brief || o.full)) {
        blocks.push({ ...table(v, num), title: { label: k } });
        continue;
      }
      const cols = columnTable(v);
      if (cols !== undefined && ((cols.n <= 50 && !brief) || o.full)) {
        const rowNames = coefNames !== undefined && coefNames.length === cols.n ? coefNames : undefined;
        blocks.push({ type: "table", title: { label: k }, columns: cols.keys.map((c) => ({ label: c })), ...(rowNames !== undefined && { rowNames }), cells: Array.from({ length: cols.n }, (_, i) => cols.keys.map((c) => num((v[c] as number[])[i]!))) });
        continue;
      }
      const small = Object.values(v).every((y) => typeof y === "number" || typeof y === "string" || typeof y === "boolean");
      if ((small && Object.keys(v).length <= 8) || (o.full && depth < 2)) {
        const sub: Block[] = [];
        generic(v, sub, new Set(), o, num, depth + 1, false);
        if (sub.length > 0) blocks.push({ type: "fields", title: { label: k }, rows: [] }, ...sub);
      } else hidden.push(k);
      continue;
    }
    if (Array.isArray(v) && v.length > 0 && v.every(isObj)) {
      const keys = Object.keys(v[0] as Obj);
      const uniform = v.every((r) => Object.keys(r as Obj).length === keys.length && keys.every((c) => ["number", "string", "boolean"].includes(typeof (r as Obj)[c])));
      if (uniform && ((v.length <= 30 && !brief) || o.full)) {
        blocks.push({ type: "table", title: { label: k }, columns: keys.map((c) => ({ label: c })), cells: v.map((r) => keys.map((c) => scalar((r as Obj)[c], num))) });
      } else hidden.push(k);
      continue;
    }
    hidden.push(k);
  }
  if (rows.length > 0) blocks.push({ type: "fields", rows });
  if (hidden.length > 0 && depth === 0) blocks.push({ type: "note", text: { msg: "notShown", params: { names: hidden.join(", ") } } });
}

/** An object whose values are numeric arrays of one length (a table given by columns) */
function columnTable(v: Obj): { keys: string[]; n: number } | undefined {
  const keys = Object.keys(v);
  if (keys.length === 0 || !keys.every((k) => isNumArray(v[k]))) return undefined;
  const n = (v[keys[0]!] as number[]).length;
  return keys.every((k) => (v[k] as number[]).length === n) && n > 0 ? { keys, n } : undefined;
}

function table(x: Obj, num: (v: number) => string): Extract<Block, { type: "table" }> {
  const rows = x.table as number[][];
  const columns = (x.colNames as string[]).map((c): Text => ({ label: c }));
  const rowNames = Array.isArray(x.rowNames) ? (x.rowNames as string[]) : undefined;
  return { type: "table", columns, ...(rowNames !== undefined && { rowNames }), cells: rows.map((r) => Array.from(r, (v) => (Number.isNaN(v) ? "" : num(v)))) };
}

function scalar(v: unknown, num: (v: number) => string): Text {
  if (typeof v === "number") return num(v);
  if (typeof v === "boolean") return { msg: v ? "yes" : "no" };
  if (v === null || v === undefined) return "";
  return String(v);
}
