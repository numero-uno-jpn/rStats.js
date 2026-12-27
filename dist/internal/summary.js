// Summary statistics used by the tests (mean, variance, covariance, ranks).
//
// R's mean and var accumulate sums in extended precision. Here sums are taken in double-double (src/special/dd.ts)
// and rounded to double at the end. The mean divides the first sum by n, then corrects it with the sum of deviations
// (so that rounding errors from adding double values do not remain).
//
// R's long double accumulator has a much wider exponent range than double, so a sum may pass the largest double on
// the way without overflowing; only the result is rounded to double (±Inf beyond the range). Here the double-double
// sum runs unscaled while it stays finite (so its results are unchanged), and once it would overflow it continues on
// the values scaled by a power of 2 (exact) and is scaled back at the end. A mean whose sum overflows a double is the
// mean of the scaled values, scaled back (R averages x[i] / n in that case, which gives the mean without overflow).
//
// Moments (deviations, variances, covariances, sums of squares) follow these rules, so that no statistic depends on
// the units of the data:
// 1. Scale first, centre afterwards: the data are divided by a power of 2, 2^-k, that brings the largest absolute
//    value into [1, 2) (exact), and the mean, deviations and cross-products are computed on the scaled values. A
//    deviation x - mean can then neither overflow (values near both ends of the range) nor underflow.
// 2. Quantities without units (t, F, chi-squared, correlations, effect sizes, ratios, degrees of freedom, p-values)
//    are computed in the scaled coordinates.
// 3. Quantities with units are scaled back only for output: means, differences, standard errors and intervals by
//    2^k, sums of squares and variances by 2^2k (ldexp). Nothing without units is computed from scaled-back values.
// 4. In the ordinary range the results are those of the unscaled formulas (scaling by a power of 2 changes no bit).
//    See centered, groupMoments, pairedDifferences, standardize and scaleToUnit.
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): first written in the preliminary repository
// rStats.js-dev (2026-10-20 and 21) under its rule of not reading R's source; no ported code. Its lines from
// 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API documentation,
// made from R's output and the reports, not from R's source.
import { constantDifferences } from "./roundingTies.js";
import { rankAndTies, sortNumbers, tieSizes } from "./sortNumbers.js";
import { ddAdd, ddDivNum, ddMul, ddSub, prodErrScaled, SPLITTER } from "../special/dd.js";
import { isDoubleDouble } from "../special/dd.js";
import { laneDeviations, laneProducts, laneSquares, laneSum, LANES_MIN, cutOf, splitProducts, splitSquares, splitSum } from "./lanes.js";
// ---- double-double steps on scalars (1.37.1) ----
// The loops over long vectors (the mean's correction, the deviations, the sums of products) ran ddAdd, ddSub and ddMul
// on [hi, lo] arrays, three new arrays per value: 30 to 80 times the time of a plain sum on a million values. These are
// the same operations in the same order (so the same bits: test/summaryBits.test.ts) on numbers, the result in rHi and
// rLo. `on` is isDoubleDouble(), read once per loop.
let rHi = 0;
let rLo = 0;
/** ddAdd([a0, a1], [b0, b1]) into rHi, rLo */
function addS(a0, a1, b0, b1, on) {
    if (!on) {
        rHi = a0 + b0;
        rLo = 0;
        return;
    }
    const s1 = a0 + b0;
    if (!Number.isFinite(s1)) {
        rHi = s1;
        rLo = 0;
        return;
    }
    const bb2 = s1 - a0;
    const e3 = a0 - (s1 - bb2) + (b0 - bb2);
    const s4 = a1 + b1;
    const bb5 = s4 - a1;
    const e6 = a1 - (s4 - bb5) + (b1 - bb5);
    const u7 = e3 + s4;
    const s8 = s1 + u7;
    const e9 = u7 - (s8 - s1);
    const w10 = e9 + e6;
    const s11 = s8 + w10;
    rHi = s11;
    rLo = w10 - (s11 - s8);
}
/** ddSub([a0, a1], [b0, b1]) into rHi, rLo */
function subS(a0, a1, b0, b1, on) {
    if (!on) {
        rHi = a0 - b0;
        rLo = 0;
        return;
    }
    const n1 = -b0;
    const n2 = -b1;
    const s3 = a0 + n1;
    if (!Number.isFinite(s3)) {
        rHi = s3;
        rLo = 0;
        return;
    }
    const bb4 = s3 - a0;
    const e5 = a0 - (s3 - bb4) + (n1 - bb4);
    const s6 = a1 + n2;
    const bb7 = s6 - a1;
    const e8 = a1 - (s6 - bb7) + (n2 - bb7);
    const u9 = e5 + s6;
    const s10 = s3 + u9;
    const e11 = u9 - (s10 - s3);
    const w12 = e11 + e8;
    const s13 = s10 + w12;
    rHi = s13;
    rLo = w12 - (s13 - s10);
}
/** ddMul([a0, a1], [b0, b1]) into rHi, rLo */
function mulS(a0, a1, b0, b1, on) {
    if (!on) {
        rHi = a0 * b0;
        rLo = 0;
        return;
    }
    const p1 = a0 * b0;
    if (!Number.isFinite(p1)) {
        rHi = p1;
        rLo = 0;
        return;
    }
    const t2 = SPLITTER * a0;
    const ah3 = t2 - (t2 - a0);
    const al4 = a0 - ah3;
    const t5 = SPLITTER * b0;
    const bh6 = t5 - (t5 - b0);
    const bl7 = b0 - bh6;
    let e8 = ah3 * bh6 - p1 + ah3 * bl7 + al4 * bh6 + al4 * bl7;
    if (!Number.isFinite(e8) && Number.isFinite(p1))
        e8 = prodErrScaled(a0, b0);
    const u9 = e8 + (a0 * b1 + a1 * b0);
    const s10 = p1 + u9;
    rHi = s10;
    rLo = u9 - (s10 - p1);
}
/**
 * ddSub([v, 0], [m0, m1]) into rHi, rLo, with s6 = 0 + -m1 and e8 = the error term of that sum (+0) computed once for
 * all v (they do not depend on v): the steps of subS(v, 0, m0, m1, true) that do
 */
function subFromS(v, m0, s6, e8) {
    const n1 = -m0;
    const s3 = v + n1;
    if (!Number.isFinite(s3)) {
        rHi = s3;
        rLo = 0;
        return;
    }
    const bb4 = s3 - v;
    const e5 = v - (s3 - bb4) + (n1 - bb4);
    const u9 = e5 + s6;
    const s10 = s3 + u9;
    const e11 = u9 - (s10 - s3);
    const w12 = e11 + e8;
    const s13 = s10 + w12;
    rHi = s13;
    rLo = w12 - (s13 - s10);
}
/** The terms s6 and e8 of ddSub([v, 0], [m0, m1]) that depend on m1 alone (subS's steps with a1 = 0) */
function subFromTerms(m1) {
    const n2 = -m1;
    const s6 = 0 + n2;
    const bb7 = s6 - 0;
    const e8 = 0 - (s6 - bb7) + (n2 - bb7);
    return [s6, e8];
}
/** Whether every value is finite (a plain loop: every() with a callback is slow on long vectors) */
export function allFinite(x) {
    for (let i = 0; i < x.length; i++)
        if (!Number.isFinite(x[i]))
            return false;
    return true;
}
/** sum a[i] b[i] in double-double over deviations held as arrays (crossSum's steps) */
function crossSumParts(a, b) {
    const on = isDoubleDouble();
    const { hi: ah, lo: al } = a;
    const { hi: bh, lo: bl } = b;
    let s0 = 0;
    let s1 = 0;
    if (!on) {
        for (let i = 0; i < ah.length; i++) {
            mulS(ah[i], al[i], bh[i], bl[i], on);
            addS(s0, s1, rHi, rLo, on);
            s0 = rHi;
            s1 = rLo;
        }
        return [s0, s1];
    }
    // mulS and addS written out with local variables (the same operations)
    for (let i = 0; i < ah.length; i++) {
        const x0 = ah[i];
        const x1 = al[i];
        const y0 = bh[i];
        const y1 = bl[i];
        {
            let mh;
            let ml;
            const mp1 = x0 * y0;
            if (!Number.isFinite(mp1)) {
                mh = mp1;
                ml = 0;
            }
            else {
                const mt2 = SPLITTER * x0;
                const mah = mt2 - (mt2 - x0);
                const mal = x0 - mah;
                const mt5 = SPLITTER * y0;
                const mbh = mt5 - (mt5 - y0);
                const mbl = y0 - mbh;
                let me8 = mah * mbh - mp1 + mah * mbl + mal * mbh + mal * mbl;
                if (!Number.isFinite(me8) && Number.isFinite(mp1))
                    me8 = prodErrScaled(x0, y0);
                const mu9 = me8 + (x0 * y1 + x1 * y0);
                mh = mp1 + mu9;
                ml = mu9 - (mh - mp1);
            }
            const ms1 = s0 + mh;
            if (!Number.isFinite(ms1)) {
                s0 = ms1;
                s1 = 0;
            }
            else {
                const mbb2 = ms1 - s0;
                const me3 = s0 - (ms1 - mbb2) + (mh - mbb2);
                const ms4 = s1 + ml;
                const mbb5 = ms4 - s1;
                const me6 = s1 - (ms4 - mbb5) + (ml - mbb5);
                const mu7 = me3 + ms4;
                const ms8 = ms1 + mu7;
                const me9 = mu7 - (ms8 - ms1);
                const mw10 = me9 + me6;
                s0 = ms8 + mw10;
                s1 = mw10 - (s0 - ms8);
            }
        }
    }
    return [s0, s1];
}
import { roundScaled, splitDouble } from "../linalg/dot.js";
export function wideSum() {
    return { s: [0, 0], shift: 0 };
}
/**
 * Power of 2 by which the sums of n finite values are scaled once they overflow: the scaled sum stays below 2^992,
 * so that it can also be divided in double-double (whose splitting overflows above about 2^996). Values below
 * 2^(shift - 1022) lose bits when scaled, which matters only where the large values later cancel (sum() and
 * meanDD() bound such losses and then sum exactly, #374 and #473)
 */
