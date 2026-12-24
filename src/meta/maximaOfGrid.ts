// The global maximum of a likelihood over a variance component: with a few studies of very different precision it can
// have several maxima, one of them often at 0, and an iteration ends at the one near its start. Used by rma and rmaMv.
// Written for rStats.js (no ported code).

/** The ratio of neighbouring points of {@link varianceGrid} */
const RATIO = 1.3;

/**
 * 0 and a geometric grid of values of a variance component. The likelihood depends on it through v_i + tau2, so as a
 * function of log(tau2) it varies on the scale of 1 between the least and the largest variance and above it, and is
 * nearly linear in tau2 far below the least; beyond the sum of squares of the estimates it falls. `ratio` between points
 */
export function varianceGrid(least: number, largest: number, sumOfSquares: number, ratio = RATIO): number[] {
  const out = [0], high = 4 * (sumOfSquares + largest);
  if (!(least > 0) || !Number.isFinite(high)) return out;
  // (the first point not below 1e-60 of the last, which bounds the grid and keeps it above 0 for variances near 1e-320)
  for (let t = Math.max(1e-3 * least, 1e-60 * high, Number.MIN_VALUE / Number.EPSILON); out[out.length - 1]! < high; t *= ratio) out.push(t);
  return out;
}

/** The indices of the local maxima among values on a grid (an end point too; the first of equal ones) */
export function peaks(values: readonly number[]): number[] {
  return values.flatMap((v, i) => (v > (values[i - 1] ?? -Infinity) && v >= (values[i + 1] ?? -Infinity) ? [i] : []));
}

/**
 * The peak of the grid that stands for the maximum at `at`, whose value is `here`: beside it where neither neighbour on
 * the grid is higher, otherwise the one reached by climbing from it. Undefined: no point of the grid stands for it
 */
export function ownPeak(grid: readonly number[], values: readonly number[], at: number, here: number): number | undefined {
  let i = Math.max(0, grid.filter((g) => g <= at).length - 1);
  const cell = [i, i + 1];
  if (i + 1 < grid.length && values[i + 1]! > values[i]!) i++;
  if (here >= values[i]!) return peaks(values).find((q) => cell.includes(q));
  for (;;) {
    const up = [i - 1, i + 1].filter((j) => values[j] !== undefined && values[j]! > values[i]!).sort((a, b) => values[b]! - values[a]!)[0];
    if (up === undefined) return i;
    i = up;
  }
}
