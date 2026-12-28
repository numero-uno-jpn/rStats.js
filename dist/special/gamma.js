// Ported from xsf include/xsf/cephes/gamma.h and include/xsf/cephes/unity.h (lgam1p)
// (xsf commit c6a3afe).
// Cephes Math Library Release 2.8, Copyright 1984, 1995, 2000 by Stephen L. Moshier.
// xsf Copyright (c) 2024, SciPy. BSD-3-Clause. See THIRD_PARTY_NOTICES.md.
// generated: na-normalize.mjs (import)
import { naNumber } from "../internal/missing.js";
import { EULER, LOGPI, LS2PI, MACHEP, MAXGAM } from "./constants.js";
import { p1evl, polevl } from "./polevl.js";
import { ddAdd, ddDiv, ddLog, ddMul, ddMulNum, twoProd, twoSum } from "./dd.js";
import { ddExp } from "../internal/ddexp.js";
const GAMMA_P = [
    1.60119522476751861407e-4, 1.19135147006586384913e-3, 1.04213797561761569935e-2,
    4.76367800457137231464e-2, 2.07448227648435975150e-1, 4.94214826801497100753e-1,
    9.99999999999999996796e-1,
];
const GAMMA_Q = [
    -2.31581873324120129819e-5, 5.39605580493303397842e-4, -4.45641913851797240494e-3,
    1.18139785222060435552e-2, 3.58236398605498653373e-2, -2.34591795718243348568e-1,
    7.14304917030273074085e-2, 1.00000000000000000320e0,
];
/** sin(pi x). Does not lose accuracy to the rounding of pi x even for large x */
export function sinpi(x) {
    let s = 1;
    if (x < 0) {
        x = -x;
        s = -1;
    }
    const r = x % 2;
    if (r < 0.5)
        return s * Math.sin(Math.PI * r);
    if (r > 1.5)
        return s * Math.sin(Math.PI * (r - 2));
    return -s * Math.sin(Math.PI * (r - 1));
}
/**
 * Gamma function for x > 33. Gamma(x) = Gamma(n + 1) = sqrt(2 pi n) (n/e)^n exp(stirlerr(n)), n = x - 1.
 * The exponent of (n/e)^n = exp(n log n - n) is in the hundreds, so it is assembled in double-double.
 * Replaces xsf's Stirling approximation (polynomial STIR), which has a relative error of 7e-14 at x = 170.
 */
function stirf(x) {
    // MAXGAM rounds to the largest double whose Gamma is finite, so only beyond it is the result Infinity
    if (x > MAXGAM)
        return Infinity;
    return stirfDD(x)[0];
}
/** 2 pi and pi as double-double */
const TWO_PI_DD = [6.283185307179586, 2.4492935982947064e-16];
const PI_DD = [3.141592653589793, 1.2246467991473532e-16];
/** sqrt(a) as double-double (a > 0): one Newton correction of the double square root */
function ddSqrt(a) {
    const s = Math.sqrt(a[0]);
    const [p, e] = twoProd(s, s);
    return twoSum(s, (a[0] - p - e + a[1]) / (2 * s));
}
/**
 * stirf in double-double (x in (33, MAXGAM]): the exponent n log n - n + stirlerr(n) (n = x - 1, exact), its exp and
 * sqrt(2 pi n) all in double-double, so that only the final rounding remains. -n and stirlerr(n) in double-double:
 * their sum rounded in double lost up to half an ulp of n in the exponent, a relative error of 1.4e-14 at x = 160 (1.35.1
 * P2, experiments/check1351-p2-log.md); exp, sqrt and the products in double left up to 2 ulp (1.47.0, 4 ulp for
 * negative x; experiments/w147/w1num/c6-gamma)
 */
function stirfDD(x) {
    const n = x - 1;
    const e = ddAdd(ddAdd(ddMulNum(ddLog([n, 0]), n), [-n, 0]), [stirlerrForGamma(n), 0]);
    return ddMul(ddSqrt(ddMulNum(TWO_PI_DD, n)), ddExp(e));
}
/**
 * Gamma function. Equivalent to R's `gamma()`. Takes a single number.
 *
 * @param x - Argument.
 * @returns Gamma(x). `NaN` at zero and negative integers; `Infinity` on overflow.
 *
 * @example
 * ```ts
 * gamma(5);    // 24
 * gamma(0.5);  // 1.7724538509055159 (sqrt(pi))
 * ```
 *
 * @category Special functions
 */
