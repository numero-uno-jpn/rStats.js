// Fisher's noncentral hypergeometric distribution of the first cell of a 2x2 table given its margins (the conditional
// likelihood of an odds ratio), and its integral over a normal random effect on the log odds ratio. Written for
// rStats.js (no ported code) from the definition (Fisher 1935; McCullagh and Nelder 1989, section 7.3) and the
// Gauss-Hermite rule. Used by rma.glmm's CM.EL model.
import { pnorm1 } from "../distributions/normal.js";
import { lchoose } from "../special/choose.js";
export function tableMargins(a, b, c, d) {
    const n1 = a + b, n2 = c + d, m1 = a + c;
    const lo = Math.max(0, m1 - n2), hi = Math.min(n1, m1);
    const lc = new Float64Array(hi - lo + 1);
    for (let u = lo; u <= hi; u++)
        lc[u - lo] = lchoose(n1, u) + lchoose(n2, m1 - u);
    return { x: a, n1, n2, m1, lo, hi, lc };
}
/**
 * -1 for a table whose first cell is at the lower end of its range, 1 at the upper end, 0 inside; undefined for a table
 * with one possible value (an empty group, no events or only events), whose likelihood is 1 for every parameter
 */
export const tableEnd = (m) => (m.lo === m.hi ? undefined : m.x === m.lo ? -1 : m.x === m.hi ? 1 : 0);
/**
 * log P(X = x) at the log odds ratio t, with its first two derivatives in t (the mean and the variance of X under t):
 * d/dt = x - E(X), d2/dt2 = -Var(X).
 */
export function logDensity(m, t) {
    const { lo, hi, lc, x, n1, n2, m1 } = m;
    if (hi === lo)
        return { ll: 0, d1: 0, d2: 0 };
    // (beyond, exp(t) or its inverse is not a number of full precision)
    if (!(Math.abs(t) <= 700))
        return logDensityOfAll(m, t);
    // P(u + 1) / P(u) = (n1 - u) (m1 - u) odds / ((u + 1) (rest + u + 1)), which falls as u grows: the mode is the first u
    // where it is at most 1
    const odds = Math.exp(t), rest = n2 - m1;
    let mode = lo;
    for (let end = hi; mode < end;) {
        const mid = Math.floor((mode + end) / 2);
        if ((n1 - mid) * (m1 - mid) * odds > (mid + 1) * (rest + mid + 1))
            mode = mid + 1;
        else
            end = mid;
    }
    // the sums over the other values of w = P(u) / P(mode), and of w times the distance from the mode and its square, until
    // they no longer change. The value next to the mode always counts: where P(mode) is 1 to rounding, the variance is that term
    let others = 0, first = 0, second = 0;
    for (let u = mode, w = 1; u < hi;) {
        w *= ((n1 - u) * (m1 - u) * odds) / ((u + 1) * (rest + u + 1));
        const distance = ++u - mode, term = w * distance;
        others += w;
        first += term;
        second += term * distance;
        if (w < 1e-22 && term * distance <= 1e-20 * second)
            break;
    }
    for (let u = mode, w = 1; u > lo;) {
        w *= (u * (rest + u)) / ((n1 - u + 1) * (m1 - u + 1) * odds);
        const distance = --u - mode, term = w * distance;
        others += w;
        first += term;
        second += term * distance;
        if (w < 1e-22 && term * distance <= 1e-20 * second)
            break;
    }
    const mean = first / (1 + others), variance = Math.max(0, second / (1 + others) - mean * mean);
    return { ll: lc[x - lo] - lc[mode - lo] + (x - mode) * t - Math.log1p(others), d1: x - mode - mean, d2: -variance };
}
/** {@link logDensity} from the logarithms of all the terms, for every t */
function logDensityOfAll({ lo, hi, lc, x }, t) {
    let mx = -Infinity;
    for (let u = lo; u <= hi; u++) {
        const v = lc[u - lo] + u * t;
        if (v > mx)
            mx = v;
    }
    let s = 0, s1 = 0, s2 = 0;
    for (let u = lo; u <= hi; u++) {
        const w = Math.exp(lc[u - lo] + u * t - mx);
        s += w;
        s1 += w * u;
        s2 += w * u * u;
    }
    const mean = s1 / s, varX = Math.max(0, s2 / s - mean * mean);
    return { ll: lc[x - lo] + x * t - mx - Math.log(s), d1: x - mean, d2: -varX };
}
/** Gauss-Hermite nodes and weights for the weight exp(-x^2) (Golub-Welsch by the symmetric tridiagonal QL). */
const GH = new Map();
export function gaussHermite(n) {
    const hit = GH.get(n);
    if (hit)
        return hit;
    // Newton on the Hermite polynomials from the asymptotic starting values (Numerical Recipes' scheme, written anew)
    const x = new Array(n).fill(0), w = new Array(n).fill(0);
    const m = Math.floor((n + 1) / 2);
    let z = 0;
    for (let i = 0; i < m; i++) {
        if (i === 0)
            z = Math.sqrt(2 * n + 1) - 1.85575 * (2 * n + 1) ** -0.16667;
        else if (i === 1)
            z -= (1.14 * n ** 0.426) / z;
        else if (i === 2)
            z = 1.86 * z - 0.86 * x[0];
        else if (i === 3)
            z = 1.91 * z - 0.91 * x[1];
        else
            z = 2 * z - x[i - 2];
        let pp = 0;
        for (let it = 0; it < 100; it++) {
            let p1 = Math.PI ** -0.25, p2 = 0;
            for (let j = 1; j <= n; j++) {
                const p3 = p2;
                p2 = p1;
                p1 = z * Math.sqrt(2 / j) * p2 - Math.sqrt((j - 1) / j) * p3;
            }
            pp = Math.sqrt(2 * n) * p2;
            const z1 = z;
            z = z1 - p1 / pp;
            if (Math.abs(z - z1) <= 1e-15 * Math.max(1, Math.abs(z)))
                break;
        }
        x[i] = z;
        x[n - 1 - i] = -z;
        w[i] = 2 / (pp * pp);
        w[n - 1 - i] = w[i];
    }
    const out = { x: x.reverse(), w: w.reverse() };
    GH.set(n, out);
    return out;
}
/**
 * The mode of g(b) = log P(X = x | eta + b) - b^2 / (2 t2), which is concave, by Newton's steps; where they do not settle
 * (the variance of X falls off away from its middle, so that a full step can overshoot and come back for ever), by
 * Newton's steps kept in a bracket. The score of the density is x - E(X), so the mode lies between t2 (x - hi) and
 * t2 (x - lo).
 */
