/**
 * The search of {@link ets} for the models whose one-step means are linear in the initial states: additive or
 * multiplicative errors with the trend N, A or Ad and the season N or A.
 *
 * Given the smoothing parameters the means are mu = a + W x0: with additive errors that is section 3.1 of De Livera,
 * Hyndman and Snyder (Forecasting time series with complex seasonal patterns using exponential smoothing, working paper
 * 15/09, 2010), with multiplicative ones the correction g mu e is g (y - mu), the same recursion. So the states x0 are
 * solved for, by least squares or by Newton's method, and only alpha, beta, gamma and phi are searched: a grid over
 * them, then L-BFGS-B from its best local minima. The gradient over them is that of the criterion at fixed x0 (the
 * envelope theorem), a few runs of the filter. Compared with the earlier search over all of them at once in
 * experiments/ets-profile/log.ja.md.
 */
import { unreported } from "../internal/warnings.js";
import { optim } from "../optim/optim.js";
/** The usual bounds of the smoothing parameters; phi has its own. */
const LO = 1e-4, HI = 0.9999, PHI_LO = 0.8, PHI_HI = 0.98;
/** The grid: alpha; beta and gamma as shares of the range they have at that alpha; phi. */
const ALPHA = [1e-4, 0.003, 0.015, 0.05, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 0.95, 0.9999], SHARE = [0, 0.02, 0.1, 0.35, 0.7, 1], PHI = [0.8, 0.9, 0.98];
/** How many local minima of the grid are refined. */
const KEEP = 12;
/** Around how many of its best points the grid is halved, and how many further local minima found there are refined. */
const HALVED = 8, FURTHER = 3;
/**
 * Whether the discount matrix is stable, the same decision as ets's `admissible`: with
 * Q(z) = (z - 1)(z - phi) + alpha (z - phi) + phi beta z (without a trend z - 1 + alpha) its polynomial is
 * (z^m - 1) Q(z) + gamma (z - 1)(z - phi), divided by z - 1 with a season. `p` and `q`: room for m + 3 values.
 */
