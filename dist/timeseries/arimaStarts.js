/**
 * Starting points for the exact likelihood of an ARMA(p, q) model by a search over the MA part alone. That likelihood
 * often has several maxima, and a search from the conditional sum of squares ends at a lower one in about one of five
 * short series (Wheeler and Ionides, arXiv 2310.01198; experiments/arima-starts/log.ja.md).
 *
 * Given the MA coefficients the innovations after the first p values are linear in the AR coefficients, the constant and
 * the q innovations before them. Those have the variance of the innovations, a row of 1 for each, so that a regression
 * gives the likelihood given the first p values: from the sum of squares and log det(I + Z'Z), Z the columns of the
 * innovations before.
 *
 * A seasonal part with P and Q at most 1 adds Theta, whose MA terms at the lags s to s + q have s q more innovations before,
 * and Phi, through whose polynomial the series goes first: the grid has these too. A model with differencing is searched on
 * its differences.
 */
/** The coefficients a of 1 - a1 B - a2 B^2 - ... with these partial autocorrelations (Levinson and Durbin) */
function fromPartial(r) {
    let a = [];
    r.forEach((v, k) => { a = [...a.map((w, i) => w - v * a[k - 1 - i]), v]; });
    return a;
}
const maOf = (r) => fromPartial(r).map((v) => -v);
/** The likelihood given the first p values as a function of the MA coefficients (q of them; those of 0 are left out) */
function profileOf(y, p, q, withMean) {
    const n = y.length - p, c = q + p + (withMean ? 1 : 0), w = c + 1, u = new Float64Array(n * w), A = new Float64Array(w * w);
    return (ma) => {
        const lags = ma.flatMap((v, i) => (v !== 0 ? [i + 1] : []));
        // the columns (the q innovations before, the values at lags 1 to p, 1, the series), each through 1 / theta(B)
        for (let t = 0; t < n; t++) {
            const o = t * w;
            for (let j = 0; j < q; j++) {
                let s = 0;
                for (const k of lags)
                    s -= ma[k - 1] * (t >= k ? u[o - k * w + j] : t - k === -1 - j ? 1 : 0);
                u[o + j] = s;
            }
            for (let j = q; j < w; j++) {
                let s = j === c ? y[p + t] : j < q + p ? y[p + t - (j - q) - 1] : 1;
                for (const k of lags)
                    if (k <= t)
                        s -= ma[k - 1] * u[o - k * w + j];
                u[o + j] = s;
            }
        }
        A.fill(0);
        for (let j = 0; j < q; j++)
            A[j * w + j] = 1;
        for (let o = 0; o < n * w; o += w)
            for (let i = 0; i < w; i++) {
                const v = u[o + i];
                for (let j = 0; j <= i; j++)
                    A[i * w + j] += v * u[o + j];
            }
        // the Cholesky factor with the series last: its pivot is the sum of squares, the first q ones the determinant
        let logDet = 0;
        for (let i = 0; i < w; i++)
            for (let j = 0; j <= i; j++) {
                const own = A[i * w + j];
                let s = own;
                for (let k = 0; k < j; k++)
                    s -= A[i * w + k] * A[j * w + k];
                if (i !== j) {
                    A[i * w + j] = s / A[j * w + j];
                    continue;
                }
                if (!(s > 1e-13 * own))
                    return { f: Infinity, ar: [], mean: 0 };
                A[i * w + i] = Math.sqrt(s);
                if (i < q)
                    logDet += Math.log(s);
            }
        const b = new Array(c);
        for (let i = c - 1; i >= 0; i--) {
            let s = A[c * w + i];
            for (let k = i + 1; k < c; k++)
                s -= A[k * w + i] * b[k];
            b[i] = s / A[i * w + i];
        }
        const ar = b.slice(q, q + p), one = 1 - ar.reduce((s, v) => s + v, 0);
        return { f: n * Math.log(A[c * w + c] ** 2 / n) + logDet, ar, mean: !withMean ? 0 : Math.abs(one) > 1e-3 ? b[c - 1] / one : NaN };
    };
}
/**
 * The grid of the partial autocorrelations of the MA part. With 1 itself: the likelihood often has a maximum on the unit
 * circle, with a dip between it and 0.99
 */
const POINTS = [-1, -0.97, -0.8, -0.5, -0.2, 0.2, 0.5, 0.8, 0.97, 1];
/** The same for q above 3, where the finer grid has too many points */
const FEW_POINTS = [-1, -0.8, -0.3, 0.3, 0.8, 1], MOST_FINE = 3, MOST_Q = 5;
/** The grids of Theta and Phi */
const SEASONAL_MA = [-1, -0.8, -0.4, 0, 0.4, 0.8, 1], SEASONAL_AR = [-0.95, -0.7, -0.3, 0, 0.3, 0.7, 0.95];
/** The most tops of the grid whose exact likelihood is asked */
const MOST_TOPS = 24;
let searching = true;
/** Whether `arima` looks for higher maxima than the one beside its start */
export const isSearching = () => searching;
/**
 * `f` with the fits of `arima` at the maximum beside their start: autoArima's candidates. It rejects a model with a root
 * near the unit circle, where a higher maximum often is, and would lose the model whose usable maximum is inside
 */
