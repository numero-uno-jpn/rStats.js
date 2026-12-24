// Data sets for test/fix1492-q10-loess.test.ts and test/fix1492-q12-loess.test.ts (and the scripts in experiments/fix1492/Q10
// and Q12, which run 1.49.1 on them)

export interface Case { name: string; x: number[] | number[][]; y: number[]; at: number[] | number[][]; options: { span: number; degree: 0 | 1 | 2; surface: "interpolate" | "direct"; normalize: boolean; weights?: number[] } }

const generator = (seed: number): { u: () => number; z: () => number } => {
  let s = (seed * 7919 + 12345) % 2147483647;
  const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) u();
  return { u, z: () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()) };
};
type Draw = (r: ReturnType<typeof generator>, i: number) => number;
const twoGroups = (gap: number): Draw => (r, i) => (i % 2 ? 0 : 1 + gap) + r.u();
const nearTies = (jitter: number): Draw => (r, i) => (i % 4) + jitter * r.u();

const one: Record<string, Draw> = {
  "ordinary, uniform": (r) => 10 * r.u(), "ordinary, normal": (r) => r.z(), "ordinary, even steps": (_, i) => i,
  "ties": (_, i) => i % 6, "dose ladder": (_, i) => [0, 0.01, 0.1, 1, 10, 100][i % 6]!,
  "near-ties, 1e-9": nearTies(1e-9), "near-ties, 1e-6": nearTies(1e-6), "near-ties, 1e-3": nearTies(1e-3), "near-ties, 1e-2": nearTies(1e-2),
  "two groups, gap 5": twoGroups(5), "two groups, gap 100": twoGroups(100), "two groups, gap 1000": twoGroups(1000), "two groups, gap 1e6": twoGroups(1e6),
  "a small group and a gap": (r, i) => (i > 4 ? 0 : 500) + r.u(), "three groups": (r, i) => [0, 100, 5000][i % 3]! + r.u(),
  "exponential": (r) => -Math.log(r.u()), "lognormal": (r) => Math.exp(1.5 * r.z()), "lognormal, sd 2.5": (r) => Math.exp(2.5 * r.z()), "1/u": (r) => 1 / r.u(),
  "one far outlier": (r, i) => (i ? r.u() : 1000), "an outlier between two groups": (r, i) => (i ? (i % 2 ? 0 : 1000) + r.u() : 400),
};
const several: Record<string, (r: ReturnType<typeof generator>, i: number) => number[]> = {
  "two predictors": (r) => [10 * r.u(), 5 * r.u()], "two predictors, doses": (r, i) => [10 * r.u(), i % 3], "two predictors, near-ties": (r, i) => [10 * r.u(), (i % 3) + 1e-4 * r.u()],
  "two predictors, collinear": (r) => { const t = 10 * r.u(); return [t, t + 0.01 * r.z()]; }, "two predictors, skewed": (r) => [Math.exp(2 * r.z()), Math.exp(r.z())],
  "three predictors, collinear": (r) => { const t = 10 * r.u(); return [t, t + 0.01 * r.z(), t + 0.01 * r.z()]; },
};

/** For each kind: degrees 1 and 2, y with noise (a curve in every group) and on a line, both surfaces */
export function cases(): Record<string, Case[]> {
  const out: Record<string, Case[]> = {};
  const add = (kind: string, seed: number, surface: "interpolate" | "direct", draw: (r: ReturnType<typeof generator>, i: number) => number[]): void => {
    const degree = seed % 2 ? 2 : 1, r = generator(seed * 31 + degree), n = 45;
    const X = Array.from({ length: n }, (_, i) => draw(r, i)), a = X.map((v) => v[0]!), order = a.slice().sort((p, q) => p - q);
    const y = a.map((v, i) => (seed > 4 ? 20 + (20 * (v - order[0]!)) / (order[n - 1]! - order[0]!) + (X[i]![1] ?? 0) : 20 + 10 * Math.sin((5 * order.indexOf(v)) / n) + 0.5 * r.z()));
    const between = X[0]!.length === 1 ? order.slice(1).flatMap((v, i) => (i % 2 ? [] : [0.1, 0.5, 0.9].map((t) => [order[i]! + t * (v - order[i]!)]))) : X.slice(1).map((v, i) => v.map((c, j) => (c + X[i]![j]!) / 2));
    const plain = (rows: number[][]): number[] | number[][] => (rows[0]!.length === 1 ? rows.map((v) => v[0]!) : rows);
    (out[kind] ??= []).push({ name: `${kind}, ${surface} ${seed}`, x: plain(X), y, at: plain(between), options: { span: [0.3, 0.75, 0.5][seed % 3]!, degree, surface, normalize: false } });
  };
  for (const [kind, draw] of Object.entries(one)) for (let seed = 1; seed <= 6; seed++) for (const surface of ["interpolate", "direct"] as const) add(kind, seed, surface, (r, i) => [draw(r, i)]);
  for (const [kind, draw] of Object.entries(several)) for (let seed = 1; seed <= 6; seed++) add(kind, seed, "direct", draw);
  return out;
}

