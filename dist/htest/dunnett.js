// Probabilities of Dunnett's many-to-one statistics, computed exactly (to double precision) instead of by randomised
// multivariate integration.
//
// Written for rStats.js from the distribution's definition (no ported code). The statistics comparing groups
// i = 1..m with a control have, with lambda_i = n_i / (n_i + n_0), the representation
//   T_i = (sqrt(lambda_i) Z_0 + sqrt(1 - lambda_i) Z_i) / U
// with independent standard normals Z_0, Z_i and U = sqrt(chi^2_df / df) independent of them (U = 1 for df = Inf).
// Conditionally on Z_0 = z and U = u the T_i are independent, so
//   P(max T_i < c)   = E Prod_i Phi((sqrt(lambda_i) z + c u) / sqrt(1 - lambda_i))
//   P(max |T_i| < c) = E Prod_i [Phi((sqrt(lambda_i) z + c u) / sqrt(1 - lambda_i)) - Phi((sqrt(lambda_i) z - c u) / sqrt(1 - lambda_i))]
// The upper probabilities are integrated directly, as E [1 - Prod_i (1 - q_i)] with 1 - Prod computed as
// -expm1(sum log1p(-q_i)), so that small p-values keep their relative accuracy. Both integrals use the
// trapezoidal rule (1.52.0; QUADPACK, src/integrate/quadpack.ts, where it does not settle); the outer one is over v = log u, where the density of U
// times du is, with a = df / 2 and Stirling's error term stirlerr (Loader 2000),
//   2 sqrt(a / (2 pi)) exp(-stirlerr(a) - a (expm1(2 v) - 2 v)) dv,
// which keeps its relative accuracy for large df.
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.
import { dqagie } from "../integrate/quadpack.js";
import { pnorm1 } from "../distributions/normal.js";
import { stirlerr } from "../special/loader.js";
const LOG_2PI = Math.log(2 * Math.PI);
const REL_TOL = 2e-14;
const LIMIT = 500;
function phi(z) {
    return Math.exp(-0.5 * z * z - 0.5 * LOG_2PI);
}
// (the scalar pnorm1, the same function as pnorm of a number without its options' check and object: those were a
// third of the time of a two-sided p-value; 1.35.1 P3q)
/** log(Phi(x)) */
function logPhi(x) {
    return pnorm1(x, 0, 1, true, true);
}
/**
 * Integral over the whole line with QUADPACK's dqagi at full precision. With `checked` (the outer integral, the
 * p-value itself), NaN when QUADPACK reports no convergence (ier 1: subdivisions used up, 3: bad integrand, 5:
 * divergence) and its error estimate exceeds 1e-6 of it: no p-value rather than a wrong one. ier 2 and 4 (roundoff
 * detected at this tight tolerance) leave the result usable. The inner integrals are not checked: conditional
 * probabilities far below the p-value may carry a large relative error that does not reach it
 */
function wholeLine(f, lower = -Infinity, checked = false) {
    const r = lower === -Infinity ? dqagie(f, 0, 2, 0, REL_TOL, LIMIT) : dqagie(f, lower, 1, 0, REL_TOL, LIMIT);
    const failed = r.ier === 1 || r.ier === 3 || r.ier === 5;
    return checked && failed && !(r.abserr <= 1e-6 * Math.abs(r.result)) ? NaN : r.result;
}
/** The most nodes of {@link trapezoid}, and the most at its first step: with more QUADPACK is faster */
const MOST_NODES = 4000, MOST_FIRST = 1000;
/**
 * The integral over [from, to] of a smooth function that is negligible beyond (at `from` too, or even about it: `half`),
 * by the trapezoidal rule. For a function analytic in a strip about the real line its error falls as exp(-c / h) with the
 * step h (Trefethen and Weideman 2014, SIAM Review 56, 385-458, Theorem 5.1), so that halving the step squares it: where two
 * steps agree to 1e-8 the finer one is exact to rounding. undefined where they do not within the nodes allowed.
 */
function trapezoid(f, from, to, step, half) {
    let n = Math.max(8, Math.ceil((to - from) / step)), h = (to - from) / n;
    if (n > MOST_FIRST)
        return undefined;
    let sum = (half ? 0.5 : 1) * f(from) + f(to);
    for (let i = 1; i < n; i++)
        sum += f(from + i * h);
    while (2 * n <= MOST_NODES) {
        const before = sum * h;
        for (let i = 0; i < n; i++)
            sum += f(from + (i + 0.5) * h);
        n *= 2;
        h /= 2;
        const now = sum * h;
        if (Math.abs(now - before) <= 1e-8 * Math.abs(now))
            return now;
    }
    return undefined;
}
/**
 * Inner probability given w = c u: P(max T_i >= c | U = u) (twoSided false) or P(max |T_i| >= c | U = u) (twoSided
 * true, w >= 0), integrated over Z_0.
 */
