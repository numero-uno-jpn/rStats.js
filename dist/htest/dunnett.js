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
// -expm1(sum log1p(-q_i)), so that small p-values keep their relative accuracy. The inner integral over z uses
// QUADPACK (src/integrate/quadpack.ts) on the whole line; the outer one is over v = log u, where the density of U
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
    return Math.min(1, wholeLine(g, -Infinity, true));
}