function overflowShift(n) {
    return 32 + Math.ceil(Math.log2(Math.max(n, 1)));
}
/** Adds the finite value v to acc; n is the number of values the sum will have in all */
export function wideSumAdd(acc, v, n) {
    if (acc.shift === 0) {
        const t = ddAdd(acc.s, [v, 0]);
        if (Number.isFinite(t[0]) && Number.isFinite(t[1])) {
            acc.s = t;
            return;
        }
        acc.shift = overflowShift(n);
        const f = 2 ** -acc.shift;
        acc.s = [acc.s[0] * f, acc.s[1] * f];
    }
    acc.s = ddAdd(acc.s, [v * 2 ** -acc.shift, 0]);
}
/** The value of the sum rounded to double (±Infinity beyond the range) */
export function wideSumValue(acc) {
    return ldexp(acc.s[0] + acc.s[1], acc.shift);
}
/** v 2^k for an integer k, in two steps so that 2^k itself does not overflow or underflow */
export function ldexp(v, k) {
    const a = Math.trunc(k / 2);
    return v * 2 ** a * 2 ** (k - a);
}
/**
 * The two factors of {@link ldexp} for many values with one k: v * f * g has the bits of ldexp(v, k), multiplied in this
 * order (f * g first could overflow or underflow). The powers are then taken once, not for every value (1.49.1)
 */
function ldexpFactors(k) {
    const a = Math.trunc(k / 2);
    return [2 ** a, 2 ** (k - a)];
}
/** {@link ldexp} of every value of x with one k */
export function ldexpAll(x, k) {
    const [f, g] = ldexpFactors(k);
    return x.map((v) => v * f * g);
}
/** v 2^k for any integer k (beyond the +-2046 of ldexp), in steps of at most 2^1000 */
export function ldexpWide(v, k) {
    // an infinite exponent is the limit (the loops below would not end)
    if (k === Infinity)
        return v * Infinity;
    if (k === -Infinity)
        return v * 0;
    let x = v;
    let r = k;
    while (r > 1000) {
        x *= 2 ** 1000;
        r -= 1000;
    }
    while (r < -1000) {
        x *= 2 ** -1000;
        r += 1000;
    }
    return x * 2 ** r;
}
/** Sum of values that are not all finite, as in double arithmetic (NaN propagates, Inf and -Inf give NaN) */
function nonFiniteSum(x) {
    let s = 0;
    for (const v of x)
        if (!Number.isFinite(v))
            s += v;
    return s;
}
/**
 * The sum of x divided by n where the sum of splitSum settles its rounding to a double, undefined otherwise (short data,
 * a value that is not finite, a sum that cancels to near nothing): the double-double steps then decide
 */
function quickSum(x, n) {
    if (x.length < LANES_MIN || !isDoubleDouble())
        return undefined;
    const s = splitSum(x);
    if (s === undefined || Math.abs(s.hi) < 2 ** -900)
        return undefined;
    if (n === 1)
        return mayRoundOtherwise(s.hi, s.lo, s.hi, s.lost, 0) ? undefined : s.hi;
    const [r, low] = ddDivNum([s.hi, s.lo], n);
    // (the quotient of a double-double has an error of a few units of 2^-106)
    return mayRoundOtherwise(r, low, r, s.lost / n + Math.abs(r) * 2 ** -98, 0) ? undefined : r;
}
/** The double nearest to a sum known within a bound, undefined where the bound leaves two */
export function settled({ s, lost }) {
    const [r, low] = s;
    return Math.abs(r) < 2 ** -900 || mayRoundOtherwise(r, low, r, lost, 0) ? undefined : r;
}
/** s / n for a sum with a bound (the quotient of a double-double has an error of a few units of 2^-106) */
const over = ({ s, lost }, n) => {
    const q = ddDivNum(s, n);
    return { s: q, lost: (lost / n) * (1 + 2 ** -20) + Math.abs(q[0]) * 2 ** -98 };
};
/** {@link QuickMoments} of at least LANES_MIN values; undefined where they do not apply (lanes.ts, cutOf) */
export function quickMoments(x) {
    if (x.length < LANES_MIN || !isDoubleDouble())
        return undefined;
    const cut = cutOf(x);
    const q = cut && splitSquares(cut);
    if (q === undefined)
        return undefined;
    const m = over(q.sum, x.length);
    const s = ddAdd([cut.c, 0], m.s);
    return { cut: cut, sum: q.sum, mean: { s, lost: m.lost + (Math.abs(cut.c) + Math.abs(s[0])) * 2 ** -98 }, ss: q.ss, squares: q.squares };
}
/** The sum of products of the deviations of two variables of one length, from their quickMoments */
export const quickProducts = (x, y) => splitProducts(x.cut, y.cut, x.sum, y.sum, x.squares, y.squares);
/** The unbiased variance of x where {@link quickMoments} settles its rounding */
export function quickVariance(x) {
    const q = quickMoments(x);
    return q && settled(over(q.ss, x.length - 1));
}
/** The unbiased covariance of x and y (of one length) where their {@link quickMoments} settle its rounding */
export function quickCovariance(x, y) {
    return settled(over(quickProducts(x, y), x.cut.x.length - 1));
}
/** The mean of x rounded to a double, where one pass of plain additions settles it (NaN values: undefined) */
export function quickMean(x) {
    return quickSum(x, x.length);
}
/** Mean as double-double. x contains no NaN and has length >= 1 */
export function meanDD(x) {
    // With Inf present the double-double sum becomes NaN; the mean is the (infinite or NaN) sum divided by n
    return allFinite(x) ? meanOfFinite(x) : [nonFiniteSum(x) / x.length, 0];
}
/** {@link meanDD} of values known to be finite */
function meanOfFinite(x) {
    const n = x.length;
    if (!isDoubleDouble()) {
        const acc = wideSum();
        for (const v of x)
            wideSumAdd(acc, v, n);
        return acc.shift !== 0 ? scaledMean(x) : meanFromSum(x, acc.s);
    }
    // The sum loses a third band of magnitudes as sum() did (#374): mean([1e308, 1e100, 1, -1e308, -1e100]) was 0 and
    // mean([1e20, 1e3, 1e-10, -1e20, -1e3]) 2.0009e-11 (#473). With the bound on what the sum lost, the mean is formed
    // exactly where that could move it across a rounding boundary; otherwise it has the bits of the double-double steps
    const b = boundedSum(x);
    const m = b.shift !== 0 ? scaledMean(x) : meanFromSum(x, [b.hi, b.lo]);
    if (b.lost > 0 && mayMissMean(b, m, n))
        return exactMean(x);
    // The sum itself exact, but the correction by the deviations lost some of them (values of 1e308 that cancel beside
    // small ones): the mean then differs from the quotient of the sum
    if (b.lost === 0 && b.shift === 0 && ddDivNum([b.hi, b.lo], n)[0] !== m[0])
        return exactMean(x);
    return m;
}
/** The mean of values whose sum overflows a double: the mean of the values scaled by a power of 2, scaled back */
function scaledMean(x) {
    const k = overflowShift(x.length);
    const f = 2 ** -k;
    const m = meanDD(Array.from(x, (v) => v * f));
    return [ldexp(m[0], k), ldexp(m[1], k)];
}
/**
 * Whether the true mean may round to another double than m[0]: it lies within lost (1 + n 2^-52) / n of s / n for the
 * double-double sum s = (hi + lo) 2^shift (plus the error of the division), and m lies within abs(m - s / n) of it.
 * Computed in units of 2^shift; with shift != 0 also where m is near the subnormals there
 */
