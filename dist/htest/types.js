// Test results (plain objects corresponding to R's htest).
//
// R's named values (statistic, parameter, estimate, null.value) are split into separate number and name
// fields. Only an estimate with two values (e.g. the means of two samples) is an array.
/** Like R's match.arg, abbreviations ("two", "l", "g") are also accepted */
export function matchAlternative(a) {
    if (a === undefined)
        return "two.sided";
    // 1.44.3 (W6): null is R's NA, an error naming the option as rejectNullOptions's (before: a raw TypeError on .length)
    if (a === null)
        throw new RangeError("'arg' must be NULL or a character vector: 'alternative' is null");
    const all = ["two.sided", "less", "greater"];
    const hit = all.filter((v) => v.startsWith(a));
    if (a.length === 0 || hit.length !== 1)
        throw new RangeError(`invalid alternative "${a}" (expected "two.sided", "less" or "greater")`);
    return hit[0];
}
/** Validate the confidence level (R's t.test also accepts exactly 0 and 1; with 1 the interval is ±Inf) */
export function checkConfLevel(level) {
    if (!(Number.isFinite(level) && level >= 0 && level <= 1)) {
        throw new RangeError("confLevel must be a number between 0 and 1");
    }
}
/**
 * Whether v is a nonnegative count. The slack is absolute: a count is an integer whatever its size, so a relative
 * slack would accept 1e8 + 0.25 and silently round it
 */
export function isCount(v) {
    return Number.isFinite(v) && v >= 0 && Math.abs(v - Math.round(v)) <= 1e-7;
}
/**
 * 1.44.3 (U4): throws R's "invalid 'type' (character) of argument" where a count (or a row of counts) holds a string.
 * A string read from a file gets through the checks of `>= 0` (it is compared as a number) and is then joined as text
 * by `+`: chisqTest([["12", "5"], ["7", "9"]]) gave X-squared 328 (1.456 with numbers)
 */
export function checkNotCharacter(x, message = "invalid 'type' (character) of argument") {
    const bad = (v, depth) => typeof v === "string" || (depth < 2 && Array.isArray(v) && v.some((w) => bad(w, depth + 1)));
    if (bad(x, 0))
        throw new TypeError(message);
}
/** Validate the confidence level strictly inside (0, 1), as most of R's tests require */
export function checkConfLevelOpen(level) {
    if (!(Number.isFinite(level) && level > 0 && level < 1)) {
        throw new RangeError("'conf.level' must be a single number between 0 and 1");
    }
}