function modeOfIntegrand(m, eta, t2) {
    const at = (b) => {
        const d = logDensity(m, eta + b), g1 = d.d1 - b / t2;
        return { g1, step: g1 / (d.d2 - 1 / t2) };
    };
    let b = 0, step = Infinity;
    const points = [b], steps = [];
    for (let it = 0; it < 100; it++) {
        ({ step } = at(b));
        b -= step;
        if (Math.abs(step) <= 1e-14 * Math.max(1, Math.abs(b)))
            return b;
        // (a point met before, as at the level of rounding: the steps repeat from there, and the 100th is known)
        const met = points.indexOf(b);
        if (met >= 0) {
            const period = it + 1 - met, end = met + ((100 - met) % period);
            step = end === met ? step : steps[end - 1];
            b = points[end];
            break;
        }
        points.push(b);
        steps.push(step);
    }
    // (steps that go to and fro at the level of rounding have settled too)
    if (Math.abs(step) <= 1e-10 * Math.max(1, Math.abs(b)))
        return b;
    let lo = t2 * (m.x - m.hi), hi = t2 * (m.x - m.lo);
    b = (lo + hi) / 2;
    for (let it = 0; it < 2000; it++) {
        const { g1, step: s } = at(b);
        if (g1 > 0)
            lo = b;
        else if (g1 < 0)
            hi = b;
        else
            return b;
        // a step that leaves the bracket, or does not halve the last one, is replaced by its middle
        let next = b - s;
        if (!(next > lo && next < hi) || Math.abs(s) > 0.5 * Math.abs(step))
            next = lo + (hi - lo) / 2;
        step = next - b;
        b = next;
        // (rounding of E(X) keeps the steps above 1e-14; the rule around the mode does not need more digits of it)
        if (Math.abs(step) <= 1e-9 * Math.max(1, Math.abs(b)))
            break;
    }
    return b;
}
/**
 * log of the integral over b ~ N(0, tau2) of P(X = x | log odds ratio eta + b), by adaptive Gauss-Hermite quadrature
 * centred at the mode of the integrand with its curvature (with 40 nodes to about 1e-13 up to tau = 1, 1e-7 at 2 and
 * only 1e-2 at 16, where the integrand is a normal density cut off on one side: {@link wideIntegral}). At tau = 0
 * it is the density itself.
 */