function mayMissMean(b, m, n) {
    const r = m[0];
    if (!Number.isFinite(r))
        return true;
    const rs = ldexp(r, -b.shift);
    if (b.shift !== 0 && Math.abs(rs) < 2 ** -1000)
        return true;
    const q = ddDivNum([b.hi, b.lo], n);
    const d = ddSub([rs, ldexp(m[1], -b.shift)], q);
    const bound = ((b.lost * (1 + n * 2 ** -52)) / n + Math.abs(d[0] + d[1]) + Math.abs(q[0]) * 2 ** -100) * (1 + 2 ** -50);
    return mayRoundOtherwise(rs, ldexp(m[1], -b.shift), rs, bound, 0);
}
/**
 * The mean of finite values from their exact sum (integers times 2^-1074 in BigInt): the quotient by n to 128 bits
 * beyond its leading bit, with a sticky bit for a remainder, rounded once for the high part and once more for the low
 */
function exactMean(x) {
    let low = Infinity;
    const parts = [];
    for (const v of x) {
        if (v === 0)
            continue;
        const p = splitDouble(v);
        parts.push(p);
        if (p[1] < low)
            low = p[1];
    }
    let acc = 0n;
    for (const [m, e] of parts)
        acc += m << BigInt(e - low);
    if (acc === 0n)
        return [0, 0];
    const nb = BigInt(x.length);
    const extra = 128 + x.length.toString(2).length;
    const num = acc << BigInt(extra);
    let q = num / nb;
    let e = low - extra;
    if (num % nb !== 0n) {
        q = 2n * q + (acc < 0n ? -1n : 1n);
        e -= 1;
    }
    const hi = roundScaled(q, e);
    if (!Number.isFinite(hi) || hi === 0)
        return [hi, 0];
    const [mh, eh] = splitDouble(hi);
    return [hi, roundScaled(q - (mh << BigInt(eh - e)), e)];
}
/** The double-double mean from the double-double sum s of x (finite, not overflowing): s / n corrected by the deviations */
function meanFromSum(x, s) {
    const n = x.length;
    const m = ddDivNum(s, n);
    if (!Number.isFinite(m[0]))
        return [s[0] / n, 0];
    // t = sum of ddSub([v, 0], m) by ddAdd, on scalars
    const on = isDoubleDouble();
    const m0 = m[0];
    const m1 = m[1];
    const [s6, e8] = subFromTerms(m1);
    let t0 = 0;
    let t1 = 0;
    if (on) {
        // subFromS and addS written out with local variables (the same operations: no store to rHi, rLo per value)
        const n1 = -m0;
        const lanes = n >= LANES_MIN ? laneDeviations(x, n1, s6, e8) : undefined;
        if (lanes !== undefined)
            return ddAdd(m, ddDivNum(lanes, n));
        for (let i = 0; i < n; i++) {
            const v = x[i];
            let d0;
            let d1;
            const s3 = v + n1;
            if (!Number.isFinite(s3)) {
                d0 = s3;
                d1 = 0;
            }
            else {
                const bb4 = s3 - v;
                const e5 = v - (s3 - bb4) + (n1 - bb4);
                const u9 = e5 + s6;
                const s10 = s3 + u9;
                const e11 = u9 - (s10 - s3);
                const w12 = e11 + e8;
                d0 = s10 + w12;
                d1 = w12 - (d0 - s10);
            }
            const a1 = t0 + d0;
            if (!Number.isFinite(a1)) {
                t0 = a1;
                t1 = 0;
                continue;
            }
            const bb2 = a1 - t0;
            const e3 = t0 - (a1 - bb2) + (d0 - bb2);
            const s4 = t1 + d1;
            const bb5 = s4 - t1;
            const e6 = t1 - (s4 - bb5) + (d1 - bb5);
            const u7 = e3 + s4;
            const s8 = a1 + u7;
            const e9 = u7 - (s8 - a1);
            const w10 = e9 + e6;
            t0 = s8 + w10;
            t1 = w10 - (t0 - s8);
        }
    }
    else {
        for (let i = 0; i < n; i++) {
            subS(x[i], 0, m0, m1, on);
            addS(t0, t1, rHi, rLo, on);
            t0 = rHi;
            t1 = rLo;
        }
    }
    const t = [t0, t1];
    // A deviation v - m beyond the double range (values near both ends of it) leaves the correction infinite: m, the
    // double-double quotient of the exact sum, is kept
    if (!Number.isFinite(t[0]))
        return m;
    return ddAdd(m, ddDivNum(t, n));
}
export function mean(x) {
    return x.length === 0 ? NaN : (quickMean(x) ?? meanDD(x)[0]);
}
/** Unbiased variance. NaN for length below 2 (R's var gives NA) */
export function variance(x) {
    return quickVariance(x) ?? covariance(x, x);
}
/**
 * The mean and the unbiased variance of x together, with the bits of {@link mean} and {@link variance}: the variance
 * needs the mean, so the two calls take it twice (1.49.1). x contains no NaN
 */
export function meanVariance(x) {
    const n = x.length;
    const q = quickMoments(x);
    if (q !== undefined) {
        const v = settled(over(q.ss, n - 1));
        if (v !== undefined)
            return { mean: settled(q.mean) ?? mean(x), variance: v };
    }
    const c = n < 2 ? undefined : center(x);
    if (c === undefined)
        return { mean: mean(x), variance: NaN };
    // The mean of the scaled values, scaled back, is that of x where no step on either scale rounds to a subnormal: every
    // value 0 or a multiple of 2^-852 on both scales (values of 1 and -1 may cancel to a mean near 1e-308, review of
    // 1.49.1), and none near the largest double
    const least = 2 ** (Math.max(c.k, 0) - 800);
    let inRange = Math.abs(c.k) <= 900;
    for (let i = 0; i < n && inRange; i++)
        inRange = x[i] === 0 || Math.abs(x[i]) >= least;
    return {
        mean: inRange ? ldexp(c.mean[0], c.k) : mean(x),
        variance: ldexp(ddDivNum(sumProducts(c, c), n - 1)[0], 2 * c.k),
    };
}
/**
 * Sample standard deviation from the scaled deviations: sqrt(sum d^2 / (n - 1)) in the coordinates 2^-k, times 2^k.
 * The same bits as sqrt(variance(x)) where the variance is a normal number (the square root of 4^k y is 2^k sqrt(y)),
 * and the right value where it overflows or underflows (sd of c(-1e308, -1e308, -1e308, -1e308, 1.5e308) is 1.118e308
 * while its variance is 1.25e616). x contains no NaN
 */
