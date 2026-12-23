// The formula interfaces of coxph, survfit, survreg and coxZph (1.22.0): `Surv(time, status) ~ x + strata(g) +
// cluster(id)`, read into the arrays of the matrix interfaces.
//
// Written for rStats.js (no ported code) from oracle/formula-behaviour.md (log 3) and the help pages of Surv,
// strata, cluster, coxph, survfit.formula, survreg and cox.zph. Surv's status may be 0/1, 1/2 (2 the event, when
// every value is 1 or 2), logical, or an expression (`status == 2`); two arguments are (time, event), three
// (start, stop, event) of counting-process data. strata() terms are taken out of the model matrix and give the
// strata (labels "sex=1", "sex=1, ph.ecog=0" in the order of the first variable, then the next, only the
// combinations present); cluster() terms are taken out and give the clusters. The other terms are those of any
// formula (calls, factors, the dot without Surv's variables), coded with an intercept that the Cox model then drops.

import { formatR } from "../htest/core/simulate.js";
import { compareLabels, type GroupLabel } from "../htest/groups.js";
import { naLabels } from "../internal/missing.js";
import { numberLevels, type LevelsOption } from "../internal/levels.js";
import { currentUsage } from "../internal/dataUsage.js";
import { INVALID_STATUS, readEvent, SURV_EVENT_TYPE } from "../internal/eventCode.js";
import { dotColumns, expandDot, formulaVariables, parseFormula, termsOf, type FormulaNode, type ParsedFormula } from "./formula.js";
import { evalExpr, deparseExpr, type Expr, type Value } from "./formulaExpr.js";
import type { DataFrame } from "./modelFrame.js";
import { design, type Design, type DesignContrast } from "./modelMatrix.js";
import { attachFormulaInfo, formulaModelInfo } from "./formulaPredict.js";

type Call = Extract<Expr, { t: "call" }>;

/** The value labels of a value, and its rows' level indices (−1 missing), levels sorted as R's factor() */
export function levelsOf(v: Value): { levels: string[]; codes: number[]; unlisted?: boolean[] } {
  switch (v.k) {
    case "fac":
      return { levels: v.levels, codes: v.codes, ...(v.unlisted === undefined ? {} : { unlisted: v.unlisted }) };
    case "str": {
      const levels = [...new Set(v.v.filter((s): s is string => s !== null))].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      const pos = new Map(levels.map((l, i) => [l, i]));
      return { levels, codes: v.v.map((s) => (s === null ? -1 : pos.get(s)!)) };
    }
    case "lgl": {
      const levels = ["FALSE", "TRUE"].filter((l) => v.v.some((b) => b !== null && (b ? "TRUE" : "FALSE") === l));
      return { levels, codes: v.v.map((b) => (b === null ? -1 : levels.indexOf(b ? "TRUE" : "FALSE"))) };
    }
    case "num": {
      const x = numberLevels(v.v);
      const distinct = [...new Set(x.filter((t) => !Number.isNaN(t)))].sort((a, b) => a - b);
      const pos = new Map(distinct.map((d, i) => [d, i]));
      return { levels: distinct.map(formatR), codes: x.map((t) => (Number.isNaN(t) ? -1 : pos.get(t)!)) };
    }
    case "mat":
      throw new TypeError("a variable of several columns cannot define strata");
  }
}

/**
 * The crossing of several labelled variables: per row the index of its combination (−1 missing) and the names of
 * the combinations present, "a=1, b=x", ordered by the first variable, then the next
 */
