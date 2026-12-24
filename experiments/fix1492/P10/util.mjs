// The library under test (TS = a bundle), a seeded generator and small helpers
export const L = await import(process.env.TS);
L.setWarningHandler?.(() => {});
let s = 1;
export const seed = (v) => { s = v >>> 0; };
export const U = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const G = () => Math.sqrt(-2 * Math.log(1 - U())) * Math.cos(2 * Math.PI * U());
export const pick = (a) => a[Math.floor(U() * a.length)];
export const tryIt = (f) => { try { return f(); } catch (e) { return { err: e.message }; } };
export const f6 = (v) => (Array.isArray(v) ? `[${v.map(f6).join(", ")}]` : typeof v === "number" ? String(+v.toPrecision(6)) : v);
/** A random model with a seasonal period, gaps, regressors with date origins and at times a fixed slope */
export function randomCase(k) {
  seed(1000 + k);
  const s = pick([4, 4, 12]), models = [[[0, 1, 1], [0, 0, 0]], [[1, 1, 0], [0, 0, 0]], [[0, 2, 1], [0, 0, 0]], [[1, 0, 0], [0, 1, 0]], [[0, 1, 1], [0, 1, 1]], [[0, 0, 1], [0, 1, 1]], [[1, 2, 0], [0, 1, 0]], [[1, 1, 0], [1, 1, 0]]];
  const [order, seasonal] = pick(models), n = s === 12 ? 48 + Math.floor(U() * 20) : 20 + Math.floor(U() * 25);
  let l = 0; const slope = pick([0, 0.02]), date = []; let at = 0;
  for (let t = 0; t < n; t++) { date.push(at); at += 28 + Math.floor(U() * 6); }
  const step = date.map((_, t) => (t >= Math.floor(n * 0.6) ? 1 : 0)), noise = date.map(() => +G().toFixed(3));
  const nreg = pick([0, 0, 1, 2]), regs = [date, U() < 0.5 ? step : noise].slice(0, nreg);
  const y = date.map((d, t) => { l += 0.4 * G(); return +(l + slope * d + 3 * Math.sin((2 * Math.PI * t) / s) + (nreg > 1 ? regs[1][t] : 0) + G()).toFixed(2); });
  const gaps = pick([0, 0, 0.08, 0.2]); const x = y.map((v) => (U() < gaps ? NaN : v));
  const narma = order[0] + order[2] + seasonal[0] + seasonal[2];
  const fixed = nreg > 0 && U() < 0.3 ? [...Array(narma).fill(NaN), 0.02, ...Array(nreg - 1).fill(NaN)] : undefined;
  return { x, order, seasonal, s, regs, fixed, gaps };
}
/** x + level, with the origin of the first regressor moved */
export function fitAt(c, level, origin, extra = {}) {
  const xreg = c.regs.map((r, j) => (j === 0 ? r.map((v) => v + origin) : r));
  return L.arima(c.x.map((v) => v + level), { order: c.order, seasonal: { order: c.seasonal, period: c.s }, ...(xreg.length ? { xreg } : {}), ...(c.fixed ? { fixed: c.fixed } : {}), ...extra });
}
/** Generalised least squares prediction of h steps by direct conditioning: the levels diffuse, regressors at `reg` */
export function direct(c, fit, h) {
  const n = c.x.length, N = n + h, { phi, theta, delta } = fit.model, nd = delta.length;
  const narma = c.order[0] + c.order[2] + c.seasonal[0] + c.seasonal[2], reg = fit.coef.slice(narma);
  // the ARMA process from far back: psi weights, its variance matrix, then the levels summed up from start values of 0
  const M = 4000, psi = []; for (let j = 0; j < M; j++) { let v = j === 0 ? 1 : theta[j - 1] ?? 0; for (let k = 0; k < phi.length && k < j; k++) v += phi[k] * psi[j - k - 1]; psi.push(v); }
  const gam = Array.from({ length: N }, (_, k) => { let v = 0; for (let j = 0; j + k < M; j++) v += psi[j] * psi[j + k]; return v; });
  const w = N - nd, unit = (start, e) => { const g = start.slice(); for (let t = nd; t < N; t++) { let v = e(t); for (let k = 0; k < nd; k++) if (delta[k] !== 0) v += delta[k] * g[t - k - 1]; g.push(v); } return g; };
  const zero = Array(nd).fill(0), C = Array.from({ length: w }, (_, i) => unit(zero, (t) => (t - nd === i ? 1 : 0)));
  const B = zero.map((_, i) => unit(zero.map((_, j) => (i === j ? 1 : 0)), () => 0));
  const CG = Array.from({ length: w }, (_, i) => { const r = Array(N).fill(0); for (let k = 0; k < w; k++) { const g = gam[Math.abs(i - k)]; for (let t = nd; t < N; t++) r[t] += g * C[k][t]; } return r; });
  const cov = (a, b) => { let v = 0; for (let i = 0; i < w; i++) v += C[i][a] * CG[i][b]; return v; };
  const O = c.x.flatMap((v, t) => (Number.isNaN(v) ? [] : [t])), z = O.map((t) => c.x[t] - reg.reduce((v, b, j) => v + b * c.regs[j][t], 0));
  // [S B; B' 0] [l; m] = [cov(o, f); b_f]
  const m = O.length, K = [...O.map((a) => [...O.map((b) => cov(a, b)), ...B.map((g) => g[a])]), ...B.map((g) => [...O.map((b) => g[b]), ...zero])];
  const rhs = K.map((_, i) => [...Array.from({ length: h }, (_, j) => (i < m ? cov(O[i], n + j) : B[i - m][n + j])), i < m ? z[i] : 0]);
  const X = solve(K, rhs), out = { mean: [], v: [] };
  for (let j = 0; j < h; j++) {
    out.mean.push(O.reduce((v, _, i) => v + X[i][j] * z[i], 0));
    out.v.push(cov(n + j, n + j) - K.reduce((v, _, i) => v + X[i][j] * rhs[i][j], 0));
  }
  out.sigma2 = O.reduce((v, _, i) => v + X[i][h] * z[i], 0) / (m - nd);
  return out;
}
function solve(A, B) {
  const n = A.length, M = A.map((r, i) => [...r, ...B[i]]), w = M[0].length;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k < w; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r.slice(n).map((v) => v / r[i]));
}