export function standardDeviation(x) {
    const n = x.length;
    if (n < 2)
        return NaN;
    const quick = quickVariance(x);
    if (quick !== undefined)
        return Math.sqrt(quick);
    const c = center(x);
    if (c === undefined)
        return NaN;
    return ldexp(Math.sqrt(ddDivNum(sumProducts(c, c), n - 1)[0]), c.k);
}
/** Unbiased covariance. x and y have the same length and contain no NaN */
export function covariance(x, y) {
    const n = x.length;
    if (n < 2)
        return NaN;
    const cx = center(x);
    const cy = x === y ? cx : center(y);
    if (cx === undefined || cy === undefined)
        return NaN;
    return covarianceOf(cx, cy);
}
/** {@link covariance} of two vectors given by their centerings (at least 2 values), for several pairs of the same vectors */
export function covarianceOf(cx, cy) {
    const s = sumProducts(cx, cy);
    // Scaled back by 2^(kx + ky) at once: by 2^kx first could overflow (or underflow) where 2^ky would bring it back,
    // and cov(x, y) would then differ from cov(y, x)
    return ldexp(ddDivNum(s, cx.xs.length - 1)[0], cx.k + cy.k);
}
/** Binary exponent k that brings the largest finite absolute value into [1, 2) (0 when there is none) */
export function unitExponent(groups) {
    let m = 0;
    for (const g of groups)
        for (let i = 0; i < g.length; i++) {
            const a = Math.abs(g[i]);
            if (a > m && Number.isFinite(g[i]))
                m = a;
        }
    return exponentOf(m);
}
/** The exponent of the largest size m of some values (0 where all are 0) */
const exponentOf = (m) => (m === 0 ? 0 : Math.floor(Math.log2(m)));
/**
 * The deviations from the mean of x scaled by 2^-k (the scaling first, see the rules above), in double-double, with k
 * and the scaled mean. undefined when x has an infinite value (the mean is not finite)
 */
export function centered(x) {
    const c = centeredParts(x);
    if (c === undefined)
        return undefined;
    return { d: Array.from(c.hi, (h, i) => [h, c.lo[i]]), k: c.k, mean: c.mean };
}
export function center(x) {
    // (whether every value is finite, and the largest size, in one pass)
    let m = 0;
    for (let i = 0; i < x.length; i++) {
        const v = x[i];
        if (!Number.isFinite(v))
            return undefined;
        const a = Math.abs(v);
        if (a > m)
            m = a;
    }
    const k = exponentOf(m);
    let xs = x;
    if (k !== 0) {
        const t = new Float64Array(x.length);
        const [f, g] = ldexpFactors(-k);
        for (let i = 0; i < x.length; i++)
            t[i] = x[i] * f * g;
        xs = t;
    }
    const mean = meanOfFinite(xs);
    const [s6, e8] = subFromTerms(mean[1]);
    return { xs, k, mean, n1: -mean[0], s6, e8 };
}
/** {@link centered} with the deviations as two arrays (no array per value) */
export function centeredParts(x) {
    const c = center(x);
    if (c === undefined)
        return undefined;
    const { xs, mean } = c;
    const on = isDoubleDouble();
    const n = xs.length;
    const hi = new Float64Array(n);
    const lo = new Float64Array(n);
    for (let i = 0; i < n; i++) {
        if (on)
            subFromS(xs[i], mean[0], c.s6, c.e8);
        else
            subS(xs[i], 0, mean[0], mean[1], on);
        hi[i] = rHi;
        lo[i] = rLo;
    }
    return { hi, lo, k: c.k, mean };
}
/**
 * sum dx[i] dy[i] in double-double over two centerings, the deviations formed in the loop (crossSum's steps on the
 * deviations of centered, without storing them); cx === cy for the sum of squares
 */
export function sumProducts(cx, cy) {
    if (cy === undefined)
        return sumProducts(cx, cx);
    if (!isDoubleDouble()) {
        const a = centeredOf(cx);
        return crossSumParts(a, cx === cy ? a : centeredOf(cy));
    }
    const xs = cx.xs;
    const ys = cy.xs;
    const same = cx === cy;
    if (xs.length >= LANES_MIN && ys.length === xs.length) {
        const lanes = same ? laneSquares(cx) : laneProducts(cx, cy);
        if (lanes !== undefined)
            return lanes;
    }
    let s0 = 0;
    let s1 = 0;
    for (let i = 0; i < xs.length; i++) {
        const xv = xs[i];
        let dx0;
        let dx1;
        {
            const xs3 = xv + cx.n1;
            if (!Number.isFinite(xs3)) {
                dx0 = xs3;
                dx1 = 0;
            }
            else {
                const xbb4 = xs3 - xv;
                const xe5 = xv - (xs3 - xbb4) + (cx.n1 - xbb4);
                const xu9 = xe5 + cx.s6;
                const xs10 = xs3 + xu9;
                const xe11 = xu9 - (xs10 - xs3);
                const xw12 = xe11 + cx.e8;
                dx0 = xs10 + xw12;
                dx1 = xw12 - (dx0 - xs10);
            }
        }
        if (same) {
            {
                let mh;
                let ml;
                const mp1 = dx0 * dx0;
                if (!Number.isFinite(mp1)) {
                    mh = mp1;
                    ml = 0;
                }
                else {
                    const mt2 = SPLITTER * dx0;
                    const mah = mt2 - (mt2 - dx0);
                    const mal = dx0 - mah;
                    const mt5 = SPLITTER * dx0;
                    const mbh = mt5 - (mt5 - dx0);
                    const mbl = dx0 - mbh;
                    let me8 = mah * mbh - mp1 + mah * mbl + mal * mbh + mal * mbl;
                    if (!Number.isFinite(me8) && Number.isFinite(mp1))
                        me8 = prodErrScaled(dx0, dx0);
                    const mu9 = me8 + (dx0 * dx1 + dx1 * dx0);
                    mh = mp1 + mu9;
                    ml = mu9 - (mh - mp1);
                }
                const ms1 = s0 + mh;
                if (!Number.isFinite(ms1)) {
                    s0 = ms1;
                    s1 = 0;
                }
                else {
                    const mbb2 = ms1 - s0;
                    const me3 = s0 - (ms1 - mbb2) + (mh - mbb2);
                    const ms4 = s1 + ml;
                    const mbb5 = ms4 - s1;
                    const me6 = s1 - (ms4 - mbb5) + (ml - mbb5);
                    const mu7 = me3 + ms4;
                    const ms8 = ms1 + mu7;
                    const me9 = mu7 - (ms8 - ms1);
                    const mw10 = me9 + me6;
                    s0 = ms8 + mw10;
                    s1 = mw10 - (s0 - ms8);
                }
            }
        }
        else {
            const yv = ys[i];
            let dy0;
            let dy1;
            {
                const ys3 = yv + cy.n1;
                if (!Number.isFinite(ys3)) {
                    dy0 = ys3;
                    dy1 = 0;
                }
                else {
                    const ybb4 = ys3 - yv;
                    const ye5 = yv - (ys3 - ybb4) + (cy.n1 - ybb4);
                    const yu9 = ye5 + cy.s6;
                    const ys10 = ys3 + yu9;
                    const ye11 = yu9 - (ys10 - ys3);
                    const yw12 = ye11 + cy.e8;
                    dy0 = ys10 + yw12;
                    dy1 = yw12 - (dy0 - ys10);
                }
            }
            {
                let mh;
                let ml;
                const mp1 = dx0 * dy0;
                if (!Number.isFinite(mp1)) {
                    mh = mp1;
                    ml = 0;
                }
                else {
                    const mt2 = SPLITTER * dx0;
                    const mah = mt2 - (mt2 - dx0);
                    const mal = dx0 - mah;
                    const mt5 = SPLITTER * dy0;
                    const mbh = mt5 - (mt5 - dy0);
                    const mbl = dy0 - mbh;
                    let me8 = mah * mbh - mp1 + mah * mbl + mal * mbh + mal * mbl;
                    if (!Number.isFinite(me8) && Number.isFinite(mp1))
                        me8 = prodErrScaled(dx0, dy0);
                    const mu9 = me8 + (dx0 * dy1 + dx1 * dy0);
                    mh = mp1 + mu9;
                    ml = mu9 - (mh - mp1);
                }
                const ms1 = s0 + mh;
                if (!Number.isFinite(ms1)) {
                    s0 = ms1;
                    s1 = 0;
                }
                else {
                    const mbb2 = ms1 - s0;
                    const me3 = s0 - (ms1 - mbb2) + (mh - mbb2);
                    const ms4 = s1 + ml;
                    const mbb5 = ms4 - s1;
                    const me6 = s1 - (ms4 - mbb5) + (ml - mbb5);
                    const mu7 = me3 + ms4;
                    const ms8 = ms1 + mu7;
                    const me9 = mu7 - (ms8 - ms1);
                    const mw10 = me9 + me6;
                    s0 = ms8 + mw10;
                    s1 = mw10 - (s0 - ms8);
                }
            }
        }
    }
    return [s0, s1];
}
/** The deviations of a centering as arrays (subS's steps; for the double-precision mode) */
function centeredOf(c) {
    const n = c.xs.length;
    const hi = new Float64Array(n);
    const lo = new Float64Array(n);
    for (let i = 0; i < n; i++) {
        subS(c.xs[i], 0, c.mean[0], c.mean[1], false);
        hi[i] = rHi;
        lo[i] = rLo;
    }
    return { hi, lo };
}
/**
 * The sums of products sxy, sxx, syy of two centerings in double-double (pearsonDD's loop), the deviations formed in
 * the loop
 */
