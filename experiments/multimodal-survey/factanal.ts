// node factanal.mjs <seed> <seconds> <out>: the default start of factanal, starts at the ends (one uniqueness at its bound: that
// variable is a factor; the others start from their partial covariance given it, Joreskog 1967's improper solutions), and 40 random starts
import { writeFileSync } from "node:fs";
import { factanal } from "../../src/descriptive/factanal.js";
import { solve } from "../../src/entries/linalg.js";
import { cor } from "../../src/index.js";
import { setWarningHandler } from "../../src/index.js";
setWarningHandler(() => {});
const [seed, seconds, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]!];
let state = seed * 15485863 % 2147483647; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
const rows: any[] = [], end = performance.now() + seconds * 1000, LOW = 0.005;
while (performance.now() < end) {
  const p = pick([5, 6, 8, 10]), q = pick([1, 2, 3]), n = pick([30, 60, 150, 400]), structure = pick(["simple", "mixed"]);
  if (((p - q) ** 2 - p - q) / 2 < 0) continue;
  // simple: each variable on one factor, loadings .4 to .9; mixed: random loadings
  const L = Array.from({ length: p }, (_, i) => Array.from({ length: q }, (_, j) => (structure === "simple" ? (i % q === j ? 0.4 + 0.5 * u() : 0) : u() < 0.6 ? 0.8 * z() : 0)));
  const sd = L.map((r) => (structure === "simple" ? Math.sqrt(1 - r.reduce((a, v) => a + v * v, 0)) : pick([0.4, 0.9])));
  const x = Array.from({ length: n }, () => { const f = Array.from({ length: q }, z); return L.map((r, i) => Number((r.reduce((s, v, j) => s + v * f[j]!, 0) + sd[i]! * z()).toFixed(4))); });
  const R = cor(x as any) as unknown as number[][];
  const fit = (start?: number[]): { f: number; psi: number[] } => { try { const r = factanal(null as any, q, { covmat: R, rotation: "none", ...(start ? { control: { start } } : {}) }); return { f: -(n / 2) * r.objective, psi: r.uniquenesses }; } catch { return { f: -Infinity, psi: [] }; } };
  const t0 = performance.now(), base = fit(), t1 = performance.now();
  const ends = R.map((_, j) => {
    const others = R.map((_, i) => i).filter((i) => i !== j), C = others.map((a) => others.map((b) => R[a]![b]! - R[a]![j]! * R[b]![j]!));
    const inv = solve(C as any) as unknown as number[][], start = new Array<number>(p).fill(LOW);
    others.forEach((i, k) => { start[i] = Math.min(1, Math.max(LOW, q > 1 ? (1 - (q - 1) / (2 * (p - 1))) / inv[k]![k]! : C[k]![k]!)); });
    return start;
  });
  const byEnds = ends.map(fit), t2 = performance.now(), plain = [0.1, 0.5, 0.9].map((v) => fit(new Array<number>(p).fill(v))), random = Array.from({ length: 40 }, () => fit(Array.from({ length: p }, () => 0.02 + 0.96 * u())));
  const top = (a: { f: number; psi: number[] }[]) => a.reduce((c, e) => (e.f > c.f ? e : c)), hey = (e: { psi: number[] }): number => e.psi.filter((v) => v <= LOW * 1.001).length;
  const E = top([base, ...byEnds]), P = top([base, ...plain]), B = top([E, P, ...random]);
  rows.push({ p, q, n, structure, base: base.f, ends: E.f, plain: P.f, r15: top([base, ...random.slice(0, 15)]).f, best: B.f, hBase: hey(base), hBest: hey(B), ms: t1 - t0, msEnds: t2 - t1, ...(B.f > E.f + 0.01 ? { R, psi: B.psi } : {}) });
}
writeFileSync(out, JSON.stringify(rows));