export function crossLabels(parts: readonly { prefix: string; levels: string[]; codes: number[] }[], n: number): { codes: number[]; names: string[] } {
  const keyOf = (i: number): number[] | undefined => {
    const k = parts.map((p) => p.codes[i]!);
    return k.some((c) => c < 0) ? undefined : k;
  };
  const present = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const k = keyOf(i);
    if (k !== undefined) present.set(k.join(","), k);
  }
  const combos = [...present.values()].sort((a, b) => {
    for (let j = 0; j < a.length; j++) if (a[j] !== b[j]) return a[j]! - b[j]!;
    return 0;
  });
  const index = new Map(combos.map((c, i) => [c.join(","), i]));
  const names = combos.map((c) => c.map((code, j) => `${parts[j]!.prefix}${parts[j]!.levels[code]}`).join(", "));
  const codes = Array.from({ length: n }, (_, i) => {
    const k = keyOf(i);
    return k === undefined ? -1 : index.get(k.join(","))!;
  });
  return { codes, names };
}

/** strata(a, b): the crossing labelled "a=1, b=x" (R's strata() levels) */
function strataValue(e: Call, data: DataFrame, n: number, levels?: LevelsOption): { levels: string[]; codes: number[]; unlisted?: boolean[]; short?: string[] } {
  const ctx = { data: data as Record<string, ArrayLike<unknown>>, n, state: {}, predicting: false, warnings: [] as string[], ...(levels === undefined ? {} : { levels }) };
  const values = e.args.filter((a) => a.name === undefined).map((a) => ({ a, v: evalExpr(a.value, ctx) }));
  const parts = values.map(({ a, v }) => ({ prefix: `${deparseExpr(a.value)}=`, ...levelsOf(v) }));
  if (parts.length === 0) throw new RangeError("strata() needs at least one variable");
  const { codes, names } = crossLabels(parts, n);
  // R's strata() labels by the levels alone when every variable is a factor or character (its shortlabel)
  const short = values.every(({ v }) => v.k === "fac" || v.k === "str") ? crossLabels(parts.map((q) => ({ ...q, prefix: "" })), n).names : undefined;
  // a row is "notInLevels" when a value of one of the crossed variables is not among its given levels
  const flagged = parts.filter((q) => q.unlisted !== undefined);
  const unlisted = flagged.length === 0 ? undefined : Array.from({ length: n }, (_, i) => flagged.some((q) => q.unlisted![i]!));
  return { levels: names, codes, ...(unlisted === undefined ? {} : { unlisted }), ...(short === undefined ? {} : { short }) };
}

