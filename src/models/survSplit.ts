// Counting-process data (1.26.0): survival's survSplit (split each row at given times) and tmerge (build
// (tstart, tstop] data with time-dependent covariates and events from a second data set).
//
// Written for rStats.js (no ported code) from oracle/survival126-behaviour.md (experiments/survival126-log.md,
// experiment 6; the help pages of survSplit and tmerge read as documentation).

import { parseFormula } from "./formula.js";
import { deparseExpr, evalExpr, type Expr } from "./formulaExpr.js";
import type { DataFrame } from "./modelFrame.js";

type Cell = number | string | boolean | null;

const colOf = (data: DataFrame, name: string): Cell[] => {
  const c = data[name];
  if (c === undefined) throw new RangeError(`object '${name}' not found`);
  return Array.from(c as ArrayLike<Cell>);
};
const isMissing = (v: Cell | undefined): boolean => v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));
const nrowOf = (data: DataFrame): number => Object.values(data)[0]?.length ?? 0;

/**
 * Options of {@link survSplit}.
 *
 * @category Survival analysis
 */
export interface SurvSplitOptions {
  /** The times to cut at (finite numbers). */
  cut: readonly number[];
  /** The name of the start variable for `Surv(time, status)` data (created). Default `"tstart"`. */
  start?: string;
  /** The name of the stop variable when the response's time is not a plain variable. Default `"tstop"`. */
  end?: string;
  /** The name of the event variable when the response's event is not a plain variable. Default `"event"`. */
  event?: string;
  /** The name of a new episode variable: 1 before the first cut point, 2 between the first and the second, ... */
  episode?: string;
  /** The name of an id variable: kept if the data have it, else created (1, 2, ... by row). */
  id?: string;
  /** The start of the first interval of `Surv(time, status)` data. Default 0. */
  zero?: number;
}

const simpleName = (e: Expr): string | undefined => (e.t === "name" ? e.v : undefined);

/**
 * Split each row of survival data at the given times. Equivalent to R's `survival::survSplit()`. Each interval
 * (start, stop] is cut at the cut points strictly inside it; the event is kept on the last piece (0 on the others),
 * the other variables are copied. The formula's left side is `Surv(time, status)` (the start variable `start` is
 * created, starting at `zero`) or `Surv(start, stop, status)`; its right side names the variables kept (`.` for all).
 * Rows with a missing time or status are copied unchanged (their episode is NaN: R gives an unrelated number).
 * The columns: the right side's variables (all of the data's with `.`), the id if created, the start, stop and event
 * variables when not among them, then the episode. No cut points: the data with the start variable (R fails).
 *
 * @param formula Such as `"Surv(time, status) ~ ."`.
 * @param data The data frame: an object of columns.
 * @param options See {@link SurvSplitOptions}.
 *
 * @example
 * ```ts
 * const d = { time: [5, 12], status: [1, 0], x: [1.5, 2] };
 * const s = survSplit("Surv(time, status) ~ .", d, { cut: [4, 10] });
 * s.tstart; // [0, 4, 0, 4, 10]
 * s.time;   // [4, 5, 4, 10, 12]
 * s.status; // [0, 1, 0, 0, 0]
 * ```
 *
 * @category Survival analysis
 */
