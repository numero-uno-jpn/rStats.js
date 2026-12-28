/** R's warning for a status that no coding defines */
export declare const INVALID_STATUS = "Invalid status value, converted to NA";
/** The error of Surv() for an event that is neither numbers nor booleans (R: "Invalid status value, must be logical or numeric") */
export declare const SURV_EVENT_TYPE = "Surv(): the event must be numeric or logical";
/** The reading of an event indicator: 0 censored, 1 event, NaN missing or invalid */
export interface EventReading {
    status: number[];
    /** Whether some non-missing value was invalid under the coding (made NaN) */
    invalid: boolean;
}
/** The distinct non-missing values of `values`, sorted, as text: the first `max` and their number when there are more */
export declare function foundValues(values: ArrayLike<unknown>, max?: number): string;
/**
 * Surv()'s reading of numbers or booleans (one kind, not both; see the file's head). Throws a TypeError with
 * `typeMessage` for any other kind of value (R: "Invalid status value, must be logical or numeric").
 */
export declare function readEvent(values: ArrayLike<unknown>, typeMessage: string): EventReading;
/**
 * The event indicator of an array form as 0/1 (NaN missing), with Surv()'s codings: 0/1, 1/2 or booleans. A value no
 * coding defines is an error naming the values found (R's Surv() makes it NA with a warning).
 *
 * @param name The argument's name in the messages (`status`, `y`).
 * @param noun What 1 means (`event`, `case`).
 */
export declare function eventStatus(values: ArrayLike<unknown>, name: string, noun?: string): number[];
/**
 * The event indicator of an array form as 0/1 (NaN missing): coded by the `levels` option when it lists `name`
 * ([the censored value, the event value], 1.46.0; any other value is an error), else by Surv()'s codings
 * (eventStatus).
 */
export declare function eventStatusLevels(values: ArrayLike<unknown>, levels: unknown, fn: string, name?: string, noun?: string, survival?: boolean): number[];
