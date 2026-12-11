// Double-double building blocks for location-scale distributions (logistic, Cauchy, Weibull, etc.).
//
// The relative error of exp(-t) equals the absolute error of t. At t = 700 the rounding of t (0.5 ulp ≈ 6e-14)
// becomes the relative error of the probability directly, so the parts that build t are computed in double-double.
// The method is the standard argument reduction (x = n log 2 + r, Taylor series on r scaled by 2^-10, then repeated squaring).
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): first written in the preliminary repository
// rStats.js-dev (2026-10-20 and 21) under its rule of not reading R's source; no ported code. Its lines from
// 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API documentation,
// made from R's output and the reports, not from R's source.
import { ddAdd, ddLog, ddMul, ddMulNum, ddSub, isDoubleDouble, twoProd, twoSum } from "../special/dd.js";
const LN2 = [0.6931471805599453, 2.3190468138462996e-17];
/** exp(x) as double-double. If the result is subnormal or overflows, only the double value */
export function ddExp(x) {
    const hi = x[0];
    if (!isDoubleDouble())
        return [Math.exp(hi), 0];
    if (Number.isNaN(hi))
        return [NaN, 0];
    if (hi > 709.8)
        return [Infinity, 0];
    // (exp(hi) is 0 below about -745.1, where the low part of a huge hi can exceed 1 in size: 0 times a negative 1 +
    // x[1] was -0, and 1 / rgamma(1.1e-85, scale 3) -Infinity in rinvgamma; 1.35.1)
    if (hi < -708)
        return [hi < -746 ? 0 : Math.exp(hi) * (1 + x[1]), 0];
    const n = Math.round(hi / LN2[0]);
    // r = x - n log 2 (|r| <= 0.35)
    let r = ddSub(x, ddMulNum(LN2, n));
    const K = 1024;
    r = [r[0] / K, r[1] / K];
    // expm1(r) = r + r^2/2! + ... (|r| < 3.5e-4, so 10 terms get below 1e-40)
    let term = r;
    let sum = r;
    for (let k = 2; k < 20; k++) {
        term = ddMul(term, r);
        term = [term[0] / k, term[1] / k];
        sum = ddAdd(sum, term);
        if (Math.abs(term[0]) < 1e-36)
            break;
    }
    // (1 + e)^2 - 1 = e (2 + e), applied 10 times (K = 2^10)
    for (let i = 0; i < 10; i++)
        sum = ddMul(sum, ddAdd(sum, [2, 0]));
    const s = ddAdd(sum, [1, 0]);
    // Multiply by 2^n (n in -1022..1024; split into two steps to avoid overflow)
    const h = Math.trunc(n / 2);
    const f1 = 2 ** h;
    const f2 = 2 ** (n - h);
    return [s[0] * f1 * f2, s[1] * f1 * f2];
}
/**
 * (x - location) / scale as double-double,
 * without the rounding of the subtraction and division (it gets amplified in distributions that use the standardised value in an exponent).
 * If the result is not finite, only the double value.
 */
export function standardizeDD(x, location, scale) {
    const diff = x - location;
    if (!Number.isFinite(diff)) {
        // x - location overflows although both are finite: from the halves (exact), then times 2
        if (Number.isFinite(x) && Number.isFinite(location)) {
            const h = standardizeDD(x * 0.5, location * 0.5, scale);
            return [h[0] * 2, h[1] * 2];
        }
        return [diff / scale, 0];
    }
    const d = location === 0 ? [x, 0] : twoSum(x, -location);
    if (scale === 1)
        return d;
    const q1 = d[0] / scale;
    if (!Number.isFinite(q1) || q1 === 0)
        return [q1, 0];
    return divideTail(d, scale, q1);
}
/** d / scale as double-double from its rounded value q1: the remainder d - q1 scale gives the second term */
function divideTail(d, scale, q1) {
    if (Math.abs(d[0]) < 2 ** -900) {
        // Near the subnormal range the error term of q1 scale underflows (the low part of x / scale was 4.8e-10 relative
        // off at x = 1.3e-314): everything times 2^600 (exact) and back
        const f = 2 ** 600;
        const r = divideTail([d[0] * f, d[1] * f], scale, q1 * f);
        return [r[0] / f, r[1] / f];
    }
    const st = mulDD(scale, q1);
    if (!Number.isFinite(st[0])) {
        // Near the largest double q1 scale can round up to Infinity (the remainder was then NaN): divide d 2^-40 instead
        // (exact, and small enough for mulDD's exact product) and scale back
        const f = 2 ** -40;
        const r = divideTail([d[0] * f, d[1] * f], scale, q1 * f);
        return [r[0] / f, r[1] / f];
    }
    const rem = ddSub(d, st);
    const q2 = (rem[0] + rem[1]) / scale;
    return twoSum(q1, q2);
}
/**
 * log(a / b) as double-double for positive finite a and b: log a - log b, which keeps its digits where a / b is
 * subnormal, 0 or overflows (the log of a subnormal ratio has lost them in the division)
 */