export function survSplit(formula: string, data: DataFrame, options: SurvSplitOptions): DataFrame {
  if (typeof data !== "object" || data === null) throw new TypeError("data must be an object of columns");
  const { cut, start: startName = "tstart", end = "tstop", event = "event", episode, id, zero = 0 } = options;
  if (!Array.isArray(cut) || cut.some((c) => typeof c !== "number" || !Number.isFinite(c))) throw new RangeError("cut must be a vector of finite numbers");
  const cuts = [...new Set(cut as number[])].sort((a, b) => a - b);
  const parsed = parseFormula(formula);
  const lhs = parsed.responseExpr;
  if (lhs === undefined || lhs.t !== "call" || lhs.fn !== "Surv") throw new TypeError("the response must be Surv(time, status) or Surv(start, stop, status)");
  const args = lhs.args.map((a) => a.value);
  if (args.length !== 2 && args.length !== 3) throw new RangeError("Surv() needs two or three arguments here");
  const n = nrowOf(data);
  const ctx = { data: data as Record<string, ArrayLike<unknown>>, n, state: {}, predicting: false, warnings: [] as string[] };
  const num = (e: Expr): number[] => {
    const v = evalExpr(e, ctx);
    if (v.k === "num") return v.v.slice();
    if (v.k === "lgl") return v.v.map((b) => (b === null ? NaN : b ? 1 : 0));
    throw new TypeError(`Surv(): '${deparseExpr(e)}' must be numeric`);
  };
  const counting = args.length === 3;
  const tExpr = args[counting ? 1 : 0]!;
  const sExpr = args[counting ? 2 : 1]!;
  const stopName = simpleName(tExpr) ?? end;
  const eventName = simpleName(sExpr) ?? event;
  const sName = counting ? (simpleName(args[0]!) ?? startName) : startName;
  const time = num(tExpr);
  const statusRaw = simpleName(sExpr) !== undefined ? colOf(data, simpleName(sExpr)!) : num(sExpr);
  const startVals = counting ? num(args[0]!) : new Array<number>(n).fill(zero);
  if (!counting && time.some((t) => !Number.isNaN(t) && !(t > zero))) throw new RangeError("'zero' parameter must be less than any observed times");
  // the variables kept: the right side's (all with `.`)
  const columns = Object.keys(data);
  const rhsVars: string[] = [];
  const walk = (nd: (typeof parsed)["rhs"]): void => {
    if (nd.type === "dot") for (const c of columns) !rhsVars.includes(c) && rhsVars.push(c);
    else if (nd.type === "var") {
      if (!Object.hasOwn(data, nd.name)) throw new RangeError(`object '${nd.name}' not found (survSplit keeps variables of the data)`);
      if (!rhsVars.includes(nd.name)) rhsVars.push(nd.name);
    } else if (nd.type === "binary") {
      walk(nd.left);
      walk(nd.right);
    } else if (nd.type === "paren" || nd.type === "unary") walk(nd.arg);
  };
  walk(parsed.rhs);
  const order: string[] = [...rhsVars];
  const newId = id !== undefined && !Object.hasOwn(data, id);
  if (newId) order.push(id!);
  for (const c of [sName, stopName, eventName]) if (!order.includes(c)) order.push(c);
  if (episode !== undefined) order.push(episode);
  const out: Record<string, Cell[]> = Object.fromEntries(order.map((c) => [c, [] as Cell[]]));
  const isBoolStatus = statusRaw.some((v) => typeof v === "boolean");
  for (let i = 0; i < n; i++) {
    const t = time[i]!;
    const s = statusRaw[i]!;
    const a = startVals[i]!;
    const missing = Number.isNaN(t) || isMissing(s) || Number.isNaN(a);
    const pieces: [number, number][] = [];
    if (missing) pieces.push([a, t]);
    else {
      let lo = a;
      for (const c of cuts) if (c > a && c < t) {
        pieces.push([lo, c]);
        lo = c;
      }
      pieces.push([lo, t]);
    }
    pieces.forEach(([p0, p1], k) => {
      const last = k === pieces.length - 1;
      for (const c of order) {
        let v: Cell;
        if (c === sName) v = p0;
        else if (c === stopName) v = missing && simpleName(tExpr) !== undefined ? (data[c] as ArrayLike<Cell>)[i]! : p1;
        else if (c === eventName) {
          const ev = simpleName(sExpr) !== undefined ? s : (s as number);
          v = last ? ev : isBoolStatus ? false : 0;
        } else if (c === episode) v = missing ? NaN : 1 + cuts.filter((x) => x <= p0).length;
        else if (newId && c === id) v = i + 1;
        else v = (data[c] as ArrayLike<Cell>)[i]!;
        out[c]!.push(v);
      }
    });
  }
  return out as DataFrame;
}

/**
 * An operation of {@link tmerge}: a time-dependent covariate (`"tdc"`: the value from its time on; without `value`
 * an indicator 0 before and 1 from the first time), a cumulative count or sum (`"cumtdc"`), an event (`"event"`:
 * `value` or 1 on the interval ending at its time) or a cumulative event count (`"cumevent"`).
 *
 * @category Survival analysis
 */
export interface TmergeOperation {
  type: "tdc" | "cumtdc" | "event" | "cumevent";
  /** The column of `data2` with the times. */
  time: string;
  /** The column of `data2` with the values (optional). */
  value?: string;
  /** tdc's value before the first time (R's `init`; default the option `tdcstart`, else NaN). */
  init?: number;
}

