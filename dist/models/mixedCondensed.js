// The two data-dependent parts of the criterion of a linear mixed model, log det and penalised residual sum of squares,
// with their gradients: for a model whose random effects have one grouping factor from a condensed form of the data,
// otherwise from the sparse computation (src/models/mixedDeviance.ts). Written for rStats.js (no ported code).
//
// With one grouping factor every group's rows are rotated so that its columns of Z are 0 but in the first K rows (K
// columns of Z per group): the other rows of X and y enter only through one triangle, which is what X explains and
// leaves within the groups. An evaluation then takes one small matrix per group, whatever the number of rows, and as
// nothing is subtracted (sums of squares only) the residual sum of squares keeps its digits at any theta: at a theta of
// 1e6 the difference of cross-products is rounding.
import { profiledDeviance } from "./mixedDeviance.js";
/** Householder reduction of the `cols` first columns of `a` (rows x width, by rows) to a triangle, in place */
export function triangularise(a, rows, width, cols) {
    for (let j = 0; j < Math.min(cols, rows - 1); j++) {
        let top = 0;
        for (let i = j; i < rows; i++)
            top = Math.max(top, Math.abs(a[i * width + j]));
        if (top === 0)
            continue;
        let square = 0;
        for (let i = j; i < rows; i++)
            square += (a[i * width + j] / top) ** 2;
        const norm = top * Math.sqrt(square);
        const head = a[j * width + j];
        const alpha = head > 0 ? -norm : norm;
        const v0 = head - alpha;
        // (v = (v0, a_j+1, ...), H = I - v v' / (norm (norm + |head|)))
        const scale = norm * (norm + Math.abs(head));
        for (let k = j + 1; k < width; k++) {
            let sum = v0 * a[j * width + k];
            for (let i = j + 1; i < rows; i++)
                sum += a[i * width + j] * a[i * width + k];
            sum /= scale;
            if (sum === 0)
                continue;
            a[j * width + k] -= sum * v0;
            for (let i = j + 1; i < rows; i++)
                a[i * width + k] -= sum * a[i * width + j];
        }
        a[j * width + j] = alpha;
        for (let i = j + 1; i < rows; i++)
            a[i * width + j] = 0;
    }
}
/** The condensed evaluation of a structure whose terms share one grouping factor; undefined for others */
function condensedParts(s, reml) {
    const group = s.terms[0]?.group;
    if (group === undefined || s.terms.some((t) => t.group !== group))
        return undefined;
    const { codes, levels } = s.groups[group];
    const K = s.terms.reduce((sum, t) => sum + t.columns.length, 0);
    const p = s.xColNames.length;
    const m = p + 1;
    const width = K + m;
    const rowsOf = levels.map(() => []);
    codes.forEach((c, i) => rowsOf[c].push(i));
    const used = rowsOf.filter((rows) => rows.length > 0);
    let G = used.length;
    /** Per group K x (K + m): the triangle of Z and the rows of (X, y) beside it */
    let heads = new Float64Array(G * K * width);
    let within = new Float64Array(m * m);
    used.forEach((rows, l) => {
        const a = new Float64Array(rows.length * width);
        rows.forEach((i, r) => {
            let c = r * width;
            for (const t of s.terms)
                for (const v of t.matrix[i])
                    a[c++] = v;
            for (let k = 0; k < p; k++)
                a[c++] = s.x[i][k];
            a[c] = s.y[i];
        });
        triangularise(a, rows.length, width, K);
        heads.set(a.subarray(0, Math.min(K, rows.length) * width), l * K * width);
        const rest = rows.length - K;
        if (rest <= 0)
            return;
        const stack = new Float64Array((m + rest) * m);
        stack.set(within);
        for (let r = 0; r < rest; r++)
            stack.set(a.subarray((K + r) * width + K, (K + r + 1) * width), (m + r) * m);
        triangularise(stack, m + rest, m, m);
        within = stack.slice(0, m * m);
    });
    // With one random effect per group the groups of one z'z are one: their log det once, times their number, and a
    // triangle of their rows of X and y
    let times;
    if (K === 1) {
        const sizes = new Map();
        for (let l = 0; l < G; l++) {
            const d = Math.abs(heads[l * width]);
            const own = sizes.get(d);
            if (own === undefined)
                sizes.set(d, [l]);
            else
                own.push(l);
        }
        if (sizes.size < G) {
            times = [];
            const rows = [];
            for (const [d, at] of sizes) {
                const block = new Float64Array(at.length * m);
                at.forEach((l, r) => { for (let c = 0; c < m; c++)
                    block[r * m + c] = heads[l * width + 1 + c] * (heads[l * width] < 0 ? -1 : 1); });
                if (at.length > m)
                    triangularise(block, at.length, m, m);
                for (let r = 0; r < Math.min(m, at.length); r++) {
                    rows.push(Float64Array.of(d, ...block.subarray(r * m, (r + 1) * m)));
                    times.push(r === 0 ? at.length : 0);
                }
            }
            G = rows.length;
            heads = new Float64Array(G * width);
            rows.forEach((row, l) => heads.set(row, l * width));
        }
    }
    const layout = [];
    let first = 0;
    for (const t of s.terms) {
        const nc = t.columns.length;
        for (let j = 0; j < nc; j++)
            for (let i = j; i < nc; i++)
                layout.push({ row: first + i, col: first + j });
        first += nc;
    }
    const T = new Float64Array(K * K);
    const half = new Float64Array(2 * K * K);
    const stack = new Float64Array((G * K + m) * m);
    // (per group: U'^-1 R11, U'U = I + B B' and B = R11 T)
    const N = new Float64Array(G * K * K);
    return (theta, weight) => {
        T.fill(0);
        layout.forEach(({ row, col }, k) => { T[row * K + col] = theta[k]; });
        let a = 0;
        stack.set(within);
        const own = weight === undefined ? undefined : new Float64Array(G * K * m);
        for (let l = 0; l < G; l++) {
            const h = l * K * width;
            // U'U = I + B B', B = R11 T: the triangle of (B, I)'
            half.fill(0);
            for (let i = 0; i < K; i++) {
                half[(K + i) * K + i] = 1;
                for (let j = 0; j < K; j++) {
                    let v = 0;
                    for (let k = Math.max(i, j); k < K; k++)
                        v += heads[h + i * width + k] * T[k * K + j];
                    half[j * K + i] = v;
                }
            }
            triangularise(half, 2 * K, K, K);
            const count = times === undefined ? 1 : times[l];
            if (count > 0)
                for (let i = 0; i < K; i++)
                    a += 2 * count * Math.log(Math.abs(half[i * K + i]));
            // U'^-1 (R11, R12)
            for (let i = 0; i < K; i++) {
                const d = half[i * K + i];
                for (let c = 0; c < width; c++) {
                    let v = heads[h + i * width + c];
                    if (c < K) {
                        for (let k = 0; k < i; k++)
                            v -= half[k * K + i] * N[(l * K + k) * K + c];
                        N[(l * K + i) * K + c] = v / d;
                    }
                    else {
                        const at = (m + l * K) * m + c - K;
                        for (let k = 0; k < i; k++)
                            v -= half[k * K + i] * stack[at + k * m];
                        stack[at + i * m] = v / d;
                    }
                }
            }
        }
        own?.set(stack.subarray(m * m));
        triangularise(stack, m + G * K, m, m);
        for (let j = 0; j < p; j++)
            if (reml)
                a += 2 * Math.log(Math.abs(stack[j * m + j]));
        const prss = stack[p * m + p] ** 2;
        if (!Number.isFinite(a) || !(prss >= 0))
            return undefined;
        if (weight === undefined || own === undefined)
            return { a, prss };
        const w = weight(prss);
        // the residual y - X beta, as the vector (-beta, 1)
        const b = new Float64Array(m);
        b[p] = 1;
        for (let j = p - 1; j >= 0; j--) {
            let v = 0;
            for (let k = j + 1; k < m; k++)
                v -= stack[j * m + k] * b[k];
            b[j] = v / stack[j * m + j];
        }
        // the derivative in Sigma = T T'
        const S = new Float64Array(K * K);
        const line = new Float64Array(K);
        const y = new Float64Array(p * K);
        let slope = 0;
        for (let l = 0; l < G; l++) {
            line.fill(0);
            y.fill(0);
            for (let i = 0; i < K; i++) {
                const row = (l * K + i) * m;
                let r = 0;
                for (let k = 0; k < m; k++)
                    r += own[row + k] * b[k];
                const at = (l * K + i) * K;
                for (let c = 0; c < K; c++) {
                    const n = N[at + c];
                    if (n === 0)
                        continue;
                    line[c] += r * n;
                    for (let d = 0; d < K; d++)
                        S[c * K + d] += (times === undefined ? 1 : times[l]) * n * N[at + d];
                    if (reml)
                        for (let j = 0; j < p; j++)
                            y[j * K + c] += own[row + j] * n;
                }
            }
            for (let c = 0; c < K; c++)
                for (let d = 0; d < K; d++)
                    S[c * K + d] -= w * line[c] * line[d];
            slope -= line[0] ** 2;
            if (!reml)
                continue;
            for (let c = 0; c < K; c++) {
                for (let j = 0; j < p; j++) {
                    let v = y[j * K + c];
                    for (let k = 0; k < j; k++)
                        v -= stack[k * m + j] * y[k * K + c];
                    y[j * K + c] = v / stack[j * m + j];
                }
            }
            for (let c = 0; c < K; c++)
                for (let d = 0; d < K; d++)
                    for (let j = 0; j < p; j++)
                        S[c * K + d] -= y[j * K + c] * y[j * K + d];
        }
        const g = layout.map(({ row, col }) => {
            let v = 0;
            for (let k = 0; k < K; k++)
                v += S[row * K + k] * T[k * K + col];
            return 2 * v;
        });
        return K === 1 ? { a, prss, g, slope } : { a, prss, g };
    };
}
/** The parts of the criterion of a structure (see the header): undefined where the factorisation fails */
export function criterionParts(s, reml) {
    return condensedParts(s, reml) ?? ((theta, weight) => {
        try {
            const r = profiledDeviance(s, theta, reml, weight === undefined ? {} : { gradient: true, exactAtLargeTheta: true, prssWeight: weight });
            const a = reml ? r.logDetL + r.logDetRX : r.logDetL;
            return Number.isFinite(a) && Number.isFinite(r.prss) ? { a, prss: r.prss, ...(r.gradient === undefined ? {} : { g: r.gradient }) } : undefined;
        }
        catch {
            return undefined;
        }
    });
}
