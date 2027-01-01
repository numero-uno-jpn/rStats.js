// Whether a multinomial logit likelihood has a maximum at finite coefficients, decided from the data. Written for
// rStats.js (no ported code).
//
// The likelihood never falls along a direction d of the coefficients if every observation i of category j has
// x_i'(d_j - d_k) >= 0 for each other category k. There is no maximum exactly where such a d is strict for one of them
// (Albert and Anderson 1984). With the vectors a of these inequalities, there is none exactly where positive weights give
// sum w a = 0 (Stiemke's lemma), and the weights may be taken as 1 + v with v >= 0: a nonnegative least-squares problem. A
// residual r other than 0 is itself a direction with a'r >= 0 for all a.
import { designBasis } from "../models/designBasis.js";
/** Rounding of the vectors, of length 1 */
const NOTHING = 1e-9;
/**
 * Whether the vectors, of length 1, have weights of at least 1 with which they sum to 0. By the active set method of Lawson
 * and Hanson (1974, chapter 23) for min |c + sum v a|, c the sum of the vectors
 */
function overlap(a) {
    const m = a[0].length, inner = (u, v) => { let s = 0; for (let j = 0; j < m; j++)
        s += u[j] * v[j]; return s; };
    const c = new Float64Array(m);
    for (const row of a)
        for (let j = 0; j < m; j++)
            c[j] += row[j];
    const v = new Map();
    let r = Float64Array.from(c);
    for (let round = 0; round < 50 * m + 100; round++) {
        let weight = a.length;
        for (const value of v.values())
            weight += value;
        const size = Math.sqrt(inner(r, r));
        if (size <= 1e-13 * weight)
            return true;
        let enter = -1, least = -NOTHING * size;
        a.forEach((row, i) => { if (v.has(i))
            return; const s = inner(row, r); if (s < least) {
            least = s;
            enter = i;
        } });
        if (enter < 0)
            return false;
        v.set(enter, 0);
        // least squares over the vectors with v > 0, back to the first that would fall below 0
        for (;;) {
            const set = [...v.keys()], basis = designBasis(Array.from({ length: m }, (_, j) => set.map((i) => a[i][j])));
            const gamma = set.map((_, k) => -basis.q.reduce((s, row, j) => s + row[k] * c[j], 0) / m), best = gamma.slice();
            for (let k = set.length - 1; k >= 0; k--) {
                for (let l = k + 1; l < set.length; l++)
                    best[k] -= basis.r[k][l] * best[l];
                best[k] /= basis.r[k][k];
            }
            let t = 1;
            set.forEach((i, k) => { if (best[k] <= 0)
                t = Math.min(t, v.get(i) / (v.get(i) - best[k] || 1)); });
            set.forEach((i, k) => {
                const value = v.get(i) + t * (best[k] - v.get(i));
                if (best[k] <= 0 && value <= 1e-12 * v.get(i))
                    v.delete(i);
                else
                    v.set(i, value);
            });
            if (t === 1 || v.size === 0)
                break;
        }
        r = Float64Array.from(c);
        for (const [i, value] of v)
            for (let j = 0; j < m; j++)
                r[j] += value * a[i][j];
        if (!v.has(enter))
            return Math.sqrt(inner(r, r)) <= NOTHING * a.length;
    }
    return Math.sqrt(inner(r, r)) <= NOTHING * a.length;
}
/**
 * Whether the likelihood of a multinomial logit model has no maximum (separated data). `x` of full column rank, `y` the
 * categories from 0 to K - 1 (0 the reference), the rows of weight 0 left out; `prob` the fitted probabilities
 */
export function separated(x, y, weights, K, prob) {
    const rows = x.map((_, i) => i).filter((i) => weights[i] > 0), { q } = designBasis(rows.map((i) => x[i])), p = q[0].length, m = (K - 1) * p;
    const vector = (at, k) => {
        const out = new Float64Array(m), j = y[rows[at]];
        q[at].forEach((v, l) => { if (j > 0)
            out[(j - 1) * p + l] = v; if (k > 0)
            out[(k - 1) * p + l] = -v; });
        return out;
    };
    // At a maximum the weights are at hand: the score is the sum of the vectors times the probabilities of the categories not
    // observed. Along a unit direction d with a'd >= 0 it would be at least the smallest of them times the largest a'd,
    // which is no less than 1 / sqrt(K (K - 1)): (the columns of q have mean square 1)
    const score = new Float64Array(m);
    let smallest = Infinity;
    rows.forEach((i, at) => {
        for (let k = 0; k < K; k++) {
            if (k === y[i])
                continue;
            const w = weights[i] * prob[i][k];
            smallest = Math.min(smallest, w);
            vector(at, k).forEach((v, l) => { score[l] += w * v; });
        }
    });
    if (Math.hypot(...score) * Math.sqrt(K * (K - 1)) * 10 < smallest)
        return false;
    const seen = new Map();
    rows.forEach((i, at) => {
        for (let k = 0; k < K; k++) {
            if (k === y[i])
                continue;
            const a = vector(at, k), length = Math.hypot(...a);
            if (length > 0)
                seen.set(`${x[i].join()}|${y[i]}|${k}`, a.map((v) => v / length));
        }
    });
    return !overlap([...seen.values()]);
}
/**
 * Whether the likelihood of a cumulative-link (ordinal) model has no maximum (separated data), with any link whose
 * distribution function rises everywhere. `x` holds the covariates, in columns independent of each other and of the
 * constant, `y` the categories from 0 to K - 1. The probability of row i rises along a direction (b, d_1, ..., d_{K-1}) of
 * the slopes and cut-points with d_{y+1} - x'b >= 0 and x'b - d_y >= 0 (the cut-points above and below its category), which
 * are the inequalities of the lemma above
 */
export function ordinalSeparated(x, y, weights, K) {
    const rows = x.map((_, i) => i).filter((i) => weights[i] > 0), { q } = designBasis(rows.map((i) => [1, ...x[i]])), p = q[0].length;
    const seen = new Map();
    rows.forEach((i, at) => {
        for (const [cut, sign] of [[y[i], 1], [y[i] - 1, -1]]) {
            if (cut < 0 || cut > K - 2)
                continue;
            const a = new Float64Array(p - 1 + K - 1);
            for (let l = 1; l < p; l++)
                a[l - 1] = -sign * q[at][l];
            a[p - 1 + cut] = sign;
            const length = Math.hypot(...a);
            seen.set(`${x[i].join()}|${cut}|${sign}`, a.map((v) => v / length));
        }
    });
    return !overlap([...seen.values()]);
}