/**
 * Options of {@link tmerge}.
 *
 * @category Survival analysis
 */
export interface TmergeOptions {
  /** The subject identifier: a column name, in both data sets. */
  id: string;
  /** The operations, by the name of the new variable. */
  ops: Record<string, TmergeOperation>;
  /** First call: the column of `data1` with each subject's start (default 0). */
  tstart?: string;
  /** First call: the column of `data1` with each subject's stop (default the subject's last event time). */
  tstop?: string;
  /** First call: the names of the created id, start and stop columns (R's options idname, tstartname, tstopname). */
  idname?: string;
  tstartname?: string;
  tstopname?: string;
  /** A tdc's change is delayed by this much (not one at or before the subject's start). Default 0. */
  delay?: number;
  /** Whether a missing tdc value is dropped (the last value carried forward). Default true. */
  naRm?: boolean;
  /** tdc's value before the first time (default NaN). */
  tdcstart?: number;
}

/** The match types counted per operation (R's attribute tcount) */
export const TMERGE_TYPES = ["early", "late", "gap", "within", "boundary", "leading", "trailing", "tied", "missid"] as const;

interface TmergeState {
  /** The event variables (set to 0 on the pieces before a split's last) */
  eventVars: string[];
  idname: string;
  tstartname: string;
  tstopname: string;
  counts: Record<string, Record<(typeof TMERGE_TYPES)[number], number>>;
}
const TMERGE = new WeakMap<object, TmergeState>();

/**
 * The counts of the match types of each operation of the calls that made a {@link tmerge} result (R's
 * `attr(x, "tcount")`, kept here apart from the data frame): early, late, gap, within, boundary, leading, trailing,
 * tied, missid. Not an R function.
 *
 * @example
 * ```ts
 * const base = { id: [1, 2], futime: [10, 20], status: [1, 0] };
 * const t1 = tmerge(base, base, { id: "id", ops: { death: { type: "event", time: "futime", value: "status" } } });
 * tmergeCounts(t1).death.trailing; // 2
 * ```
 *
 * @category Survival analysis
 */
export function tmergeCounts(x: DataFrame): Record<string, Record<(typeof TMERGE_TYPES)[number], number>> {
  const s = TMERGE.get(x);
  if (s === undefined) throw new TypeError("not a result of tmerge");
  return structuredClone(s.counts);
}

/**
 * Build (tstart, tstop] data with time-dependent covariates and events. Equivalent to R's `survival::tmerge()`. The
 * first call makes one interval per subject of `data1` (its `tstart`, default 0, to its `tstop`, default the
 * subject's last event time); later calls on a result add variables from `data2`: a time strictly inside an interval
 * splits it; a tdc applies from its time on (one at or before a subject's start from the start; at a subject's last
 * stop it changes nothing); events mark the interval ending at their time (those beyond a subject's range are
 * dropped). Tied times: the last value for tdc and event, the sum for cumtdc and cumevent. The counts of the match
 * types are in {@link tmergeCounts}.
 *
 * @param data1 The base data (first call), or the result of an earlier call.
 * @param data2 The data with the times and values of the operations.
 * @param options See {@link TmergeOptions}.
 *
 * @example
 * ```ts
 * const base = { id: [1, 2], futime: [10, 20], status: [1, 0] };
 * const t1 = tmerge(base, base, { id: "id", ops: { death: { type: "event", time: "futime", value: "status" } } });
 * const lab = { id: [1, 2], day: [4, 3], v: [2.2, 3.3] };
 * const t2 = tmerge(t1, lab, { id: "id", ops: { v: { type: "tdc", time: "day", value: "v" } } });
 * t2.tstart; // [0, 4, 0, 3]
 * t2.v;      // [NaN, 2.2, NaN, 3.3]
 * ```
 *
 * @category Survival analysis
 */