export function besideStart(f) {
    const before = searching;
    searching = false;
    try {
        return f();
    }
    finally {
        searching = before;
    }
}
const gridsOf = ({ q, P, Q }) => [...Array.from({ length: q }, () => (q > MOST_FINE ? FEW_POINTS : POINTS)), ...(Q ? [SEASONAL_MA] : []), ...(P ? [SEASONAL_AR] : [])];
const sizeOf = (grids) => grids.reduce((a, g) => a * g.length, 1);
/** The most operations of a grid (about half a second), and of that of 4 or 5 MA terms, whose many tops take as long again */
const MOST_WORK = 4e8, MOST_WORK_OF_MANY = 1e8;
/** The longest period with Phi searched: a fit of period 52 with one takes most of a minute, and each start as long again */
const MOST_PERIOD = 24;
/** Whether the n values (after differencing) are enough for the search over the model, and the grid is not too large */
export function canSearch(n, orders) {
    const { p, q, P, Q, period } = orders;
    if (q + Q === 0 || q > (P + Q > 0 ? MOST_FINE : MOST_Q) || P > 1 || Q > 1 || n - P * period < 4 * p + 3 * q + 3 || (Q > 0 && n < 2 * period + 3))
        return false;
    const work = sizeOf(gridsOf(orders)) * n * (q + Q * period + p + 2) ** 2 / 2;
    return P + Q === 0 ? q <= MOST_FINE || work <= MOST_WORK_OF_MANY : P * period <= MOST_PERIOD && work <= MOST_WORK;
}
/**
 * Starts [ar, ma, Phi, Theta, mean] (without those the model does not have) from the tops of the grid and from the best
 * point of each of its faces where an MA root is on the unit circle; the highest by `exact` first, at most `most`.
 * `prepared`: the start as the search takes it (its AR part made stationary)
 */
export function arimaStarts(series, orders, most, prepared, exact) {
    const { p, q, P, Q, period, withMean } = orders, level = withMean ? series.reduce((a, b) => a + b, 0) / series.length : 0, terms = q + Q * period;
    const y = Float64Array.from(series, (v) => v - level), largest = y.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
    const through = (Phi) => (P ? Float64Array.from(y.subarray(period), (v, t) => v - Phi * y[t]) : y);
    let atPhi = NaN, profile;
    const at = (r) => {
        const Theta = Q ? r[q] : 0, Phi = P ? r[q + Q] : 0, ma = maOf(r.slice(0, q));
        if (!profile || Phi !== atPhi) {
            profile = profileOf(through(Phi), p, terms, withMean);
            atPhi = Phi;
        }
        if (Q) {
            const all = new Array(terms).fill(0);
            ma.forEach((v, i) => { all[i] += v; all[period + i] += v * Theta; });
            all[period - 1] += Theta;
            ma.splice(0, q, ...all);
        }
        const { f, ar, mean } = profile(ma);
        return { f, ar, mean: P ? mean / (1 - Phi) : mean };
    };
    const grids = gridsOf(orders), steps = grids.map((_, k) => sizeOf(grids.slice(0, k)));
    const digits = (i) => grids.map((g, k) => Math.floor(i / steps[k]) % g.length);
    const values = Array.from({ length: sizeOf(grids) }, (_, i) => at(digits(i).map((d, k) => grids[k][d])).f);
    const tops = [], faces = new Map();
    values.forEach((f, i) => {
        if (!Number.isFinite(f))
            return;
        const d = digits(i), here = { r: d.map((v, k) => grids[k][v]), f };
        if (d.every((v, k) => (v === 0 || values[i - steps[k]] >= f) && (v === grids[k].length - 1 || values[i + steps[k]] >= f)))
            tops.push(here);
        here.r.forEach((v, k) => {
            if (Math.abs(v) === 1 && !((faces.get(`${k} ${v}`)?.f ?? Infinity) <= f))
                faces.set(`${k} ${v}`, here);
        });
    });
    const candidates = [...tops.sort((a, b) => a.f - b.f).slice(0, MOST_TOPS), ...faces.values()].map(({ r, f }) => {
        // a pattern search from each; a point on a face stays there
        const onFace = r.map((v) => Math.abs(v) === 1);
        for (let h = 0.12; h > 0.01; h /= 2)
            for (let round = 0, moved = true; moved && round < 5; round++) {
                moved = false;
                for (let j = 0; j < r.length; j++)
                    if (!onFace[j])
                        for (const by of [-h, h]) {
                            const next = r.map((v, i) => (i === j ? Math.max(-0.995, Math.min(0.995, v + by)) : v)), there = at(next).f;
                            if (there < f - 1e-6) {
                                r = next;
                                f = there;
                                moved = true;
                            }
                        }
            }
        const { ar, mean } = at(r);
        // (just inside the unit circle: on it the slope of the likelihood is 0 whether it is a maximum or not)
        const ma = maOf(r.slice(0, q).map((v) => 0.9995 * v)), usable = Number.isFinite(mean) && Math.abs(mean) < 5 * largest;
        if (!ar.every(Number.isFinite))
            return { r, start: [], value: -Infinity };
        const start = prepared([...ar, ...ma, ...(P ? [r[q + Q]] : []), ...(Q ? [0.9995 * r[q]] : []), ...(withMean ? [usable ? mean + level : level] : [])]);
        return { r, start, value: exact(start) };
    }).filter((z) => Number.isFinite(z.value)).sort((a, b) => b.value - a.value);
    const kept = [];
    const isSame = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.08 && (Math.abs(v) === 1) === (Math.abs(b[i]) === 1));
    for (const z of candidates)
        if (kept.length < most && !kept.some((k) => isSame(k.r, z.r)))
            kept.push(z);
    return kept.map((z) => z.start);
}