export function sumProducts3(cx, cy) {
    if (!isDoubleDouble())
        return crossSums3(centeredOf(cx), centeredOf(cy));
    const xs = cx.xs;
    const ys = cy.xs;
    if (xs.length >= LANES_MIN && ys.length === xs.length) {
        const sxy = laneProducts(cx, cy);
        const sxx = sxy && laneSquares(cx);
        const syy = sxx && laneSquares(cy);
        if (syy !== undefined)
            return [sxy, sxx, syy];
    }
    let a0 = 0, a1 = 0, b0 = 0, b1 = 0, c0 = 0, c1 = 0;
    for (let i = 0; i < xs.length; i++) {
        const xv = xs[i];
        const yv = ys[i];
        let xh;
        let xl;
        {
            const xs3 = xv + cx.n1;
            if (!Number.isFinite(xs3)) {
                xh = xs3;
                xl = 0;
            }
            else {
                const xbb4 = xs3 - xv;
                const xe5 = xv - (xs3 - xbb4) + (cx.n1 - xbb4);
                const xu9 = xe5 + cx.s6;
                const xs10 = xs3 + xu9;
                const xe11 = xu9 - (xs10 - xs3);
                const xw12 = xe11 + cx.e8;
                xh = xs10 + xw12;
                xl = xw12 - (xh - xs10);
            }
        }
        let yh;
        let yl;
        {
            const ys3 = yv + cy.n1;
            if (!Number.isFinite(ys3)) {
                yh = ys3;
                yl = 0;
            }
            else {
                const ybb4 = ys3 - yv;
                const ye5 = yv - (ys3 - ybb4) + (cy.n1 - ybb4);
                const yu9 = ye5 + cy.s6;
                const ys10 = ys3 + yu9;
                const ye11 = yu9 - (ys10 - ys3);
                const yw12 = ye11 + cy.e8;
                yh = ys10 + yw12;
                yl = yw12 - (yh - ys10);
            }
        }
        {
            let ph;
            let pl;
            const pp1 = xh * yh;
            if (!Number.isFinite(pp1)) {
                ph = pp1;
                pl = 0;
            }
            else {
                const pt2 = SPLITTER * xh;
                const pah = pt2 - (pt2 - xh);
                const pal = xh - pah;
                const pt5 = SPLITTER * yh;
                const pbh = pt5 - (pt5 - yh);
                const pbl = yh - pbh;
                let pe8 = pah * pbh - pp1 + pah * pbl + pal * pbh + pal * pbl;
                if (!Number.isFinite(pe8) && Number.isFinite(pp1))
                    pe8 = prodErrScaled(xh, yh);
                const pu9 = pe8 + (xh * yl + xl * yh);
                ph = pp1 + pu9;
                pl = pu9 - (ph - pp1);
            }
            const ps1 = a0 + ph;
            if (!Number.isFinite(ps1)) {
                a0 = ps1;
                a1 = 0;
            }
            else {
                const pbb2 = ps1 - a0;
                const pe3 = a0 - (ps1 - pbb2) + (ph - pbb2);
                const ps4 = a1 + pl;
                const pbb5 = ps4 - a1;
                const pe6 = a1 - (ps4 - pbb5) + (pl - pbb5);
                const pu7 = pe3 + ps4;
                const ps8 = ps1 + pu7;
                const pe9 = pu7 - (ps8 - ps1);
                const pw10 = pe9 + pe6;
                a0 = ps8 + pw10;
                a1 = pw10 - (a0 - ps8);
            }
        }
        {
            let qh;
            let ql;
            const qp1 = xh * xh;
            if (!Number.isFinite(qp1)) {
                qh = qp1;
                ql = 0;
            }
            else {
                const qt2 = SPLITTER * xh;
                const qah = qt2 - (qt2 - xh);
                const qal = xh - qah;
                const qt5 = SPLITTER * xh;
                const qbh = qt5 - (qt5 - xh);
                const qbl = xh - qbh;
                let qe8 = qah * qbh - qp1 + qah * qbl + qal * qbh + qal * qbl;
                if (!Number.isFinite(qe8) && Number.isFinite(qp1))
                    qe8 = prodErrScaled(xh, xh);
                const qu9 = qe8 + (xh * xl + xl * xh);
                qh = qp1 + qu9;
                ql = qu9 - (qh - qp1);
            }
            const qs1 = b0 + qh;
            if (!Number.isFinite(qs1)) {
                b0 = qs1;
                b1 = 0;
            }
            else {
                const qbb2 = qs1 - b0;
                const qe3 = b0 - (qs1 - qbb2) + (qh - qbb2);
                const qs4 = b1 + ql;
                const qbb5 = qs4 - b1;
                const qe6 = b1 - (qs4 - qbb5) + (ql - qbb5);
                const qu7 = qe3 + qs4;
                const qs8 = qs1 + qu7;
                const qe9 = qu7 - (qs8 - qs1);
                const qw10 = qe9 + qe6;
                b0 = qs8 + qw10;
                b1 = qw10 - (b0 - qs8);
            }
        }
        {
            let rh;
            let rl;
            const rp1 = yh * yh;
            if (!Number.isFinite(rp1)) {
                rh = rp1;
                rl = 0;
            }
            else {
                const rt2 = SPLITTER * yh;
                const rah = rt2 - (rt2 - yh);
                const ral = yh - rah;
                const rt5 = SPLITTER * yh;
                const rbh = rt5 - (rt5 - yh);
                const rbl = yh - rbh;
                let re8 = rah * rbh - rp1 + rah * rbl + ral * rbh + ral * rbl;
                if (!Number.isFinite(re8) && Number.isFinite(rp1))
                    re8 = prodErrScaled(yh, yh);
                const ru9 = re8 + (yh * yl + yl * yh);
                rh = rp1 + ru9;
                rl = ru9 - (rh - rp1);
            }
            const rs1 = c0 + rh;
            if (!Number.isFinite(rs1)) {
                c0 = rs1;
                c1 = 0;
            }
            else {
                const rbb2 = rs1 - c0;
                const re3 = c0 - (rs1 - rbb2) + (rh - rbb2);
                const rs4 = c1 + rl;
                const rbb5 = rs4 - c1;
                const re6 = c1 - (rs4 - rbb5) + (rl - rbb5);
                const ru7 = re3 + rs4;
                const rs8 = rs1 + ru7;
                const re9 = ru7 - (rs8 - rs1);
                const rw10 = re9 + re6;
                c0 = rs8 + rw10;
                c1 = rw10 - (c0 - rs8);
            }
        }
    }
    return [[a0, a1], [b0, b1], [c0, c1]];
}
/** The sums of products sxy, sxx, syy of two centerings, in double-double (pearsonDD's loop, on scalars) */
export function crossSums3(x, y) {
    const on = isDoubleDouble();
    let a0 = 0, a1 = 0, b0 = 0, b1 = 0, c0 = 0, c1 = 0;
    if (!on) {
        for (let i = 0; i < x.hi.length; i++) {
            const xh = x.hi[i], xl = x.lo[i], yh = y.hi[i], yl = y.lo[i];
            mulS(xh, xl, yh, yl, on);
            addS(a0, a1, rHi, rLo, on);
            a0 = rHi;
            a1 = rLo;
            mulS(xh, xl, xh, xl, on);
            addS(b0, b1, rHi, rLo, on);
            b0 = rHi;
            b1 = rLo;
            mulS(yh, yl, yh, yl, on);
            addS(c0, c1, rHi, rLo, on);
            c0 = rHi;
            c1 = rLo;
        }
        return [[a0, a1], [b0, b1], [c0, c1]];
    }
    // mulS and addS written out with local variables (the same operations, in the same order per value)
    const xhA = x.hi, xlA = x.lo, yhA = y.hi, ylA = y.lo;
    for (let i = 0; i < xhA.length; i++) {
        const xh = xhA[i], xl = xlA[i], yh = yhA[i], yl = ylA[i];
        {
            let ph;
            let pl;
            const pp1 = xh * yh;
            if (!Number.isFinite(pp1)) {
                ph = pp1;
                pl = 0;
            }
            else {
                const pt2 = SPLITTER * xh;
                const pah = pt2 - (pt2 - xh);
                const pal = xh - pah;
                const pt5 = SPLITTER * yh;
                const pbh = pt5 - (pt5 - yh);
                const pbl = yh - pbh;
                let pe8 = pah * pbh - pp1 + pah * pbl + pal * pbh + pal * pbl;
                if (!Number.isFinite(pe8) && Number.isFinite(pp1))
                    pe8 = prodErrScaled(xh, yh);
                const pu9 = pe8 + (xh * yl + xl * yh);
                ph = pp1 + pu9;
                pl = pu9 - (ph - pp1);
            }
            const ps1 = a0 + ph;
            if (!Number.isFinite(ps1)) {
                a0 = ps1;
                a1 = 0;
            }
            else {
                const pbb2 = ps1 - a0;
                const pe3 = a0 - (ps1 - pbb2) + (ph - pbb2);
                const ps4 = a1 + pl;
                const pbb5 = ps4 - a1;
                const pe6 = a1 - (ps4 - pbb5) + (pl - pbb5);
                const pu7 = pe3 + ps4;
                const ps8 = ps1 + pu7;
                const pe9 = pu7 - (ps8 - ps1);
                const pw10 = pe9 + pe6;
                a0 = ps8 + pw10;
                a1 = pw10 - (a0 - ps8);
            }
        }
        {
            let qh;
            let ql;
            const qp1 = xh * xh;
            if (!Number.isFinite(qp1)) {
                qh = qp1;
                ql = 0;
            }
            else {
                const qt2 = SPLITTER * xh;
                const qah = qt2 - (qt2 - xh);
                const qal = xh - qah;
                const qt5 = SPLITTER * xh;
                const qbh = qt5 - (qt5 - xh);
                const qbl = xh - qbh;
                let qe8 = qah * qbh - qp1 + qah * qbl + qal * qbh + qal * qbl;
                if (!Number.isFinite(qe8) && Number.isFinite(qp1))
                    qe8 = prodErrScaled(xh, xh);
                const qu9 = qe8 + (xh * xl + xl * xh);
                qh = qp1 + qu9;
                ql = qu9 - (qh - qp1);
            }
            const qs1 = b0 + qh;
            if (!Number.isFinite(qs1)) {
                b0 = qs1;
                b1 = 0;
            }
            else {
                const qbb2 = qs1 - b0;
                const qe3 = b0 - (qs1 - qbb2) + (qh - qbb2);
                const qs4 = b1 + ql;
                const qbb5 = qs4 - b1;
                const qe6 = b1 - (qs4 - qbb5) + (ql - qbb5);
                const qu7 = qe3 + qs4;
                const qs8 = qs1 + qu7;
                const qe9 = qu7 - (qs8 - qs1);
                const qw10 = qe9 + qe6;
                b0 = qs8 + qw10;
                b1 = qw10 - (b0 - qs8);
            }
        }
        {
            let rh;
            let rl;
            const rp1 = yh * yh;
            if (!Number.isFinite(rp1)) {
                rh = rp1;
                rl = 0;
            }
            else {
                const rt2 = SPLITTER * yh;
                const rah = rt2 - (rt2 - yh);
                const ral = yh - rah;
                const rt5 = SPLITTER * yh;
                const rbh = rt5 - (rt5 - yh);
                const rbl = yh - rbh;
                let re8 = rah * rbh - rp1 + rah * rbl + ral * rbh + ral * rbl;
                if (!Number.isFinite(re8) && Number.isFinite(rp1))
                    re8 = prodErrScaled(yh, yh);
                const ru9 = re8 + (yh * yl + yl * yh);
                rh = rp1 + ru9;
                rl = ru9 - (rh - rp1);
            }
            const rs1 = c0 + rh;
            if (!Number.isFinite(rs1)) {
                c0 = rs1;
                c1 = 0;
            }
            else {
                const rbb2 = rs1 - c0;
                const re3 = c0 - (rs1 - rbb2) + (rh - rbb2);
                const rs4 = c1 + rl;
                const rbb5 = rs4 - c1;
                const re6 = c1 - (rs4 - rbb5) + (rl - rbb5);
                const ru7 = re3 + rs4;
                const rs8 = rs1 + ru7;
                const re9 = ru7 - (rs8 - rs1);
                const rw10 = re9 + re6;
                c0 = rs8 + rw10;
                c1 = rw10 - (c0 - rs8);
            }
        }
    }
    return [[a0, a1], [b0, b1], [c0, c1]];
}
/**
 * (x - mean) / sd, from the scaled deviations (no overflow or underflow at any scale). NaN values when the standard
 * deviation is 0 or x has fewer than 2 values or an infinite one
 */
