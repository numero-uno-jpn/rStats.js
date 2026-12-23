// The roots of a polynomial: R's polyroot (base).
//
// Written for rStats.js. R uses Jenkins and Traub's three-stage algorithm; rStats.js takes the eigenvalues of the
// companion matrix (src/linalg/eigen.ts: balancing and Francis's QR method) of the polynomial with its variable
// scaled by a power of two near the geometric mean of the roots' moduli (so that coefficients from 1e-300 to 1e300
// stay in range), then a few Newton steps on the polynomial for each root (kept where they reduce |p|). The roots are
// sorted by increasing modulus, then by argument (R's order is its algorithm's, roughly by increasing modulus: tests
// compare sets). Roots at zero (zero constant terms) come first and exactly 0; trailing zero coefficients are dropped
// (as R). The eigenvalues of an m-fold root spread around it by about eps^(1/m) (half the digits for a double root);
// where eigenvalues lie close together, a group that is an m-fold root of a polynomial within rounding of p is
// returned as m copies of that root (multipleRoots below), as R's polyroot returns the centre of a double, triple or
// eight-fold root (experiments/check134-X2-log.md). Roots that are not close to others keep the eigenvalue and Newton
// path (and their bits).
// The choice of the companion matrix over Jenkins-Traub: oracle/optim131-behaviour.md, Decisions 9.
// generated: na-normalize.mjs (import)
import { naNumbers } from "../internal/missing.js";
import { eigen } from "../linalg/eigen.js";

/**
 * The (complex) roots of the polynomial z[0] + z[1] x + ... + z[n] x^n. Equivalent to R's `polyroot()`. Returns the real
 * and imaginary parts, sorted by increasing modulus (R returns its algorithm's order, roughly the same); roots of a
 * zero constant term are exact zeros, trailing zero coefficients are dropped. A multiple root (to the rounding of the
 * coefficients) comes as equal copies, as R gives its centre: `polyroot([1, -1.8, 0.81])` is 1/0.9 twice, and two
 * roots closer than about 2e-7 of their size are such a double root.
 *
 * @param z The polynomial coefficients in increasing order of power, from the constant term through the highest-degree term.
 * @example
 * ```ts
 * polyroot([6, -5, 1]); // { re: [2, 3], im: [0, 0] }
 * polyroot([1, 0, 1]).im; // [-1, 1]
 * ```
 *
 * @throws RangeError for a missing or infinite coefficient ("invalid polynomial coefficient").
 * @category Numerical methods
 */
export function polyroot(z: readonly number[]): {
  /** The real parts of the roots. */
  re: number[];
  /** The imaginary parts of the roots. */
  im: number[];
} {
  z = naNumbers(z); // generated: na-normalize.mjs
  if (z.some((v) => !Number.isFinite(v))) throw new RangeError("invalid polynomial coefficient");
  let a = Array.from(z);
  while (a.length > 0 && a[a.length - 1] === 0) a.pop();
  const re: number[] = [], im: number[] = [];
  // zero constant terms: exact zero roots
  let zeros = 0;
  while (a.length > 1 && a[0] === 0) { a = a.slice(1); zeros++; }
  for (let i = 0; i < zeros; i++) { re.push(0); im.push(0); }
  const n = a.length - 1;
  if (n < 1) return { re, im };
  if (n === 1) {
    re.push(-a[0]! / a[1]!);
    im.push(0);
    return { re, im };
  }
  // the scale sigma = 2^e of the roots: |a0 / an|^(1/n), in exponents (no overflow)
  const e = Math.round((Math.log2(Math.abs(a[0]!)) - Math.log2(Math.abs(a[n]!))) / n);
  // q(w) = p(2^e w) / (an 2^(e n)): monic, coefficients c_i = a_i 2^(e i) / (an 2^(e n))
  const c = a.map((v, i) => {
    const q = v / a[n]!;
    if (v === 0 || (Math.abs(q) >= 2 ** -1022 && Math.abs(q) < Infinity)) return scale2(q, e * (i - n));
    // the quotient itself leaves the normal range (1e-200 / 1e200): mantissas and exponents apart
    const ev = Math.floor(Math.log2(Math.abs(v))), ea = Math.floor(Math.log2(Math.abs(a[n]!)));
    return scale2(scale2(v, -ev) / scale2(a[n]!, -ea), ev - ea + e * (i - n));
  });
  // the companion matrix of q (rows): ones on the subdiagonal, -c in the last column
  const C = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j === n - 1 ? -c[i]! : i === j + 1 ? 1 : 0)));
  const ev = eigen(C, { symmetric: false, onlyValues: true });
  const wr = ev.values, wi = ev.valuesIm ?? new Array<number>(n).fill(0);
  const multiple = multipleRoots(c, wr, wi);
  const roots = wr.map((r, k) => multiple.get(k) ?? polish(c, r, wi[k]!)).map(([r, i]) => [scale2(r, e), scale2(i, e)] as const);
  roots.sort((u, v) => Math.hypot(u[0], u[1]) - Math.hypot(v[0], v[1]) || Math.atan2(u[1], u[0]) - Math.atan2(v[1], v[0]));
  for (const [r, i] of roots) { re.push(r); im.push(i); }
  return { re, im };
}