/** 10%-trimmed standard deviation, 1 where the values kept are equal */
function trimmed(v: readonly number[]): number {
  const s = v.slice().sort((a, b) => a - b), t = Math.ceil(0.1 * s.length), kept = s.slice(t, s.length - t);
  if (kept[0] === kept[kept.length - 1]) return 1;
  const mean = kept.reduce((a, b) => a + b, 0) / kept.length;
  return Math.sqrt(kept.reduce((a, b) => a + (b - mean) ** 2, 0) / (kept.length - 1));
}

/** Values of a predictor that differ by 1e-13 of the largest are one value for loess: x with each of them the smallest */
export function merged(x: readonly number[]): number[] {
  const order = x.map((_, i) => i).sort((a, b) => x[a]! - x[b]!), out = x.slice(), lo = x[order[0]!]!, hi = x[order[order.length - 1]!]!;
  const tolerance = Math.min(1e-13 * Math.max(Math.abs(lo), Math.abs(hi)), 1e-9 * (hi - lo));
  let first = lo;
  for (const i of order) { if (x[i]! - first > tolerance) first = x[i]!; out[i] = hi - first <= tolerance ? hi : first; }
  return out;
}

/** x0 as predictLoess takes it: the observation of merged data `x` that differs from it by rounding only, else x0 */
export function snapped(x: readonly number[], x0: number): number {
  const lo = Math.min(...x), hi = Math.max(...x), tolerance = Math.min(1e-13 * Math.max(Math.abs(lo), Math.abs(hi)), 1e-9 * (hi - lo));
  return x.find((v) => Math.abs(v - x0) <= tolerance) ?? x0;
}

/**
 * The local least squares fit at x0, the sum of the absolute weights of y in it and their norm (Infinity if it is not determined).
 * A point whose distance is the bandwidth up to the rounding of x has weight 0
 */