export function gamma(x) {
    x = naNumber(x); // generated: na-normalize.mjs
    if (!Number.isFinite(x))
        return x > 0 ? x : NaN;
    if (x === 0)
        return NaN; // NaN at 0, as in R (xsf gives ±Inf)
    const q = Math.abs(x);
    if (q > 33) {
        if (x < 0) {
            let p = Math.floor(q);
            if (p === q)
                return NaN; // negative integers are poles
            const sgngam = p % 2 === 0 ? -1 : 1;
            let z = q - p;
            if (z > 0.5) {
                p += 1;
                z = q - p;
            }
            const sz = Math.abs(sinpi(z));
            z = q * sz;
            if (z === 0)
                return sgngam * Infinity;
            // pi / (q |sin(pi z)| Gamma(q)) in double-double: only sinpi's rounding and the final one remain (1.47.0)
            if (q <= MAXGAM) {
                const denom = ddMul(twoProd(q, sz), stirfDD(q));
                if (Number.isFinite(denom[0]))
                    return sgngam * ddDiv(PI_DD, denom)[0];
            }
            const denom = Math.abs(z) * stirf(q);
            if (Number.isFinite(denom))
                return (sgngam * Math.PI) / denom;
            // The denominator overflows (q beyond 171.6, or near it) while the result is a subnormal down to q = 177.5:
            // Gamma(q) = Gamma(q - 10) (q - 1) ... (q - 10), with q - 10 exact, and the result rounded once at the end
            let prod = 1;
            for (let i = 1; i <= 10; i++)
                prod *= q - i;
            return (sgngam * Math.PI) / (Math.abs(z) * stirf(q - 10)) / prod;
        }
        return stirf(x);
    }
    let z = 1;
    while (x >= 3) {
        x -= 1;
        z *= x;
    }
    while (x < 0) {
        if (x > -1e-9)
            return small(x, z);
        z /= x;
        x += 1;
    }
    while (x < 2) {
        if (x < 1e-9)
            return small(x, z);
        z /= x;
        x += 1;
    }
    if (x === 2)
        return z;
    x -= 2;
    return (z * polevl(x, GAMMA_P)) / polevl(x, GAMMA_Q);
}
function small(x, z) {
    if (x === 0)
        return NaN; // the original argument was a negative integer
    return z / ((1 + EULER * x) * x);
}
/* A: Stirling's formula expansion of log Gamma; B, C: log Gamma between 2 and 3 */
const GAMMA_A = [
    8.11614167470508450300e-4, -5.95061904284301438324e-4, 7.93650340457716943945e-4,
    -2.77777777730099687205e-3, 8.33333333333331927722e-2,
];
const GAMMA_B = [
    -1.37825152569120859100e3, -3.88016315134637840924e4, -3.31612992738871184744e5,
    -1.16237097492762307383e6, -1.72173700820839662146e6, -8.53555664245765465627e5,
];
const GAMMA_C = [
    -3.51815701436523470549e2, -1.70642106651881159223e4, -2.20528590553854454839e5,
    -1.13933444367982507207e6, -2.53252307177582951285e6, -2.01889141433532773231e6,
];
const MAXLGM = 2.556348e305;
function lgamLargeX(x) {
    const q = (x - 0.5) * Math.log(x) - x + LS2PI;
    if (x > 1.0e8)
        return q;
    const p = 1 / (x * x);
    return q + ((7.9365079365079365079365e-4 * p - 2.7777777777777777777778e-3) * p + 0.0833333333333333333333) / x;
}
/** log|Gamma(x)| and the sign of the gamma function. */
export function lgammaSign(x) {
    if (!Number.isFinite(x))
        return { value: x === -Infinity ? Infinity : x, sign: 1 };
    if (x < -34) {
        const q = -x;
        const w = lgammaSign(q).value;
        let p = Math.floor(q);
        if (p === q)
            return { value: Infinity, sign: 1 };
        const sign = p % 2 === 0 ? -1 : 1;
        let z = q - p;
        if (z > 0.5) {
            p += 1;
            z = p - q;
        }
        z = q * sinpi(z);
        if (z === 0)
            return { value: Infinity, sign: 1 };
        return { value: LOGPI - Math.log(z) - w, sign };
    }
    // log|Γ(x)| = -log|x| - γ x + O(x²), -log|x| to the double; the product below overflowed (1 / x) and lgamma was Infinity
    // at a subnormal x (lgamma(5e-324) is 744.44007192138122, as R gives)
    if (x !== 0 && Math.abs(x) < 1e-300)
        return { value: -Math.log(Math.abs(x)), sign: x > 0 ? 1 : -1 };
    if (x < 13) {
        let z = 1;
        let p = 0;
        let u = x;
        while (u >= 3) {
            p -= 1;
            u = x + p;
            z *= u;
        }
        while (u < 2) {
            if (u === 0)
                return { value: Infinity, sign: 1 };
            z /= u;
            p += 1;
            u = x + p;
        }
        let sign = 1;
        if (z < 0) {
            sign = -1;
            z = -z;
        }
        if (u === 2)
            return { value: Math.log(z), sign };
        p -= 2;
        const xx = x + p;
        return { value: Math.log(z) + (xx * polevl(xx, GAMMA_B)) / p1evl(xx, GAMMA_C), sign };
    }
    if (x > MAXLGM)
        return { value: Infinity, sign: 1 };
    if (x >= 1000)
        return { value: lgamLargeX(x), sign: 1 };
    const q = (x - 0.5) * Math.log(x) - x + LS2PI;
    const p = 1 / (x * x);
    return { value: q + polevl(p, GAMMA_A) / x, sign: 1 };
}
/**
 * Natural logarithm of the absolute value of the gamma function, log|Gamma(x)|.
 * Equivalent to R's `lgamma()`. Takes a single number.
 *
 * Near the zeros x = 1 and x = 2 the result keeps full relative accuracy
 * (computed as lgamma(1 + e) = lgamma1p(e) and lgamma(2 + e) = lgamma1p(e) + log1p(e)).
 *
 * @param x - Argument.
 * @returns log|Gamma(x)|.
 *
 * @example
 * ```ts
 * lgamma(100);   // 359.1342053695754
 * lgamma(-0.5);  // 1.2655121234846454
 * ```
 *
 * @category Special functions
 */
