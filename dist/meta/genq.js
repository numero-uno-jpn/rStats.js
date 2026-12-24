// The generalised Q statistic of meta-analysis: the distribution of a weighted sum of chi-squares (Ruben's 1962 series,
// Imhof's 1961 integral), Jackson's (2013) generalised Q interval for tau2, and the generalised Q estimators of tau2
// with moderators: the method-of-moments estimator (DerSimonian and Kacker 2007, Jackson et al. 2014) and the
// median-unbiased one (Viechtbauer 2021), for rma's GENQ and GENQM (1.35.0). pWeightedChisq and genqInterval were in
// metagen.ts before 1.35.0 (moved here so that rma can use them without importing the meta functions). Written for
// rStats.js from the papers; no R or package source was read.
// generated: na-normalize.mjs (import)
import { naNumber, naNumbers } from "../internal/missing.js";
import { powerOfTwoScale, shiftReference } from "../timeseries/scale.js";
import { pchisq } from "../distributions/chisq.js";
import { integrate } from "../numerics/integrate.js";
import { symmetricEigen } from "../random/mvrnorm.js";
import { lgamma } from "../special/gamma.js";
import { solve } from "../linalg/solve.js";
import { eigen } from "../linalg/eigen.js";
import { maxOf, minOf } from "../internal/extremes.js";
const sum = (v) => v.reduce((a, b) => a + b, 0);
/**
 * P(sum_j lambda_j chi2_1 <= q) for lambda_j >= 0: Ruben's (1962) series sum_k c_k P(chi2_{r + 2k} <= q / beta) with
 * beta = 2 lmin lmax / (lmin + lmax), or, when the series would be long, Imhof's (1961) integral, with up to 8 weights
 * the numerical inversion of the Laplace transform.
 * Not an R function.
 *
 * @param q0 Threshold for the weighted chi-squared sum.
 * @param lambda0 Nonnegative eigenvalue weights, one per chi-squared component.
 * @category Meta-analysis
 */
export function pWeightedChisq(q0, lambda0) {
    q0 = naNumber(q0); // generated: na-normalize.mjs
    lambda0 = naNumbers(lambda0); // generated: na-normalize.mjs
    // lambda and q divided by one power of two (exact; the probability does not depend on it), so that lmin lmax and the
    // integrand stay in range for weights near 1e+-300 (log 110)
    const c = powerOfTwoScale(lambda0);
    const lambda = lambda0.map((l) => l / c);
    const q = q0 / c;
    const mx = Math.max(0, maxOf(lambda));
    const lam = lambda.filter((l) => l > 1e-14 * mx);
    if (lam.length === 0)
        return q >= 0 ? 1 : 0;
    if (q <= 0)
        return 0;
    const r = lam.length;
    const lmin = minOf(lam), lmax = maxOf(lam);
    const beta = (2 * lmin * lmax) / (lmin + lmax);
    const rho = (lmax - lmin) / (lmax + lmin);
    const K = rho < 1e-12 ? 1 : Math.ceil(Math.log(1e-17) / Math.log(rho)) + 10;
    if (K <= 2000) {
        const x = q / beta;
        const gam = lam.map((l) => 1 - beta / l);
        const c = [Math.exp(0.5 * sum(lam.map((l) => Math.log(beta / l))))];
        const g = [0];
        for (let m = 1; m <= K; m++)
            g.push(0.5 * sum(gam.map((gj) => gj ** m)));
        let F = pchisq(x, r); // P(chi2_nu <= x), nu = r + 2k
        let lt = (r / 2) * Math.log(x / 2) - x / 2 - lgamma(r / 2 + 1); // log x^{nu/2} e^{-x/2} / (2^{nu/2} Gamma(nu/2 + 1))
        let total = c[0] * F;
        let csum = c[0];
        for (let k = 1; k <= K; k++) {
            let ck = 0;
            for (let i = 0; i < k; i++)
                ck += g[k - i] * c[i];
            ck /= k;
            c.push(ck);
            const nu = r + 2 * (k - 1);
            F -= Math.exp(lt);
            lt += Math.log(x / 2) - Math.log(nu / 2 + 1);
            total += ck * F;
            csum += ck;
            if (Math.abs(1 - csum) < 1e-16 && Math.abs(ck) < 1e-18)
                break;
        }
        // K follows from rho alone, but the coefficients (they sum to 1) sit at a k that grows with the number of weights:
        // the series is taken only where the terms left out, at most about |1 - csum| F, are negligible and c_0 has not
        // underflowed; otherwise the integral, in units of the sum's standard deviation so that its narrow integrand is found
        if (c[0] > 1e-280 && (Math.abs(1 - csum) <= 1e-10 || Math.abs(1 - csum) * F <= 1e-15))
            return Math.min(1, Math.max(0, total));
        return imhof(q, lam, 1 / Math.sqrt(sum(lam.map((l) => l * l))));
    }
    return r <= 8 ? invertedTransform(q, lam) : imhof(q, lam, 1);
}
/**
 * P(sum_j lambda_j chi2_1 <= q) for a few very unequal weights, whose Imhof integrand falls off slowly (as t^(-1 - r/2))
 * and oscillates: the inverse Laplace transform of prod_j (1 + 2 lambda_j s)^(-1/2) / s at q. Its singularities lie on
 * the negative real axis, so the midpoint rule on a contour of Talbot's kind about that axis converges geometrically,
 * whatever the spread of the weights; the contour with 24 points is that of Weideman (2006, SIAM Journal on Numerical
 * Analysis 44, 2342-2362), good to about 1e-12 for up to 8 weights (with many weights the product grows on it).
 */