export function standardize(x) {
    const c = x.length < 2 ? undefined : centeredParts(x);
    if (c === undefined)
        return x.map(() => NaN);
    const variance = ddDivNum(crossSumParts(c, c), x.length - 1);
    const sd = Math.sqrt(variance[0] + variance[1]);
    return Array.from(c.hi, (h, i) => {
        if (!(sd > 0))
            return NaN;
        const z = ddDivNum([h, c.lo[i]], sd);
        return z[0] + z[1];
    });
}
/**
 * A value from which the differences to all the data are exact, for data far from 0 against their spread (timestamps,
 * identifiers); 0 for other data. A mean near 1e9 rounded to a double is off by up to 6e-8, and so is the difference of
 * two such means: the means are then taken of the data less this value. Every value lies within abs(o) / 1024 of o, so that
 * the subtraction is exact (Sterbenz); 0 where one does not, and for constant data. (R rounds the means: its t.test and
 * oneway.test are off there; claude-code-work #32)
 */
export function farOrigin(groups) {
    const o = groups.find((g) => g.length > 0)?.[0] ?? 0;
    if (!Number.isFinite(o))
        return 0;
    const near = Math.abs(o) / 1024;
    // (values that are all one have no spread to keep: they stay as they are)
    let varies = false;
    for (const g of groups) {
        for (const v of g) {
            if (!(Math.abs(v - o) <= near))
                return 0;
            if (v !== o)
                varies = true;
        }
    }
    return varies ? o : 0;
}
/** x less {@link farOrigin}'s value (x itself for 0) */
export const lessOrigin = (x, o) => (o === 0 ? x : x.map((v) => v - o));
/** mx - my, the means of x and y, without the rounding of the two means for data far from 0 ({@link farOrigin}) */
export function meanDifference(x, y, mx, my) {
    const o = farOrigin([x, y]);
    return o === 0 ? mx - my : mean(lessOrigin(x, o)) - mean(lessOrigin(y, o));
}
/** mx - mu, mx the mean of x, without the rounding of the mean where the data lie far from 0 and mu among them */
export function meanLess(x, mu, mx) {
    const o = farOrigin([x, [mu]]);
    return o === 0 ? mx - mu : mean(lessOrigin(x, o)) - (mu - o);
}
/** The moments of groupMoments from {@link quickMoments} of every group, where they settle the rounding of each */
function quickGroups(groups) {
    if (groups.length === 0 || groups.some((g) => g.length < LANES_MIN))
        return undefined;
    const parts = [];
    let total = { s: [0, 0], lost: 0 };
    let within = { s: [0, 0], lost: 0 };
    const plus = (a, s, lost) => ({ s: ddAdd(a.s, s), lost: a.lost + lost + (Math.abs(a.s[0]) + Math.abs(s[0])) * 2 ** -98 });
    for (const g of groups) {
        const q = quickMoments(g);
        if (q === undefined)
            return undefined;
        parts.push(q);
        total = plus(plus(total, ddMul([g.length, 0], [q.cut.c, 0]), 0), q.sum.s, q.sum.lost);
        within = plus(within, q.ss.s, q.ss.lost);
    }
    const grand = over(total, groups.reduce((s, g) => s + g.length, 0));
    let between = { s: [0, 0], lost: 0 };
    // (one group has its own mean as the grand mean)
    if (groups.length > 1)
        parts.forEach((q, i) => {
            const n = groups[i].length;
            const d = ddSub(q.mean.s, grand.s);
            const e = q.mean.lost + grand.lost + (Math.abs(q.mean.s[0]) + Math.abs(grand.s[0])) * 2 ** -98;
            between = plus(between, ddMul(ddMul(d, d), [n, 0]), n * (2 * Math.abs(d[0]) + e) * e);
        });
    const mean = [];
    const ss = [];
    const variance = [];
    for (const [i, q] of parts.entries()) {
        const m = settled(q.mean) ?? quickMean(groups[i]);
        const s = settled(q.ss);
        const v = settled(over(q.ss, groups[i].length - 1));
        if (m === undefined || s === undefined || v === undefined)
            return undefined;
        mean.push(m);
        ss.push(s);
        variance.push(v);
    }
    const grandMean = settled(grand);
    const ssBetween = groups.length === 1 ? 0 : settled(between);
    const ssWithin = settled(within);
    return grandMean === undefined || ssBetween === undefined || ssWithin === undefined ? undefined : { mean, ss, variance, grandMean, ssBetween, ssWithin };
}
export function groupMoments(groups) {
    const { groups: scaled, k } = scaleToUnit(groups);
    const n = scaled.map((g) => g.length);
    const origin = farOrigin(scaled);
    const quick = origin === 0 ? quickGroups(scaled) : undefined;
    if (quick !== undefined)
        return { k, groups: scaled, n, origin, centred: quick.mean, centredGrand: quick.grandMean, ...quick };
    // (concat copies whole arrays; a call takes at most about 1e5 arguments)
    const all = scaled.length <= 1000 ? [].concat(...scaled) : scaled.flat();
    const grand = all.length === 0 ? [NaN, 0] : meanDD(all);
    const mean = [];
    const ss = [];
    const variance = [];
    let ssb = [0, 0];
    let ssw = [0, 0];
    for (const g of scaled) {
        if (g.length === 0) {
            mean.push(NaN);
            ss.push(NaN);
            variance.push(NaN);
            continue;
        }
        const m = meanDD(g);
        // the sum of ddMul(e, e) for e = ddSub([v, 0], m) by ddAdd, on scalars (sumProducts's steps: 1.37.1)
        const [s6, e8] = subFromTerms(m[1]);
        const s = sumProducts({ xs: g, k: 0, mean: m, n1: -m[0], s6, e8 }, undefined);
        const d = ddSub(m, grand);
        ssb = ddAdd(ssb, ddMul(ddMul(d, d), [g.length, 0]));
        ssw = ddAdd(ssw, s);
        mean.push(m[0]);
        ss.push(s[0]);
        // divided in double-double, as variance() does
        variance.push(g.length > 1 ? ddDivNum(s, g.length - 1)[0] : NaN);
    }
    return {
        k,
        groups: scaled,
        n,
        mean,
        ss,
        origin,
        centred: origin === 0 ? mean : scaled.map((g) => (g.length === 0 ? NaN : meanDD(lessOrigin(g, origin))[0])),
        centredGrand: origin === 0 ? grand[0] : meanDD(lessOrigin(all, origin))[0],
        variance,
        grandMean: grand[0],
        ssBetween: ssb[0],
        ssWithin: ssw[0],
    };
}
/** x - y for paired values, both scaled by one 2^-k first (so the differences cannot overflow), with k */
export function pairedDifferences(x, y) {
    const { groups, k } = scaleToUnit([x, y]);
    const [a, b] = groups;
    // (differences equal up to the rounding of x and y are one value, so that they have no variance in any unit)
    if (constantDifferences(x, y))
        return { d: a.map(() => a[0] - b[0]), k };
    return { d: a.map((v, i) => v - b[i]), k };
}
/**
 * Satterthwaite's degrees of freedom (sum w)^2 / sum(w^2 / df) of a sum of independent variance estimates w with
 * degrees of freedom df. The w are scaled by a power of 2 first (no rounding), so the squares neither overflow nor
 * underflow when the w do not; the ratio does not depend on the units of the data. The form of irr's icc (the same
 * order of operations); tTest, cohensD and gamesHowellTest use R's forms below and this only where those are not finite
 */