export function logIntegrated(m, eta, tau, nodes = 40) {
    if (tau === 0)
        return logDensity(m, eta).ll;
    const t2 = tau * tau;
    const b = modeOfIntegrand(m, eta, t2);
    const curv = -(logDensity(m, eta + b).d2 - 1 / t2);
    const s = Math.sqrt(2 / curv);
    const { x, w } = gaussHermite(nodes);
    let mx = -Infinity;
    const vals = x.map((xi) => { const u = b + s * xi; const v = logDensity(m, eta + u).ll - (u * u) / (2 * t2) + xi * xi; if (v > mx)
        mx = v; return v; });
    let sum = 0;
    vals.forEach((v, i) => { sum += w[i] * Math.exp(v - mx); });
    return mx + Math.log(sum) + Math.log(s) - 0.5 * Math.log(2 * Math.PI * t2);
}
/**
 * The same integral as a function of (eta, tau) by the trapezoid rule, exact to rounding for every
 * tau >= 1 (below, {@link logIntegrated} is). The generating
 * polynomial of the hypergeometric distribution has real roots only, so the density is analytic in the log odds ratio up
 * to pi off the real axis, and the error of the rule falls off as exp(-2 pi d / h) for a strip of half-width d. The
 * nodes are the multiples of a step h that does for every such (eta, tau): 0.4, or half a standard deviation of the
 * narrowest integrand where that is less (the first cell is a sum of hi - lo independent indicators, so its variance is
 * at most (hi - lo) / 4). The densities at the nodes, the expensive part, are thus computed once for a table. The terms are
 * added from the mode outwards until they no longer count (the integrand has one mode).
 *
 * A table whose first cell is at an end of its range has a density that tends to 1 on one side, and the terms reach out
 * to 9 tau. For a large tau it is integrated by parts: P(X = lo | t) = P(T > t) for a random variable T with the density
 * f(t) = P(X = lo | t) (E(X | t) - lo), which is as narrow as that of the other tables, and the integral is the
 * integral of f(t) pnorm((t - eta) / tau); the upper end likewise.
 */
export function wideIntegral(m) {
    const { lo, hi, x, lc } = m;
    if (hi === lo)
        return { logLik: () => 0 };
    const h = Math.min(0.4, 0.5 / Math.sqrt((hi - lo) / 4 + 1));
    const end = tableEnd(m);
    /** f(t) at the nodes, on the log scale */
    const logLatent = (t) => {
        let mx = -Infinity;
        for (let u = lo; u <= hi; u++)
            mx = Math.max(mx, lc[u - lo] + u * t);
        let sum = 0, away = 0;
        for (let u = lo; u <= hi; u++) {
            const w = Math.exp(lc[u - lo] + u * t - mx);
            sum += w;
            away += w * Math.abs(u - x);
        }
        return lc[x - lo] + x * t - mx - Math.log(sum) + Math.log(away / sum);
    };
    const atNodes = (f) => {
        const right = [], left = [];
        return (j) => {
            const side = j < 0 ? left : right, i = Math.abs(j);
            return (side[i] ??= f(j * h));
        };
    };
    const density = atNodes((t) => logDensity(m, t).ll), latent = atNodes(logLatent);
    const last = { density: 0, latent: 0 };
    /** The logarithm of the sum over the nodes of exp(g), g with one maximum, sought from the one of the last call */
    const logSum = (g, kind) => {
        let j = last[kind], top = g(j);
        for (let step = 1;;) {
            const ahead = g(j + step);
            if (ahead > top) {
                j += step;
                top = ahead;
                step *= 2;
                continue;
            }
            const behind = g(j - step);
            if (behind > top) {
                j -= step;
                top = behind;
                step *= -2;
                continue;
            }
            if (Math.abs(step) === 1)
                break;
            step /= 2;
        }
        last[kind] = j;
        let sum = 1;
        for (const side of [-1, 1])
            for (let i = 1;; i++) {
                const term = Math.exp(g(j + side * i) - top);
                sum += term;
                if (!(term > 1e-18))
                    break;
            }
        return top + Math.log(sum) + Math.log(h);
    };
    return {
        logLik: (eta, tau) => {
            if (tau < 1)
                return logIntegrated(m, eta, tau);
            if (end !== 0 && tau > 8)
                return logSum((j) => latent(j) + pnorm1((end * (eta - j * h)) / tau, 0, 1, true, true), "latent");
            const t2 = 2 * tau * tau;
            return logSum((j) => density(j) - ((j * h - eta) * (j * h - eta)) / t2, "density") - 0.5 * Math.log(Math.PI * t2);
        },
    };
}
