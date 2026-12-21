/**
 * Dates and date-times as text for every finite value, with integer arithmetic on the proleptic Gregorian calendar
 * (no Date object, whose range is about +-1e8 days): experiments/debug144-log.md I9.
 */

const pad2 = (n: number): string => String(n).padStart(2, "0");

/**
 * A year as JavaScript's Date.prototype.toISOString writes it, extended past the range of Date (the option is named
 * "iso" for JavaScript): 4 digits for 0 to 9999, else a sign and at least 6 digits ("+012345", "-000001"); inside the
 * range of Date the strings are those of 1.44.0 (experiments/debug144-log.md I9)
 */
function yearText(year: number | bigint): string {
  if (year >= 0 && year <= 9999) return String(year).padStart(4, "0");
  const negative = year < 0;
  return `${negative ? "-" : "+"}${String(negative ? -year : year).padStart(6, "0")}`;
}

/** The month and day of the day `doe` (0 to 146096) of a 400-year era that starts on 1 March, and the year in the era */
function inEra(doe: number): { yoe: number; month: number; day: number } {
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  return { yoe, month, day };
}

/** A whole number of days since 1970-01-01 as "YYYY-MM-DD" */
export function civilDate(days: number | bigint): string {
  if (typeof days === "number" && Math.abs(days) <= 2 ** 52) {
    const z = days + 719468;
    const era = Math.floor(z / 146097);
    const { yoe, month, day } = inEra(z - era * 146097);
    return `${yearText(yoe + era * 400 + (month <= 2 ? 1 : 0))}-${pad2(month)}-${pad2(day)}`;
  }
  // beyond 2^52 days every double is a whole number: exact with BigInt
  const z = BigInt(days) + 719468n;
  const era = z >= 0n ? z / 146097n : (z - 146096n) / 146097n;
  const { yoe, month, day } = inEra(Number(z - era * 146097n));
  return `${yearText(BigInt(yoe) + era * 400n + (month <= 2 ? 1n : 0n))}-${pad2(month)}-${pad2(day)}`;
}

/** `units` split into whole days (floored) and the units of the day left (0 up to, not including, perDay) */
export function splitDays(units: number, perDay: number): { days: number | bigint; rest: number } {
  if (Math.abs(units) < 2 ** 53) {
    let days = Math.floor(units / perDay);
    let rest = units - days * perDay;
    // (the division rounds: the day is put right when it went one over or under)
    if (rest < 0) { days--; rest += perDay; } else if (rest >= perDay) { days++; rest -= perDay; }
    return { days, rest };
  }
  // beyond 2^53 every double is a whole number: exact with BigInt
  const u = BigInt(units);
  const p = BigInt(perDay);
  const days = u >= 0n ? u / p : (u - p + 1n) / p;
  return { days, rest: Number(u - days * p) };
}
