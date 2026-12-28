// omega's minres loadings and polychor's correlation against many starts / a grid
import { omega, polychor, setWarningHandler, optim, pnorm, qnorm, eigen, cor } from "../../src/index.js"; import { pmvnorm } from "../../src/index.js"; setWarningHandler(() => {});
let state = Number(process.argv[3]) * 6700417 % 2147483647; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647, z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!, times = <T,>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
const T: number[] = []; const gaps: { gap: number; label: string }[] = [], errors: Record<string, number> = {}; const until = Date.now() + 40000;
while (Date.now() < until) try {
  if (process.argv[2] === "omega") {
    const p = pick([6, 8, 10]), q = pick([2, 3]), n = pick([40, 100, 300]), L = times(p, () => times(q, () => (u() < 0.6 ? 0.8 * z() : 0)));
    const x = times(n, () => { const g = z(), f = times(q, z); return L.map((r) => 0.4 * g + r.reduce((s, v, j) => s + v * f[j]!, 0) + pick([0.4, 0.9]) * z()); });
    const R = times(p, (i) => times(p, (j) => (i === j ? 1 : cor(x.map((r) => r[i]!), x.map((r) => r[j]!)) as number)));
    const off = (M: number[][]): number => { let s = 0; for (let i = 0; i < p; i++) for (let j = 0; j < i; j++) s += (R[i]![j]! - M[i]!.reduce((t, v, k) => t + v * M[j]![k]!, 0)) ** 2; return s; };
    const t0 = performance.now(); const now = off(omega(x, { nfactors: q }).orthog);
    T.push(performance.now() - t0); const obj = (psi: number[]): number => { const E = eigen(R.map((r, i) => r.map((v, j) => (i === j ? 1 - psi[i]! : v))), { symmetric: true }); return off(E.vectors!.map((r) => times(q, (k) => r[k]! * Math.sqrt(Math.max(0, E.values[k]!))))); };
    let best = Infinity; for (let s = 0; s < 10; s++) best = Math.min(best, optim(times(p, () => 0.05 + 0.9 * u()), obj, { method: "L-BFGS-B", lower: 0.005, upper: 1, control: { factr: 1e5 } }).value);
    gaps.push({ gap: now - best, label: p + "," + q + " n" + n + " " + now.toExponential(3) + " " + best.toExponential(3) });
  } else {
    const r = pick([2, 3, 5]), c = pick([2, 3, 4]), n = pick([10, 30, 200]), rho = 2 * u() - 1, cut = (v: number, k: number): number => Math.min(k - 1, Math.floor(pnorm(v) * k));
    const t = times(r, () => new Array<number>(c).fill(0)); times(n, () => { const a = z(), b = rho * a + Math.sqrt(1 - rho * rho) * z(); t[cut(a, r)]![cut(b, c)]!++; });
    if (t.some((w) => w.every((v) => v === 0)) || times(c, (j) => t.every((w) => w[j] === 0)).some(Boolean)) continue;
    const cum = (w: number[]): number[] => { let s = 0; return [-Infinity, ...w.slice(0, -1).map((v) => qnorm((s += v) / n)), Infinity]; }, rc = cum(t.map((w) => w.reduce((a, b) => a + b, 0))), cc = cum(times(c, (j) => t.reduce((s, w) => s + w[j]!, 0)));
    // (cell probabilities by a one-dimensional integral over the first variable)
    const ll = (h: number): number => { const s = Math.sqrt(1 - h * h); let v = 0; for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) if (t[i]![j]! > 0) { const a = Math.max(-8, rc[i]!), b = Math.min(8, rc[i + 1]!), m = 400, d = (b - a) / m; let I = 0; for (let k = 0; k < m; k++) { const q = a + (k + 0.5) * d; I += Math.exp(-q * q / 2) * (pnorm((cc[j + 1]! - h * q) / s) - pnorm((cc[j]! - h * q) / s)); } v += t[i]![j]! * Math.log(Math.max(1e-300, I * d / Math.sqrt(2 * Math.PI))); } return v; };
    const est = polychor(t).rho, now = ll(Math.max(-0.995, Math.min(0.995, est))); let best = -Infinity, at = 0; for (let h = -0.99; h <= 0.99; h += 0.03) { const v = ll(h); if (v > best) { best = v; at = h; } }
    gaps.push({ gap: best - now, label: r + "x" + c + " n" + n + " rho " + est + " grid " + at.toFixed(2) });
  }
} catch (e) { const m = (e as Error).message.slice(0, 80); errors[m] = (errors[m] ?? 0) + 1; }
gaps.sort((a, b) => b.gap - a.gap); console.log(process.argv[2], gaps.length, ">1e-5:", gaps.filter((g) => g.gap > 1e-5).length, ">1e-3:", gaps.filter((g) => g.gap > 1e-3).length, JSON.stringify(errors), "ms", (T.reduce((a, b) => a + b, 0) / T.length).toFixed(2)); for (const g of gaps.slice(0, 12)) console.log("  ", g.gap.toExponential(2), g.label);