/** The (time, status, start) of a Surv() call on the data, status 0/1 (NaN missing) */
function survValues(e: Call, data: DataFrame, n: number, warnings: string[] = [], levels?: LevelsOption): { time: number[]; status: number[]; start?: number[]; statusUnlisted?: boolean[] } {
  const ctx = { data: data as Record<string, ArrayLike<unknown>>, n, state: {}, predicting: false, warnings: [] as string[], ...(levels === undefined ? {} : { levels }) };
  const named: Record<string, Expr> = {};
  const positional: Expr[] = [];
  for (const a of e.args) {
    if (a.name === undefined) positional.push(a.value);
    else {
      const f = ["time", "time2", "event", "type", "origin"].find((g) => g === a.name) ?? ["time", "time2", "event"].find((g) => g.startsWith(a.name!));
      if (f === undefined) throw new RangeError(`unused argument (${a.name}) in Surv()`);
      named[f] = a.value;
    }
  }
  if (named.type !== undefined || named.origin !== undefined) throw new RangeError("Surv(): only right-censored and counting-process data are supported (no type or origin)");
  const slots = ["time", "time2", "event"].filter((s) => named[s] === undefined);
  // two unnamed arguments: time and event; three: time (start), time2 (stop) and event
  const order = positional.length === 2 && named.time2 === undefined && named.event === undefined ? ["time", "event"] : slots;
  positional.forEach((v, i) => {
    const s = order[i];
    if (s === undefined) throw new RangeError("Surv(): too many arguments");
    named[s] = v;
  });
  if (named.time === undefined) throw new RangeError("Surv(): the time is missing");
  if (named.event === undefined) {
    if (named.time2 !== undefined) {
      named.event = named.time2;
      delete named.time2;
    } else throw new RangeError("Surv(): the event is missing");
  }
  const num = (x: Expr, what: string): number[] => {
    const v = evalExpr(x, ctx);
    if (v.k === "num") return v.v;
    if (v.k === "lgl") return v.v.map((b) => (b === null ? NaN : b ? 1 : 0));
    throw new TypeError(`Surv(): the ${what} must be numeric`);
  };
  const time = num(named.time, "time");
  const ev = evalExpr(named.event, ctx);
  let status: number[];
  let statusUnlisted: boolean[] | undefined;
  const eventName = named.event.t === "name" ? named.event.v : undefined;
  if (ev.k === "lgl") status = ev.v.map((b) => (b === null ? NaN : b ? 1 : 0));
  else if (ev.k === "fac" && eventName !== undefined && levels !== undefined && Object.hasOwn(levels, eventName)) {
    // the event column with levels given (1.46.0): [the censored value, the event value], R's Surv(time, status ==
    // <event value>) with a value not among the levels missing (as factor(status, levels = ...) makes it), its row
    // dropped
    if (ev.levels.length !== 2) {
      throw new RangeError(`Surv(): levels.${eventName} must have exactly two values, [<censored value>, <event value>]; it has ${ev.levels.length}`);
    }
    status = ev.codes.map((c) => (c < 0 ? NaN : c));
    if (ev.unlisted !== undefined) statusUnlisted = ev.unlisted;
  } else if (ev.k === "num") {
    // the 1/2 coding (2 the event) when the largest value is 2, else 0/1; other values are missing with R's warning
    // (log 5; the rule of src/internal/eventCode.ts, experiments/levels-log.md)
    const r = readEvent(ev.v, SURV_EVENT_TYPE);
    if (r.invalid) warnings.push(INVALID_STATUS);
    status = r.status;
  } else throw new TypeError(SURV_EVENT_TYPE);
  const flag = statusUnlisted === undefined ? {} : { statusUnlisted };
  if (named.time2 !== undefined) return { start: time, time: num(named.time2, "stop time"), status, ...flag };
  return { time, status, ...flag };
}

/** The summands of a right-hand side, split into strata() terms, cluster() terms and the rest */
function splitSpecials(rhs: FormulaNode): { rest: FormulaNode | undefined; strata: Call[]; cluster: Call[]; frailty: { call: Call; label: string }[]; inner: { label: string; call: Call }[] } {
  const strata: Call[] = [];
  const cluster: Call[] = [];
  const frailty: { call: Call; label: string }[] = [];
  const strip = (n: FormulaNode): FormulaNode | undefined => {
    if (n.type === "var" && (n.special === "strata" || n.special === "cluster")) {
      (n.special === "strata" ? strata : cluster).push(n.expr as Call);
      return undefined;
    }
    if (n.type === "var" && n.special === "frailty") {
      frailty.push({ call: n.expr as Call, label: n.name });
      return undefined;
    }
    if (n.type === "paren") {
      const a = strip(n.arg);
      return a === undefined ? undefined : { ...n, arg: a };
    }
    if (n.type === "binary" && n.op === "+") {
      const l = strip(n.left);
      const r = strip(n.right);
      if (l === undefined) return r;
      if (r === undefined) return l;
      return { ...n, left: l, right: r };
    }
    if (n.type === "binary" && n.op === "-") {
      const l = strip(n.left);
      if (l === undefined) return { type: "unary", op: "-", arg: n.right };
      return { ...n, left: l };
    }
    return n;
  };
  // strata() inside an interaction (`age * strata(sex)`, 1.26.0): a factor of the strata's labels named as the call
  // (coefficients `age:strata(sex)sex=2`, as R's coxph); it stratifies the fit when the expansion has it as a term
  const inner: { label: string; call: Call }[] = [];
  const replace = (n: FormulaNode): FormulaNode => {
    if (n.type === "var" && n.special === "strata") {
      if (!inner.some((c) => c.label === n.name)) inner.push({ label: n.name, call: n.expr as Call });
      return { type: "var", name: n.name };
    }
    if (n.type === "binary") return { ...n, left: replace(n.left), right: replace(n.right) };
    if (n.type === "unary" || n.type === "paren") return { ...n, arg: replace(n.arg) };
    return n;
  };
  const stripped = strip(rhs);
  const rest = stripped === undefined ? undefined : replace(stripped);
  const check = (n: FormulaNode | undefined): void => {
    if (n === undefined) return;
    if (n.type === "var" && (n.special === "cluster" || n.special === "frailty")) {
      throw new SyntaxError(`invalid formula: ${n.special}() must be a term of its own (interactions with it are not supported)`);
    }
    if (n.type === "binary") {
      check(n.left);
      check(n.right);
    } else if (n.type === "unary" || n.type === "paren") check(n.arg);
  };
  check(rest);
  return { rest, strata, cluster, frailty, inner };
}

