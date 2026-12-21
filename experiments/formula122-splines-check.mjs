// formula122-splines-check.mjs: candidate formulas for the bases of splines' bs() and ns(), compared with R's values
// in formula122-bases.json (1.22.0, experiment 4). Written for these experiments from de Boor's A Practical Guide to
// Splines (the B-spline recurrence and derivatives) and the help pages of bs and ns (knots at quantiles; ns: the
// natural-spline condition, zero second derivative at the boundary knots). No R source was read.
//
// Candidates:
//   bs: B-splines of order degree + 1 on the knots (boundary knot repeated degree + 1 times at each end, interior
//       knots between); without intercept, the first column dropped. Beyond the boundary: the polynomial piece of
//       the nearest interval continued (A), or Taylor expansion from the boundary of the order degree (B, the same
//       for a polynomial piece).
//   ns: cubic B-splines as above (with or without the first column), times the columns 3.. of the Q of a
//       Householder QR (LINPACK's convention) of the transposed 2 × k matrix of second derivatives at the two
//       boundary knots (C1); beyond the boundary: linear from the value and first derivative at the boundary.
// Run: node experiments/formula122-splines-check.mjs
import { readFileSync } from "node:fs";

const j = JSON.parse(readFileSync(new URL("./formula122-bases.json", import.meta.url), "utf8"));
const x = j.x, xnew = j.xnew;

function quantile7(v, p) {
  const s = [...v].sort((a, b) => a - b), h = (s.length - 1) * p, lo = Math.floor(h);
  return s[lo] + (h - lo) * ((s[lo + 1] ?? s[lo]) - s[lo]);
}

/** B-spline values (or derivative `deriv`) of order k on knots t at u, all columns; u in [t[k-1], t[n]] */
function bsplines(t, k, u, deriv = 0) {
  const ncol = t.length - k;
  // locate the interval: t[i] <= u < t[i+1], with the last interval closed on the right
  let i = k - 1;
  while (i < ncol - 1 && u >= t[i + 1]) i++;
  // the values of the order-1 to order-(k - deriv) splines, then derivatives by de Boor's formula
  const val = (ord, idx) => {
    if (ord === 1) return idx === i ? 1 : 0;
    let r = 0;
    const d1 = t[idx + ord - 1] - t[idx], d2 = t[idx + ord] - t[idx + 1];
    if (d1 > 0) r += ((u - t[idx]) / d1) * val(ord - 1, idx);
    if (d2 > 0) r += ((t[idx + ord] - u) / d2) * val(ord - 1, idx + 1);
    return r;
  };
  const der = (ord, idx, d) => {
    if (d === 0) return val(ord, idx);
    let r = 0;
    const d1 = t[idx + ord - 1] - t[idx], d2 = t[idx + ord] - t[idx + 1];
    if (d1 > 0) r += ((ord - 1) / d1) * der(ord - 1, idx, d - 1);
    if (d2 > 0) r -= ((ord - 1) / d2) * der(ord - 1, idx + 1, d - 1);
    return r;
  };
  return Array.from({ length: ncol }, (_, c) => der(k, c, deriv));
}

/** The basis at u, continuing beyond the boundary by Taylor expansion of order `order` from the nearest boundary */
function basisAt(t, k, u, lo, hi, order) {
  if (u >= lo && u <= hi) return bsplines(t, k, u);
  const b = u < lo ? lo : hi, h = u - b;
  const out = bsplines(t, k, b);
  let f = 1;
  for (let d = 1; d <= order; d++) {
    f *= h / d;
    const dv = bsplines(t, k, b, d);
    for (let c = 0; c < out.length; c++) out[c] += f * dv[c];
  }
  return out;
}

