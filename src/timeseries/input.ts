// Checks of the series given to the time-series functions (1.20.0's edge-case review, experiments/tsmeta120-log.md
// 107): an infinite value is an error everywhere (R's functions fail with various messages or return NaN, and an
// infinite value cannot be a missing one); a missing value (NaN) is an error where the method has no rule for it
// (R's own functions fail there too); and the series must be long enough for the method. Written for rStats.js (no
// ported code).

/**
 * The series as numbers. Throws a RangeError naming the function when a value is infinite, when a value is missing
 * (NaN) and `missing` is "fail", or when fewer than `minLength` values are observed.
 */
export function tsInput(x: readonly number[], what: string, options: { missing?: "allow" | "fail"; minLength?: number } = {}): number[] {
  const y = x.map(Number);
  let observed = 0;
  for (const v of y) {
    if (v === Infinity || v === -Infinity) throw new RangeError(`${what}: the series contains infinite values`);
    if (Number.isNaN(v)) { if (options.missing !== "allow") throw new RangeError(`${what}: the series contains missing values`); } else observed++;
  }
  const min = options.minLength ?? 1;
  if (observed < min) throw new RangeError(`${what}: at least ${min} observation${min === 1 ? " is" : "s are"} needed (got ${observed})`);
  return y;
}

/**
 * The confidence levels of a forecast, in percent (default 80 and 95), by forecast's rule: levels all inside (0, 1) are
 * fractions and are multiplied by 100; otherwise a level below 0 or above 99.99 is an error.
 */
export function forecastLevels(level: readonly number[] = [80, 95]): number[] {
  if (level.every((l) => l > 0 && l < 1)) return level.map((l) => 100 * l);
  if (!level.every((l) => l >= 0 && l <= 99.99)) throw new RangeError("Confidence limit out of range");
  return [...level];
}
