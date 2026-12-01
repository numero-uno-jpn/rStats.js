// The roots of a polynomial: R's polyroot (base).
//
// Written for rStats.js. R uses Jenkins and Traub's three-stage algorithm; rStats.js takes the eigenvalues of the
// companion matrix (src/linalg/eigen.ts: balancing and Francis's QR method) of the polynomial with its variable
// scaled by a power of two near the geometric mean of the roots' moduli (so that coefficients from 1e-300 to 1e300
// stay in range), then a few Newton steps on the polynomial for each root (kept where they reduce |p|). The roots are
// sorted by increasing modulus, then by argument (R's order is its algorithm's, roughly by increasing modulus: tests
// compare sets). Roots at zero (zero constant terms) come first and exactly 0; trailing zero coefficients are dropped
// (as R). Multiple roots are found as accurately as the problem allows (about eps^(1/m) for multiplicity m, as R).
// The choice of the companion matrix over Jenkins-Traub: oracle/optim131-behaviour.md, Decisions 9.
import { eigen } from "../linalg/eigen.js";
/**
 * The (complex) roots of the polynomial z[0] + z[1] x + ... + z[n] x^n. Equivalent to R's `polyroot()`. Returns the real
 * and imaginary parts, sorted by increasing modulus (R returns its algorithm's order, roughly the same); roots of a
 * zero constant term are exact zeros, trailing zero coefficients are dropped.
 *
 * @example
 * ```ts
 * polyroot([6, -5, 1]); // { re: [2, 3], im: [0, 0] }
 * polyroot([1, 0, 1]).im; // [-1, 1]
 * ```
 *
 * @throws RangeError for a missing or infinite coefficient ("invalid polynomial coefficient").
 * @category Numerical methods
 */
export function polyroot(z) {
    if (z.some((v) => !Number.isFinite(v)))
        throw new RangeError("invalid polynomial coefficient");
    let a = Array.from(z);
    while (a.length > 0 && a[a.length - 1] === 0)
        a.pop();
    const re = [], im = [];
    // zero constant terms: exact zero roots
    let zeros = 0;
    while (a.length > 1 && a[0] === 0) {
        a = a.slice(1);
        zeros++;
    }
    for (let i = 0; i < zeros; i++) {
        re.push(0);
        im.push(0);
    }
    const n = a.length - 1;
    if (n < 1)
        return { re, im };
    if (n === 1) {
        re.push(-a[0] / a[1]);
        im.push(0);
        return { re, im };
    }
    // the scale sigma = 2^e of the roots: |a0 / an|^(1/n), in exponents (no overflow)
    const e = Math.round((Math.log2(Math.abs(a[0])) - Math.log2(Math.abs(a[n]))) / n);
    // q(w) = p(2^e w) / (an 2^(e n)): monic, coefficients c_i = a_i 2^(e i) / (an 2^(e n))
    const c = a.map((v, i) => scale2(v / a[n], e * (i - n)));
    // the companion matrix of q (rows): ones on the subdiagonal, -c in the last column
    const C = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j === n - 1 ? -c[i] : i === j + 1 ? 1 : 0)));
    const ev = eigen(C, { symmetric: false, onlyValues: true });
    const wr = ev.values, wi = ev.valuesIm ?? new Array(n).fill(0);
    const roots = wr.map((r, k) => polish(c, r, wi[k])).map(([r, i]) => [scale2(r, e), scale2(i, e)]);
    roots.sort((u, v) => Math.hypot(u[0], u[1]) - Math.hypot(v[0], v[1]) || Math.atan2(u[1], u[0]) - Math.atan2(v[1], v[0]));
    for (const [r, i] of roots) {
        re.push(r);
        im.push(i);
    }
    return { re, im };
}
/** v 2^k without overflow in the intermediate power */
function scale2(v, k) {
    let out = v;
    let rest = k;
    while (rest > 1000) {
        out *= 2 ** 1000;
        rest -= 1000;
    }
    while (rest < -1000) {
        out *= 2 ** -1000;
        rest += 1000;
    }
    return out * 2 ** rest;
}
/** Newton steps on the monic polynomial with coefficients c (increasing powers), kept while they reduce |q| */
function polish(c, r0, i0) {
    const n = c.length - 1;
    const evalAt = (r, i) => {
        // Horner for q and q'
        let pr = c[n], pi = 0, dr = 0, di = 0;
        for (let k = n - 1; k >= 0; k--) {
            const ndr = dr * r - di * i + pr, ndi = dr * i + di * r + pi;
            dr = ndr;
            di = ndi;
            const npr = pr * r - pi * i + c[k], npi = pr * i + pi * r;
            pr = npr;
            pi = npi;
        }
        return [pr, pi, dr, di];
    };
    let r = r0, i = i0;
    let [pr, pi, dr, di] = evalAt(r, i);
    for (let step = 0; step < 3; step++) {
        const den = dr * dr + di * di;
        if (!(den > 0))
            break;
        const nr = r - (pr * dr + pi * di) / den, ni = i - (pi * dr - pr * di) / den;
        const q = evalAt(nr, ni);
        if (!(Math.hypot(q[0], q[1]) < Math.hypot(pr, pi)))
            break;
        r = nr;
        i = ni;
        [pr, pi, dr, di] = q;
    }
    return [r, i];
}
