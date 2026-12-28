// Sorting numbers in ascending order without a comparison function (1.49.1): a typed array's own sort is about 3 times
// faster on long data. Two things differ from sort((a, b) => a - b), and both are left to that sort here: a typed array puts
// -0 before 0, where the comparison keeps their order (the sign of a median of 0), and NaN last; and on short data the
// copies cost more than they save.
/** Below this length the comparison sort is as fast or faster (they cross between 10 and 30 values) */
const SHORT = 64;
/** From this length on the values are sorted by buckets */
const BUCKETS = 512;
/** Where a value shares its bucket with more than this many on average, the sort of the typed array is as fast */
const CROWDED = 24;
const wide = new Float64Array(1);
const words = new Uint32Array(wide.buffer);
/** The word of a double that holds the sign and the exponent */
const TOP = (wide[0] = 1, words[1] !== 0 ? 1 : 0);
/**
 * Buckets with two values on average: equal parts of the range of x, or of its exponents and leading digits where the
 * values are crowded in that range (skewed data, an outlier). Every step keeps the order (v <= w gives bucket(v) <=
 * bucket(w)), so that sorting within the buckets sorts x. undefined where both are crowded (many ties, too), on short
 * data, and for -0 (a typed array's sort puts it before 0) or NaN
 */
function bucketsOf(x) {
    const n = x.length;
    if (n < BUCKETS)
        return undefined;
    let low = Infinity;
    let high = -Infinity;
    for (let i = 0; i < n; i++) {
        const v = x[i];
        if (v !== v || (v === 0 && 1 / v < 0))
            return undefined;
        if (v < low)
            low = v;
        if (v > high)
            high = v;
    }
    const parts = n >>> 1;
    const bucket = new Int32Array(n);
    /** The start of every bucket, or undefined where they are crowded */
    const counted = () => {
        const start = new Int32Array(parts + 1);
        for (let i = 0; i < n; i++)
            start[bucket[i] + 1]++;
        let shared = 0;
        for (let b = 1; b <= parts; b++)
            shared += start[b] * start[b];
        if (shared > CROWDED * n)
            return undefined;
        for (let b = 0; b < parts; b++)
            start[b + 1] += start[b];
        return start;
    };
    const scale = (parts - 1) / (high - low);
    if (scale > 0 && scale < Infinity) {
        for (let i = 0; i < n; i++)
            bucket[i] = (x[i] - low) * scale;
        const start = counted();
        if (start !== undefined)
            return { bucket, start };
    }
    // the leading 32 bits of a double as an integer in the order of the values
    const key = (v) => {
        wide[0] = v;
        const w = words[TOP];
        return v < 0 ? 0x7fffffff - (w & 0x7fffffff) : w + 0x80000000;
    };
    const lowKey = key(low);
    const keyScale = (parts - 1) / (key(high) - lowKey);
    if (!(keyScale < Infinity))
        return undefined;
    for (let i = 0; i < n; i++)
        bucket[i] = (key(x[i]) - lowKey) * keyScale;
    const start = counted();
    return start && { bucket, start };
}
/** The values of x (numbers) in ascending order, as Float64Array.from(x).sort() */
function sortedCopy(x, buckets = bucketsOf(x)) {
    if (buckets === undefined)
        return Float64Array.from(x).sort();
    const { bucket, start } = buckets;
    const next = start.slice();
    const s = new Float64Array(x.length);
    for (let i = 0; i < x.length; i++)
        s[next[bucket[i]]++] = x[i];
    for (let b = 0; b + 1 < start.length; b++) {
        const from = start[b];
        const to = start[b + 1];
        if (to - from > 40) {
            s.subarray(from, to).sort();
            continue;
        }
        for (let i = from + 1; i < to; i++) {
            const v = s[i];
            let j = i - 1;
            while (j >= from && s[j] > v) {
                s[j + 1] = s[j];
                j--;
            }
            s[j + 1] = v;
        }
    }
    return s;
}
/** The values of x in ascending order, a new array: the same values in the same places as [...x].sort((a, b) => a - b) */
export function sortNumbers(x) {
    const byComparison = () => [...x].sort((a, b) => a - b);
    if (x.length < SHORT)
        return byComparison();
    for (const v of x)
        if (typeof v !== "number" || v !== v || Object.is(v, -0))
            return byComparison();
    return Array.from(sortedCopy(x));
}
/**
 * The values of x by their position in ascending order: at(i) is sortNumbers(x)[i], without sorting all of them
 * (quickselect), for a few positions of long data. The positions asked for before bound the search of the next one.
 * No random numbers: the pivot is the median of three values, and a search that does not close in sorts what is left
 */