export function lgamma(x) {
    x = naNumber(x); // generated: na-normalize.mjs
    if (Math.abs(x - 1) <= 0.2)
        return lgamma1p(x - 1);
    if (Math.abs(x - 2) <= 0.2)
        return lgamma1p(x - 2) + Math.log1p(x - 2);
    return lgammaSign(x).value;
}
/* zeta(n) for n = 2..41 (coefficients of the Taylor expansion in lgam1p) */
const ZETA = [
    1.6449340668482264, 1.2020569031595942, 1.0823232337111381, 1.03692775514337,
    1.0173430619844492, 1.0083492773819229, 1.0040773561979444, 1.0020083928260821,
    1.000994575127818, 1.0004941886041194, 1.000246086553308, 1.0001227133475785,
    1.0000612481350588, 1.000030588236307, 1.0000152822594086, 1.0000076371976379,
    1.000003817293265, 1.0000019082127165, 1.0000009539620338, 1.0000004769329869,
    1.0000002384505027, 1.0000001192199259, 1.0000000596081891, 1.0000000298035034,
    1.0000000149015549, 1.0000000074507118, 1.000000003725334, 1.0000000018626598,
    1.0000000009313275, 1.0000000004656628, 1.0000000002328311, 1.0000000001164155,
    1.0000000000582077, 1.0000000000291038, 1.0000000000145519, 1.000000000007276,
    1.000000000003638, 1.000000000001819, 1.0000000000009095, 1.0000000000004547,
];
/** lgamma(1 + x) by the Taylor expansion around x = 0 */
function lgam1pTaylor(x) {
    if (x === 0)
        return 0;
    let res = -EULER * x;
    let xfac = -x;
    for (let n = 2; n < 42; n++) {
        xfac *= -x;
        const coeff = (ZETA[n - 2] * xfac) / n;
        res += coeff;
        if (Math.abs(coeff) < MACHEP * Math.abs(res))
            break;
    }
    return res;
}
/**
 * lgamma(1 + x). Keeps relative accuracy even near x = 0 and 1.
 * xsf uses the Taylor expansion for |x| <= 0.5, but the expansion is truncated at 42 terms and leaves an error of
 * about 1e-14 near |x| = 0.5 (measured at x = 0.5). Here the expansion is limited to |x| <= 0.2 and lgamma is used
 * outside (for 0.2 < |x|, lgamma(1 + x) is far enough from 0 that relative accuracy is not an issue).
 */
export function lgamma1p(x) {
    if (Math.abs(x) <= 0.2)
        return lgam1pTaylor(x);
    if (Math.abs(x - 1) <= 0.2)
        return Math.log(x) + lgam1pTaylor(x - 1);
    return lgamma(x + 1);
}
/* Stirling series coefficients (for stirlerr; same values as loader.ts, duplicated here to avoid a circular import) */
const SG = [1 / 12, -1 / 360, 1 / 1260, -1 / 1680, 1 / 1188, -691 / 360360, 1 / 156];
/** stirlerr(n) (used for n > 32; Stirling series) */
function stirlerrForGamma(n) {
    const nn = 1 / (n * n);
    let sum = 0;
    let pw = 1 / n;
    for (const c of SG) {
        sum += c * pw;
        pw *= nn;
    }
    return sum;
}