function knotsFor(xs, { df, knots, degree = 3, intercept = false, bk, natural }) {
  const boundary = bk ?? [Math.min(...xs), Math.max(...xs)];
  let inner = knots;
  if (inner === undefined) {
    const nk = natural ? df - 1 - (intercept ? 1 : 0) : df - degree - (intercept ? 1 : 0);
    inner = Array.from({ length: Math.max(nk, 0) }, (_, i) => quantile7(xs, (i + 1) / (nk + 1)));
  }
  const ord = natural ? 4 : degree + 1;
  const t = [...Array(ord).fill(boundary[0]), ...inner, ...Array(ord).fill(boundary[1])];
  return { t, ord, boundary };
}

/** LINPACK-style Householder QR of A (rows × cols), returning the full Q (rows × rows) */
function householderQ(A) {
  const n = A.length, p = A[0].length, X = A.map((r) => [...r]), qraux = [];
  for (let l = 0; l < p; l++) {
    let nrm = 0;
    for (let i = l; i < n; i++) nrm += X[i][l] ** 2;
    nrm = Math.sqrt(nrm);
    if (nrm === 0) { qraux[l] = 0; continue; }
    if (X[l][l] !== 0) nrm = Math.sign(X[l][l]) * nrm;
    for (let i = l; i < n; i++) X[i][l] /= nrm;
    X[l][l] += 1;
    for (let jj = l + 1; jj < p; jj++) {
      let s = 0;
      for (let i = l; i < n; i++) s += X[i][l] * X[i][jj];
      const tt = -s / X[l][l];
      for (let i = l; i < n; i++) X[i][jj] += tt * X[i][l];
    }
    qraux[l] = X[l][l];
    X[l][l] = -nrm;
  }
  // Q e_j = H_1 ... H_p e_j, each H_l = I - u u' / u_l with u = (0.., qraux[l], X[l+1..][l])
  const Q = Array.from({ length: n }, () => Array(n).fill(0));
  for (let jcol = 0; jcol < n; jcol++) {
    const v = Array(n).fill(0);
    v[jcol] = 1;
    for (let l = p - 1; l >= 0; l--) {
      if (qraux[l] === 0) continue;
      const u = Array(n).fill(0);
      u[l] = qraux[l];
      for (let i = l + 1; i < n; i++) u[i] = X[i][l];
      let s = 0;
      for (let i = l; i < n; i++) s += u[i] * v[i];
      const tt = -s / u[l];
      for (let i = l; i < n; i++) v[i] += tt * u[i];
    }
    for (let i = 0; i < n; i++) Q[i][jcol] = v[i];
  }
  return Q;
}

function bsBasis(xs, at, opts) {
  const { t, ord, boundary } = knotsFor(xs, opts);
  return at.map((u) => {
    const row = basisAt(t, ord, u, boundary[0], boundary[1], ord - 1);
    return opts.intercept ? row : row.slice(1);
  });
}

function nsBasis(xs, at, opts) {
  const { t, ord, boundary } = knotsFor(xs, { ...opts, natural: true });
  const drop = (r) => (opts.intercept ? r : r.slice(1));
  const C = boundary.map((b) => drop(bsplines(t, ord, b, 2)));
  const k = C[0].length;
  const Q = householderQ(Array.from({ length: k }, (_, r) => [C[0][r], C[1][r]]));
  return at.map((u) => {
    const row = drop(basisAt(t, ord, u, boundary[0], boundary[1], 1));
    return Array.from({ length: k - 2 }, (_, c) => row.reduce((s, v, r) => s + v * Q[r][c + 2], 0));
  });
}

function maxDiff(a, b) {
  let m = 0;
  for (let i = 0; i < a.length; i++) for (let c = 0; c < a[i].length; c++) m = Math.max(m, Math.abs(a[i][c] - b[i][c]));
  return m;
}