/** v 2^k without overflow in the intermediate power */
function scale2(v: number, k: number): number {
  let out = v;
  let rest = k;
  while (rest > 1000) { out *= 2 ** 1000; rest -= 1000; }
  while (rest < -1000) { out *= 2 ** -1000; rest += 1000; }
  return out * 2 ** rest;
}

/** Newton steps on the monic polynomial with coefficients c (increasing powers), kept while they reduce |q| */
function polish(c: readonly number[], r0: number, i0: number): [number, number] {
  const n = c.length - 1;
  const evalAt = (r: number, i: number): [number, number, number, number] => {
    // Horner for q and q'
    let pr = c[n]!, pi = 0, dr = 0, di = 0;
    for (let k = n - 1; k >= 0; k--) {
      const ndr = dr * r - di * i + pr, ndi = dr * i + di * r + pi;
      dr = ndr; di = ndi;
      const npr = pr * r - pi * i + c[k]!, npi = pr * i + pi * r;
      pr = npr; pi = npi;
    }
    return [pr, pi, dr, di];
  };
  let r = r0, i = i0;
  let [pr, pi, dr, di] = evalAt(r, i);
  for (let step = 0; step < 3; step++) {
    const den = dr * dr + di * di;
    if (!(den > 0)) break;
    const nr = r - (pr * dr + pi * di) / den, ni = i - (pi * dr - pr * di) / den;
    const q = evalAt(nr, ni);
    if (!(Math.hypot(q[0], q[1]) < Math.hypot(pr, pi))) break;
    r = nr; i = ni;
    [pr, pi, dr, di] = q;
  }
  return [r, i];
}

/** Eigenvalues closer than this (relative to the larger modulus) are tested as one multiple root: an 8-fold root's
 *  eigenvalues spread by about eps^(1/8) = 1.1e-2 of its modulus, neighbours on that circle 0.77 of that apart */
const CLUSTER = 0.05;

/**
 * The multiple roots among the eigenvalues (wr, wi) of the monic polynomial c (increasing powers): index -> root.
 * Eigenvalues within CLUSTER of each other (single linkage) form a group; within a group, m eigenvalues (all of them,
 * then fewer, those nearest the group's centroid) are taken as one m-fold root when, at the root w of the (m - 1)-th
 * derivative found by Newton's method from their centroid, the Taylor coefficients c^(j)(w) / j! for j < m - 1 are
 * below the rounding error of evaluating them (4 (n + 1) eps times the same with the coefficients' and w's absolute
 * values): a polynomial within that rounding of c has an m-fold root at w (the backward-error view of a multiple root,
 * as minRootModulus in src/timeseries/arima.ts). Each of the m eigenvalues is then replaced by w. Two simple roots
 * closer than about sqrt(eps) of their size are such a double root (R's polyroot merges them as well); roots 1e-6
 * apart are not. Eigenvalues not taken stay as they are (polished by Newton's method), so a polynomial without close
 * roots keeps its bits. Two eigenvalues more than 1e-4 of their size (three: 3e-3) from the root are not taken. Written for rStats.js (Taylor coefficients by repeated synthetic division).
 */