function invertedTransform(q, lam) {
    const n = 24;
    let total = 0;
    for (let k = 0; k < n / 2; k++) {
        // z = s q = n (0.5017 t cot(0.6407 t) - 0.6122 + 0.2645 i t) and dz/dt at the midpoints t > 0
        const t = ((2 * k + 1) * Math.PI) / n, cot = 1 / Math.tan(0.6407 * t);
        const re = n * (0.5017 * t * cot - 0.6122), im = n * 0.2645 * t;
        const dre = n * 0.5017 * (cot - (0.6407 * t) / Math.sin(0.6407 * t) ** 2), dim = n * 0.2645;
        // exp(z) / z prod (1 + 2 lambda z / q)^(-1/2) by its logarithm
        let size = re - Math.log(Math.hypot(re, im)), angle = im - Math.atan2(im, re);
        for (const l of lam) {
            const a = 1 + (2 * l * re) / q, b = (2 * l * im) / q;
            size -= 0.5 * Math.log(Math.hypot(a, b));
            angle -= 0.5 * Math.atan2(b, a);
        }
        total += Math.exp(size) * (Math.cos(angle) * dim + Math.sin(angle) * dre);
    }
    return Math.min(1, Math.max(0, (2 * total) / n));
}
/** Imhof's (1961) integral for {@link pWeightedChisq}, over u / `unit`. */
function imhof(q, lam, unit) {
    const f = (t) => {
        if (t === 0)
            return 0.5 * (sum(lam) - q) * unit;
        const u = t * unit;
        let th = 0, lr = 0;
        for (const l of lam) {
            th += Math.atan(l * u);
            lr += Math.log1p(l * l * u * u);
        }
        return Math.sin(0.5 * th - 0.5 * q * u) / (t * Math.exp(0.25 * lr));
    };
    const res = integrate(f, 0, Infinity, { relTol: 1e-10, subdivisions: 5000, stopOnError: false });
    return Math.min(1, Math.max(0, 0.5 - res.value / Math.PI));
}
/**
 * The tau2 where the decreasing cdf(tau2) = P(Q_a <= q_obs | tau2) reaches `target` (0 when cdf(0) = c0 is already at or
 * below it; NaN when it is not reached), the bracket starting at `start` (the largest study variance) and doubling.
 */
