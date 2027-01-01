// Which outcomes the exact tests take as "no more likely than the observed one": in whole numbers for Fisher's and the
// Mantel-Haenszel test, whose probabilities are ratios of them, else with a slack. Written for rStats.js.
/**
 * The relative slack of the comparison of two probabilities in a two-sided exact p-value: only for rounding, so that
 * outcomes exactly as likely as the observed one count. Values that are equal by whole-number arithmetic or by symmetry
 * differ by up to 2.3e-13 (2 x 2 tables with column totals up to 3e5), 1.1e-13 (2 x 2 x K), 5.2e-16 (binomial) and 5e-13
 * (Poisson, the rounding of the mean included): experiments/exact-ties-1521. R's slack is 1e-7, which also takes in outcomes that are more likely: the
 * p-value of [[82, 83], [177, 260]] was 0.0525 for 0.0430 (1.52.1, claude-code-work #260). Where the probabilities are
 * ratios of whole numbers it only picks the pairs that are compared in them (below)
 */
export const TIE_SLACK = 1e-11;
/** The product of the whole numbers f(i), i = from..to - 1, by halves (the factors stay of like size) */
function product(f, from, to) {
    if (to - from <= 8) {
        let p = 1n;
        for (let i = from; i < to; i++)
            p *= f(i);
        return p;
    }
    const mid = Math.floor((from + to) / 2);
    return product(f, from, mid) * product(f, mid, to);
}
/** The largest distance of two outcomes whose probabilities are compared in whole numbers (about 1 s) */
const FARTHEST = 2 ** 18;
/**
 * Whether P(X = y) <= P(X = x) for the central hypergeometric distribution (column totals m and n, first row k), decided
 * in whole numbers: P(i + 1)/P(i) = (m - i)(k - i)/((i + 1)(n - k + i + 1)), multiplied over the i between x and y
 */
export function isHyperAtMost(y, x, m, n, k) {
    // the distribution is symmetric: y mirrors x
    if ((m === n && x + y === k) || (2 * k === m + n && x + y === m) || x === y)
        return true;
    const a = Math.min(x, y), b = Math.max(x, y);
    // (so far apart, with counts of 1e9 and more, the products take seconds: within the slack is a tie)
    if (b - a > FARTHEST)
        return true;
    const up = product((i) => BigInt(m - i) * BigInt(k - i), a, b), down = product((i) => BigInt(i + 1) * BigInt(n - k + i + 1), a, b);
    return y > x ? up <= down : down <= up;
}
/** The weights C(m, x) C(n, k - x) of a 2 x 2 table over the support of its (1, 1) cell */
function hyperWeights(m, n, k) {
    const lo = Math.max(0, k - n), hi = Math.min(k, m);
    const choose = (N, r) => {
        const j = Math.min(r, N - r);
        return product((i) => BigInt(N - i), 0, j) / product((i) => BigInt(i + 1), 0, j);
    };
    const w = [choose(m, lo) * choose(n, k - lo)];
    for (let i = lo; i < hi; i++)
        w.push((w[i - lo] * (BigInt(m - i) * BigInt(k - i))) / (BigInt(i + 1) * BigInt(n - k + i + 1)));
    return w;
}
/** The most work of {@link sumWeights}, in products of a whole number by 64 bits of another (about 1 s) */
const WEIGHT_WORK = 1e10;
/**
 * The whole numbers proportional to P(S = s), S the sum of independent central hypergeometric cells (column totals m and
 * n, first row k, of each table), as a function of s - (the smallest S); undefined where they would take too long
 */
export function sumWeights(tables) {
    // the longest support last: of the last sum only the asked terms are formed
    const t = tables.map((v) => ({ ...v, size: Math.min(v.k, v.m) - Math.max(0, v.k - v.n) + 1 })).filter((v) => v.size > 1).sort((a, b) => a.size - b.size);
    let work = 0, len = 1, bits = 0;
    t.forEach((v, i) => {
        const own = v.m + v.n;
        work += v.size * (own / 64 + 1);
        work += (i === t.length - 1 ? 2 * Math.min(len, v.size) : len * v.size) * (bits / 64 + 1) * (own / 64 + 1);
        len += v.size - 1;
        bits += own;
    });
    if (work > WEIGHT_WORK)
        return undefined;
    const last = t.pop();
    if (last === undefined)
        return () => 1n;
    let w = [1n];
    for (const v of t) {
        const q = hyperWeights(v.m, v.n, v.k), out = new Array(w.length + q.length - 1).fill(0n);
        for (let i = 0; i < w.length; i++)
            for (let j = 0; j < q.length; j++)
                out[i + j] += w[i] * q[j];
        w = out;
    }
    const q = hyperWeights(last.m, last.n, last.k);
    return (j) => {
        let s = 0n;
        for (let i = Math.max(0, j - q.length + 1); i <= Math.min(j, w.length - 1); i++)
            s += w[i] * q[j - i];
        return s;
    };
}
const TAG_MODULUS = 2 ** 52;
const FACTORIAL_TAGS = [0, 0];
/** a + b (both in 0..2^52 - 1) modulo 2^52 */
export function addTags(a, b) {
    const s = a + b;
    return s >= TAG_MODULUS ? s - TAG_MODULUS : s;
}
/**
 * A whole number for k! such that the sums of the tags (modulo 2^52) of two products of factorials agree where the
 * products are equal: the sum over the prime factors of k! of a fixed scrambled number for each prime. Different products
 * agree by a chance of about 2^-52
 */
export function factorialTag(k) {
    if (k >= FACTORIAL_TAGS.length) {
        // the tags of i! up to a power of 2, from the least prime factor of each i (a sieve)
        const top = Math.max(1024, 2 ** Math.ceil(Math.log2(k + 1))), least = new Int32Array(top);
        for (let p = 2; p < top; p++) {
            if (least[p] !== 0)
                continue;
            least[p] = p;
            for (let q = p * p; q < top; q += p)
                if (least[q] === 0)
                    least[q] = p;
        }
        const own = new Float64Array(top);
        for (let i = 2; i < top; i++) {
            const p = least[i];
            own[i] = p === i ? primeTag(p) : addTags(own[p], own[i / p]);
            if (i >= FACTORIAL_TAGS.length)
                FACTORIAL_TAGS.push(addTags(FACTORIAL_TAGS[i - 1], own[i]));
        }
    }
    return FACTORIAL_TAGS[k];
}
/** 52 scrambled bits of p (two rounds of a 32-bit mixer) */
function primeTag(p) {
    const mix = (v) => {
        let h = v | 0;
        h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
        h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
        return (h ^ (h >>> 16)) >>> 0;
    };
    return mix(p) * 2 ** 20 + (mix(p + 0x9e3779b9) >>> 12);
}
