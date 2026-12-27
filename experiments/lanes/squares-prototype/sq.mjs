import { splitSum, ddAdd, ddMul, ddDivNum } from "./lib.mjs";
export const why = {}; const no = (k) => { why[k] = (why[k] ?? 0) + 1; };
const L = 4;
/** the variance by values cut in two, or undefined where its last digit is not settled */
export function quickVariance(x) {
  const n = x.length, end = n - (n % L); if (n < 64 || n > 2 ** 22) return no("size");
  // pass 1: range, plain sum
  let a0 = Infinity, a1 = Infinity, a2 = Infinity, a3 = Infinity, z0 = -Infinity, z1 = -Infinity, z2 = -Infinity, z3 = -Infinity, s0 = 0, s1 = 0, s2 = 0, s3 = 0;
  for (let i = 0; i < end; i += L) {
    const v0 = x[i], v1 = x[i + 1], v2 = x[i + 2], v3 = x[i + 3];
    if (!(Number.isFinite(v0) && Number.isFinite(v1) && Number.isFinite(v2) && Number.isFinite(v3))) return no("not finite");
    if (v0 < a0) a0 = v0; if (v1 < a1) a1 = v1; if (v2 < a2) a2 = v2; if (v3 < a3) a3 = v3;
    if (v0 > z0) z0 = v0; if (v1 > z1) z1 = v1; if (v2 > z2) z2 = v2; if (v3 > z3) z3 = v3;
    s0 += v0; s1 += v1; s2 += v2; s3 += v3;
  }
  for (let i = end; i < n; i++) { const v = x[i]; if (!Number.isFinite(v)) return no("not finite"); a0 = Math.min(a0, v); z0 = Math.max(z0, v); s0 += v; }
  const min = Math.min(a0, a1, a2, a3), max = Math.max(z0, z1, z2, z3);
  // x - c is exact where x and c are within a factor of 2 (Sterbenz); otherwise no value is taken off
  let c = (s0 + s1 + s2 + s3) / n; if (!(c > 0 ? 2 * min >= c && max <= 2 * c : c < 0 && 2 * max <= c && min >= 2 * c)) c = 0;
  const D = Math.max(max - c, c - min); if (!(D > 2 ** -300 && D < 2 ** 300)) return no("magnitude");
  // the high parts a are multiples of G with n a^2 <= 2^53 G^2: the sums of a and a^2 are exact
  const G = 2 ** Math.ceil(Math.log2(D * Math.sqrt(n)) - 26.49), cut = 1.5 * 2 ** 52 * G;
  // d^2 = a^2 + b (d + a), |b (d + a)| <= G D (1 + ..): summed cut in two again
  const T = 1.01 * G * D, cut2 = 2 ** (Math.ceil(Math.log2(2 * n * T)) + 1);
  let q0 = 0, q1 = 0, q2 = 0, q3 = 0, h0 = 0, h1 = 0, h2 = 0, h3 = 0, l0 = 0, l1 = 0, l2 = 0, l3 = 0, m0 = 0, m1 = 0, m2 = 0, m3 = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0;
  for (let i = 0; i < end; i += L) {
    const d0 = x[i] - c, d1 = x[i + 1] - c, d2 = x[i + 2] - c, d3 = x[i + 3] - c;
    const e0 = cut + d0 - cut, e1 = cut + d1 - cut, e2 = cut + d2 - cut, e3 = cut + d3 - cut;
    const f0 = d0 - e0, f1 = d1 - e1, f2 = d2 - e2, f3 = d3 - e3;
    q0 += e0 * e0; q1 += e1 * e1; q2 += e2 * e2; q3 += e3 * e3;
    m0 += e0; m1 += e1; m2 += e2; m3 += e3; b0 += f0; b1 += f1; b2 += f2; b3 += f3;
    const t0 = f0 * (d0 + e0), t1 = f1 * (d1 + e1), t2 = f2 * (d2 + e2), t3 = f3 * (d3 + e3);
    const p0 = cut2 + t0 - cut2, p1 = cut2 + t1 - cut2, p2 = cut2 + t2 - cut2, p3 = cut2 + t3 - cut2;
    h0 += p0; h1 += p1; h2 += p2; h3 += p3; l0 += t0 - p0; l1 += t1 - p1; l2 += t2 - p2; l3 += t3 - p3;
  }
  for (let i = end; i < n; i++) { const d = x[i] - c, e = cut + d - cut, f = d - e, t = f * (d + e), p = cut2 + t - cut2; q0 += e * e; m0 += e; b0 += f; h0 += p; l0 += t - p; }
  const U = 2 ** -53;
  // the sum of d, and a bound on its error
  let S = [m0 + m1 + m2 + m3, 0], lostS = (n / L + 8) * U * n * G / 2; S = ddAdd(S, [b0 + b1 + b2 + b3, 0]);
  if (c === 0) { const s = splitSum(x); if (s === undefined) return no("sum"); S = [s.hi, s.lo]; lostS = s.lost; }
  const lost2 = n * 2.02 * U * T + (n / L + 8) * U * n * U * cut2; // of the products, of the sum of their low parts
  const SQ = ddDivNum(ddMul(S, S), n);
  let R = ddAdd(ddAdd([q0 + q1 + q2 + q3, 0], [h0 + h1 + h2 + h3, 0]), [l0 + l1 + l2 + l3, 0]); const big = R[0];
  R = ddAdd(R, [-SQ[0], -SQ[1]]);
  const lost = lost2 + (2 * Math.abs(S[0]) + lostS) * lostS / n + big * 2 ** -98;
  const [r, low] = ddDivNum(R, n - 1); if (!(r > 2 ** -900)) return no("zero");
  let e = Math.floor(Math.log2(r)); if (2 ** e > r) e--; else if (2 ** (e + 1) <= r) e++; const gap = 2 ** (e - 53), half = r === 2 ** e ? gap / 2 : gap; // half an ulp, less beside a power of 2
  if (Math.abs(low) + (lost / (n - 1) + r * 2 ** -98) * 1.01 >= half) return no("last digit");
  return r;
}
