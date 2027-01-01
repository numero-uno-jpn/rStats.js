// Number formatting for format() and print(): a few significant digits, integers as they are, and scientific notation
// outside [1e-4, 1e6). Written for rStats.js (no ported code).
/** A number with `digits` significant digits (integers below 1e15 in full; NaN, Inf and -Inf as R prints them) */
export function formatNumber(x, digits = 4) {
    if (Number.isNaN(x))
        return "NaN";
    if (x === Infinity)
        return "Inf";
    if (x === -Infinity)
        return "-Inf";
    if (Number.isInteger(x) && Math.abs(x) < 1e15)
        return String(x);
    const a = Math.abs(x);
    if (a >= 1e-4 && a < 1e6) {
        // (toPrecision writes a value that rounds up to 10^digits in exponent form, 9999.7 -> "1.000e+4": as a plain number)
        const p = x.toPrecision(digits);
        const s = a >= 10 ** digits ? String(Math.round(x)) : p.includes("e") ? String(Number(p)) : trimZeros(p);
        // rounded up to 1e6 (999999.7): written as the numbers from 1e6 are ("1e+06", not "1000000")
        if (Math.abs(Number(s)) < 1e6)
            return s;
    }
    const [m, e] = x.toExponential(digits - 1).split("e");
    const exp = Number(e);
    return `${trimZeros(m)}e${exp < 0 ? "-" : "+"}${String(Math.abs(exp)).padStart(2, "0")}`;
}
/** Trailing zeros of a decimal fraction removed ("14.00" -> "14", "0.5000" -> "0.5") */
function trimZeros(s) {
    return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
}
/**
 * A confidence level as percent, not rounded to the digits of the result: a stated level as it is (97.5, 99.999), the
 * achieved level of an exact interval (96.1181640625) to four significant digits, more where that would give 100
 */
export function formatLevel(level) {
    const percent = Number((100 * level).toPrecision(12));
    if (/^-?\d+(\.\d{1,3})?$/.test(String(percent)))
        return String(percent);
    for (let d = 4; d < 12; d++) {
        const s = Number(percent.toPrecision(d));
        if (s !== 100)
            return String(s);
    }
    return String(percent);
}
/** The smallest p-value printed as a number; below it "< 0.0001" (in the locale's words) */
export const P_FLOOR = 1e-4;
