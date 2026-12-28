// Starts for ARMA(p, q) with a mean by a search over the MA part alone (log.ja.md). Given theta, the innovations of the
// values after the first p are linear in phi, the constant and the q innovations before them; those have the innovations'
// variance, so with rows of their own the sum of squares and log det(I + Z'Z) give the likelihood given the first p values.
/** the coefficients a of 1 - a1 B - ... from partial autocorrelations */
export const pacfToAr = (r: readonly number[]): number[] => { let a: number[] = []; r.forEach((v, k) => { a = [...a.map((w, i) => w - v * a[k - 1 - i]!), v]; }); return a; };
const arToPacf = (a: readonly number[]): number[] => { let w = a.slice(); const r: number[] = []; for (let k = a.length - 1; k >= 0; k--) { const v = w[k]!; r[k] = v; w = w.slice(0, k).map((z, i) => (z + v * w[k - 1 - i]!) / (1 - v * v)); } return r; };

export function profiled(y: Float64Array, p: number, q: number) {
  const n = y.length, N = n - p, c = p + 1 + q, w = c + 1, u = new Float64Array(N * w), A = new Float64Array(w * w);
  const state = { evals: 0 };
  /** the value (-2 log-likelihood but for a constant) at theta, and phi and the mean */
  const at = (theta: readonly number[]): { f: number; phi: number[]; mean: number } => {
    state.evals++;
    // columns: the innovations before (q), the values at lags 1..p, 1, and y; each through 1 / theta(B)
    for (let t = 0; t < N; t++) {
      const o = t * w;
      for (let j = 0; j < q; j++) { let s = 0; for (let k = 1; k <= q; k++) s -= theta[k - 1]! * (t - k >= 0 ? u[o - k * w + j]! : t - k === -1 - j ? 1 : 0); u[o + j] = s; }
      for (let j = q; j < w; j++) {
        let s = j < q + p ? y[p + t - (j - q) - 1]! : j === q + p ? 1 : y[p + t]!;
        for (let k = 1; k <= q && k <= t; k++) s -= theta[k - 1]! * u[o - k * w + j]!;
        u[o + j] = s;
      }
    }
    A.fill(0);
    for (let j = 0; j < q; j++) A[j * w + j] = 1;
    for (let t = 0; t < N; t++) { const o = t * w; for (let i = 0; i < w; i++) { const v = u[o + i]!; for (let j = 0; j <= i; j++) A[i * w + j]! += v * u[o + j]!; } }
    // (Cholesky with y last: its pivot is the sum of squares, the first q pivots the determinant)
    let det = 0;
    for (let i = 0; i < w; i++) for (let j = 0; j <= i; j++) {
      let s = A[i * w + j]!; const own = s;
      for (let k = 0; k < j; k++) s -= A[i * w + k]! * A[j * w + k]!;
      if (i === j) { if (!(s > 1e-13 * own)) return { f: Infinity, phi: [], mean: 0 }; A[i * w + i] = Math.sqrt(s); if (i < q) det += Math.log(s); } else A[i * w + j] = s / A[j * w + j]!;
    }
    const b = new Array<number>(c); for (let i = c - 1; i >= 0; i--) { let s = A[c * w + i]!; for (let k = i + 1; k < c; k++) s -= A[k * w + i]! * b[k]!; b[i] = s / A[i * w + i]!; }
    const phi = b.slice(q, q + p), one = 1 - phi.reduce((s, v) => s + v, 0);
    return { f: N * Math.log(A[c * w + c]! ** 2 / N) + det, phi, mean: Math.abs(one) > 1e-3 ? b[q + p]! / one : NaN };
  };
  return { at, state };
}

// (1 itself: the likelihood has a maximum on the unit circle often, with a dip between it and 0.99)
const POINTS = [-1, -0.97, -0.8, -0.5, -0.2, 0.2, 0.5, 0.8, 0.97, 1];
/**
 * Starts [phi, theta, mean], the highest exact log-likelihood (`exact`) first, at most `most`. The candidates: the tops of
 * the grid, and the best point of each face of it (a partial autocorrelation of -1 or 1: a root on the unit circle), where
 * the likelihood given the first p values need not have the top that the exact one has
 */
export function arimaStarts(yIn: readonly number[], p: number, q: number, most: number, exact: (start: number[]) => number, size = 24) {
  const m = yIn.reduce((a, b) => a + b, 0) / yIn.length, y = Float64Array.from(yIn, (v) => v - m), { at, state } = profiled(y, p, q), g = POINTS.length;
  const ma = (r: readonly number[]): number[] => pacfToAr(r).map((v) => -v), digits = (i: number): number[] => Array.from({ length: q }, (_, k) => Math.floor(i / g ** k) % g);
  const values = Array.from({ length: g ** q }, (_, i) => at(ma(digits(i).map((d) => POINTS[d]!))).f), tops: { r: number[]; f: number }[] = [], faces = new Map<string, { r: number[]; f: number }>();
  values.forEach((f, i) => {
    if (!Number.isFinite(f)) return;
    const d = digits(i), here = { r: d.map((v) => POINTS[v]!), f };
    if (d.every((v, k) => (v === 0 || values[i - g ** k]! >= f) && (v === g - 1 || values[i + g ** k]! >= f))) tops.push(here);
    d.forEach((v, k) => { if (v === 0 || v === g - 1) { const key = `${k} ${v}`; if (!(faces.get(key)?.f! <= f)) faces.set(key, here); } });
  });
  const max = Math.max(...y.map(Math.abs));
  const candidates = [...tops.sort((a, b) => a.f - b.f).slice(0, size), ...faces.values()].map((top) => {
    let { r, f } = top; const edge = r.map((v) => Math.abs(v) === 1);
    // (a pattern search, a face kept)
    for (let h = 0.12; h > 0.01; h /= 2) for (let moved = true, k = 0; moved && k < 5; k++) { moved = false; for (let j = 0; j < q; j++) if (!edge[j]) for (const by of [-h, h]) { const c = r.map((v, i) => (i === j ? Math.max(-0.995, Math.min(0.995, v + by)) : v)), z = at(ma(c)).f; if (z < f - 1e-6) { r = c; f = z; moved = true; } } }
    const { phi, mean } = at(ma(r));
    let pac = p > 0 ? arToPacf(phi) : []; if (!pac.every((v) => Math.abs(v) < 0.98)) pac = pac.map((v) => (Number.isFinite(v) ? Math.max(-0.98, Math.min(0.98, v)) : 0));
    const start = [...pacfToAr(pac), ...ma(r.map((v) => 0.9995 * v)), Number.isFinite(mean) && Math.abs(mean) < 5 * max ? mean + m : m];
    return { r, start, ll: exact(start) };
  }).filter((z) => Number.isFinite(z.ll)).sort((a, b) => b.ll - a.ll);
  const kept: typeof candidates = [];
  for (const z of candidates) if (kept.length < most && !kept.some((k) => k.r.every((v, i) => Math.abs(v - z.r[i]!) < 0.08 && (Math.abs(v) === 1) === (Math.abs(z.r[i]!) === 1)))) kept.push(z);
  return { starts: kept.map((z) => z.start), evals: state.evals, tops: candidates.length };
}
