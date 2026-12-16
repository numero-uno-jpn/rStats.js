// The event indicator of a survival response, read as R's Surv() reads it, shared by the Surv() of the formulas
// (survivalFormula.ts, survSplit) and the array forms of survfit, survdiff, coxph, survfitCoxph, clogit's y,
// survivalROC, survreg and rmst2 (rStats.js 1.45.1, briefs/levels/audit.md). The rules were taken from Surv()'s
// printed results (experiments/levels/01-surv-codes.txt, 02-surv-rule.txt):
// - logical: true is an event, false censored;
// - numbers: the 1/2 coding (1 censored, 2 event) when the largest non-missing value is 2, else the 0/1 coding;
//   any other value (0 or 1.5 in a 1/2 coding, 2, 3, 0.5, -1 or Infinity in a 0/1 coding) is invalid. R makes an
//   invalid value NA with the warning "Invalid status value, converted to NA"; the formulas keep that, the array forms
//   stop with an error naming the values found (rStats.js's rule for inputs with no defined meaning; differences/).
// - missing values (null, undefined, NaN) stay NaN.
//
// Written for rStats.js, no ported code.

import { binaryLevels } from "./levels.js";

/** R's warning for a status that no coding defines */
export const INVALID_STATUS = "Invalid status value, converted to NA";

/** The error of Surv() for an event that is neither numbers nor booleans (R: "Invalid status value, must be logical or numeric") */
export const SURV_EVENT_TYPE = "Surv(): the event must be numeric or logical";

/** The reading of an event indicator: 0 censored, 1 event, NaN missing or invalid */
export interface EventReading {
  status: number[];
  /** Whether some non-missing value was invalid under the coding (made NaN) */
  invalid: boolean;
}

const isMissing = (v: unknown): boolean => v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));

/** The distinct non-missing values of `values`, sorted, as text: the first `max` and their number when there are more */
export function foundValues(values: ArrayLike<unknown>, max = 6): string {
  const seen = new Map<string, unknown>();
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (isMissing(v)) continue;
    const key = typeof v === "string" ? JSON.stringify(v) : String(v);
    if (!seen.has(key)) seen.set(key, v);
  }
  const rank = (v: unknown): number => (typeof v === "boolean" ? 0 : typeof v === "number" ? 1 : 2);
  const sorted = [...seen.entries()].sort(([ka, a], [kb, b]) =>
    rank(a) !== rank(b) ? rank(a) - rank(b) : typeof a === "number" && typeof b === "number" ? a - b : ka < kb ? -1 : ka > kb ? 1 : 0);
  const shown = sorted.slice(0, max).map(([k]) => k).join(", ");
  return sorted.length > max ? `${shown}, ... (${sorted.length} distinct values)` : shown;
}

/**
 * Surv()'s reading of numbers or booleans (one kind, not both; see the file's head). Throws a TypeError with
 * `typeMessage` for any other kind of value (R: "Invalid status value, must be logical or numeric").
 */
export function readEvent(values: ArrayLike<unknown>, typeMessage: string): EventReading {
  const n = values.length;
  let numbers = false, booleans = false, max = -Infinity;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    if (isMissing(v)) continue;
    if (typeof v === "boolean") booleans = true;
    else if (typeof v === "number") {
      numbers = true;
      if (v > max) max = v;
    } else throw new TypeError(typeMessage);
  }
  // (a JavaScript array can mix the two; R's c() would turn TRUE into 1 and so a TRUE beside a 2 into a censoring)
  if (numbers && booleans) throw new TypeError(typeMessage);
  const shift = max === 2 ? 1 : 0;
  const status = new Array<number>(n);
  let invalid = false;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    if (isMissing(v)) status[i] = NaN;
    else if (typeof v === "boolean") status[i] = v ? 1 : 0;
    else {
      const s = (v as number) - shift;
      if (s === 0 || s === 1) status[i] = s;
      else {
        status[i] = NaN;
        invalid = true;
      }
    }
  }
  return { status, invalid };
}

/**
 * The event indicator of an array form as 0/1 (NaN missing), with Surv()'s codings: 0/1, 1/2 or booleans. A value no
 * coding defines is an error naming the values found (R's Surv() makes it NA with a warning).
 *
 * @param name The argument's name in the messages (`status`, `y`).
 * @param noun What 1 means (`event`, `case`).
 */
export function eventStatus(values: ArrayLike<unknown>, name: string, noun = "event"): number[] {
  const codings = `0/1 (1 = ${noun}), 1/2 (2 = ${noun}) or true/false (true = ${noun})`;
  const r = readEvent(values, `'${name}' must contain numbers or booleans, one kind, coded ${codings}; found ${foundValues(values)}`);
  if (r.invalid) throw new RangeError(`'${name}' must be coded ${codings}; found ${foundValues(values)}`);
  return r.status;
}

/**
 * The event indicator of an array form as 0/1 (NaN missing): coded by the `levels` option when it lists `name`
 * ([the censored value, the event value], 1.46.0; any other value is an error), else by Surv()'s codings
 * (eventStatus).
 */
export function eventStatusLevels(values: ArrayLike<unknown>, levels: unknown, fn: string, name = "status", noun = "event", survival = true): number[] {
  return binaryLevels(values, levels, { fn, name, survival }) ?? eventStatus(values, name, noun);
}