/** Options of the formula frame */
export interface SurvFrameOptions {
  weights?: readonly (number | null)[] | Float64Array | string;
  /** Subject identifiers (coxph's id, 1.46.0): one per row of the data, or the name of a column; a missing one drops the row */
  id?: readonly unknown[] | string;
  /** Levels given for columns (1.46.0): the event column of Surv() (two values), factors, strata and groups */
  levels?: LevelsOption;
  contrasts?: Record<string, DesignContrast>;
  /** Whether cluster() is accepted (coxph, survreg) */
  allowCluster?: boolean;
  /** Whether the model has an intercept column (survreg) or not (coxph drops it) */
  keepIntercept?: boolean;
  /** Whether a frailty() term is accepted (coxph) */
  allowFrailty?: boolean;
}

/** A survival formula read into arrays (rows with a missing value dropped) */
export interface SurvFrame {
  parsed: ParsedFormula;
  time: number[];
  status: number[];
  start?: number[];
  /** The contrasts given (the model matrix of new data is built with them) */
  contrasts?: Record<string, DesignContrast>;
  /** The model matrix without the intercept column (and whether the formula has an intercept) */
  x: number[][];
  intercept: boolean;
  colNames: string[];
  /** The term of each column (1-based, as R's assign) */
  assign: number[];
  termLabels: string[];
  /** 0-based rows of the data used */
  rows: number[];
  /** Stratum index per row used, and the strata's names */
  strata?: { codes: number[]; names: string[]; short?: string[] };
  /** Cluster label per row used */
  cluster?: string[];
  /** The subject identifier per row used (the option id), as text */
  id?: string[];
  /** The identifiers in the order of the values given (numbers by size, not as text) */
  idLevels?: string[];
  /** The cluster labels in R's factor order (the order of coxphResiduals' collapsed rows) */
  clusterLevels?: string[];
  /** The frailty() term: its call, label, and the level of each row used */
  frailty?: { call: Call; label: string; levels: string[]; codes: number[] };
  /** The strata() terms crossed into one call (for new data) */
  strataCall?: Call;
  weights?: number[];
  design: Design;
  /** Warnings of reading the formula (R's "Invalid status value, converted to NA", the calls' warnings) */
  warnings: string[];
  /** The right-hand side of the model matrix (dot expanded), for predictions */
  rhs: FormulaNode;
  data: DataFrame;
}

const SYN = { time: "(time)", status: "(status)", start: "(start)", strata: "(strata)", cluster: "(cluster)", weights: "(weights)", frailty: "(frailty)", id: "(id)" };