function cdfRoot(cdf, c0, target, start) {
    if (c0 <= target)
        return 0;
    // the bracket and the stopping rule at the data's scale (relative), for study variances of any size
    // (the cdf decreases in tau2)
    let lo = 0, flo = c0 - target, hi = start, fhi = cdf(hi) - target;
    for (let i = 0; i < 2100 && fhi > 0 && Number.isFinite(hi); i++) {
        lo = hi;
        flo = fhi;
        hi *= 2;
        fhi = cdf(hi) - target;
    }
    if (!(fhi <= 0))
        return NaN;
    // regula falsi with the Illinois modification, a bisection step where it does not halve the bracket: about 10 to 20
    // evaluations of the cdf instead of 50 bisections (1.34.1, BUG-meta-25: a call took up to 8.5 s where each
    // evaluation is an Imhof integral)
    let side = 0;
    for (let i = 0; i < 400 && hi - lo > 1e-15 * hi; i++) {
        const width = hi - lo;
        let m = fhi === flo ? (lo + hi) / 2 : (lo * fhi - hi * flo) / (fhi - flo);
        if (!(m > lo && m < hi))
            m = lo + (hi - lo) / 2;
        if (m === lo || m === hi)
            break;
        const fm = cdf(m) - target;
        if (fm === 0)
            return m;
        if (fm > 0) {
            lo = m;
            flo = fm;
            if (side === -1)
                fhi /= 2;
            side = -1;
        }
        else {
            hi = m;
            fhi = fm;
            if (side === 1)
                flo /= 2;
            side = 1;
        }
        if (hi - lo > 0.5 * width) {
            const mid = lo + (hi - lo) / 2;
            if (mid === lo || mid === hi)
                break;
            const fmid = cdf(mid) - target;
            if (fmid > 0) {
                lo = mid;
                flo = fmid;
            }
            else {
                hi = mid;
                fhi = fmid;
            }
        }
    }
    return (lo + hi) / 2;
}
/**
 * The generalised Q interval for tau2 (Jackson 2013) with study weights a: Q_a = sum a (y - mu_a)^2 follows
 * sum lambda chi2_1 with lambda the eigenvalues of S^(1/2) (A - a a' / sum a) S^(1/2), S = diag(v + tau2); the bounds
 * solve P(Q_a <= q_obs) = 1 - alpha/2 and alpha/2 (0 when not reached).
 * Not an R function.
 *
 * @param y Study-level effect estimates.
 * @param v Study-level sampling variances corresponding to `y`.
 * @param a Nonnegative study weights used in the generalized Q statistic.
 * @param level Confidence level for the interval.
 * @category Meta-analysis
 */
export function genqInterval(y, v, a, level) {
    y = naNumbers(y); // generated: na-normalize.mjs
    v = naNumbers(v); // generated: na-normalize.mjs
    a = naNumbers(a); // generated: na-normalize.mjs
    level = naNumber(level); // generated: na-normalize.mjs
    if (v.length !== y.length || a.length !== y.length)
        throw new RangeError("genqInterval: 'y', 'v' and 'a' must have the same length");
    const k = y.length;
    const sa = sum(a);
    const mu = sum(a.map((w, i) => w * y[i])) / sa;
    const qObs = sum(a.map((w, i) => w * (y[i] - mu) ** 2));
    const cdf = (t2) => {
        const s = v.map((vi) => Math.sqrt(vi + t2));
        const M = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => s[i] * ((i === j ? a[i] : 0) - (a[i] * a[j]) / sa) * s[j]));
        // M has rank k - 1 (its null vector is S^(-1/2) 1): the smallest eigenvalue, 0 up to rounding, is left out (1.34.1,
        // BUG-meta-25: a rounding residue above the cut of pWeightedChisq made the weights look spread over 1e14 and the
        // series or the integral slow)
        const values = symmetricEigen(M).values.slice().sort((x, y) => y - x).slice(0, k - 1);
        return pWeightedChisq(qObs, values.map((l) => Math.max(0, l)));
    };
    const alpha = 1 - level;
    const c0 = cdf(0);
    return [cdfRoot(cdf, c0, 1 - alpha / 2, maxOf(v)), cdfRoot(cdf, c0, alpha / 2, maxOf(v))];
}
/**
 * The parts of the generalised Q statistic Q_a = (y - X b_a)' A (y - X b_a), b_a the least squares fit with the
 * weights a: Q_a, P_a = A - A X (X'A X)^-1 X'A (Q_a = y'P_a y), and the number of positive eigenvalues of
 * S^(1/2) P_a S^(1/2) (the weighted studies less the coefficients). P_a depends on X only through its column space, so
 * the columns other than the intercept are shifted and scaled first, and a is divided by its largest value: Q_a and P_a
 * are returned for a / max(a) (they scale with it; the estimators, the cdf and the standard error do not).
 */
