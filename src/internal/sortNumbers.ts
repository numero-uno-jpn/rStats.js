// Sorting numbers in ascending order without a comparison function (1.49.1): a typed array's own sort is about 3 times
// faster on long data. Two things differ from sort((a, b) => a - b), and both are left to that sort here: a typed array puts
// -0 before 0, where the comparison keeps their order (the sign of a median of 0), and NaN last; and on short data the
// copies cost more than they save.

/** Below this length the comparison sort is as fast or faster (they cross between 10 and 30 values) */
const SHORT = 64;

/** The values of x in ascending order, a new array: the same values in the same places as [...x].sort((a, b) => a - b) */
export function sortNumbers(x: readonly number[]): number[] {
  const byComparison = (): number[] => [...x].sort((a, b) => a - b);
  if (x.length < SHORT) return byComparison();
  for (const v of x) if (typeof v !== "number" || v !== v || Object.is(v, -0)) return byComparison();
  return Array.from(Float64Array.from(x).sort());
}

/**
 * The values of x by their position in ascending order: at(i) is sortNumbers(x)[i], without sorting all of them
 * (quickselect), for a few positions of long data. The positions asked for before bound the search of the next one.
 * No random numbers: the pivot is the median of three values, and a search that does not close in sorts what is left
 */
export function orderStatistics(x: readonly number[]): (i: number) => number | undefined {
  const n = x.length;
  let plain = n < SHORT;
  for (let i = 0; i < n && !plain; i++) {
    const v = x[i]!;
    plain = typeof v !== "number" || v !== v || Object.is(v, -0);
  }
  if (plain) {
    const s = sortNumbers(x);
    return (i) => s[i];
  }
  const a = Float64Array.from(x);
  // the ranges [from, to] already in their final places, in ascending order
  const placed: [number, number][] = [[-1, -1], [n, n]];
  return (at) => {
    if (!(at >= 0 && at < n)) return undefined;
    const next = placed.findIndex(([from]) => from > at);
    let lo = placed[next - 1]![1] + 1;
    let hi = placed[next]![0] - 1;
    if (lo > at) return a[at];
    for (let round = 2 * Math.ceil(Math.log2(n)); ; round--) {
      if (hi - lo < SHORT || round === 0) {
        a.subarray(lo, hi + 1).sort();
        placed.splice(next, 0, [lo, hi]);
        return a[at];
      }
      const p = a[lo]!;
      const q = a[(lo + hi) >>> 1]!;
      const r = a[hi]!;
      const pivot = Math.max(Math.min(p, q), Math.min(Math.max(p, q), r));
      let i = lo;
      let j = hi;
      while (i <= j) {
        while (a[i]! < pivot) i++;
        while (a[j]! > pivot) j--;
        if (i <= j) {
          const t = a[i]!;
          a[i++] = a[j]!;
          a[j--] = t;
        }
      }
      // [lo, j] <= pivot, [i, hi] >= pivot, and between them values equal to it
      if (at <= j) hi = j;
      else if (at >= i) lo = i;
      else {
        placed.splice(next, 0, [j + 1, i - 1]);
        return a[at];
      }
    }
  };
}

/** The runs of equal values of x: the distinct values in ascending order with the first and last position (0-based) of each */
export interface Runs {
  /** The number of distinct values */
  count: number;
  value: Float64Array;
  first: Int32Array;
  last: Int32Array;
}

/** The runs of x (no NaN; -0 and 0 are equal) */
export function runsOf(x: readonly number[]): Runs {
  const s = Float64Array.from(x).sort();
  const n = s.length;
  const value = new Float64Array(n);
  const first = new Int32Array(n);
  const last = new Int32Array(n);
  let count = 0;
  for (let i = 0; i < n; ) {
    let j = i;
    while (j + 1 < n && s[j + 1] === s[i]) j++;
    value[count] = s[i]!;
    first[count] = i;
    last[count++] = j;
    i = j + 1;
  }
  return { count, value, first, last };
}

/** The rank of every value of x from its runs: rankOf(first, last) of the run of the value */
export function ranksFromRuns(x: readonly number[], runs: Runs, rankOf: (first: number, last: number) => number): number[] {
  const { count, value, first, last } = runs;
  const r = new Float64Array(count);
  for (let u = 0; u < count; u++) r[u] = rankOf(first[u]!, last[u]!);
  const out = new Array<number>(x.length);
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!;
    let lo = 0;
    let hi = count - 1;
    while (lo < hi) {
      const m = (lo + hi) >>> 1;
      if (value[m]! < v) lo = m + 1;
      else hi = m;
    }
    out[i] = r[lo]!;
  }
  return out;
}

/** The mean rank (1-based) of a run */
export const meanRank = (first: number, last: number): number => (first + last + 2) / 2;

/** The sizes of the runs of 2 or more, in ascending order of their values */
export function tiesOfRuns({ count, first, last }: Runs): number[] {
  const out: number[] = [];
  for (let u = 0; u < count; u++) if (last[u]! > first[u]!) out.push(last[u]! - first[u]! + 1);
  return out;
}

/** Whether every value is a number other than NaN (strings reach the ranks of untyped callers: they rank by comparison) */
export function allNumbers(x: readonly number[]): boolean {
  for (let i = 0; i < x.length; i++) if (typeof x[i] !== "number" || x[i] !== x[i]) return false;
  return true;
}

/** The mean ranks by comparison, for values that are not all numbers */
function rankByComparison(x: readonly number[]): number[] {
  const n = x.length;
  const idx = Array.from({ length: n }, (_, i) => i);
  idx.sort((a, b) => x[a]! - x[b]! || a - b);
  const r = new Array<number>(n);
  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && x[idx[j + 1]!] === x[idx[i]!]) j++;
    const avg = (i + j + 2) / 2;
    for (let k = i; k <= j; k++) r[idx[k]!] = avg;
    i = j + 1;
  }
  return r;
}

/** The mean ranks of x (no NaN) and the sizes of its groups of ties (in ascending order of their values), from one sort */
export function rankAndTies(x: readonly number[]): { ranks: number[]; ties: number[] } {
  if (!allNumbers(x)) return { ranks: rankByComparison(x), ties: tieSizes(sortNumbers(x)) };
  const runs = runsOf(x);
  return { ranks: ranksFromRuns(x, runs, meanRank), ties: tiesOfRuns(runs) };
}

/** The sizes of the runs of 2 or more equal values of sorted data */
export function tieSizes(sorted: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[i]) j++;
    if (j > i) out.push(j - i + 1);
    i = j + 1;
  }
  return out;
}
