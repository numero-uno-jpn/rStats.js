import type { DataFrame } from "./modelFrame.js";
import { type LevelsOption } from "../internal/levels.js";
/**
 * Options of {@link survSplit}.
 *
 * @category Survival analysis
 */
export interface SurvSplitOptions {
    /** The times to cut at (finite numbers). */
    cut: readonly number[];
    /**
     * The name of the start variable: created for `Surv(time, status)` data (default `"tstart"`); for
     * `Surv(start, stop, status)` data, when given, a new variable with the split start times (the response's start
     * keeps its values), else the response's start variable.
     */
    start?: string;
    /**
     * The name of the stop variable. When given, it holds the split stop times and the response's time variable keeps
     * its values (as R's survSplit with `end`, also for a plain variable; a name of another variable of the data replaces
     * it). Not given: the response's time variable when it is a plain variable, else `"tstop"`.
     */
    end?: string;
    /**
     * The name of the event variable. When given, it holds the split events and the response's status variable keeps its
     * values (as R's survSplit with `event`). Not given: the response's status variable when it is a plain variable,
     * else `"event"`.
     */
    event?: string;
    /** The name of a new episode variable: 1 before the first cut point, 2 between the first and the second, ... */
    episode?: string;
    /** The name of an id variable: kept if the data have it, else created (1, 2, ... by row). */
    id?: string;
    /** The start of the first interval of `Surv(time, status)` data. Default 0. */
    zero?: number;
    /**
     * The values of the status column in order, keyed by its name: `{ status: [<censored value>, <event value>] }`
     * (exactly two, values matched by their text, the empty string missing) writes the event as 0/1 by them, as R's
     * `Surv(time, status == <event value>)`; a value not listed is missing (NaN on the last piece), as a value of
     * `factor(status, levels = ...)` not among the levels. Only for a status given as a column name.
     */
    levels?: LevelsOption;
}
/**
 * Split each row of survival data at the given times. Equivalent to R's `survival::survSplit()`. Each interval
 * (start, stop] is cut at the cut points strictly inside it; the event is kept on the last piece (0 on the others),
 * the other variables are copied. The event is written as Surv reads the status, as R does: 0/1, with TRUE/FALSE as
 * 1/0 and a 1/2 coding (the coding when the largest value is 2) as 0/1; a missing status is NaN on the last piece,
 * and so is a value no coding defines (with R's warning "Invalid status value, converted to NA"). A status of strings
 * is a TypeError. The formula's left side is `Surv(time, status)` (the start variable `start` is created, starting at
 * `zero`) or `Surv(start, stop, status)`; its right side names the variables kept (`.` for all). Rows with a missing
 * time or start are copied unchanged (their episode is NaN: R gives an unrelated number); a row with only its status
 * missing is split as the others.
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
export declare function survSplit(formula: string, data: DataFrame, options: SurvSplitOptions): DataFrame;
/**
 * An operation of {@link tmerge}: a time-dependent covariate (`"tdc"`: the value from its time on; without `value`
 * an indicator 0 before and 1 from the first time), a cumulative count or sum (`"cumtdc"`), an event (`"event"`:
 * `value` or 1 on the interval ending at its time) or a cumulative event count (`"cumevent"`).
 *
 * @category Survival analysis
 */
export interface TmergeOperation {
    /** The kind of operation. */
    type: "tdc" | "cumtdc" | "event" | "cumevent";
    /** The column of `data2` with the times. */
    time: string;
    /** The column of `data2` with the values (optional). */
    value?: string;
    /**
     * The value of tdc and cumtdc (with `value`) before the first time (R's `init`; default the option `tdcstart`, else
     * NaN); a cumtdc's sum starts from it. A count (cumtdc without `value`) starts at 0.
     */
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
    /** The operations, by the name of the new variable. None: no new variable (a later call gives `data1`'s rows). */
    ops?: Record<string, TmergeOperation>;
    /** First call: the column of `data1` with each subject's start (default 0). */
    tstart?: string;
    /** First call: the column of `data1` with each subject's stop (default the subject's last event time). */
    tstop?: string;
    /** First call: the name of the created id column (R's option idname). Default the `id` column's. */
    idname?: string;
    /** First call: the name of the start column (R's tstartname). Default `"tstart"`. */
    tstartname?: string;
    /** First call: the name of the stop column (R's tstopname). Default `"tstop"`. */
    tstopname?: string;
    /** A tdc's change is delayed by this much (not one at or before the subject's start): a number >= 0. Default 0. */
    delay?: number;
    /** Whether a missing tdc value is dropped (the last value carried forward). Default true. */
    naRm?: boolean;
    /** The value of tdc and cumtdc before the first time (default NaN); a cumtdc's sum starts from it (0 when NaN). */
    tdcstart?: number;
}
/** The match types counted per operation (R's attribute tcount) */
export declare const TMERGE_TYPES: readonly ["early", "late", "gap", "within", "boundary", "leading", "trailing", "tied", "missid"];
/**
 * A match type of {@link tmergeCounts}: where a new time fell relative to a subject's intervals.
 *
 * @category Survival analysis
 */
export type TmergeMatchType = "early" | "late" | "gap" | "within" | "boundary" | "leading" | "trailing" | "tied" | "missid";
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
 * @param x Data frame returned by {@link tmerge}, containing the time-dependent event and covariate columns.
 * @category Survival analysis
 */
export declare function tmergeCounts(x: DataFrame): Record<string, Record<TmergeMatchType, number>>;
/**
 * Build (tstart, tstop] data with time-dependent covariates and events. Equivalent to R's `survival::tmerge()`. The
 * first call makes one interval per subject of `data1` (its `tstart`, default 0, to its `tstop`, default the
 * subject's last event time); later calls on a result add variables from `data2`: a time strictly inside an interval
 * splits it; a tdc applies from its time on (one at or before a subject's start from the start; at a subject's last
 * stop it changes nothing); events mark the interval ending at their time (those beyond a subject's range are
 * dropped). Tied times: the last value for tdc and event, the sum for cumtdc and cumevent. A tdc or event value may be text
 * (no event is then the empty string); an interval ending in cumevent records of value 0 is 0, not the count so far. The counts of the match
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
export declare function tmerge(data1: DataFrame, data2: DataFrame, options: TmergeOptions): DataFrame;
