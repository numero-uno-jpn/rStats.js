/**
 * Starting points for the exact likelihood of an ARMA(p, q) model by a search over the MA part alone. That likelihood
 * often has several maxima, and a search from the conditional sum of squares ends at a lower one in about one of five
 * short series (Wheeler and Ionides, arXiv 2310.01198; experiments/arima-starts/log.ja.md).
 *
 * Given the MA coefficients the innovations after the first p values are linear in the AR coefficients, the constant and
 * the q innovations before them. Those have the variance of the innovations, a row of 1 for each, so that a regression
 * gives the likelihood given the first p values: from the sum of squares and log det(I + Z'Z), Z the columns of the
 * innovations before.
 */

/** The coefficients a of 1 - a1 B - a2 B^2 - ... with these partial autocorrelations (Levinson and Durbin) */
function fromPartial(r: readonly number[]): number[] {
  let a: number[] = [];
  r.forEach((v, k) => { a = [...a.map((w, i) => w - v * a[k - 1 - i]!), v]; });
  return a;
}
const maOf = (r: readonly number[]): number[] => fromPartial(r).map((v) => -v);

interface Profile {
  /** -2 log-likelihood given the first p values, but for a constant */
  f: number;
  ar: number[];
  /** The mean (0 without one, NaN beside a unit root of the AR part) */
  mean: number;
}

/** The likelihood given the first p values as a function of the MA coefficients */
function profileOf(y: Float64Array, p: number, q: number, withMean: boolean): (ma: readonly number[]) => Profile {
  const n = y.length - p, c = q + p + (withMean ? 1 : 0), w = c + 1, u = new Float64Array(n * w), A = new Float64Array(w * w);
  return (ma) => {
    // the columns (the q innovations before, the values at lags 1 to p, 1, the series), each through 1 / theta(B)
    for (let t = 0; t < n; t++) {
      const o = t * w;
      for (let j = 0; j < q; j++) {
        let s = 0;
        for (let k = 1; k <= q; k++) s -= ma[k - 1]! * (t >= k ? u[o - k * w + j]! : t - k === -1 - j ? 1 : 0);
        u[o + j] = s;
      }
      for (let j = q; j < w; j++) {
        let s = j === c ? y[p + t]! : j < q + p ? y[p + t - (j - q) - 1]! : 1;
        for (let k = 1; k <= q && k <= t; k++) s -= ma[k - 1]! * u[o - k * w + j]!;
        u[o + j] = s;
      }
    }
    A.fill(0);
    for (let j = 0; j < q; j++) A[j * w + j] = 1;
    for (let o = 0; o < n * w; o += w) for (let i = 0; i < w; i++) {
      const v = u[o + i]!;
      for (let j = 0; j <= i; j++) A[i * w + j]! += v * u[o + j]!;
    }
    // the Cholesky factor with the series last: its pivot is the sum of squares, the first q ones the determinant
    let logDet = 0;
    for (let i = 0; i < w; i++) for (let j = 0; j <= i; j++) {
      const own = A[i * w + j]!;
      let s = own;
      for (let k = 0; k < j; k++) s -= A[i * w + k]! * A[j * w + k]!;
      if (i !== j) { A[i * w + j] = s / A[j * w + j]!; continue; }
      if (!(s > 1e-13 * own)) return { f: Infinity, ar: [], mean: 0 };
      A[i * w + i] = Math.sqrt(s);
      if (i < q) logDet += Math.log(s);
    }
    const b = new Array<number>(c);
    for (let i = c - 1; i >= 0; i--) {
      let s = A[c * w + i]!;
      for (let k = i + 1; k < c; k++) s -= A[k * w + i]! * b[k]!;
      b[i] = s / A[i * w + i]!;
    }
    const ar = b.slice(q, q + p), one = 1 - ar.reduce((s, v) => s + v, 0);
    return { f: n * Math.log(A[c * w + c]! ** 2 / n) + logDet, ar, mean: !withMean ? 0 : Math.abs(one) > 1e-3 ? b[c - 1]! / one : NaN };
  };
}

/**
 * The grid of the partial autocorrelations of the MA part. With 1 itself: the likelihood often has a maximum on the unit
 * circle, with a dip between it and 0.99
 */