/** Reads `Surv(...) ~ rhs` on the data. */
export function survFrame(formula: string, data: DataFrame, options: SurvFrameOptions = {}): SurvFrame {
  if (typeof data !== "object" || data === null) throw new TypeError("data must be an object of columns");
  const parsed = parseFormula(formula);
  const lhs = parsed.responseExpr;
  if (lhs === undefined || lhs.t !== "call" || lhs.fn !== "Surv") throw new TypeError("the response must be Surv(time, status) (or Surv(start, stop, status))");
  const columns = Object.keys(data);
  const n = Object.values(data)[0]?.length ?? 0;
  const rhs = expandDot(parsed.rhs, dotColumns(parsed, columns));
  const { rest, strata, cluster, frailty, inner } = splitSpecials(rhs);
  // a strata() of an interaction whose expansion has it as a main term: removed from the model matrix (below) and
  // a stratification, as R's (log 7.3)
  const innerMain = rest === undefined ? [] : inner.filter((c) => termsOf({ response: undefined, rhs: rest }, columns, rest).termLabels.includes(c.label));
  for (const c of innerMain) if (!strata.some((sc) => deparseExpr(sc) === c.label)) strata.push(c.call);
  if (frailty.length > 0 && options.allowFrailty !== true) throw new SyntaxError("invalid formula: frailty() is only supported by coxph");
  if (frailty.length > 1) throw new SyntaxError("invalid formula: only one frailty() term is supported");
  if (cluster.length > 1) throw new SyntaxError("invalid formula: only one cluster() term is allowed");
  if (cluster.length > 0 && options.allowCluster === false) throw new SyntaxError("invalid formula: cluster() is not allowed here");
  const survWarnings: string[] = [];
  const sv = survValues(lhs, data, n, survWarnings, options.levels);

  const extra: DataFrame = { [SYN.time]: sv.time, [SYN.status]: sv.status };
  // the rows of the inner columns (Surv's event, strata(), cluster(), frailty()) whose value is not among the levels
  // given: the model frame records them as "notInLevels" (dataUsage), not as missing
  const notInLevels: Record<string, boolean[]> = {};
  if (sv.statusUnlisted !== undefined) notInLevels[SYN.status] = sv.statusUnlisted;
  if (sv.start !== undefined) extra[SYN.start] = sv.start;
  let strataValue_: { levels: string[]; codes: number[]; unlisted?: boolean[]; short?: string[] } | undefined;
  if (strata.length > 0) {
    // several strata() terms cross, as one strata() of all their variables
    const all: Call = { t: "call", fn: "strata", args: strata.flatMap((s) => s.args.filter((a) => a.name === undefined)) };
    strataValue_ = strataValue(all, data, n, options.levels);
    extra[SYN.strata] = strataValue_.codes.map((c) => (c < 0 ? null : String(c)));
    if (strataValue_.unlisted !== undefined) notInLevels[SYN.strata] = strataValue_.unlisted;
  }
  let clusterLevels: string[] | undefined;
  let idLevels: string[] | undefined;
  const levelsCtx = options.levels === undefined ? {} : { levels: options.levels };
  if (cluster.length > 0) {
    const ctx = { data: data as Record<string, ArrayLike<unknown>>, n, state: {}, predicting: false, warnings: [] as string[], ...levelsCtx };
    const a = cluster[0]!.args;
    if (a.length !== 1) throw new RangeError("cluster() takes one variable");
    const { levels, codes, unlisted } = levelsOf(evalExpr(a[0]!.value, ctx));
    extra[SYN.cluster] = codes.map((c) => (c < 0 ? null : levels[c]!));
    if (unlisted !== undefined) notInLevels[SYN.cluster] = unlisted;
    clusterLevels = levels;
  }
  let frailtyLevels: { levels: string[]; codes: number[]; unlisted?: boolean[] } | undefined;
  if (frailty.length > 0) {
    const ctx = { data: data as Record<string, ArrayLike<unknown>>, n, state: {}, predicting: false, warnings: [] as string[], ...levelsCtx };
    const a = frailty[0]!.call.args;
    if (a.length < 1 || a[0]!.name !== undefined) throw new RangeError("frailty() needs the grouping variable as its first argument");
    frailtyLevels = levelsOf(evalExpr(a[0]!.value, ctx));
    extra[SYN.frailty] = frailtyLevels.codes.map((c) => (c < 0 ? null : String(c)));
    if (frailtyLevels.unlisted !== undefined) notInLevels[SYN.frailty] = frailtyLevels.unlisted;
  }
  if (options.weights !== undefined) {
    const w = typeof options.weights === "string" ? data[options.weights] : options.weights;
    if (w === undefined) throw new RangeError(`object '${String(options.weights)}' not found`);
    if (w.length !== n) throw new RangeError("variable lengths differ (found for '(weights)')");
    // ("" is a missing value, as in the other columns: Number("") is 0, an invalid weight)
    extra[SYN.weights] = Array.from(w as ArrayLike<number | string | null>, (v) => (v === null || v === "" ? NaN : Number(v)));
  }
  if (options.id !== undefined) {
    // a variable of the model frame, as R's id: a row with a missing id (null, undefined or NaN) is dropped
    const given = typeof options.id === "string" ? data[options.id] : options.id;
    if (given === undefined) throw new RangeError(`object '${String(options.id)}' not found`);
    if (given.length !== n) throw new RangeError("variable lengths differ (found for '(id)')");
    // ("" among numbers is a missing id)
    const v = naLabels(Array.from(given as ArrayLike<GroupLabel | null | undefined>));
    idLevels = [...new Set(numberLevels(v))].filter((x): x is GroupLabel => !(x === null || x === undefined || Number.isNaN(x))).sort(compareLabels).map(String);
    extra[SYN.id] = Array.from(v as ArrayLike<unknown>, (x) => (x === null || x === undefined || (typeof x === "number" && Number.isNaN(x)) ? null : String(x)));
  }
  const innerLevels: Record<string, string[]> = {};
  for (const c of inner) {
    const v = strataValue(c.call, data, n, options.levels);
    extra[c.label] = v.codes.map((k) => (k < 0 ? null : v.levels[k]!));
    if (v.unlisted !== undefined) notInLevels[c.label] = v.unlisted;
    innerLevels[c.label] = v.levels;
  }
  for (const k of Object.keys(extra)) if (Object.hasOwn(data, k)) throw new RangeError(`the data may not have a column named '${k}'`);
  const frameData: DataFrame = { ...data, ...extra };
  const modelRhs = rest ?? { type: "num", value: 1, text: "1" };
  const mparsed: ParsedFormula = { response: undefined, rhs: modelRhs };
  const extraVariables = Object.keys(extra).filter((k) => k !== SYN.weights);
  const d = design(mparsed, frameData, {
    extraVariables,
    dropUnusedLevels: true,
    ...(inner.length === 0 && options.levels === undefined ? {} : { levels: { ...options.levels, ...innerLevels } }),
    ...(options.contrasts === undefined ? {} : { contrasts: options.contrasts }),
    ...(options.weights === undefined ? {} : { weights: SYN.weights }),
    ...(Object.keys(notInLevels).length === 0 ? {} : { notInLevels }),
  });
  const vi = (name: string): number => [...d.terms.variables, ...extraVariables.filter((v) => !d.terms.variables.includes(v))].indexOf(name);
  const col = (name: string): number[] => {
    const fv = d.frame.variables[vi(name)]!;
    if (fv.kind !== "numeric") throw new TypeError(`${name} must be numeric`);
    return fv.values;
  };
  const labels = (name: string): string[] => {
    const fv = d.frame.variables[vi(name)]!;
    if (fv.kind === "factor") return fv.codes.map((c) => fv.levels[c]!);
    if (fv.kind === "numeric") return fv.values.map(formatR);
    throw new TypeError(`${name} must be a vector`);
  };
  const intercept = d.terms.intercept;
  let x = d.x.map((r) => (intercept ? r.slice(1) : r));
  let colNames = intercept ? d.colNames.slice(1) : d.colNames.slice();
  let assign = intercept ? d.assign.slice(1) : d.assign.slice();
  // the main terms of strata() in interactions leave the model matrix (they stratify)
  const dropTerms = new Set(innerMain.map((c) => d.terms.termLabels.indexOf(c.label) + 1).filter((k) => k > 0));
  if (dropTerms.size > 0) {
    const keepCols = assign.map((a, j) => (dropTerms.has(a) ? -1 : j)).filter((j) => j >= 0);
    x = x.map((r) => keepCols.map((j) => r[j]!));
    colNames = keepCols.map((j) => colNames[j]!);
    assign = keepCols.map((j) => assign[j]!);
  }
  const out: SurvFrame = {
    parsed,
    time: col(SYN.time),
    status: col(SYN.status),
    x,
    intercept,
    colNames,
    assign,
    termLabels: d.terms.termLabels,
    rows: d.frame.rows,
    design: d,
    warnings: [...survWarnings, ...d.warnings.filter((w) => !survWarnings.includes(w))],
    rhs: modelRhs,
    data,
  };
  if (options.contrasts !== undefined) out.contrasts = options.contrasts;
  if (sv.start !== undefined) out.start = col(SYN.start);
  if (strata.length > 0) out.strataCall = { t: "call", fn: "strata", args: strata.flatMap((c) => c.args.filter((a) => a.name === undefined)) };
  if (strataValue_ !== undefined) {
    const codes = labels(SYN.strata).map(Number);
    // the strata present among the rows kept, renumbered in their order
    const used = [...new Set(codes)].sort((a, b) => a - b);
    const re = new Map(used.map((c, i) => [c, i]));
    out.strata = { codes: codes.map((c) => re.get(c)!), names: used.map((c) => strataValue_!.levels[c]!),
      ...(strataValue_.short === undefined ? {} : { short: used.map((c) => strataValue_!.short![c]!) }) };
  }
  if (cluster.length > 0) {
    out.cluster = labels(SYN.cluster);
    out.clusterLevels = clusterLevels!;
  }
  if (options.id !== undefined) {
    out.id = labels(SYN.id);
    out.idLevels = idLevels!;
  }
  if (frailtyLevels !== undefined) {
    const codes = labels(SYN.frailty).map(Number);
    const used = [...new Set(codes)].sort((a, b) => a - b);
    const re = new Map(used.map((c, i) => [c, i]));
    out.frailty = { call: frailty[0]!.call, label: frailty[0]!.label, levels: used.map((c) => frailtyLevels!.levels[c]!), codes: codes.map((c) => re.get(c)!) };
  }
  if (d.frame.weights !== undefined) out.weights = d.frame.weights;
  return out;
}