function conditionalUpper(w, lambda, twoSided) {
    // (comparisons with the same lambda, groups of one size, have the same factor: it is found once and counted)
    const factors = [...new Set(lambda)].map((l) => ({ sl: Math.sqrt(l), s: Math.sqrt(1 - l), count: lambda.filter((v) => v === l).length }));
    const f = (z) => {
        const density = phi(z);
        if (density === 0)
            return 0;
        // log of the conditional probability that no statistic exceeds c
        let logIn = 0;
        for (const { sl, s, count } of factors) {
            const a = (sl * z + w) / s;
            if (!twoSided) {
                logIn += count * logPhi(a);
                continue;
            }
            const b = (sl * z - w) / s;
            // probability outside (b, a): Phi(b) + (1 - Phi(a))
            const q = pnorm1(b, 0, 1, true, false) + pnorm1(a, 0, 1, false, false);
            if (q < 0.5)
                logIn += count * Math.log1p(-q);
            // (b, a) is narrower than the rounding of the tail probabilities when w is tiny: their difference may come out
            // below 0 (it gave NaN, and a NaN p-value: glhtDunnett two-sided at t = 1.55); it is at least 0
            else
                logIn += count * Math.log(Math.max(0, a + b < 0 ? pnorm1(a, 0, 1, true, false) - pnorm1(b, 0, 1, true, false) : pnorm1(b, 0, 1, false, false) - pnorm1(a, 0, 1, false, false)));
        }
        return density * -Math.expm1(logIn);
    };
    // The integrand is phi(z) times a probability. For w > 0 each statistic adds a peak at |z| = sqrt(lambda) w of width below 1
    // (on the side of the negative z, one-sided), and for w <= 0 the whole is phi(z) times at least 1/2: 9 beyond is enough
    const roots = factors.map(({ sl }) => sl * Math.max(0, w)), far = Math.min(39, 9 + Math.max(...roots)), near = Math.min(...roots) - 9;
    const width = Math.min(0.7, ...factors.map(({ sl, s }) => s / sl));
    const r = twoSided ? trapezoid(f, Math.max(0, near), far, width, near <= 0) : trapezoid(f, -far, -near, width, false);
    if (r !== undefined)
        return twoSided ? 2 * r : r;
    // (two-sided, f(-z) = f(z): dqagi on the whole line adds the two at the nodes of the half line, so that twice the
    // integral over the half line has the same nodes at half the evaluations; 1.49.3)
    return twoSided ? 2 * wholeLine(f, 0) : wholeLine(f);
}
/**
 * Upper probability of Dunnett's statistics: P(max T_i >= c) (`twoSided` false) or P(max |T_i| >= c) (`twoSided`
 * true; c is then taken as |c|), with lambda_i = n_i / (n_i + n_0) and df degrees of freedom (Infinity: normal).
 */
export function pDunnettUpper(c, lambda, df, twoSided) {
    if (Number.isNaN(c) || Number.isNaN(df))
        return NaN;
    if (twoSided)
        c = Math.abs(c);
    if (c === Infinity)
        return 0;
    if (c === -Infinity)
        return 1;
    if (twoSided && c === 0)
        return 1;
    if (df === Infinity)
        return Math.min(1, conditionalUpper(c, lambda, twoSided));
    const a = df / 2;
    const logConst = Math.log(2) + 0.5 * Math.log(a) - 0.5 * LOG_2PI - stirlerr(a);
    const g = (v) => {
        const ld = logConst - a * (Math.expm1(2 * v) - 2 * v);
        if (ld < -745)
            return 0;
        return Math.exp(ld) * conditionalUpper(c * Math.exp(v), lambda, twoSided);
    };
    // The density of v is exp(-a (exp(y) - 1 - y)) with y = 2 v, and the integrand of a small probability has the same form about
    // -log(1 + c^2 / df) / 2. With t = 42 / a the exponent is beyond 42 (6e-19) for y below -(t / 3 + sqrt(t^2 / 9 + 2 t))
    // (exp(-y) - 1 + y >= y^2 / (2 + 2 y / 3)) and above log(1 + t + sqrt(2 t))
    const t = 42 / a, from = -0.5 * (Math.log1p((c * c) / df) + t / 3 + Math.sqrt((t * t) / 9 + 2 * t)), to = 0.5 * Math.log1p(t + Math.sqrt(2 * t));
    const r = trapezoid(g, from, to, Math.min(0.25, 1 / Math.sqrt(2 * df)), false);
    return Math.min(1, r ?? wholeLine(g, -Infinity, true));
}
