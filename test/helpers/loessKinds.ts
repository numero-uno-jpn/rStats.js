// Data sets for test/fix1492-q10-loess.test.ts (and experiments/fix1492/Q10/fixture.mjs, which ran 1.49.1 on them)

export interface Case { name: string; x: number[] | number[][]; y: number[]; at: number[] | number[][]; options: { span: number; degree: 0 | 1 | 2; surface: "interpolate" | "direct"; normalize: boolean } }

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

/** The local least squares fit at x0 and the sum of the absolute weights of y in it (Infinity if it is not determined) */
export function exactLocal({ x, y, options: { span, degree } }: Case, at: number | number[]): { value: number; growth: number } {
  const X = (x as readonly (number | number[])[]).map((v) => (typeof v === "number" ? [v] : v)), x0 = typeof at === "number" ? [at] : at;
  const d = X.map((r) => Math.hypot(...r.map((v, j) => v - x0[j]!))), h = d.slice().sort((a, b) => a - b)[Math.floor(y.length * span + 1e-5) - 1]!;
  const w = d.map((v) => (v < h * (1 - 1e-12) ? (1 - (v / h) ** 3) ** 3 : 0)), used = w.flatMap((v, i) => (v > 0 ? [i] : []));
  if (used.length === 0) return { value: NaN, growth: Infinity };
  const total = used.reduce((s, i) => s + w[i]!, 0), mid = x0.map((_, j) => used.reduce((s, i) => s + w[i]! * X[i]![j]!, 0) / total);
  const spread = mid.map((m, j) => Math.max(...used.map((i) => Math.abs(X[i]![j]! - m))) || 1);
  const basis = (r: readonly number[]): number[] => { const t = r.map((v, j) => (v - mid[j]!) / spread[j]!); return [1, ...t, ...(degree === 2 ? t.flatMap((v, j) => t.slice(j).map((u) => u * v)) : [])]; };
  const Z = used.map((i) => basis(X[i]!)), root = used.map((i) => Math.sqrt(w[i]!)), Q: number[][] = [], row = used.map(() => 0), e = basis(x0);
  // the value at x0 of every orthogonal column, by the steps that make the column orthogonal
  const values: number[] = [];
  for (let j = 0; j < e.length; j++) {
    let q = Z.map((z, i) => z[j]! * root[i]!), v = e[j]!;
    const whole = Math.hypot(...q);
    for (let pass = 0; pass < 2; pass++) Q.forEach((b, a) => { const t = b.reduce((s, c, i) => s + c * q[i]!, 0); q = q.map((c, i) => c - t * b[i]!); v -= t * values[a]!; });
    const left = Math.hypot(...q);
    if (!(left > 1e-9 * whole)) return { value: NaN, growth: Infinity };
    Q.push(q.map((c) => c / left)); values.push(v / left);
    row.forEach((_, i) => { row[i]! += (v / left) * Q[j]![i]! * root[i]!; });
  }
  return { value: row.reduce((s, l, i) => s + l * y[used[i]!]!, 0), growth: row.reduce((s, l) => s + Math.abs(l), 0) };
}