/** The groups of a survfit formula's right-hand side: each variable (a column or a call) labelled "name=level" */
export function survfitGroups(formula: string, data: DataFrame, levels?: LevelsOption): { frame: SurvFrame; groups?: { codes: number[]; names: string[] } } {
  if (typeof data !== "object" || data === null) throw new TypeError("data must be an object of columns");
  const parsed = parseFormula(formula);
  const n = Object.values(data)[0]?.length ?? 0;
  const vars = formulaVariables(expandDot(parsed.rhs, dotColumns(parsed, Object.keys(data))), []);
  const ctx = { data: data as Record<string, ArrayLike<unknown>>, n, state: {}, predicting: false, warnings: [] as string[], ...(levels === undefined ? {} : { levels }) };
  // the variables of the right-hand side, each evaluated: a strata() call gives its own "a=1" labels
  const exprOf = new Map<string, Expr>();
  const walk = (nd: FormulaNode): void => {
    if (nd.type === "var" && nd.expr !== undefined) exprOf.set(nd.name, nd.expr);
    else if (nd.type === "binary") {
      walk(nd.left);
      walk(nd.right);
    } else if (nd.type === "unary" || nd.type === "paren") walk(nd.arg);
  };
  walk(parsed.rhs);
  for (const e of exprOf.values()) {
    if (e.t === "call" && e.fn === "cluster") throw new RangeError("survfit does not take a cluster() term (coxph and survreg do)");
  }
  const parts = vars.map((name) => {
    const e = exprOf.get(name);
    const lv = e?.t === "call" && e.fn === "strata" ? strataValue(e, data, n, levels) : levelsOf(evalExpr(e ?? { t: "name", v: name }, ctx));
    return { prefix: `${name}=`, ...lv };
  });
  // the frame for time and status (and the rows with a missing group dropped)
  const groupCodes = parts.length === 0 ? undefined : crossLabels(parts, n);
  const frame = survFrame(`${formula.slice(0, formula.indexOf("~"))} ~ 1`, data, levels === undefined ? {} : { levels });
  if (groupCodes === undefined) return { frame };
  // rows kept: those with a group too. The rows left out for their group go to dataUsage with the variable: "notInLevels"
  // for a value not among the levels given, else "missing" (before 1.47.0 they had neither reason nor variable)
  const sink = currentUsage();
  if (sink !== undefined && (sink.nInput === n || sink.nInput < 0)) {
    if (sink.nInput < 0) sink.nInput = n;
    for (const r of frame.rows) {
      if (groupCodes.codes[r]! >= 0) continue;
      for (const q of parts) {
        if (q.unlisted?.[r] === true) sink.drop(r, "notInLevels", q.prefix.slice(0, -1));
        else if (q.codes[r]! < 0) sink.drop(r, "missing", q.prefix.slice(0, -1));
      }
    }
  }
  const keep = frame.rows.filter((r) => groupCodes.codes[r]! >= 0);
  const pick = <T,>(a: T[]): T[] => frame.rows.flatMap((r, k) => (groupCodes.codes[r]! >= 0 ? [a[k]!] : []));
  const used = [...new Set(keep.map((r) => groupCodes.codes[r]!))].sort((a, b) => a - b);
  const re = new Map(used.map((c, i) => [c, i]));
  const kept: SurvFrame = { ...frame, rows: keep, time: pick(frame.time), status: pick(frame.status), x: pick(frame.x) };
  if (frame.start !== undefined) kept.start = pick(frame.start);
  return { frame: kept, groups: { codes: keep.map((r) => re.get(groupCodes.codes[r]!)!), names: used.map((c) => groupCodes.names[c]!) } };
}