export function satterthwaiteDf(w, df) {
    let m = 0;
    for (const v of w)
        m = Math.max(m, Math.abs(v));
    const k = m === 0 || !Number.isFinite(m) ? 0 : Math.floor(Math.log2(m));
    let num = 0;
    let den = 0;
    for (let i = 0; i < w.length; i++) {
        const a = ldexp(w[i], -k);
        num += a;
        den += (a * a) / df[i];
    }
    return (num * num) / den;
}
/** An even exponent 2j with max abs(w) / 2^2j in [1, 4) (0 for all w 0 or a non-finite one): sqrt then scales exactly */
function evenExponent(w) {
    let m = 0;
    for (const v of w)
        m = Math.max(m, Math.abs(v));
    if (m === 0 || !Number.isFinite(m))
        return 0;
    const e = Math.floor(Math.log2(m));
    return e - (((e % 2) + 2) % 2);
}
/**
 * Welch's degrees of freedom in the form of R's t.test and effectsize: se^4 / sum(se_i^4 / df_i) with se_i = sqrt(w_i)
 * and se = sqrt(sum se_i^2), on the w scaled by an even power of 2 (exact, also through sqrt, so the same bits as R
 * wherever R's terms are in range, and no overflow). {@link satterthwaiteDf} where that is not finite and positive
 * (revision of review 2)
 */
export function satterthwaiteDfSe(w, df) {
    const k = evenExponent(w);
    let s2 = 0;
    let den = 0;
    for (let i = 0; i < w.length; i++) {
        const se = Math.sqrt(ldexp(w[i], -k));
        s2 += se ** 2;
        den += se ** 4 / df[i];
    }
    const r = Math.sqrt(s2) ** 4 / den;
    return Number.isFinite(r) && r > 0 ? r : satterthwaiteDf(w, df);
}
/**
 * Welch's degrees of freedom in the form of PMCMRplus's gamesHowellTest: A^2 / sum(s2_i^2 / (n_i^2 (n_i - 1))) with
 * A = sum s2_i / n_i, for the group variances s2 and sizes n, scaled as {@link satterthwaiteDfSe} (revision of review 2)
 */
export function satterthwaiteDfPM(s2, n) {
    const k = evenExponent(s2);
    let a = 0;
    let den = 0;
    for (let i = 0; i < s2.length; i++) {
        const v = ldexp(s2[i], -k);
        a += v / n[i];
        den += v ** 2 / (n[i] ** 2 * (n[i] - 1));
    }
    const r = a ** 2 / den;
    return Number.isFinite(r) && r > 0 ? r : satterthwaiteDf(s2.map((v, i) => v / n[i]), n.map((m) => m - 1));
}
/**
 * Sum (accumulated in double-double without overflow, then rounded; ±Infinity beyond the double range). With
 * infinite or NaN values, as in double arithmetic
 */
export function sum(x) {
    const quick = quickSum(x, 1);
    if (quick !== undefined)
        return quick;
    if (!x.every(Number.isFinite))
        return nonFiniteSum(x);
    if (!isDoubleDouble()) {
        const acc = wideSum();
        for (const v of x)
            wideSumAdd(acc, v, x.length);
        return wideSumValue(acc);
    }
    // The double-double keeps two components, so a third band of magnitudes is rounded away when it is added to the
    // low one: with the bands later cancelling, sum([1e308, 1e100, 1, -1e308, -1e100]) was 0 and
    // sum([1e20, 1e3, 1e-10, -1e20, -1e3]) 1.0004e-10 (#374). The value is that of wideSumAdd; only where the lost amount
    // could move it across a rounding boundary is the sum formed exactly instead (rare: the losses are zero or about
    // 2^-106 of the partial sums)
    const { hi, lo, shift, lost } = boundedSum(x);
    const r = hi + lo;
    if (lost > 0 && mayRoundOtherwise(hi, lo, r, lost * (1 + x.length * 2 ** -52), shift))
        return exactSum(x);
    return ldexp(r, shift);
}
/**
 * The double-double sum of finite values with the steps of wideSumAdd (ddAdd of [v, 0]) written out, so that its
 * value (hi + lo) 2^shift has the same bits, and an upper bound `lost` (in units of 2^shift) on what those steps
 * rounded away (#374)
 */