export function genqParts(y, X, a0) {
    const k = y.length, p = X[0].length;
    const amax = maxOf(a0);
    const a = a0.map((w) => w / amax);
    const hasOne = X[0].some((_, j) => X.every((r) => r[j] === 1));
    const Xs = X.map((r) => r.slice());
    for (let j = 0; j < p; j++) {
        const col = X.map((r) => r[j]);
        if (col.every((z) => z === 1))
            continue;
        const ref = hasOne ? shiftReference(col) : 0;
        const mx = col.reduce((m, z) => Math.max(m, Math.abs(z - ref)), 0);
        if (mx > 0 && Number.isFinite(mx))
            Xs.forEach((r, i) => (r[j] = (col[i] - ref) / mx));
    }
    const xax = Array.from({ length: p }, (_, u) => Array.from({ length: p }, (_, w) => Xs.reduce((s, r, i) => s + a[i] * r[u] * r[w], 0)));
    let B;
    try {
        B = solve(xax, Array.from({ length: p }, (_, u) => Array.from({ length: p }, (_, w) => (u === w ? 1 : 0))));
    }
    catch {
        throw new RangeError("Model matrix is not full rank.");
    }
    const xay = Array.from({ length: p }, (_, u) => Xs.reduce((s, r, i) => s + a[i] * r[u] * y[i], 0));
    const b = B.map((row) => row.reduce((s, z, w) => s + z * xay[w], 0));
    const r = y.map((z, i) => z - Xs[i].reduce((s, x, u) => s + x * b[u], 0));
    const q = r.reduce((s, z, i) => s + a[i] * z * z, 0);
    const BX = Xs.map((xi) => B.map((row) => row.reduce((s, z, w) => s + z * xi[w], 0)));
    const P = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i === j ? a[i] : 0) - a[i] * a[j] * Xs[j].reduce((s, x, u) => s + x * BX[i][u], 0)));
    return { q, P, rank: a.filter((w) => w > 0).length - p };
}
/**
 * The cdf of Q_a at q under tau2: P(sum lambda chi2_1 <= q), lambda the `rank` largest eigenvalues of
 * S^(1/2) P_a S^(1/2), S = diag(v + tau2) (the others are 0 up to rounding and left out, as in genqInterval).
 */
function genqCdf(P, v, rank, q, t2) {
    const k = v.length;
    const s = v.map((vi) => Math.sqrt(vi + t2));
    const M = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => s[i] * P[i][j] * s[j]));
    // (the symmetric QR algorithm: 3 times faster than the Jacobi rotations of genqInterval for k = 200)
    const values = eigen(M, { symmetric: true, onlyValues: true }).values.slice(0, Math.max(0, rank));
    return pWeightedChisq(q, values.map((l) => Math.max(0, l)));
}
/**
 * The tau2 values where P(Q_a <= q_obs | tau2) equals each target (0 when it is at or below the target already at
 * tau2 = 0): the median-unbiased estimator for the target 1/2 (Viechtbauer 2021) and the bounds of the generalised Q
 * interval for 1 - alpha/2 and alpha/2 (Jackson 2013), with moderators.
 * Not an R function.
 */
export function genqRoots(y, v, X, a, targets) {
    const { q, P, rank } = genqParts(y, X, a);
    if (rank <= 0)
        return targets.map(() => 0);
    const cdf = (t2) => genqCdf(P, v, rank, q, t2);
    const c0 = cdf(0);
    return targets.map((t) => cdfRoot(cdf, c0, t, maxOf(v)));
}
/**
 * The generalised method-of-moments estimator of tau2 with the weights a (DerSimonian and Kacker 2007): E Q_a =
 * tr(P_a V) + tau2 tr(P_a), so tau2 = (Q_a - tr(P_a V)) / tr(P_a), truncated at 0, and its standard error
 * sqrt(2 tr(P_a M P_a M)) / tr(P_a) at M = V + tau2 I (Var Q_a under normality), evaluated at `at` (the GENQM estimate
 * for that estimator).
 * Not an R function.
 */
export function genqMoments(y, v, X, a) {
    const { q, P } = genqParts(y, X, a);
    const k = y.length;
    const trP = sum(P.map((r, i) => r[i])), trPV = sum(P.map((r, i) => r[i] * v[i]));
    const tau2 = trP > 0 ? Math.max(0, (q - trPV) / trP) : 0;
    const se = (t2) => {
        const m = v.map((z) => z + t2);
        let t = 0;
        for (let i = 0; i < k; i++)
            for (let j = 0; j < k; j++)
                t += P[i][j] * m[j] * P[j][i] * m[i];
        return trP > 0 ? Math.sqrt(2 * t) / trP : NaN;
    };
    return { tau2, se };
}