export function stable(m, trend, al, be, ga, ph, p, q) {
    const q0 = trend ? ph * (1 - al) : al - 1, q1 = trend ? al - 1 - ph + ph * be : 1, dq = trend ? 2 : 1;
    let d = dq;
    if (m > 1) {
        const N = m + dq;
        p.fill(0, 0, N + 1);
        p[0] -= q0;
        p[1] -= q1;
        if (trend)
            p[2] -= 1;
        p[m] += q0;
        p[m + 1] += q1;
        if (trend)
            p[m + 2] += 1;
        if (trend) {
            p[0] += ga * ph;
            p[1] -= ga * (1 + ph);
            p[2] += ga;
        }
        else {
            p[0] -= ga;
            p[1] += ga;
        }
        let r = p[N];
        for (let k = N - 1; k >= 0; k--) {
            const v = p[k];
            p[k] = r;
            r += v;
        }
        d = N - 1;
    }
    else {
        p[0] = q0;
        p[1] = q1;
        if (trend)
            p[2] = 1;
    }
    let f = 1;
    for (let k = 0; k <= d; k++) {
        p[k] *= f;
        f *= 1 - 1e-10;
    }
    for (; d > 0; d--) {
        const lead = p[d], c0 = p[0];
        if (!(Math.abs(c0) < Math.abs(lead)))
            return false;
        for (let k = 0; k < d; k++)
            q[k] = lead * p[k + 1] - c0 * p[d - k - 1];
        const top = q[d - 1];
        for (let k = 0; k < d; k++)
            p[k] = q[k] / top;
    }
    return true;
}
/** The best fit of the model, or null where no parameters give one (positive means with multiplicative errors). */
export function profileFit(y, model) {
    const { trend, m, fixed } = model, n = y.length, season = m > 1, newton = model.mult && model.criterion === "lik";
    const sorted = y.filter((v) => !Number.isNaN(v)).sort();
    if (sorted.length === 0)
        return null;
    const middle = sorted[sorted.length >> 1], zero = y.map((v) => (Number.isNaN(v) ? NaN : 0));
    // with a value far above the others the criterion has several tops in the states too
    const wide = newton && sorted[sorted.length - 1] > 2 * middle, jump = y.findIndex((v) => v > 2 * middle);
    // errors of rounding only: the criterion is level there, and an exact fit does not go after them
    const floor = n * 1e-31 * sorted.reduce((a, v) => Math.max(a, v * v), 0), least = newton ? n * 1e-31 : floor;
    const js = trend ? 2 : 1, k = js + (season ? m - 1 : 0);
    const a = new Float64Array(n), W = Array.from({ length: k }, () => new Float64Array(n)), buf = new Float64Array(m);
    const mu = new Float64Array(n), x = new Float64Array(k), other = new Float64Array(n);
    let rows = n; // the rows of W that are not negligible: its powers of the discount matrix die out
    /** The one-step means of the filter from the states x0; the last time at which one is above `small`, plus 1 */
    const means = (z, th, x0, out, small) => {
        const al = th[0], be = th[1], ga = th[2], ph = th[3];
        let l = x0[0], b = trend ? x0[1] : 0, head = 0, end = 0;
        if (season) {
            let sum = 0;
            for (let i = 0; i < m - 1; i++) {
                buf[i] = x0[js + i];
                sum += buf[i];
            }
            buf[m - 1] = -sum;
        }
        for (let t = 0; t < n; t++) {
            const T = trend ? l + ph * b : l;
            let old = 0, s = 0;
            if (season) {
                old = head === 0 ? m - 1 : head - 1;
                s = buf[old];
            }
            const mt = T + s, zt = z[t], e = Number.isNaN(zt) ? 0 : zt - mt;
            out[t] = mt;
            if (Math.abs(mt) > small)
                end = t + 1;
            l = T + al * e;
            if (trend)
                b = ph * b + be * e;
            if (season) {
                buf[old] = s + ga * e;
                head = old;
            }
        }
        return end;
    };
    /** The criterion, up to increasing functions of it: n log(sum e^2) + 2 sum(log mu), or n log(sum e^2) */
    const criterion = (mm) => {
        let S = 0, L = 0;
        if (newton)
            for (let t = 0; t < n; t++) {
                const v = mm[t], z = y[t];
                if (!(v > 0))
                    return Infinity;
                L += Math.log(v);
                if (!Number.isNaN(z)) {
                    const r = (z - v) / v;
                    S += r * r;
                }
            }
        else
            for (let t = 0; t < n; t++) {
                const z = y[t];
                if (!Number.isNaN(z)) {
                    const r = z - mm[t];
                    S += r * r;
                }
            }
        return n * Math.log(Math.max(S, least, Number.MIN_VALUE)) + 2 * L;
    };
    const H = new Float64Array(k * k), C = new Float64Array(k * k), g = new Float64Array(k), d = new Float64Array(k), D = new Float64Array(k);
    const w1 = new Float64Array(n), w2 = new Float64Array(n), col = new Float64Array(n);
    /** H d = g by Cholesky, the diagonal scaled to 1 and `ridge` added; false where H is not positive definite */
    const solve = (ridge) => {
        for (let i = 0; i < k; i++) {
            const v = H[i * k + i];
            if (!(v > 0) && ridge === 0)
                return false;
            D[i] = v > 0 ? 1 / Math.sqrt(v) : 1;
        }
        for (let i = 0; i < k; i++)
            for (let j = 0; j <= i; j++) {
                let v = H[i * k + j] * D[i] * D[j] + (i === j ? ridge : 0);
                for (let q = 0; q < j; q++)
                    v -= C[i * k + q] * C[j * k + q];
                if (i !== j)
                    C[i * k + j] = v / C[j * k + j];
                else {
                    if (!(v > 1e-13))
                        return false;
                    C[i * k + i] = Math.sqrt(v);
                }
            }
        for (let i = 0; i < k; i++) {
            let v = g[i] * D[i];
            for (let q = 0; q < i; q++)
                v -= C[i * k + q] * d[q];
            d[i] = v / C[i * k + i];
        }
        for (let i = k - 1; i >= 0; i--) {
            let v = d[i];
            for (let q = i + 1; q < k; q++)
                v -= C[q * k + i] * d[q];
            d[i] = v / C[i * k + i];
        }
        for (let i = 0; i < k; i++)
            d[i] *= D[i];
        return true;
    };
    const solveRidged = () => [0, 1e-10, 1e-6, 1e-2].some(solve);
    /** g = W' w1 and, with `matrix`, H = W' diag(w2) W */
    const normal = (matrix) => {
        for (let i = 0; i < k; i++) {
            const wi = W[i];
            let s = 0;
            for (let t = 0; t < rows; t++)
                s += wi[t] * w1[t];
            g[i] = s;
            if (!matrix)
                continue;
            for (let t = 0; t < rows; t++)
                col[t] = wi[t] * w2[t];
            for (let j = 0; j <= i; j++) {
                const wj = W[j];
                let v = 0;
                for (let t = 0; t < rows; t++)
                    v += col[t] * wj[t];
                H[i * k + j] = v;
                H[j * k + i] = v;
            }
        }
    };
    /** mu = a + W x0 */
    const line = (x0) => {
        mu.set(a);
        for (let j = 0; j < k; j++) {
            const wj = W[j], c = x0[j];
            for (let t = 0; t < rows; t++)
                mu[t] += c * wj[t];
        }
    };
    /** x by least squares with these weights, and one step of refinement */
    const leastSquares = (weight) => {
        x.fill(0);
        for (let r = 0; r < 2; r++) {
            line(x);
            for (let t = 0; t < rows; t++) {
                const z = y[t], q = Number.isNaN(z) ? 0 : weight(t);
                w1[t] = q === 0 ? 0 : q * (z - mu[t]);
                w2[t] = q;
            }
            normal(r === 0);
            if (!solveRidged())
                return false;
            for (let j = 0; j < k; j++)
                x[j] += d[j];
        }
        line(x);
        return true;
    };
    /** Newton's method for multiplicative errors from x, whose means are in mu and criterion is v; x: where it ends */
    const newtonFrom = (v, iterations) => {
        const dS = new Float64Array(n), u = new Float64Array(k), next = new Float64Array(k);
        for (let it = 0; it < iterations; it++) {
            let S = 0;
            for (let t = 0; t < n; t++) {
                const z = y[t];
                if (!Number.isNaN(z)) {
                    const r = (z - mu[t]) / mu[t];
                    S += r * r;
                }
            }
            if (!(S > least))
                break;
            const c = (2 * n) / S;
            for (let t = 0; t < rows; t++) {
                const q = 1 / mu[t], z = y[t], seen = !Number.isNaN(z), r = seen ? z * q - 1 : 0, p = seen ? -z * q * q : 0;
                dS[t] = r * p;
                w1[t] = -(c * r * p + 2 * q);
                w2[t] = (seen ? c * (p * p + 2 * r * z * q * q * q) : 0) - 2 * q * q;
            }
            normal(true);
            for (let j = 0; j < k; j++) {
                const wj = W[j];
                let s = 0;
                for (let t = 0; t < rows; t++)
                    s += wj[t] * dS[t];
                u[j] = s;
            }
            const rank1 = (4 * n) / (S * S);
            for (let i = 0; i < k; i++)
                for (let j = 0; j < k; j++)
                    H[i * k + j] -= rank1 * u[i] * u[j];
            if (!solve(0)) { // not convex here: the expected information
                for (let t = 0; t < rows; t++) {
                    const q = 1 / mu[t];
                    w2[t] = (Number.isNaN(y[t]) ? 0 : c) * q * q + 2 * q * q;
                }
                normal(true);
                if (!solveRidged())
                    break;
            }
            let slope = 0;
            for (let j = 0; j < k; j++)
                slope -= g[j] * d[j];
            if (!(slope < 0))
                break;
            let gained = false;
            for (let step = 1, h = 0; h < 30; h++, step /= 2) {
                for (let j = 0; j < k; j++)
                    next[j] = x[j] + step * d[j];
                line(next);
                const f = criterion(mu);
                if (f < v + 1e-4 * step * slope) {
                    gained = v - f > 1e-11 * Math.max(1, Math.abs(v));
                    v = f;
                    x.set(next);
                    break;
                }
            }
            line(x);
            if (!gained)
                break;
        }
        return v;
    };
    /** x: the best states at the smoothing parameters th, from `warm` and, with `several`, from other starts; the criterion */
    const states = (th, warm, iterations, several = false) => {
        const e0 = new Float64Array(k);
        means(y, th, e0, a, 0);
        rows = 0;
        for (let j = 0; j < k; j++) {
            e0.fill(0);
            e0[j] = 1;
            rows = Math.max(rows, means(zero, th, e0, W[j], 1e-19));
        }
        if (!newton)
            return leastSquares(() => 1) ? criterion(mu) : Infinity;
        const starts = [];
        const consider = (z) => { line(z); const v = criterion(mu); if (v < Infinity)
            starts.push({ z: z.slice(), v }); };
        const relative = (t) => 1 / Math.max(1e-6 * middle * middle, y[t] * y[t]);
        for (const z of warm)
            consider(z);
        if (several || starts.length === 0) {
            if (leastSquares(() => 1))
                consider(x);
            if (leastSquares(relative))
                consider(x);
            // the states that fit the values before the outlier, and up to it
            if (wide && jump > 0)
                for (const end of [jump, jump + 1])
                    if (leastSquares((t) => (t < end ? 1 : 1e-8) * relative(t)))
                        consider(x);
            if (several || starts.length === 0)
                for (const level of wide ? [y.find((v) => !Number.isNaN(v)), middle, 3 * middle, 0.05 * middle, 0.002 * middle] : [middle, 3 * middle]) {
                    const z = new Float64Array(k);
                    z[0] = level;
                    consider(z);
                }
        }
        // several: a few steps from each start, then on from the best three (from all where there are one or two states)
        if (several)
            for (const e of starts) {
                x.set(e.z);
                line(x);
                e.v = newtonFrom(e.v, 3);
                e.z.set(x);
            }
        starts.sort((p, q) => p.v - q.v);
        starts.length = Math.min(starts.length, !several ? 1 : k <= 2 ? starts.length : 3);
        let top = Infinity;
        const best = new Float64Array(k);
        for (const e of starts) {
            x.set(e.z);
            line(x);
            const v = newtonFrom(e.v, iterations);
            if (v < top) {
                top = v;
                best.set(x);
            }
        }
        x.set(best);
        line(x);
        return top;
    };
    // the search variables: alpha, gamma = LO + v (1 - alpha - LO), phi, and beta = LO + u (its largest value - LO), that
    // value the smaller of alpha and the limit of the admissible region: a box without walls inside
    const names = ["alpha", "beta", "gamma", "phi"].filter((v) => fixed[v] === undefined && (v === "alpha" || (v === "beta" && trend) || (v === "gamma" && season) || (v === "phi" && model.damped)));
    const at = (v) => names.indexOf(v), ia = at("alpha"), ib = at("beta"), ig = at("gamma"), ip = at("phi");
    const alphaLo = Math.max(LO, trend ? fixed.beta ?? 0 : 0), alphaHi = Math.min(HI, season ? 1 - (fixed.gamma ?? 0) : 1);
    const p1 = new Float64Array(m + 3), p2 = new Float64Array(m + 3);
    let halvings = 10;
    const inside = (al, be, ga, ph) => stable(m, trend, al, be, ga, ph, p1, p2);
    const largestBeta = (al, ga, ph) => {
        if (inside(al, al, ga, ph))
            return al;
        let lo = LO, hi = al;
        if (!inside(al, lo, ga, ph))
            return lo;
        for (let i = halvings; i > 0; i--) {
            const c = (lo + hi) / 2;
            if (inside(al, c, ga, ph))
                lo = c;
            else
                hi = c;
        }
        return Math.max(LO, lo * (1 - 1e-9)); // at the limit itself rounding decides
    };
    const theta = (u) => {
        const al = ia < 0 ? fixed.alpha : u[ia], ph = !model.damped ? 1 : ip < 0 ? fixed.phi : u[ip];
        const ga = !season ? 0 : ig < 0 ? fixed.gamma : LO + u[ig] * Math.max(0, 1 - al - LO);
        return [al, !trend ? 0 : ib < 0 ? fixed.beta : LO + u[ib] * Math.max(0, largestBeta(al, ga, ph) - LO), ga, ph];
    };
    const allowed = (th) => {
        const [al, be, ga, ph] = th;
        return (!trend || be <= al) && (!season || ga <= 1 - al + 1e-12) && inside(al, be, ga, ph);
    };
    const lower = names.map((v) => (v === "alpha" ? alphaLo : v === "phi" ? PHI_LO : 0)), upper = names.map((v) => (v === "alpha" ? alphaHi : v === "phi" ? PHI_HI : 1));
    const levels = names.map((v) => (v === "phi" ? PHI : v !== "alpha" ? SHARE : ALPHA.map((q) => alphaLo + ((alphaHi - alphaLo) * (q - LO)) / (HI - LO))));
    // the grid
    const size = levels.map((l) => l.length), total = size.reduce((p, q) => p * q, 1);
    const indices = (i) => size.map((s) => { const r = i % s; i = Math.floor(i / s); return r; });
    const value = new Float64Array(total).fill(Infinity), found = new Array(total).fill(null);
    // with an outlier every point from several starts where there are one or two states; with a season the points of even
    // index first, from several starts, and the others from the states of those beside them
    const split = wide && k > 2, even = (i) => indices(i).every((q, j) => names[j] === "phi" || q % 2 === 0);
    for (const first of split ? [true, false] : [wide]) {
        let last = null;
        for (let i = 0; i < total; i++) {
            if (split && even(i) !== first)
                continue;
            const c = indices(i), th = theta(c.map((q, j) => levels[j][q]));
            if (!allowed(th))
                continue;
            const warm = last ? [last] : [];
            if (split && !first)
                for (const up of [-1, 1]) {
                    let stride = 1, o = 0;
                    c.forEach((q, j) => { o += (names[j] === "phi" || q % 2 === 0 ? q : Math.min(size[j] - 1, q + up)) * stride; stride *= size[j]; });
                    if (found[o])
                        warm.push(found[o]);
                }
            const v = states(th, warm, !wide ? 3 : k <= 2 ? 25 : 5, first);
            if (!(v < Infinity))
                continue;
            value[i] = v;
            found[i] = x.slice();
            if (newton)
                last = found[i];
        }
    }
    const lowest = (i) => {
        let stride = 1;
        return indices(i).every((q, j) => {
            const ok = !(q > 0 && value[i - stride] < value[i]) && !(q < size[j] - 1 && value[i + stride] < value[i]);
            stride *= size[j];
            return ok;
        });
    };
    const order = [...value.keys()].filter((i) => value[i] < Infinity).sort((p, q) => value[p] - value[q]);
    // The first points of a list, up to `count` different ones. Where a range is a single value (beta at the least alpha)
    // points of the grid are one and the same, and took all the places. Of another value they are other tops in the states
    const same = (u, v) => [...theta(u), v.toPrecision(9)].join();
    const first = (list, count, twins) => {
        const seen = new Set(), out = [];
        for (const i of list) {
            const key = same(indices(i).map((q, j) => levels[j][q]), value[i]);
            if (!seen.has(key)) {
                if (seen.size === count)
                    break;
                seen.add(key);
            }
            else if (!twins)
                continue;
            out.push(i);
        }
        return out;
    };
    const kept = first(order.filter(lowest), KEEP, false);
    const starts = kept.map((i) => {
        const c = indices(i);
        return { u: c.map((q, j) => levels[j][q]), x: found[i], lo: c.map((q, j) => levels[j][Math.max(0, q - 1)]), hi: c.map((q, j) => levels[j][Math.min(size[j] - 1, q + 1)]) };
    });
    // the grid of half the width around its best points: a top narrower than the grid shows there. A point
    // is c, in half steps; it is a start when no point beside it, diagonals too, is better. So is a point of the grid
    // itself that was no start for a better one beside it, where the points between them show a valley
    const level = (j, q) => (levels[j][q >> 1] + levels[j][(q + 1) >> 1]) / 2;
    const half = new Map();
    for (const i of order)
        half.set(indices(i).map((q) => 2 * q).join(), { c: indices(i).map((q) => 2 * q), v: value[i], x: found[i] });
    const beside = (c) => c.reduce((all, q, j) => all.flatMap((e) => [q - 1, q, q + 1].filter((p) => p >= 0 && p <= 2 * (size[j] - 1)).map((p) => [...e, p])), [[]]);
    const added = [];
    const halved = names.length > 0 ? first(order, HALVED, true) : [];
    for (const i of halved)
        for (const c of beside(indices(i).map((q) => 2 * q))) {
            if (half.has(c.join()))
                continue;
            const th = theta(c.map((q, j) => level(j, q))), v = allowed(th) ? states(th, [found[i]], !wide ? 3 : k <= 2 ? 25 : 5, wide && k <= 2) : Infinity;
            const e = { c, v, x: x.slice() };
            half.set(c.join(), e);
            if (v < Infinity)
                added.push(e);
        }
    const again = halved.filter((i) => !kept.includes(i)).map((i) => half.get(indices(i).map((q) => 2 * q).join()));
    const tops = [...added, ...again].filter((e) => beside(e.c).every((c) => !(half.get(c.join()) && half.get(c.join()).v < e.v))).sort((p, q) => p.v - q.v);
    // the best ones, and as many different ones: at the least alpha points of any beta are one and the same, and took all
    // the places here too (they differ in the box searched first, so that they stay)
    const taken = new Set(kept.map((i) => same(indices(i).map((q, j) => levels[j][q]), value[i])));
    const others = tops.filter((e) => { const key = same(e.c.map((q, j) => level(j, q)), e.v), other = !taken.has(key); taken.add(key); return other; }).slice(0, FURTHER);
    const further = [...new Set([...tops.filter((e) => added.includes(e)).slice(0, FURTHER), ...others])];
    for (const { c, x: from } of further)
        starts.push({ u: c.map((q, j) => level(j, q)), x: from, lo: c.map((q, j) => level(j, Math.max(0, q - 1))), hi: c.map((q, j) => level(j, Math.min(2 * (size[j] - 1), q + 1))) });
    // from the best local minima of the grid
    halvings = 45;
    let best = null;
    for (const start of starts) {
        let warm = start.x;
        const end = { u: start.u, x: warm, v: Infinity };
        const f = (u) => {
            const th = theta(u);
            if (!allowed(th))
                return 1e10;
            const v = states(th, [warm], 30);
            if (v < end.v) {
                end.v = v;
                end.u = u.slice();
                end.x = x.slice();
            }
            return v < Infinity ? v : 1e10;
        };
        f(end.u);
        if (names.length > 0) {
            const gr = (u) => {
                states(theta(u), [warm], 30);
                const x0 = x.slice();
                warm = x0;
                return u.map((c, j) => {
                    const h = 1e-6, side = (v) => { const w = u.slice(); w[j] = v; means(y, theta(w), x0, other, 0); return criterion(other); };
                    const slope = (side(c + h) - side(c - h)) / (2 * h);
                    return Number.isFinite(slope) ? slope : 0;
                });
            };
            const bfgs = (lo = lower, hi = upper) => { try {
                unreported(() => optim(end.u, f, { method: "L-BFGS-B", gr, lower: lo, upper: hi, control: { factr: 10 } }));
            }
            catch { /* the best so far stays */ } warm = end.x; };
            bfgs(start.lo, start.hi); // first between its neighbours: a first step over the whole range can leave a good top for a lower one
            for (let round = 0; round < 3; round++) {
                const before = end.v;
                bfgs();
                if (!(before - end.v > 1e-9))
                    break;
            }
            // where this may be the best, Nelder-Mead: L-BFGS-B stops at the edge where the limit of beta changes
            if (!best || end.v < best.v + 1)
                for (let round = 0; round < 6; round++) {
                    const before = end.v;
                    try {
                        unreported(() => optim(end.u, (u) => (u.every((c, j) => c >= lower[j] && c <= upper[j]) ? f(u) : 1e10), { method: "Nelder-Mead", control: { maxit: 60 * names.length, reltol: 1e-10 } }));
                    }
                    catch { /* the best so far stays */ }
                    warm = end.x;
                    if (!(before - end.v > 1e-7))
                        break;
                    bfgs();
                }
        }
        if (end.v < Infinity && (!best || end.v < best.v))
            best = end;
    }
    if (!best)
        return null;
    const [alpha, beta, gamma, phi] = theta(best.u);
    return { alpha, beta, gamma, phi, l: best.x[0], b: trend ? best.x[1] : 0, s: [...best.x.slice(js)] };
}
