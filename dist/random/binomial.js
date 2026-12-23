// Binomial and multinomial random variates.
//
// Kachitvichyanukul & Schmeiser (1988) "Binomial random variate generation"
// (Comm. ACM 31(2)): algorithm BTPE. When n min(p, 1-p) < 30, inversion (BINV in the paper) is used.
// These are the algorithms cited in R's ?rbinom, with the constants from the paper. The order in which uniforms
// are consumed and the parameter handling follow observed R output.
// generated: na-normalize.mjs (import)
import { naNumber, naNumbers } from "../internal/missing.js";
import { unifRand } from "./rng.js";
import { generate, powInt, recycleDraws } from "./common.js";
import { qbinom } from "../distributions/binomial.js";
import { maxOf } from "../internal/extremes.js";
import { ddAdd, ddDiv, ddSub } from "../special/dd.js";
const INT_MAX = 2147483647;
// Values rebuilt only when the parameters change
let c = 0, fm = 0, npq = 0, p1 = 0, p2 = 0, p3 = 0, p4 = 0, qn = 0;
let xl = 0, xll = 0, xlr = 0, xm = 0, xr = 0;
let psave = -1, nsave = -1, m = 0;
/** Correction term of Stirling's formula (13860 - (462 - (132 - (99 - 140/z²)/z²)/z²)/z²)/z/166320 */
function stirlingTail(z) {
    const z2 = z * z;
    return (13860 - (462 - (132 - (99 - 140 / z2) / z2) / z2) / z2) / z / 166320;
}
/**
 * log(f(ix) / f(m)) for the binomial probabilities f with n trials and success probability p = 1 - q, m the integer
 * mode, by Stirling's formula (the final test of BTPE). The corrections of log m! and log (n - m)! enter with a plus
 * sign and those of log ix! and log (n - ix)! with a minus sign; R's rbinom.c adds all four (an error of up to about
 * 0.02 in the log near n p = 30), which changes some acceptances and so the stream from R's
 */
