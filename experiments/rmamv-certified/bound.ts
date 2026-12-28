// The global maximum of a restricted likelihood with a proof, to count what rmaMv misses (log.ja.md).
// ll(theta) = const - (D + R) / 2, D = log|K'MK| concave and R = r'(K'MK)^-1 r convex in M, and M = V + sum theta_j A_j
// linear in theta. On a simplex D >= its interpolation at the vertices and R >= its tangent at the centroid, and the
// sum of the two is linear: its least value is at a vertex. Branch and bound over simplices.
export interface Problem { n: number; v: number[]; y: number[]; A: Float64Array[]; inside?: (vertices: number[][]) => boolean; feasible?: (t: number[]) => boolean; length?: (a: number[], b: number[]) => number }
export interface Part { D: number; R: number; g: number[] }

/** K (n x (n-1)), orthonormal and orthogonal to the constant (Helmert) */
export function prepare(p: Problem) {
  const { n } = p, q = n - 1;
  const K = Array.from({ length: q }, (_, j) => Float64Array.from({ length: n }, (_, i) => (i <= j ? 1 : i === j + 1 ? -(j + 1) : 0) / Math.sqrt((j + 1) * (j + 2))));
  const project = (f: (i: number, k: number) => number): Float64Array => {
    const out = new Float64Array(q * q), F = Array.from({ length: n }, (_, i) => Float64Array.from({ length: n }, (_, k) => f(i, k)));
    const FK = K.map((c) => F.map((r) => { let s = 0; for (let k = 0; k < n; k++) s += r[k]! * c[k]!; return s; }));
    for (let a = 0; a < q; a++) for (let b = 0; b <= a; b++) { let s = 0; for (let i = 0; i < n; i++) s += K[a]![i]! * FK[b]![i]!; out[a * q + b] = out[b * q + a] = s; }
    return out;
  };
  const V = project((i, k) => (i === k ? p.v[i]! : 0)), A = p.A.map((a) => project((i, k) => a[i * n + k]!));
  const r = K.map((c) => c.reduce((s, z, i) => s + z * p.y[i]!, 0)), L = new Float64Array(q * q), u = new Float64Array(q);
  const state = { evals: 0 };
  const part = (t: readonly number[], gradient: boolean): Part | null => {
    state.evals++;
    let D = 0;
    for (let i = 0; i < q; i++) for (let j = 0; j <= i; j++) {
      let s = V[i * q + j]!; for (let a = 0; a < A.length; a++) s += t[a]! * A[a]![i * q + j]!;
      for (let k = 0; k < j; k++) s -= L[i * q + k]! * L[j * q + k]!;
      if (i === j) { if (!(s > 0)) return null; D += Math.log(s); L[i * q + i] = Math.sqrt(s); } else L[i * q + j] = s / L[j * q + j]!;
    }
    let R = 0;
    for (let i = 0; i < q; i++) { let s = r[i]!; for (let k = 0; k < i; k++) s -= L[i * q + k]! * u[k]!; u[i] = s / L[i * q + i]!; R += u[i]! ** 2; }
    if (!gradient) return { D, R, g: [] };
    for (let i = q - 1; i >= 0; i--) { let s = u[i]!; for (let k = i + 1; k < q; k++) s -= L[k * q + i]! * u[k]!; u[i] = s / L[i * q + i]!; }
    return { D, R, g: A.map((a) => { let s = 0; for (let i = 0; i < q; i++) { let z = 0; for (let k = 0; k < q; k++) z += a[i * q + k]! * u[k]!; s -= u[i]! * z; } return s; }) };
  };
  return { part, state, value: (t: readonly number[]) => { const e = part(t, false); return e === null ? -Infinity : -(e.D + e.R) / 2; } };
}

interface Vertex { t: number[]; D: number }
interface Simplex { x: Vertex[]; upper: number }
class Heap {
  a: Simplex[] = [];
  push(s: Simplex): void { const a = this.a; a.push(s); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p]!.upper >= a[i]!.upper) break; [a[p], a[i]] = [a[i]!, a[p]!]; i = p; } }
  pop(): Simplex | undefined {
    const a = this.a, top = a[0], end = a.pop(); if (a.length === 0 || top === undefined) return top;
    a[0] = end!; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c]!.upper > a[m]!.upper) m = c; if (m === i) return top; [a[m], a[i]] = [a[i]!, a[m]!]; i = m; }
  }
}
const permutations = (d: number): number[][] => (d === 0 ? [[]] : permutations(d - 1).flatMap((p) => Array.from({ length: d }, (_, i) => [...p.slice(0, i), d - 1, ...p.slice(i)])));

/** The largest value over the union of the cells, within `gap`; `from`: a value already reached */
export function certified(pre: ReturnType<typeof prepare>, p: Problem, cells: [number, number][][], from: number, unit: number, gap: number, most: number) {
  const { part, state } = pre, start = state.evals, heap = new Heap(), known = new Map<string, Vertex>();
  let best = from, at: number[] | undefined;
  const look = (t: number[], e: Part | null): void => { if (e && (p.feasible?.(t) ?? true)) { const f = -(e.D + e.R) / 2; if (f > best) { best = f; at = t; } } };
  const vertex = (t: number[]): Vertex => { const key = t.join(); let z = known.get(key); if (!z) { const e = part(t, false); look(t, e); z = { t, D: e ? e.D : -Infinity }; known.set(key, z); } return z; };
  const add = (x: Vertex[]): void => {
    if (p.inside && !p.inside(x.map((z) => z.t))) return;
    const c = x[0]!.t.map((_, j) => x.reduce((s, z) => s + z.t[j]!, 0) / x.length), e = part(c, true);
    look(c, e);
    const upper = e ? Math.max(...x.map((z) => -(z.D + e.R + e.g.reduce((s, g, j) => s + g * (z.t[j]! - c[j]!), 0)) / 2)) : Infinity;
    if (upper > best + gap) heap.push({ x, upper });
  };
  for (const cell of cells) for (const order of permutations(cell.length)) {
    const t = cell.map((c) => c[0]), x = [vertex(t.slice())];
    for (const j of order) { t[j] = cell[j]![1]; x.push(vertex(t.slice())); }
    add(x);
  }
  for (;;) {
    const s = heap.pop();
    if (!s || s.upper <= best + gap) return { best, at, upper: best + gap, done: true, evals: state.evals - start };
    if (state.evals - start > most) return { best, at, upper: s.upper, done: false, evals: state.evals - start };
    let far = -1, a = 0, b = 1;
    for (let i = 0; i < s.x.length; i++) for (let j = 0; j < i; j++) {
      const l = p.length ? p.length(s.x[i]!.t, s.x[j]!.t) : s.x[i]!.t.reduce((m, z, q) => m + ((z - s.x[j]!.t[q]!) / (unit + Math.max(Math.abs(z), Math.abs(s.x[j]!.t[q]!)))) ** 2, 0);
      if (l > far) { far = l; a = i; b = j; }
    }
    const mid = vertex(s.x[a]!.t.map((z, q) => (z + s.x[b]!.t[q]!) / 2));
    add(s.x.map((z, i) => (i === a ? mid : z))); add(s.x.map((z, i) => (i === b ? mid : z)));
  }
}