const POINTS = [-1, -0.97, -0.8, -0.5, -0.2, 0.2, 0.5, 0.8, 0.97, 1];
/** The most tops of the grid whose exact likelihood is asked */
const MOST_TOPS = 24;

let searching = true;
/** Whether `arima` looks for higher maxima than the one beside its start */
export const isSearching = (): boolean => searching;
/**
 * `f` with the fits of `arima` at the maximum beside their start: autoArima's candidates. It rejects a model with a root
 * near the unit circle, where a higher maximum often is, and would lose the model whose usable maximum is inside
 */
export function besideStart<T>(f: () => T): T {
  const before = searching;
  searching = false;
  try { return f(); } finally { searching = before; }
}

/** The largest q of the search (the grid has 10^q points) */
export const MOST_MA = 3;

/**
 * Starts [ar, ma, mean] (without the mean if `withMean` is false) from the tops of the grid and from the best point of
 * each of its faces, where a root is on the unit circle; the highest by `exact` first, at most `most`. `prepared`: the
 * start as the search takes it (its AR part made stationary)
 */
export function arimaStarts(series: readonly number[], p: number, q: number, withMean: boolean, most: number, prepared: (start: number[]) => number[], exact: (start: number[]) => number): number[][] {
  const g = POINTS.length, level = withMean ? series.reduce((a, b) => a + b, 0) / series.length : 0;
  const y = Float64Array.from(series, (v) => v - level), largest = y.reduce((a, v) => Math.max(a, Math.abs(v)), 0), at = profileOf(y, p, q, withMean);
  const digits = (i: number): number[] => Array.from({ length: q }, (_, k) => Math.floor(i / g ** k) % g);
  const values = Array.from({ length: g ** q }, (_, i) => at(maOf(digits(i).map((d) => POINTS[d]!))).f);
  interface Point { r: number[]; f: number }
  const tops: Point[] = [], faces = new Map<number, Point>();
  values.forEach((f, i) => {
    if (!Number.isFinite(f)) return;
    const d = digits(i), here = { r: d.map((v) => POINTS[v]!), f };
    if (d.every((v, k) => (v === 0 || values[i - g ** k]! >= f) && (v === g - 1 || values[i + g ** k]! >= f))) tops.push(here);
    d.forEach((v, k) => {
      if ((v === 0 || v === g - 1) && !((faces.get(k * g + v)?.f ?? Infinity) <= f)) faces.set(k * g + v, here);
    });
  });
  const candidates = [...tops.sort((a, b) => a.f - b.f).slice(0, MOST_TOPS), ...faces.values()].map(({ r, f }) => {
    // a pattern search from each; a point on a face stays there
    const onFace = r.map((v) => Math.abs(v) === 1);
    for (let h = 0.12; h > 0.01; h /= 2) for (let round = 0, moved = true; moved && round < 5; round++) {
      moved = false;
      for (let j = 0; j < q; j++) if (!onFace[j]) for (const by of [-h, h]) {
        const next = r.map((v, i) => (i === j ? Math.max(-0.995, Math.min(0.995, v + by)) : v)), there = at(maOf(next)).f;
        if (there < f - 1e-6) { r = next; f = there; moved = true; }
      }
    }
    const { ar, mean } = at(maOf(r));
    // (just inside the unit circle: on it the slope of the likelihood is 0 whether it is a maximum or not)
    const ma = maOf(r.map((v) => 0.9995 * v)), usable = Number.isFinite(mean) && Math.abs(mean) < 5 * largest;
    if (!ar.every(Number.isFinite)) return { r, start: [], value: -Infinity };
    const start = prepared([...ar, ...ma, ...(withMean ? [usable ? mean + level : level] : [])]);
    return { r, start, value: exact(start) };
  }).filter((z) => Number.isFinite(z.value)).sort((a, b) => b.value - a.value);
  const kept: typeof candidates = [];
  const isSame = (a: readonly number[], b: readonly number[]): boolean => a.every((v, i) => Math.abs(v - b[i]!) < 0.08 && (Math.abs(v) === 1) === (Math.abs(b[i]!) === 1));
  for (const z of candidates) if (kept.length < most && !kept.some((k) => isSame(k.r, z.r))) kept.push(z);
  return kept.map((z) => z.start);
}
