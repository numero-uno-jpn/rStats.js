/**
 * Dates and date-times as text for every finite value, with integer arithmetic on the proleptic Gregorian calendar
 * (no Date object, whose range is about +-1e8 days): experiments/debug144-log.md I9.
 */
/** A whole number of days since 1970-01-01 as "YYYY-MM-DD" */
export declare function civilDate(days: number | bigint): string;
/** `units` split into whole days (floored) and the units of the day left (0 up to, not including, perDay) */
export declare function splitDays(units: number, perDay: number): {
    days: number | bigint;
    rest: number;
};