export function btpeLogRatio(n, p, q, m, ix) {
    const x1 = ix + 1;
    const f1 = m + 1;
    const z = n + 1 - m;
    const w = n - ix + 1;
    return ((m + 0.5) * Math.log(f1 / x1) +
        (n - m + 0.5) * Math.log(z / w) +
        (ix - m) * Math.log((w * p) / (x1 * q)) +
        stirlingTail(f1) +
        stirlingTail(z) -
        stirlingTail(x1) -
        stirlingTail(w));
}
/** One binomial variate (nin trials, success probability pp) */
export function rbinom1(nin, pp) {
    if (!Number.isFinite(nin))
        return NaN;
    const rn = Math.round(nin);
    if (rn !== nin)
        return NaN;
    if (!Number.isFinite(pp) || rn < 0 || pp < 0 || pp > 1)
        return NaN;
    if (rn === 0 || pp === 0)
        return 0;
    if (pp === 1)
        return rn;
    if (rn >= INT_MAX)
        return qbinom(unifRand(), rn, pp, { lowerTail: false });
    const n = rn;
    const p = Math.min(pp, 1 - pp);
    const q = 1 - p;
    const np = n * p;
    const r = p / q;
    const g = r * (n + 1);
    let small;
    if (pp !== psave || n !== nsave) {
        psave = pp;
        nsave = n;
        if (np < 30) {
            // (q = 1 - p rounds to 1 below p = 1.1e-16, and q^n to 1: every draw was 0, as in R 4.5.2; issue #31)
            qn = q === 1 && p > 0 ? Math.exp(n * Math.log1p(-p)) : powInt(q, n);
            small = true;
        }
        else {
            small = false;
            fm = np + p;
            m = Math.trunc(fm);
            npq = np * q;
            p1 = Math.trunc(2.195 * Math.sqrt(npq) - 4.6 * q) + 0.5;
            xm = m + 0.5;
            xl = xm - p1;
            xr = xm + p1;
            c = 0.134 + 20.5 / (15.3 + m);
            let al = (fm - xl) / (fm - xl * p);
            xll = al * (1 + 0.5 * al);
            al = (xr - fm) / (xr * q);
            xlr = al * (1 + 0.5 * al);
            p2 = p1 * (1 + c + c);
            p3 = p2 + c / xll;
            p4 = p3 + c / xlr;
        }
    }
    else {
        small = np < 30;
    }
    let ix;
    if (small) {
        // Inversion (mean below 30)
        outer: for (;;) {
            ix = 0;
            let f = qn;
            let u = unifRand();
            for (;;) {
                if (u < f)
                    break outer;
                if (ix > 110)
                    break;
                u -= f;
                ix++;
                f *= g / ix - r;
            }
        }
    }
    else {
        for (;;) {
            const u = unifRand() * p4;
            let v = unifRand();
            // Triangular region
            if (u <= p1) {
                ix = Math.trunc(xm - p1 * v + u);
                break;
            }
            if (u <= p2) {
                // Parallelogram region
                const x = xl + (u - p1) / c;
                v = v * c + 1 - Math.abs(xm - x) / p1;
                if (v > 1 || v <= 0)
                    continue;
                ix = Math.trunc(x);
            }
            else if (u > p3) {
                // Right tail
                ix = Math.trunc(xr - Math.log(v) / xlr);
                if (ix > n)
                    continue;
                v = v * (u - p3) * xlr;
            }
            else {
                // Left tail
                ix = Math.trunc(xl + Math.log(v) / xll);
                if (ix < 0)
                    continue;
                v = v * (u - p2) * xll;
            }
            // Acceptance/rejection test
            const k = Math.abs(ix - m);
            if (k <= 20 || k >= npq / 2 - 1) {
                // Compute the probability ratio directly
                let f = 1;
                if (m < ix) {
                    for (let i = m + 1; i <= ix; i++)
                        f *= g / i - r;
                }
                else if (m > ix) {
                    for (let i = ix + 1; i <= m; i++)
                        f /= g / i - r;
                }
                if (v <= f)
                    break;
            }
            else {
                // Squeeze using upper and lower bounds on log f
                const amaxp = (k / npq) * ((k * (k / 3 + 0.625) + 0.1666666666666) / npq + 0.5);
                const ynorm = (-k * k) / (2 * npq);
                const alv = Math.log(v);
                if (alv < ynorm - amaxp)
                    break;
                if (alv <= ynorm + amaxp) {
                    // Final test using Stirling's formula
                    if (alv <= btpeLogRatio(n, p, q, m, ix))
                        break;
                }
            }
        }
    }
    if (psave > 0.5)
        ix = n - ix;
    return ix;
}
/**
 * Random numbers from the binomial distribution. Equivalent to R's `rbinom()`.
 *
 * For `size * min(prob, 1 - prob) >= 30` (algorithm BTPE) the stream can depart from R's: R's final acceptance test has
 * two Stirling corrections with the wrong sign, and here the signs are right (`setSeed(439); rbinom(1, 10000, 0.5)` is
 * 4879, R 5023). Below 30 (inversion) the stream is R's.
 *
 * Distribution parameters may be arrays: they are recycled over the draws as in R (draw `i` uses element `i` modulo the length), and an empty array gives `NaN`.
 *
 * @param n Number of values to generate (fractions are truncated, as in R).
 * @param size Number of trials.
 * @param prob Probability of success in each trial.
 * @returns An array of `n` values; `NaN` for invalid parameters.
 *
 * @example
 * ```ts
 * setSeed(1);
 * rbinom(5, 10, 0.5); // [4, 4, 5, 7, 4]
 * ```
 *
 * @category Random numbers
 */