export function exactLocal({ x, y, options: { span, degree, normalize, weights } }: Pick<Case, "x" | "y" | "options">, at: number | number[]): { value: number; growth: number; norm: number } {
  const X = (x as readonly (number | number[])[]).map((v) => (typeof v === "number" ? [v] : v)), x0 = typeof at === "number" ? [at] : at, p = x0.length;
  const scale = x0.map((_, j) => (normalize && p > 1 ? trimmed(X.map((r) => r[j]!)) : 1));
  const d = X.map((r) => Math.hypot(...r.map((v, j) => (v - x0[j]!) / scale[j]!))), sorted = d.slice().sort((a, b) => a - b);
  const h = span > 1 ? sorted[y.length - 1]! * span ** (1 / p) : sorted[Math.floor(y.length * span + 1e-5) - 1]!;
  const rounding = 1e-15 * x0.reduce((s, _, j) => s + Math.max(...X.map((r) => Math.abs(r[j]!))) / scale[j]!, 0);
  const w = d.map((v, i) => (h === 0 ? (v === 0 ? 1 : 0) : v < h * (1 - 1e-12) && h - v > rounding ? (1 - (v / h) ** 3) ** 3 : 0) * (weights?.[i] ?? 1)), used = w.flatMap((v, i) => (v > 0 ? [i] : []));
  if (used.length === 0) return { value: NaN, growth: Infinity, norm: Infinity };
  const total = used.reduce((s, i) => s + w[i]!, 0), mid = x0.map((_, j) => used.reduce((s, i) => s + w[i]! * X[i]![j]!, 0) / total);
  const spread = mid.map((m, j) => Math.max(...used.map((i) => Math.abs(X[i]![j]! - m))) || 1);
  const basis = (r: readonly number[]): number[] => { const t = r.map((v, j) => (v - mid[j]!) / spread[j]!); return [1, ...(degree > 0 ? t : []), ...(degree === 2 ? t.flatMap((v, j) => t.slice(j).map((u) => u * v)) : [])]; };
  const Z = used.map((i) => basis(X[i]!)), root = used.map((i) => Math.sqrt(w[i]!)), Q: number[][] = [], row = used.map(() => 0), e = basis(x0);
  // the value at x0 of every orthogonal column, by the steps that make the column orthogonal
  const values: number[] = [];
  for (let j = 0; j < e.length; j++) {
    let q = Z.map((z, i) => z[j]! * root[i]!), v = e[j]!;
    const whole = Math.hypot(...q);
    for (let pass = 0; pass < 2; pass++) Q.forEach((b, a) => { const t = b.reduce((s, c, i) => s + c * q[i]!, 0); q = q.map((c, i) => c - t * b[i]!); v -= t * values[a]!; });
    const left = Math.hypot(...q);
    if (!(left > 1e-9 * whole)) return { value: NaN, growth: Infinity, norm: Infinity };
    Q.push(q.map((c) => c / left)); values.push(v / left);
    row.forEach((_, i) => { row[i]! += (v / left) * Q[j]![i]! * root[i]!; });
  }
  return { value: row.reduce((s, l, i) => s + l * y[used[i]!]!, 0), growth: row.reduce((s, l) => s + Math.abs(l), 0), norm: Math.hypot(...row) };
}

type Random = ReturnType<typeof generator> & { pick: <T>(a: readonly T[]) => T };
type Maker = (r: Random, n: number) => (number | number[])[];
const each = (draw: (r: Random, i: number, n: number) => number | number[]): Maker => (r, n) => Array.from({ length: n }, (_, i) => draw(r, i, n));
const groups = (gap: number): Maker => each((r) => (r.u() < 0.5 ? 0 : 1 + gap) + r.u());
/** Doses in unequal numbers, each value off by up to jitter / 2, or read to some decimals */
const doses = (jitter: number, decimals = 15): Maker => (r, n) => {
  const at = [0, 1, 2, 3, 4, 5, 7, 10].slice(0, 4 + Math.floor(5 * r.u()));
  return Array.from({ length: n }, () => +(r.pick(at) + jitter * (r.u() - 0.5)).toFixed(decimals));
};
const steps = (from: number, step: number): Maker => (r, n) => { const k = r.pick([6, 9, 13, 20]); return Array.from({ length: n }, () => from + step * Math.floor(k * r.u())); };