const cases = [
  ["bs_df3", () => bsBasis(x, x, { df: 3 })],
  ["bs_df5", () => bsBasis(x, x, { df: 5 })],
  ["bs_knots", () => bsBasis(x, x, { knots: [10, 15] })],
  ["bs_deg2", () => bsBasis(x, x, { df: 4, degree: 2 })],
  ["bs_int", () => bsBasis(x, x, { df: 4, intercept: true })],
  ["bs_ties", () => { const v = [1, 1, 1, 2, 2, 3, 9, 10]; return bsBasis(v, v, { df: 5 }); }],
  ["bs_pred", () => bsBasis(x, xnew, { df: 5 })],
  ["ns_df3", () => nsBasis(x, x, { df: 3 })],
  ["ns_df1", () => nsBasis(x, x, { df: 1 })],
  ["ns_knots", () => nsBasis(x, x, { knots: [10, 15] })],
  ["ns_df3_int", () => nsBasis(x, x, { df: 3, intercept: true })],
  ["ns_bk", () => nsBasis(x, x, { df: 3, bk: [0, 30] })],
  ["ns_pred", () => nsBasis(x, xnew, { df: 3 })],
];
for (const [name, f] of cases) {
  const r = j.bases[name].value;
  const ref = Array.isArray(r) ? r : r.values;
  const mine = f();
  // R's JSON gives a vector for a one-column matrix
  const refM = Array.isArray(ref[0]) ? ref : ref.map((v) => [v]);
  console.log(name.padEnd(12), maxDiff(mine, refM).toExponential(2));
}

// poly: the orthogonal polynomials by the three-term recurrence (Kennedy and Gentle, Statistical Computing; the
// help page names alpha and norm2): p_0 = 1, p_1 = x - alpha_1, p_{d+1} = (x - alpha_{d+1}) p_d - (norm2_{d+1} /
// norm2_d) p_{d-1}, with alpha_{d+1} = Σ x p_d² / Σ p_d², norm2 = (1, n, Σ p_1², ...); the columns p_d / √norm2_{d+1}.
function polyBasis(xs, degree, at = xs, coefs) {
  let alpha = coefs?.alpha, norm2 = coefs?.norm2;
  if (!coefs) {
    alpha = []; norm2 = [1, xs.length];
    let prev = xs.map(() => 1), cur = null;
    for (let d = 0; d < degree; d++) {
      const p = cur ?? prev;
      const s2 = p.reduce((a, v) => a + v * v, 0);
      alpha.push(xs.reduce((a, v, i) => a + v * p[i] * p[i], 0) / s2);
      const next = xs.map((v, i) => (v - alpha[d]) * p[i] - (cur ? (norm2[d + 1] / norm2[d]) * prev[i] : 0));
      norm2.push(next.reduce((a, v) => a + v * v, 0));
      if (cur) prev = cur;
      cur = next;
    }
  }
  polyBasis.coefs = { alpha, norm2 };
  return at.map((u) => {
    const row = [];
    let pm = 1, p = u - alpha[0];
    row.push(p / Math.sqrt(norm2[2]));
    for (let d = 1; d < degree; d++) {
      const pn = (u - alpha[d]) * p - (norm2[d + 1] / norm2[d]) * pm;
      pm = p; p = pn;
      row.push(p / Math.sqrt(norm2[d + 2]));
    }
    return row;
  });
}
for (const k of [1, 2, 3]) {
  const r = j.bases[`orth${k}`].value;
  const refM = Array.isArray(r.values[0]) ? r.values : r.values.map((v) => [v]);
  const mine = polyBasis(x, k);
  const rel = (a, b) => Math.max(...[a].flat().map((v, i) => Math.abs(v - [b].flat()[i]) / Math.abs(v)));
  console.log(`poly${k}`.padEnd(12), maxDiff(mine, refM).toExponential(2),
    "alpha rel", rel(r.attrs.coefs.alpha, polyBasis.coefs.alpha).toExponential(2),
    "norm2 rel", rel(r.attrs.coefs.norm2, polyBasis.coefs.norm2).toExponential(2));
}
console.log("poly2_pred".padEnd(12), maxDiff(polyBasis(x, 2, xnew, j.bases.orth2.value.attrs.coefs), j.bases.poly2_pred.value).toExponential(2));