function multipleRoots(c: readonly number[], wr: readonly number[], wi: readonly number[]): Map<number, [number, number]> {
  const out = new Map<number, [number, number]>();
  const n = wr.length;
  const mod = wr.map((r, k) => Math.hypot(r, wi[k]!));
  const dist = (j: number, k: number): number => Math.hypot(wr[j]! - wr[k]!, wi[j]! - wi[k]!);
  // the groups, by single linkage
  const group = Array.from({ length: n }, (_, k) => k);
  const find = (k: number): number => (group[k] === k ? k : (group[k] = find(group[k]!)));
  for (let j = 0; j < n; j++) for (let k = j + 1; k < n; k++) {
    if (dist(j, k) <= CLUSTER * Math.max(mod[j]!, mod[k]!)) group[find(j)] = find(k);
  }
  const groups = new Map<number, number[]>();
  for (let k = 0; k < n; k++) groups.set(find(k), [...(groups.get(find(k)) ?? []), k]);
  const tol = 4 * (n + 1) * Number.EPSILON;
  const absC = c.map(Math.abs);
  for (let rest of groups.values()) {
    while (rest.length >= 2) {
      let found: number[] | undefined;
      for (let mult = rest.length; mult >= 2 && found === undefined; mult--) {
        const gr = rest.reduce((s, j) => s + wr[j]!, 0) / rest.length, gi = rest.reduce((s, j) => s + wi[j]!, 0) / rest.length;
        const members = rest.slice().sort((x, y) => Math.hypot(wr[x]! - gr, wi[x]! - gi) - Math.hypot(wr[y]! - gr, wi[y]! - gi)).slice(0, mult);
        const w = multipleAt(c, absC, members.map((j) => wr[j]!), members.map((j) => wi[j]!), tol);
        if (w !== undefined) {
          members.forEach((j) => out.set(j, w));
          found = members;
        }
      }
      if (found === undefined) break;
      rest = rest.filter((j) => !found.includes(j));
    }
  }
  return out;
}

/** The m-fold root (m = the number of eigenvalues given) that they stand for, or undefined if there is none */
function multipleAt(c: readonly number[], absC: readonly number[], re: readonly number[], im: readonly number[], tol: number): [number, number] | undefined {
  const m = re.length;
  let wr = re.reduce((s, v) => s + v, 0) / m, wi = im.reduce((s, v) => s + v, 0) / m;
  // Newton's method on the (m - 1)-th derivative: T_{m-1}(w) / (m T_m(w)), the Taylor coefficients at w
  for (let it = 0; it < 50; it++) {
    const T = taylor(c, wr, wi, m);
    const [nr, ni] = T[m - 1]!, dr = m * T[m]![0], di = m * T[m]![1];
    const den = dr * dr + di * di;
    if (!(den > 0)) break;
    const sr = (nr * dr + ni * di) / den, si = (ni * dr - nr * di) / den;
    wr -= sr; wi -= si;
    if (Math.hypot(sr, si) <= 4 * Number.EPSILON * Math.hypot(wr, wi)) break;
  }
  if (!Number.isFinite(wr) || !Number.isFinite(wi)) return undefined;
  // (a polynomial with many close roots is also within rounding of one with a double root in place of two of them 6 %
  // apart: the eigenvalues must lie as close as those of a double or triple root do, 2e-6 and 5e-4 at most in tests)
  const reach = (m === 2 ? 1e-4 : m === 3 ? 3e-3 : Infinity) * Math.hypot(wr, wi);
  if (re.some((v, j) => Math.hypot(v - wr, im[j]! - wi) > reach)) return undefined;
  const T = taylor(c, wr, wi, m - 2);
  const S = taylor(absC, Math.hypot(wr, wi), 0, m - 2);
  return T.every(([tr, ti], j) => Math.hypot(tr, ti) <= tol * S[j]![0]) ? [wr, wi] : undefined;
}

/** The Taylor coefficients P^(j)(z) / j!, j = 0..J, of the polynomial a (increasing powers) at z = zr + i zi */
function taylor(a: readonly number[], zr: number, zi: number, J: number): [number, number][] {
  const n = a.length - 1;
  const br = a.slice(), bi = new Array<number>(n + 1).fill(0);
  const out: [number, number][] = [];
  for (let j = 0; j <= J && j <= n; j++) {
    // divide b (degree n - j, coefficients j..n) by (z - zr - i zi): the remainder is the j-th coefficient
    for (let i = n - 1; i >= j; i--) {
      const r = br[i]! + br[i + 1]! * zr - bi[i + 1]! * zi, s = bi[i]! + br[i + 1]! * zi + bi[i + 1]! * zr;
      br[i] = r; bi[i] = s;
    }
    out.push([br[j]!, bi[j]!]);
  }
  for (let j = out.length; j <= J; j++) out.push([0, 0]);
  return out;
}