/** The kinds of predictors of the reviews (experiments/review4/round1 to round5), by name; a digit first: that many predictors */
export const kinds: Record<string, Maker> = {
  "uniform": each((r) => 10 * r.u()), "normal": each((r) => r.z()), "even steps": each((_, i) => i), "bimodal": each((r) => (r.u() < 0.5 ? 0 : 4) + r.z()), "exponential": each((r) => -Math.log(r.u())),
  "ties": doses(0), "dose ladder": each((r) => r.pick([0, 0.01, 0.1, 1, 10, 100])), "0/1": each((r) => (r.u() < 0.4 ? 1 : 0)),
  ...Object.fromEntries([1e-10, 1e-9, 1e-8, 1e-7, 1e-6, 1e-5, 1e-4, 1e-3, 1e-2, 1e-1].map((j) => [`near-ties ${j.toExponential()}`, doses(j)])),
  "read to 3 decimals": doses(2e-3, 3), "read to 5 decimals": doses(2e-5, 5),
  "years, 0.1": steps(2000, 0.1), "years, 0.02": steps(500, 0.02), "years, 1/12": steps(1990, 1 / 12),
  ...Object.fromEntries([5, 30, 100, 300, 1000, 1e6].map((g) => [`two groups, gap ${g}`, groups(g)])),
  "three groups": each((r) => r.pick([0, 100, 5000]) + r.u()), "small group": each((r, i, n) => (i < n - 5 ? 0 : 500) + r.u()),
  ...Object.fromEntries([1, 1.5, 2, 2.5].map((sd) => [`lognormal ${sd}`, each((r) => Math.exp(sd * r.z()))])), "1/u": each((r) => 1 / r.u()),
  "one far outlier": each((r, i) => (i ? r.u() : 1000)), "outlier between": each((r, i) => (i ? (i % 2 ? 0 : 1000) + r.u() : 400)),
  "2, continuous": each((r) => [10 * r.u(), 5 * r.u()]), "2, doses": each((r) => [10 * r.u(), r.pick([0, 1, 2])]), "2, 0/1": each((r) => [10 * r.u(), r.u() < 0.5 ? 1 : 0]), "2, 0/1, rare": each((r) => [10 * r.u(), r.u() < 0.1 ? 1 : 0]),
  "2, near-ties": each((r) => [10 * r.u(), r.pick([0, 1, 2]) + 1e-4 * r.u()]), "2, collinear": each((r) => { const t = 10 * r.u(); return [t, t + 0.003 * r.z()]; }),
  "2, skewed": each((r) => [Math.exp(2 * r.z()), Math.exp(r.z())]), "2, years": each((r) => [2000 + 0.1 * Math.floor(12 * r.u()), 0.1 * Math.floor(8 * r.u())]),
  "3, continuous": each((r) => [r.u(), r.z(), 5 * r.u()]), "3, 0/1": each((r) => [r.z(), r.u() < 0.4 ? 1 : 0, r.u()]), "4, continuous": each((r) => [r.u(), r.z(), 5 * r.u(), r.u()]),
};

/** A random fit of a kind: n, degree, span, weights and mean by the seed; undefined where the draw gives no fit */
export function randomCase(make: Maker, seed: number): Case | undefined {
  const g = generator(seed * 31 + 7), r: Random = { ...g, pick: (a) => a[Math.floor(g.u() * a.length)]! };
  let X = make(r, r.pick([12, 20, 30, 45]));
  const n = X.length, p = typeof X[0] === "number" ? 1 : X[0]!.length;
  if (p === 1) X = merged(X as number[]);
  const a = X.map((v) => (typeof v === "number" ? v : v[0]!)), order = [...new Set(a)].sort((u, v) => u - v), lo = order[0]!, width = order[order.length - 1]! - lo;
  const degree = r.pick<0 | 1 | 2>(p > 2 ? [0, 1, 1] : [0, 1, 1, 2, 2, 2]), span = r.pick(p > 1 ? [0.6, 0.75, 1, 1.5] : [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.75, 0.75, 1, 2]);
  const surface = r.u() < 0.85 ? "interpolate" : "direct", weights = r.u() < 0.15 ? X.map(() => r.pick([0, 0.5, 1, 1, 2])) : undefined, mean = r.pick(["curve", "curve", "line", "steep"]);
  if (order.length < 2 || Math.floor(n * span + 1e-5) < 1 || (weights !== undefined && !weights.some((v) => v > 0))) return undefined;
  const y = X.map((v, i) => 30 + (typeof v === "number" ? 0 : v[1]!) + (mean === "line" && p === 1 ? 0 : r.z())
    + (mean === "curve" ? 8 * Math.sin((5 * order.indexOf(a[i]!)) / order.length) : ((mean === "line" ? -5 : 60) * (a[i]! - lo)) / width));
  const at = p === 1
    ? order.slice(1).flatMap((v, i) => [0.001, 0.1, 0.5, 0.9].map((f) => order[i]! + f * (v - order[i]!))).filter(() => r.u() < 7.5 / order.length).map((v) => snapped(a, v))
    : Array.from({ length: 15 }, () => { const u = r.pick(X as number[][]), w = r.pick(X as number[][]); return u.map((v, j) => (v + w[j]!) / 2); });
  return { name: `${degree}, span ${span}, ${surface}${weights === undefined ? "" : ", weights"}, seed ${seed}`, x: X as number[] | number[][], y, at: at as number[] | number[][], options: { span, degree, surface, normalize: true, ...(weights === undefined ? {} : { weights }) } };
}