export function orderStatistics(x) {
    const n = x.length;
    let plain = n < SHORT;
    for (let i = 0; i < n && !plain; i++) {
        const v = x[i];
        plain = typeof v !== "number" || v !== v || Object.is(v, -0);
    }
    if (plain) {
        const s = sortNumbers(x);
        return (i) => s[i];
    }
    const a = Float64Array.from(x);
    // the ranges [from, to] already in their final places, in ascending order
    const placed = [[-1, -1], [n, n]];
    return (at) => {
        if (!(at >= 0 && at < n))
            return undefined;
        const next = placed.findIndex(([from]) => from > at);
        let lo = placed[next - 1][1] + 1;
        let hi = placed[next][0] - 1;
        if (lo > at)
            return a[at];
        for (let round = 2 * Math.ceil(Math.log2(n));; round--) {
            if (hi - lo < SHORT || round === 0) {
                a.subarray(lo, hi + 1).sort();
                placed.splice(next, 0, [lo, hi]);
                return a[at];
            }
            const p = a[lo];
            const q = a[(lo + hi) >>> 1];
            const r = a[hi];
            const pivot = Math.max(Math.min(p, q), Math.min(Math.max(p, q), r));
            let i = lo;
            let j = hi;
            while (i <= j) {
                while (a[i] < pivot)
                    i++;
                while (a[j] > pivot)
                    j--;
                if (i <= j) {
                    const t = a[i];
                    a[i++] = a[j];
                    a[j--] = t;
                }
            }
            // [lo, j] <= pivot, [i, hi] >= pivot, and between them values equal to it
            if (at <= j)
                hi = j;
            else if (at >= i)
                lo = i;
            else {
                placed.splice(next, 0, [j + 1, i - 1]);
                return a[at];
            }
        }
    };
}
/** The runs of x (no NaN; -0 and 0 are equal) */
export function runsOf(x) {
    const buckets = bucketsOf(x);
    const s = sortedCopy(x, buckets);
    const n = s.length;
    const value = new Float64Array(n);
    const first = new Int32Array(n);
    const last = new Int32Array(n);
    let count = 0;
    for (let i = 0; i < n;) {
        let j = i;
        while (j + 1 < n && s[j + 1] === s[i])
            j++;
        value[count] = s[i];
        first[count] = i;
        last[count++] = j;
        i = j + 1;
    }
    return { count, value, first, last, ...(buckets && { sorted: { of: x, buckets } }) };
}
/** The rank of every value of x from its runs: rankOf(first, last) of the run of the value */
export function ranksFromRuns(x, runs, rankOf) {
    const { count, value, first, last } = runs;
    const r = new Float64Array(count);
    for (let u = 0; u < count; u++)
        r[u] = rankOf(first[u], last[u]);
    const out = new Array(x.length);
    if (runs.sorted?.of === x) {
        // the runs of a bucket are few: those from the one that starts with the bucket's first place
        const { bucket, start } = runs.sorted.buckets;
        const runAt = new Int32Array(start.length);
        for (let b = 0, u = 0; b < start.length; b++) {
            while (u < count && first[u] < start[b])
                u++;
            runAt[b] = u;
        }
        for (let i = 0; i < x.length; i++) {
            const v = x[i];
            const b = bucket[i];
            let lo = runAt[b];
            let hi = runAt[b + 1] - 1;
            while (lo < hi) {
                const m = (lo + hi) >>> 1;
                if (value[m] < v)
                    lo = m + 1;
                else
                    hi = m;
            }
            out[i] = r[lo];
        }
        return out;
    }
    for (let i = 0; i < x.length; i++) {
        const v = x[i];
        let lo = 0;
        let hi = count - 1;
        while (lo < hi) {
            const m = (lo + hi) >>> 1;
            if (value[m] < v)
                lo = m + 1;
            else
                hi = m;
        }
        out[i] = r[lo];
    }
    return out;
}
/** The mean rank (1-based) of a run */
export const meanRank = (first, last) => (first + last + 2) / 2;
/** The sizes of the runs of 2 or more, in ascending order of their values */
export function tiesOfRuns({ count, first, last }) {
    const out = [];
    for (let u = 0; u < count; u++)
        if (last[u] > first[u])
            out.push(last[u] - first[u] + 1);
    return out;
}
/** Whether every value is a number other than NaN (strings reach the ranks of untyped callers: they rank by comparison) */
export function allNumbers(x) {
    for (let i = 0; i < x.length; i++)
        if (typeof x[i] !== "number" || x[i] !== x[i])
            return false;
    return true;
}
/** The mean ranks by comparison, for values that are not all numbers */
function rankByComparison(x) {
    const n = x.length;
    const idx = Array.from({ length: n }, (_, i) => i);
    idx.sort((a, b) => x[a] - x[b] || a - b);
    const r = new Array(n);
    let i = 0;
    while (i < n) {
        let j = i;
        while (j + 1 < n && x[idx[j + 1]] === x[idx[i]])
            j++;
        const avg = (i + j + 2) / 2;
        for (let k = i; k <= j; k++)
            r[idx[k]] = avg;
        i = j + 1;
    }
    return r;
}
/** The mean ranks of x (no NaN) and the sizes of its groups of ties (in ascending order of their values), from one sort */
export function rankAndTies(x) {
    if (!allNumbers(x))
        return { ranks: rankByComparison(x), ties: tieSizes(sortNumbers(x)) };
    const runs = runsOf(x);
    return { ranks: ranksFromRuns(x, runs, meanRank), ties: tiesOfRuns(runs) };
}
/** The sizes of the runs of 2 or more equal values of sorted data */
export function tieSizes(sorted) {
    const out = [];
    for (let i = 0; i < sorted.length;) {
        let j = i;
        while (j + 1 < sorted.length && sorted[j + 1] === sorted[i])
            j++;
        if (j > i)
            out.push(j - i + 1);
        i = j + 1;
    }
    return out;
}