export function rbinom(n, size, prob) {
    n = naNumber(n); // generated: na-normalize.mjs
    size = naNumbers(naNumber(size)); // generated: na-normalize.mjs
    prob = naNumbers(naNumber(prob)); // generated: na-normalize.mjs
    if (typeof size !== "number" || typeof prob !== "number")
        return recycleDraws(n, [size, prob], (a, b) => rbinom(1, a, b)[0]);
    return generate(n, () => rbinom1(size, prob));
}
/**
 * Random vectors from the multinomial distribution. Equivalent to R's `rmultinom()`.
 *
 * Unlike R, which returns a K x n matrix with one draw per column, this returns `n` rows
 * with one draw per row (the transpose of R's result). The random stream is the same as R's.
 *
 * @param n Number of values to generate (fractions are truncated, as in R).
 * @param size Number of objects distributed into the K categories in each draw (fractions are truncated, as in R).
 * @param prob Category weights of length K. They need not sum to 1 (they are divided by their sum).
 * @returns An array of `n` arrays, each of length K and summing to the truncated `size`.
 * @throws RangeError if the truncated `size` is negative or 2^31 or more, or `prob` has a negative or
 *   non-finite value, or no positive value.
 *
 * @example
 * ```ts
 * setSeed(1);
 * rmultinom(2, 5, [0.2, 0.3, 0.5]); // [[0, 1, 4], [1, 3, 1]]
 * ```
 *
 * @category Random numbers
 */
export function rmultinom(n, size, prob) {
    n = naNumber(n); // generated: na-normalize.mjs
    size = naNumber(size); // generated: na-normalize.mjs
    prob = naNumbers(prob); // generated: na-normalize.mjs
    // as R, whose size is an integer: up to 2^31 - 1, truncated first (a size in (-1, 0) is 0; #412)
    if (!Number.isFinite(size) || size <= -1 || size >= 2147483648) {
        throw new RangeError("size must be non-negative, truncated to an integer up to 2147483647");
    }
    const total = Math.max(0, Math.trunc(size));
    let sum = 0;
    for (const v of prob) {
        if (!Number.isFinite(v) || v < 0)
            throw new RangeError("prob must contain non-negative finite numbers");
        sum += v;
    }
    if (sum === 0)
        throw new RangeError("prob must contain at least one positive value");
    let pr;
    if (sum === Infinity) {
        // Finite weights whose sum overflows: rescale by the largest before summing
        const mx = maxOf(prob);
        sum = 0;
        for (const v of prob)
            sum += v / mx;
        pr = prob.map((v) => v / mx / sum);
    }
    else {
        pr = prob.map((v) => v / sum);
    }
    const K = pr.length;
    // the probabilities from k on, summed from the end: pTot below (1 less the earlier ones, as R) can reach pr[k] while
    // later categories still have probability (c(0.5, 0.5, 1e-16) sums to 1 in doubles, and the third was always 0)
    const rest = new Array(K + 1).fill(0);
    for (let k = K - 1; k >= 0; k--)
        rest[k] = rest[k + 1] + pr[k];
    // The remaining probability as R keeps it: the sum of the probabilities, less each one taken, in extended precision
    // (here double-double), and the binomial probability its quotient rounded once: with 1 less the earlier ones in
    // doubles, (1/3) / (1 - 1/3) was 0.49999999999999994 where R draws with 0.5, which moved the counts of rmultinom(1,
    // 63420, c(1, 1, 1)) by one (1.35.1, experiments/check1351-p3c-random-probe1.txt)
    let sumDD = [0, 0];
    for (const v of pr)
        sumDD = ddAdd(sumDD, [v, 0]);
    const draw = () => {
        const out = new Array(K).fill(0);
        let left = total;
        let pTot = sumDD;
        for (let k = 0; k < K - 1; k++) {
            if (pr[k]) {
                let pk = ddDiv([pr[k], 0], pTot)[0];
                if (pk >= 1 && rest[k + 1] > 0)
                    pk = pr[k] / rest[k];
                out[k] = pk < 1 ? rbinom1(left, pk) : left;
                left -= out[k];
            }
            if (left <= 0)
                return out;
            pTot = ddSub(pTot, [pr[k], 0]);
        }
        out[K - 1] = left;
        return out;
    };
    // truncated first, as R: an n in (-1, 0) is 0 (#412)
    if (!Number.isFinite(n) || n <= -1)
        throw new RangeError("n must be a non-negative finite number");
    return Array.from({ length: Math.trunc(n) }, draw);
}
