// Test results (plain objects corresponding to R's htest).
//
// R's named values (statistic, parameter, estimate, null.value) are split into separate number and name
// fields. Only an estimate with two values (e.g. the means of two samples) is an array.

import type { DataUsageResult } from "../internal/dataUsage.js";

/**
 * Alternative hypothesis of a test, as in R. Test options also accept unambiguous
 * abbreviations (`"two"`, `"l"`, `"g"`), like R's `match.arg()`.
 *
 * @category Hypothesis tests
 */
export type Alternative = "two.sided" | "less" | "greater";

/**
 * A sample: an array of numbers.
 *
 * @category Hypothesis tests
 */
export type Sample = readonly number[] | Float64Array;

/**
 * Counts: an array of numbers. A contingency table is passed as an array of rows.
 *
 * @category Hypothesis tests
 */
export type Counts = readonly number[] | Float64Array;

/**
 * Result of a hypothesis test: a plain object mirroring R's `htest` class.
 *
 * R's named values (`statistic`, `parameter`, `estimate`, `null.value`) are split into a
 * number and a separate `...Name` field. `estimate` is an array only when there are two
 * estimates (for example the two means of a two-sample t-test). `conf.int`'s
 * `conf.level` attribute becomes `confLevel`.
 *
 * @category Hypothesis tests
 */
export interface HTest extends DataUsageResult {
  /** Description of the test, as R's `method` (e.g. `"Welch Two Sample t-test"`). */
  method: string;
  /** Alternative hypothesis, always in full form. */
  alternative: Alternative;
  /** Value of the test statistic (R's `statistic`). */
  statistic: number;
  /** Name of the test statistic (e.g. `"t"`, `"X-squared"`, `"V"`, `"W"`). */
  statisticName: string;
  /** Parameter of the null distribution of the statistic, such as degrees of freedom (R's `parameter`). */
  parameter?: number;
  /** Name of `parameter` (e.g. `"df"`). */
  parameterName?: string;
  /** p-value of the test (R's `p.value`). */
  pValue: number;
  /** Confidence interval `[lower, upper]` (R's `conf.int`). */
  confInt?: [number, number];
  /** Confidence level of `confInt` (R's `attr(conf.int, "conf.level")`). */
  confLevel?: number;
  /** Estimate(s) of the parameter being tested (R's `estimate`). */
  estimate?: number | number[];
  /** Name(s) of `estimate` (R's `names(estimate)`), e.g. `"mean of x"`. */
  estimateNames?: string | string[];
  /** Value of the parameter under the null hypothesis (R's `null.value`). */
  nullValue?: number;
  /** Name of `nullValue` (R's `names(null.value)`), e.g. `"difference in means"`. */
  nullValueName?: string;
  /** R's warnings, each once, in R's order (an empty array when there are none). */
  warnings: string[];
}

/** Like R's match.arg, abbreviations ("two", "l", "g") are also accepted */
export function matchAlternative(a: string | null | undefined): Alternative {
  if (a === undefined) return "two.sided";
  // 1.44.3 (W6): null is R's NA, an error naming the option as rejectNullOptions's (before: a raw TypeError on .length)
  if (a === null) throw new RangeError("'arg' must be NULL or a character vector: 'alternative' is null");
  const all: Alternative[] = ["two.sided", "less", "greater"];
  const hit = all.filter((v) => v.startsWith(a));
  if (a.length === 0 || hit.length !== 1) throw new RangeError(`invalid alternative "${a}" (expected "two.sided", "less" or "greater")`);
  return hit[0]!;
}

/** Validate the confidence level (R's t.test also accepts exactly 0 and 1; with 1 the interval is ±Inf) */
export function checkConfLevel(level: number): void {
  if (!(Number.isFinite(level) && level >= 0 && level <= 1)) {
    throw new RangeError("confLevel must be a number between 0 and 1");
  }
}

/**
 * Whether v is a nonnegative count. The slack is absolute: a count is an integer whatever its size, so a relative
 * slack would accept 1e8 + 0.25 and silently round it
 */
export function isCount(v: number): boolean {
  return Number.isFinite(v) && v >= 0 && Math.abs(v - Math.round(v)) <= 1e-7;
}

/**
 * 1.44.3 (U4): throws R's "invalid 'type' (character) of argument" where a count (or a row of counts) holds a string.
 * A string read from a file gets through the checks of `>= 0` (it is compared as a number) and is then joined as text
 * by `+`: chisqTest([["12", "5"], ["7", "9"]]) gave X-squared 328 (1.456 with numbers)
 */
export function checkNotCharacter(x: unknown, message = "invalid 'type' (character) of argument"): void {
  const bad = (v: unknown, depth: number): boolean =>
    typeof v === "string" || (depth < 2 && Array.isArray(v) && v.some((w) => bad(w, depth + 1)));
  if (bad(x, 0)) throw new TypeError(message);
}

/** Validate the confidence level strictly inside (0, 1), as most of R's tests require */
export function checkConfLevelOpen(level: number): void {
  if (!(Number.isFinite(level) && level > 0 && level < 1)) {
    throw new RangeError("'conf.level' must be a single number between 0 and 1");
  }
}
