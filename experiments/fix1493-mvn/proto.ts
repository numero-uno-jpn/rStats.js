import { pmaxAbsExceed } from "../../src/htest/timeROC.ts";
import { timeROC, timeROCCompare } from "../../src/htest/timeROC.ts";
import { pbvnorm } from "../../src/distributions/bvnorm.ts";
import { pnorm1 } from "../../src/distributions/normal.ts";
import { qnorm1 } from "../../src/distributions/normal.ts";
const pnorm = (x: number, m = 0, s = 1, lower = true): number => pnorm1(x, m, s, lower, false);
const qnorm = (p: number): number => qnorm1(p, 0, 1, true, false);
export { pmaxAbsExceed, timeROC, timeROCCompare, pbvnorm, pnorm, qnorm };
const lo = (x: number) => (x === -Infinity ? 0 : x === Infinity ? 1 : pnorm(x));
const hi = (x: number) => (x === -Infinity ? 1 : x === Infinity ? 0 : pnorm(x, 0, 1, false));
export const stat = { points: 0, capped: 0 };
function chol(cor: number[][]): number[][] {
  const d = cor.length, L = cor.map(() => new Array<number>(d).fill(0));
  for (let i = 0; i < d; i++) for (let j = 0; j <= i; j++) {
    let s = cor[i]![j]!; for (let k = 0; k < j; k++) s -= L[i]![k]! * L[j]![k]!;
    if (i === j) L[i]![i] = s > 1e-12 ? Math.sqrt(s) : 0; else L[i]![j] = L[j]![j]! > 0 ? s / L[j]![j]! : 0;
  }
  return L;
}
/** term i (>= 4): the last two variables by pbvnorm; gl: Gauss-Legendre product where two dimensions are left */
function term(b: number, C: number[][], i: number, tol: number, gl: boolean): number {
  const order = [i - 1, ...Array.from({ length: i - 1 }, (_, j) => j)];
  const L = chol(order.map((a) => order.map((c) => C[a]![c]!))), m = i - 2;
  const p = m, q = m + 1, sp = L[p]![p]!, sq = Math.hypot(L[q]![p]!, L[q]![q]!);
  if (!(sp > 1e-5 && sq > 1e-5) || L.some((r, k) => !(r[k]! > 1e-5))) return NaN;
  const rho = Math.max(-1, Math.min(1, L[q]![p]! / sq)), y = new Array<number>(m);
  const last = (): number => {
    let mp = 0, mq = 0; for (let k = 0; k < m; k++) { mp += L[p]![k]! * y[k]!; mq += L[q]![k]! * y[k]!; }
    return pbvnorm([(-b - mp) / sp, (-b - mq) / sq], [(b - mp) / sp, (b - mq) / sq], rho);
  };
  if (gl && m === 2) {
    // outer: Z_i over [b, inf); inner: y_1 over the interval of the second variable, both by panels of 10 points
    const phi = (x: number) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
    const ad = (f: (x: number) => number, edges: number[], eps: () => number): number => {
      const g = (a: number, c: number) => { const h = (c - a) / 2, mid = (a + c) / 2; let s = 0; for (let k = 0; k < 10; k++) s += GW[k]! * f(mid + h * GX[k]!); return s * h; };
      let tot = 0; const st = edges.slice(1).map((c, k) => ({ a: edges[k]!, c, v: g(edges[k]!, c), d: 0 })); const sc = st.reduce((s, e) => s + e.v, 0);
      while (st.length) { const e = st.pop()!, mid = (e.a + e.c) / 2, l = g(e.a, mid), r = g(mid, e.c); if (Math.abs(l + r - e.v) <= eps() * Math.max(sc, 1e-300) || e.d > 20) tot += l + r; else st.push({ a: e.a, c: mid, v: l, d: e.d + 1 }, { a: mid, c: e.c, v: r, d: e.d + 1 }); }
      return tot;
    };
    const w = 1 / Math.max(1, b);
    return ad((z) => { y[0] = z; const s = L[1]![0]! * z, l = L[1]![1]!; const A = Math.max(-9, (-b - s) / l), B = Math.min(9, (b - s) / l); if (!(A < B)) return 0;
      const n = Math.max(1, Math.ceil((B - A) / 4)); const e = Array.from({ length: n + 1 }, (_, k) => A + (B - A) * k / n);
      return phi(z) * ad((t) => { y[1] = t; stat.points++; return phi(t) * last(); }, e, () => tol / 10); }, [b, b + w, b + 3 * w, b + 8 * w, b + 20 * w, b + 40 * w], () => tol / 10);
  }
  const gen = [2, 3, 5, 7, 11, 13, 17, 19].slice(0, m).map((v) => Math.sqrt(v) % 1);
  let seed = 0x2545f491; const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  let N = 1009, est = NaN;
  for (let round = 0; round < 10; round++) {
    const vals: number[] = [];
    for (let s = 0; s < 10; s++) {
      const sh = gen.map(() => rand()); let acc = 0;
      for (let k = 1; k <= N; k++) {
        let f = 1;
        for (let j = 0; j < m && f > 0; j++) {
          let mu = 0; for (let t = 0; t < j; t++) mu += L[j]![t]! * y[t]!;
          const l = L[j]![j]!, A = ((j === 0 ? b : -b) - mu) / l, B = ((j === 0 ? Infinity : b) - mu) / l, up = A > 0;
          const ta = up ? hi(A) : lo(A), tc = up ? hi(B) : lo(B), wd = up ? ta - tc : tc - ta; f *= wd;
          if (!(f > 0)) { f = 0; break; }
          const x = Math.abs(2 * ((k * gen[j]! + sh[j]!) % 1) - 1), u = Math.max(up ? ta - x * wd : ta + x * wd, 1e-300);
          y[j] = up ? -qnorm(u) : qnorm(Math.min(u, 1 - 1e-16));
        }
        if (f > 0) acc += f * last();
      }
      vals.push(acc / N); stat.points += N;
    }
    const mean = vals.reduce((s, v) => s + v, 0) / 10, se = Math.sqrt(vals.reduce((s, v) => s + (v - mean) ** 2, 0) / 90); est = mean;
    if (2 * se <= tol * mean || mean === 0) return est;
    N *= 2;
  }
  stat.capped++; return est;
}
const GX = [-0.9739065285171717, -0.8650633666889845, -0.6794095682990244, -0.4333953941292472, -0.1488743389816312, 0.1488743389816312, 0.4333953941292472, 0.6794095682990244, 0.8650633666889845, 0.9739065285171717];
const GW = [0.0666713443086881, 0.1494513491505806, 0.219086362515982, 0.2692667193099963, 0.2955242247147529, 0.2955242247147529, 0.2692667193099963, 0.219086362515982, 0.1494513491505806, 0.0666713443086881];
export function newP(b: number, C: number[][], tol = 1e-6, gl = false): number {
  const k = Math.min(3, C.length); let q = pmaxAbsExceed(b, C.slice(0, k).map((r) => r.slice(0, k))) / 2;
  for (let i = 4; i <= C.length; i++) q += term(b, C, i, tol, gl);
  return Math.min(1, 2 * q);
}
const rules = new Map<number, { x: number[]; w: number[] }>();
/** Gauss-Legendre nodes by Newton's method on the Legendre recurrence */
function rule(n: number) {
  let r = rules.get(n); if (r) return r;
  const x = new Array<number>(n), w = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let z = Math.cos(Math.PI * (i + 0.75) / (n + 0.5)), dp = 0;
    for (let it = 0; it < 50; it++) { let p0 = 1, p1 = z; for (let k = 2; k <= n; k++) [p0, p1] = [p1, ((2 * k - 1) * z * p1 - (k - 1) * p0) / k]; dp = n * (z * p1 - p0) / (z * z - 1); const dz = p1 / dp; z -= dz; if (Math.abs(dz) < 1e-15) break; }
    x[i] = z; w[i] = 2 / ((1 - z * z) * dp * dp);
  }
  r = { x, w }; rules.set(n, r); return r;
}
/** term i by a product Gauss rule in the i - 2 outer variables, pbvnorm in the last two; the order raised until two agree */
function termC(b: number, C: number[][], i: number, tol: number, cap: number): number {
  const order = [i - 1, ...Array.from({ length: i - 1 }, (_, j) => j)];
  const L = chol(order.map((a) => order.map((c) => C[a]![c]!))), m = i - 2, p = m, q = m + 1, sp = L[p]![p]!, sq = Math.hypot(L[q]![p]!, L[q]![q]!);
  if (!(sp > 1e-5 && sq > 1e-5) || L.some((r, k) => !(r[k]! > 1e-5))) { stat.capped++; return NaN; }
  const rho = Math.max(-1, Math.min(1, L[q]![p]! / sq)), y = new Array<number>(m), top = Math.sqrt(b * b + 60);
  const level = (j: number, n: number): number => {
    if (j === m) { stat.points++; let mp = 0, mq = 0; for (let k = 0; k < m; k++) { mp += L[p]![k]! * y[k]!; mq += L[q]![k]! * y[k]!; } return pbvnorm([(-b - mp) / sp, (-b - mq) / sq], [(b - mp) / sp, (b - mq) / sq], rho); }
    let mu = 0; for (let t = 0; t < j; t++) mu += L[j]![t]! * y[t]!;
    const l = L[j]![j]!, A = j === 0 ? b : Math.max(-7.5, (-b - mu) / l), B = j === 0 ? top : Math.min(7.5, (b - mu) / l);
    if (!(A < B)) return 0;
    const { x, w } = rule(n), h = (B - A) / 2, c = (A + B) / 2; let s = 0;
    for (let k = 0; k < n; k++) { const z = c + h * x[k]!; y[j] = z; s += w[k]! * Math.exp(-z * z / 2) * level(j + 1, n); }
    return s * h / Math.sqrt(2 * Math.PI);
  };
  let before = NaN;
  for (const n of [12, 17, 24, 34, 48, 68, 96, 136, 192]) {
    if (n ** m > cap) break;
    const v = level(0, n); if (Math.abs(v - before) <= tol * v || v === 0) return v; before = v;
  }
  stat.capped++; return before;
}
export function newC(b: number, C: number[][], tol = 1e-7, cap = 3e6): number {
  const k = Math.min(3, C.length); let q = pmaxAbsExceed(b, C.slice(0, k).map((r) => r.slice(0, k))) / 2;
  for (let i = 4; i <= C.length; i++) q += termC(b, C, i, tol, cap);
  return Math.min(1, 2 * q);
}
/** as termC with options: orders, clip, cap; reports the last difference */
export const info = { rel: 0, n: 0 };
export function termD(b: number, C: number[][], i: number, tol: number, cap: number, clip: number, orders: number[], q0: number): number {
  const order = [i - 1, ...Array.from({ length: i - 1 }, (_, j) => j)];
  const L = chol(order.map((a) => order.map((c) => C[a]![c]!))), m = i - 2, p = m, q = m + 1, sp = L[p]![p]!, sq = Math.hypot(L[q]![p]!, L[q]![q]!);
  const rho = Math.max(-1, Math.min(1, L[q]![p]! / sq)), y = new Array<number>(m), top = Math.sqrt(b * b + clip * clip);
  const level = (j: number, n: number): number => {
    if (j === m) { stat.points++; let mp = 0, mq = 0; for (let k = 0; k < m; k++) { mp += L[p]![k]! * y[k]!; mq += L[q]![k]! * y[k]!; } return pbvnorm([(-b - mp) / sp, (-b - mq) / sq], [(b - mp) / sp, (b - mq) / sq], rho); }
    let mu = 0; for (let t = 0; t < j; t++) mu += L[j]![t]! * y[t]!;
    const l = L[j]![j]!, A = j === 0 ? b : Math.max(-clip, (-b - mu) / l), B = j === 0 ? top : Math.min(clip, (b - mu) / l);
    if (!(A < B)) return 0;
    const { x, w } = rule(n), h = (B - A) / 2, c = (A + B) / 2; let s = 0;
    for (let k = 0; k < n; k++) { const z = c + h * x[k]!; y[j] = z; s += w[k]! * Math.exp(-z * z / 2) * level(j + 1, n); }
    return s * h / Math.sqrt(2 * Math.PI);
  };
  let before = NaN;
  for (const n of orders) { if (!Number.isNaN(before) && n ** m > cap) { stat.capped++; break; } const v = level(0, n); info.rel = Math.abs(v - before) / (q0 + v); info.n = n; before = v; if (info.rel <= tol) break; }
  return before;
}
export function newD(b: number, C: number[][], tol: number, cap: number, clip: number, orders: number[]): number {
  let q = pmaxAbsExceed(b, C.slice(0, 3).map((r) => r.slice(0, 3))) / 2;
  for (let i = 4; i <= C.length; i++) q += termD(b, C, i, tol, cap, clip, orders, q);
  return Math.min(1, 2 * q);
}