/** What the formula fits of survival keep (their field `survInfo`) */
export interface SurvFormulaInfo {
  coefNames: string[];
  termLabels: string[];
  assign: number[];
  strataNames?: string[];
  strataCall?: Call;
}

/** The stratum names of the rows of new data (null where a value is missing) */
export function strataNamesOf(info: SurvFormulaInfo, newdata: DataFrame): (string | null)[] | undefined {
  if (info.strataCall === undefined) return undefined;
  const n = Object.values(newdata)[0]?.length ?? 0;
  const { levels, codes } = strataValue(info.strataCall, newdata, n);
  return codes.map((c) => (c < 0 ? null : levels[c]!));
}

/** Keeps the formula information with a survival fit (its field `survInfo`), and the prediction information */
export function attachSurvInfo<T extends object>(fit: T, f: SurvFrame): T {
  const info: SurvFormulaInfo = { coefNames: f.colNames, termLabels: f.termLabels, assign: f.assign };
  if (f.strata !== undefined) info.strataNames = f.strata.names;
  if (f.strataCall !== undefined) info.strataCall = f.strataCall;
  (fit as { survInfo?: SurvFormulaInfo }).survInfo = info;
  const pi = formulaModelInfo({ response: undefined, rhs: f.rhs }, f.design, f.data, f.contrasts, f.rhs);
  return attachFormulaInfo(fit, pi);
}

export function survInfoOf(fit: object): SurvFormulaInfo | undefined {
  const info = (fit as { survInfo?: unknown }).survInfo;
  return typeof info === "object" && info !== null ? (info as SurvFormulaInfo) : undefined;
}
