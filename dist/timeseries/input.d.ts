/**
 * The series as numbers. Throws a RangeError naming the function when a value is infinite, when a value is missing
 * (NaN) and `missing` is "fail", or when fewer than `minLength` values are observed.
 */
export declare function tsInput(x: readonly number[], what: string, options?: {
    missing?: "allow" | "fail";
    minLength?: number;
}): number[];
/**
 * The confidence levels of a forecast, in percent (default 80 and 95), by forecast's rule: levels all inside (0, 1) are
 * fractions and are multiplied by 100; otherwise a level below 0 or above 99.99 is an error.
 */
export declare function forecastLevels(level?: readonly number[]): number[];