function boundedSum(x) {
    const n = x.length;
    const lanes = n >= LANES_MIN ? laneSum(x) : undefined;
    if (lanes !== undefined)
        return lanes;
    let hi = 0;
    let lo = 0;
    let shift = 0;
    let f = 1;
    let lost = 0;
    for (const x0 of x) {
        let v = x0;
        if (shift !== 0) {
            v = x0 * f;
            // (a value below 2^(shift - 1022) is rounded onto the subnormals when scaled)
            if (v / f !== x0)
                lost += 2 ** -1074;
        }
        let s1 = hi + v;
        let bb2 = s1 - hi;
        let e3 = hi - (s1 - bb2) + (v - bb2);
        let u7 = e3 + (lo + 0);
        let s8 = s1 + u7;
        let e9 = u7 - (s8 - s1);
        let s11 = s8 + (e9 + 0);
        let e12 = e9 + 0 - (s11 - s8);
        if (shift === 0 && !(Number.isFinite(s1) && Number.isFinite(s11) && Number.isFinite(e12))) {
            // the sum would overflow: from here on, the values scaled by 2^-shift (as wideSumAdd)
            shift = overflowShift(n);
            f = 2 ** -shift;
            const h = hi * f;
            const l = lo * f;
            if (h / f !== hi)
                lost += 2 ** -1074;
            if (l / f !== lo)
                lost += 2 ** -1074;
            hi = h;
            lo = l;
            v = x0 * f;
            if (v / f !== x0)
                lost += 2 ** -1074;
            s1 = hi + v;
            bb2 = s1 - hi;
            e3 = hi - (s1 - bb2) + (v - bb2);
            u7 = e3 + (lo + 0);
            s8 = s1 + u7;
            e9 = u7 - (s8 - s1);
            s11 = s8 + (e9 + 0);
            e12 = e9 + 0 - (s11 - s8);
        }
        // the rounding of u7 = e3 + lo is the step that loses; the next two are exact where |s1| >= |u7| or s1 = 0
        const bb = u7 - e3;
        lost += Math.abs(e3 - (u7 - bb) + (lo - bb));
        if (Math.abs(u7) > Math.abs(s1) && s1 !== 0)
            lost += (Math.abs(u7) + Math.abs(s1)) * 2 ** -51;
        hi = s11;
        lo = e12;
    }
    return { hi, lo, shift, lost };
}
/**
 * Whether a true sum within lost of hi + lo (in units of 2^shift) may round to another double than r = fl(hi + lo):
 * lost reaches the distance from hi + lo to the nearest rounding boundary of r (half the gap below a power of 2, as a
 * bound). With shift != 0 also where scaling back may round again (a result near the subnormals)
 */
function mayRoundOtherwise(hi, lo, r, lost, shift) {
    if (!Number.isFinite(r))
        return true;
    const a = Math.abs(r);
    if (shift !== 0 && a < 2 ** -1000)
        return true;
    const offset = Math.abs(hi - r + lo); // exact: r = fl(hi + lo) with |lo| at most half an ulp of hi
    let gap;
    if (a < 2 ** -1022)
        gap = 2 ** -1074;
    else {
        const [m, e] = splitDouble(a);
        gap = 2 ** e;
        if (m === 1n << 52n)
            gap /= 2;
    }
    return lost >= gap / 2 - offset;
}
/** The sum of finite values formed exactly (integers times 2^-1074 in BigInt) and rounded once */
function exactSum(x) {
    let low = Infinity;
    const parts = [];
    for (const v of x) {
        if (v === 0)
            continue;
        const p = splitDouble(v);
        parts.push(p);
        if (p[1] < low)
            low = p[1];
    }
    let acc = 0n;
    for (const [m, e] of parts)
        acc += m << BigInt(e - low);
    return roundScaled(acc, low);
}
/**
 * Ranks (ties get the average rank, R's rank(ties.method = "average")). x contains no NaN.
 * Equality is decided by exact comparison
 */
export function rank(x) {
    return rankAndTies(x).ranks;
}
/** Size of each group of ties (only those of size 2 or more). x contains no NaN */
export function tieCounts(x) {
    return tieSizes(sortNumbers(x));
}
/**
 * Array with NaN removed (R's x[!is.na(x)]). The positions removed are recorded in `sink` (dataUsage, 1.46.0) as
 * missing values of `variable`.
 */
export function dropNaN(x, sink, variable) {
    // (nearly always nothing is missing: a plain copy. A hole of a sparse array is left out, as by filter)
    let i = 0;
    while (i < x.length && x[i] === x[i] && x[i] !== undefined)
        i++;
    if (i === x.length)
        return x.slice();
    if (sink !== undefined)
        x.forEach((v, j) => { if (Number.isNaN(v))
            sink.drop(j, "missing", variable); });
    return x.filter((v) => !Number.isNaN(v));
}
/** Whether a value is NaN */
export function hasNaN(x) {
    for (let i = 0; i < x.length; i++)
        if (Number.isNaN(x[i]))
            return true;
    return false;
}
/**
 * Keep only the pairs where neither x nor y is NaN (R's complete.cases). The pairs removed are recorded in `sink`
 * (dataUsage, 1.46.0) for `reason` (the variables `names`, the member missing)
 */
export function completePairs(x, y, sink, reason = "incompletePair", names = ["x", "y"]) {
    if (x.length !== y.length)
        throw new TypeError("x and y must have the same length");
    const a = [];
    const b = [];
    for (let i = 0; i < x.length; i++) {
        if (!Number.isNaN(x[i]) && !Number.isNaN(y[i])) {
            a.push(x[i]);
            b.push(y[i]);
        }
        else if (sink !== undefined) {
            if (Number.isNaN(x[i]))
                sink.drop(i, reason, names[0]);
            if (Number.isNaN(y[i]))
                sink.drop(i, reason, names[1]);
        }
    }
    return [a, b];
}
const MIN_NORMAL = 2 ** -1022;
/**
 * d^2 / e, as for a Pearson chi-squared term. When d^2 overflows (or loses precision below the normal range) although
 * the quotient is representable, it is formed as (d / sqrt(e))^2 instead
 */
export function squareOver(d, e) {
    const d2 = d * d;
    if (d2 < Infinity && (d2 >= MIN_NORMAL || d === 0))
        return d2 / e;
    const z = d / Math.sqrt(e);
    return z * z;
}
/**
 * a b / n, as for an expected count from two margins. When the product overflows, underflows or is subnormal (with a
 * and b not 0), the three are scaled to [1, 2) by powers of 2 and the exponents added back at the end
 */
export function productOver(a, b, n) {
    const ab = a * b;
    if (a === 0 || b === 0 || !Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(n))
        return ab / n;
    if (Math.abs(ab) >= MIN_NORMAL && Math.abs(ab) < Infinity)
        return ab / n;
    const ka = unitExponent([[a]]);
    const kb = unitExponent([[b]]);
    const kn = unitExponent([[n]]);
    return ldexp((ldexp(a, -ka) * ldexp(b, -kb)) / ldexp(n, -kn), ka + kb - kn);
}
/**
 * Data scaled by a power of 2, 2^-k, so that the largest finite absolute value is in [1, 2) (k = 0 when there is
 * none). The scaling adds no rounding error, so statistics that do not depend on the units (t, F, chi-squared,
 * ratios of variances, degrees of freedom) come out as from the original data, but their squares and variances
 * can no longer overflow or underflow. Quantities with units are multiplied back by 2^k (see ldexp)
 */
export function scaleToUnit(groups) {
    const k = unitExponent(groups);
    if (k === 0)
        return { groups: groups.map((x) => Array.from(x)), k };
    const [f, g] = ldexpFactors(-k);
    return {
        groups: groups.map((x) => {
            const out = x.slice();
            for (let i = 0; i < out.length; i++)
                out[i] = out[i] * f * g;
            return out;
        }),
        k,
    };
}
/**
 * Euclidean norm sqrt(sum x_i^2): the plain sum where it is in range (so the value is unchanged there), otherwise from
 * the values divided by the largest |x_i| (as BLAS's dnrm2), so that squares of values around 1e200 or 1e-200 neither
 * overflow nor underflow
 */
export function norm2(x) {
    let s = 0;
    for (const v of x)
        s += v * v;
    if (s < Infinity && s >= MIN_NORMAL)
        return Math.sqrt(s);
    let m = 0;
    for (const v of x)
        m = Math.max(m, Math.abs(v));
    // all 0, or an infinite value (NaN if there is also a NaN)
    if (!(m > 0 && m < Infinity))
        return Number.isNaN(s) ? NaN : m;
    let t = 0;
    for (const v of x)
        t += (v / m) ** 2;
    return m * Math.sqrt(t);
}