export function logRatioDD(a, b) {
    return ddSub(ddLog([a, 0]), ddLog([b, 0]));
}
/**
 * a b as double-double: twoProd, which keeps the error term of a finite product also where Veltkamp splitting would
 * overflow (it splits the operands scaled by powers of 2); only the double product when that is not finite
 */
export function mulDD(a, b) {
    return twoProd(a, b);
}
/** exp(-t) (t is double-double). The low-order part of t enters to first order */
export function expNeg(t) {
    if (t[0] > 708) {
        // Near the subnormal range: do all rounding in one final step
        return Math.exp(700 - t[0]) * (1 - t[1]) * Math.exp(-700);
    }
    return Math.exp(-t[0]) * (1 - t[1]);
}
/**
 * exp(-t) / s (t double-double, s > 0) where exp(-t) is below the normal range and s small enough to bring the quotient
 * back into it: exp(-t) itself would be rounded on the subnormal grid (a density formed so had lost digits:
 * dlaplace(9.4863e-158, { mu: 9.4863e-158 + 4.5e-167, sigma: 6.04e-171 }) was 6e-4 off). With k = round(t / log 2) and
 * s = f 2^j (f in [1, 2)), it is exp(-(t - k log 2)) / f times 2^(-k - j), the power of two applied last (in two
 * steps, the first within the normal range), so that the only rounding into the subnormal range is the final one
 */
export function expNegOver(t, s) {
    // (beyond t = 2000 the quotient is below e^-1255 even for the smallest s)
    if (!(t[0] < 2000) || s === Infinity)
        return 0;
    let j = 0;
    let f = s;
    if (f < 2 ** -1000) {
        f *= 2 ** 600;
        j = -600;
    }
    const e = Math.floor(Math.log2(f));
    f *= 2 ** -e;
    j += e;
    const k = Math.round(t[0] / LN2[0]);
    const r = ddSub(t, ddMulNum(LN2, k));
    const v = (Math.exp(-r[0]) * (1 - r[1])) / f;
    const n = -k - j;
    const h = Math.trunc(n / 2);
    return v * 2 ** h * 2 ** (n - h);
}
/** log(1 - exp(x)) (x <= 0). Switches method by the size of x to avoid cancellation */
export function log1mExp(x) {
    return x > -Math.LN2 ? Math.log(-Math.expm1(x)) : Math.log1p(-Math.exp(x));
}
/** log(e^a + e^b) */
export function logAddExp(a, b) {
    const m = Math.max(a, b);
    // both ends: -Inf + -Inf and Inf + Inf (Inf - Inf in the shift would be NaN)
    if (m === -Infinity || m === Infinity)
        return m;
    return m + Math.log1p(Math.exp(Math.min(a, b) - m));
}
/** log(e^a - e^b) for a >= b */
export function logSubExp(a, b) {
    return b === -Infinity ? a : a + log1mExp(b - a);
}
/** Log of the lower probability 1 - exp(-t) (t double-double, t > 0). For large t, exp(-t) includes the low-order part of t */
export function logOneMinusExpNeg(t) {
    return t[0] > Math.LN2 ? Math.log1p(-expNeg(t)) : Math.log(-Math.expm1(-(t[0] + t[1])));
}
/** location + scale t with a single rounding (the rounding of scale t would show up in the subtraction with location) */
export function locationScale(location, scale, t) {
    // scale = Inf at the median (t = 0): location, the limit (Inf times 0 would be NaN; other t give ±Inf)
    if (t === 0 && scale === Infinity)
        return location;
    const st = mulDD(scale, t);
    if (!Number.isFinite(st[0]) || !Number.isFinite(location)) {
        // scale t overflows although the three are finite: location and scale divided by a power of 2 (exact) first, the
        // result multiplied back (finite whenever it is representable)
        if (Number.isFinite(location) && Number.isFinite(scale) && Number.isFinite(t)) {
            const k = Math.ceil(Math.log2(Math.abs(scale)));
            const r = ddAdd(mulDD(ldexpSafe(scale, -k), t), [ldexpSafe(location, -k), 0]);
            return ldexpSafe(r[0] + r[1], k);
        }
        return location + st[0];
    }
    const r = ddAdd(st, [location, 0]);
    return r[0] + r[1];
}
/** v 2^k in two steps (2^k alone may overflow or underflow) */
function ldexpSafe(v, k) {
    const a = Math.trunc(k / 2);
    return v * 2 ** a * 2 ** (k - a);
}
/**
 * (x - location) / scale in double, as the plain formula gives it, but from the halves of x and location when their
 * difference overflows although both are finite (z itself may be in range)
 */
export function standardizeValue(x, location, scale) {
    const diff = x - location;
    if (Number.isFinite(diff) || !Number.isFinite(x) || !Number.isFinite(location))
        return diff / scale;
    return ((x * 0.5 - location * 0.5) / scale) * 2;
}
/** location + scale t in double, as the plain formula gives it, unless scale t overflows (then as locationScale) */
export function affine(location, scale, t) {
    if (t === 0 && scale === Infinity)
        return location; // the limit at the median, as in locationScale
    const st = scale * t;
    if (Number.isFinite(st) || !Number.isFinite(scale) || !Number.isFinite(t) || !Number.isFinite(location))
        return location + st;
    return locationScale(location, scale, t);
}