export function tmerge(data1: DataFrame, data2: DataFrame, options: TmergeOptions): DataFrame {
  if (typeof data1 !== "object" || data1 === null || typeof data2 !== "object" || data2 === null) throw new TypeError("data1 and data2 must be objects of columns");
  const prev = TMERGE.get(data1);
  const { id, ops, delay = 0, naRm = true, tdcstart = NaN } = options;
  if (typeof ops !== "object" || ops === null) throw new TypeError("'ops' must be an object of operations");
  const idname = prev?.idname ?? options.idname ?? id;
  const tstartname = prev?.tstartname ?? options.tstartname ?? "tstart";
  const tstopname = prev?.tstopname ?? options.tstopname ?? "tstop";
  const n1 = nrowOf(data1);
  const key = (v: Cell): string => (typeof v === "number" ? `n${v}` : `s${String(v)}`);
  // the current rows: per subject, its intervals in order
  let rows: Record<string, Cell>[] = Array.from({ length: n1 }, (_, i) => Object.fromEntries(Object.keys(data1).map((c) => [c, (data1[c] as ArrayLike<Cell>)[i]!])));
  const id1 = colOf(data1, prev === undefined ? id : idname);
  const id2 = colOf(data2, id);
  if (prev === undefined) {
    // first call: one interval per subject
    if (new Set(id1.map(key)).size !== n1) throw new RangeError("the first call to tmerge needs one row per subject in data1");
    const starts = options.tstart === undefined ? new Array<number>(n1).fill(0) : colOf(data1, options.tstart).map(Number);
    let stops: number[];
    if (options.tstop !== undefined) stops = colOf(data1, options.tstop).map(Number);
    else {
      const evOps = Object.values(ops).filter((o) => o.type === "event" || o.type === "cumevent");
      if (evOps.length === 0) throw new RangeError("the first call to tmerge needs 'tstop' or an event operation");
      const last = new Map<string, number>();
      for (const o of evOps) {
        const t = colOf(data2, o.time).map(Number);
        t.forEach((v, k) => {
          const kk = key(id2[k]!);
          if (!Number.isNaN(v)) last.set(kk, Math.max(last.get(kk) ?? -Infinity, v));
        });
      }
      stops = id1.map((v) => last.get(key(v)) ?? NaN);
    }
    rows.forEach((r, i) => {
      if (idname !== id) r[idname] = r[id]!;
      r[tstartname] = starts[i]!;
      r[tstopname] = stops[i]!;
      if (!(starts[i]! < stops[i]!)) throw new RangeError(`tmerge: the interval of subject ${String(id1[i])} is not positive (start ${starts[i]}, stop ${stops[i]})`);
    });
  }
  const counts: TmergeState["counts"] = structuredClone(prev?.counts ?? {});
  const eventVars: string[] = [...(prev?.eventVars ?? [])];
  for (const [name, op] of Object.entries(ops)) {
    if (!["tdc", "cumtdc", "event", "cumevent"].includes(op.type)) throw new RangeError(`unknown tmerge operation '${String(op.type)}'`);
    const times = colOf(data2, op.time).map((v) => (isMissing(v) ? NaN : Number(v)));
    const vals = op.value === undefined ? undefined : colOf(data2, op.value).map((v) => (isMissing(v) ? NaN : typeof v === "boolean" ? (v ? 1 : 0) : Number(v)));
    const cnt = Object.fromEntries(TMERGE_TYPES.map((t) => [t, 0])) as Record<(typeof TMERGE_TYPES)[number], number>;
    // per subject: the occurrences (time, value), in data order
    const bySubj = new Map<string, { t: number; v: number }[]>();
    const subjects = new Set(rows.map((r) => key(r[idname]!)));
    const seen = new Set<string>();
    times.forEach((t, k) => {
      if (isMissing(id2[k]!) || Number.isNaN(t)) return;
      const v = vals === undefined ? 1 : vals[k]!;
      // (a missing value is dropped with na.rm: no split, no count, the last value carried forward)
      if ((op.type === "tdc" || op.type === "cumtdc") && vals !== undefined && Number.isNaN(v) && naRm) return;
      const sk = key(id2[k]!);
      if (!subjects.has(sk)) {
        cnt.missid++;
        return;
      }
      if (seen.has(`${sk}|${t}`)) cnt.tied++;
      seen.add(`${sk}|${t}`);
      if (!bySubj.has(sk)) bySubj.set(sk, []);
      bySubj.get(sk)!.push({ t, v });
    });
    // classify and split
    const next: Record<string, Cell>[] = [];
    const groups = new Map<string, Record<string, Cell>[]>();
    for (const r of rows) {
      const sk = key(r[idname]!);
      if (!groups.has(sk)) groups.set(sk, []);
      groups.get(sk)!.push(r);
    }
    for (const [sk, ivs] of groups) {
      const occ = bySubj.get(sk) ?? [];
      const first = Number(ivs[0]![tstartname]);
      const lastStop = Number(ivs[ivs.length - 1]![tstopname]);
      const isTdc = op.type === "tdc" || op.type === "cumtdc";
      // the effective times (tdc delayed, except at or before the start)
      const eff = occ.map((o) => ({ ...o, t: isTdc && delay !== 0 && o.t > first ? o.t + delay : o.t }));
      const splits = new Set<number>();
      for (const o of eff) {
        const t = o.t;
        if (t < first) cnt.early++;
        else if (t > lastStop) cnt.late++;
        else {
          const inside = ivs.find((r) => Number(r[tstartname]) < t && t < Number(r[tstopname]));
          if (inside !== undefined) {
            cnt.within++;
            splits.add(t);
            continue;
          }
          const endsHere = ivs.some((r) => Number(r[tstopname]) === t);
          const startsHere = ivs.some((r) => Number(r[tstartname]) === t);
          if (endsHere && startsHere) cnt.boundary++;
          else if (startsHere) cnt.leading++;
          else if (endsHere) cnt.trailing++;
          else cnt.gap++;
        }
      }
      // the split intervals
      const pieces: Record<string, Cell>[] = [];
      for (const r of ivs) {
        const a = Number(r[tstartname]);
        const b = Number(r[tstopname]);
        const cs = [...splits].filter((t) => t > a && t < b).sort((x, y) => x - y);
        let lo = a;
        const bounds = [...cs, b];
        bounds.forEach((hi, k) => {
          const piece = { ...r, [tstartname]: lo, [tstopname]: hi };
          // existing event variables stay on the last piece
          if (k < bounds.length - 1) for (const ev of eventVars) if (ev in piece) piece[ev] = 0;
          pieces.push(piece);
          lo = hi;
        });
      }
      // the new variable on each piece
      for (const pc of pieces) {
        const a = Number(pc[tstartname]);
        const b = Number(pc[tstopname]);
        let v: number;
        if (op.type === "tdc") {
          const before = eff.filter((o) => o.t <= a);
          // (tdc(time) without values is an indicator: 0 before the first time)
          if (before.length === 0) v = vals === undefined ? 0 : (op.init ?? tdcstart);
          else if (vals === undefined) v = 1;
          else {
            const tmax = Math.max(...before.map((o) => o.t));
            v = before.filter((o) => o.t === tmax).at(-1)!.v;
          }
        } else if (op.type === "cumtdc") {
          const before = eff.filter((o) => o.t <= a);
          if (before.length === 0) v = vals === undefined ? (op.init ?? 0) : (op.init ?? tdcstart);
          else {
            // (a compensated sum: R accumulates in extended precision, 1.1 + 2.2 + 2.5 = 5.8)
            let sum = op.init ?? 0;
            let comp = 0;
            for (const o of before) {
              const x = vals === undefined ? 1 : Number.isNaN(o.v) ? 0 : o.v;
              const t = sum + x;
              comp += Math.abs(sum) >= Math.abs(x) ? sum - t + x : x - t + sum;
              sum = t;
            }
            v = sum + comp;
          }
        } else {
          const here = eff.filter((o) => o.t === b && b > first);
          if (here.length === 0) v = 0;
          else if (op.type === "event") v = here.at(-1)!.v;
          else v = eff.filter((o) => o.t <= b && o.t > first && pieces.some((q) => Number(q[tstopname]) === o.t)).reduce((s, o) => s + o.v, 0);
        }
        pc[name] = v;
      }
      next.push(...pieces);
    }
    rows = next;
    counts[name] = cnt;
    if (op.type === "event" || op.type === "cumevent") eventVars.push(name);
  }
  const allCols: string[] = [];
  for (const r of rows) for (const c of Object.keys(r)) if (!allCols.includes(c)) allCols.push(c);
  const out: DataFrame = Object.fromEntries(allCols.map((c) => [c, rows.map((r) => (r[c] === undefined ? null : r[c]!))])) as DataFrame;
  TMERGE.set(out, { eventVars, idname, tstartname, tstopname, counts });
  return out;
}
