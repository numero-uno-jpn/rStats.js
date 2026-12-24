import { describe, expect, it } from "vitest";
import { nls } from "../src/entries/regression.js";

// Review 4, round 2, robustord N2 and N3 (experiments/fix1492/Q3/log.md). No reference is needed: with b held, a and c are
// a bounded linear least-squares problem, so the least sum of squares over the box is found by a scan of b.
type Box = [number, number];
const least = (x: number[], y: number[], w: number[], b: number, a: Box, c: Box): number => {
  const g = x.map((v) => Math.exp(-b * v)), sum = (f: (i: number) => number): number => x.reduce((s, _, i) => s + w[i]! * f(i), 0);
  const cut = (v: number, [lo, hi]: Box): number => Math.min(hi, Math.max(lo, v));
  const ss = (p: number, q: number): number => sum((i) => (y[i]! - p * g[i]! - q) ** 2);
  const s = sum(() => 1), sg = sum((i) => g[i]!), sgg = sum((i) => g[i]! ** 2), sy = sum((i) => y[i]!), sgy = sum((i) => g[i]! * y[i]!);
  const a0 = (s * sgy - sg * sy) / (s * sgg - sg * sg), c0 = (sy - a0 * sg) / s;
  if (cut(a0, a) === a0 && cut(c0, c) === c0) return ss(a0, c0);
  return Math.min(...a.filter(Number.isFinite).map((p) => ss(p, cut((sy - p * sg) / s, c))), ...c.filter(Number.isFinite).map((q) => ss(cut((sgy - q * sg) / sgg, a), q)));
};
const scan = (x: number[], y: number[], w: number[], b: Box, a: Box, c: Box): number => {
  let [lo, hi] = b;
  for (let pass = 0; pass < 6; pass++) {
    const at = Array.from({ length: 2001 }, (_, i) => lo + ((hi - lo) * i) / 2000);
    const s = at.map((v) => least(x, y, w, v, a, c)), k = s.indexOf(Math.min(...s));
    [lo, hi] = [at[Math.max(0, k - 1)]!, at[Math.min(2000, k + 1)]!];
  }
  return least(x, y, w, (lo + hi) / 2, a, c);
};

describe("nls port within bounds (1.49.2, N2)", () => {
  const x = [0.5603765678359196, 1.485102668683976, 2.5729309421032664, 3.5285763830412176, 4.404860288021155, 5.478333455487154];
  const y = [2.98423256508521, 3.7276600061743563, 2.152099696286974, 2.8552620870082412, 2.4447015284711675, 1.5324814191994682], w = [4, 3, 2, 4, 2, 1];
  const want = scan(x, y, w, [0.05, 0.45], [-Infinity, 3.6], [-Infinity, 0.6]);
  it.each([{ a: 3.6, b: 0.45, c: 0.6 }, { a: 3, b: 0.2, c: 0.3 }, { a: 2, b: 0.3, c: 0.5 }])("reaches the one minimum from %j", (start) => {
    const fit = nls("y ~ a*exp(-b*x)+c", { x, y, w }, { algorithm: "port", weights: "w", start,
      lower: { a: -Infinity, b: 0.05, c: -Infinity }, upper: { a: 3.6, b: 0.45, c: 0.6 } });
    expect(Math.abs(fit.deviance / want - 1)).toBeLessThan(1e-9);
    expect(fit.converged).toBe(true);
  });

  it("returns at a corner only where the sum of squares rises to every side (N3)", () => {
    const x3 = [0.4810041352640837, 0.9392583267763257, 1.3484906545141713, 2.077638317970559, 2.4768390516983345, 3.085871307691559,
      3.5083003998734057, 3.90656124795787, 4.407366232736967, 5.025796217867173, 5.329786029527895, 5.993322493438609];
    const y3 = [37803.63300341018, 35732.21429372857, 29425.408798433553, 22261.733088611745, 24049.127853640824, 20461.7184694679,
      20276.430418645436, 12183.415462515706, 15663.053564955952, 18005.60819332865, 13135.94184205036, 13214.284548667776];
    const one = x3.map(() => 1), a: Box = [60000, Infinity], c: Box = [-Infinity, 3000];
    const fit = nls("y ~ a*exp(-b*x)+c", { x: x3, y: y3 }, { algorithm: "port", start: { a: 60000, b: 0.5, c: 3000 },
      lower: { a: 60000, b: 0.05, c: -Infinity }, upper: { a: Infinity, b: 8, c: 3000 } });
    const b = fit.coefficients.b!;
    for (const step of [-1e-4, 1e-4]) expect(least(x3, y3, one, b + step, a, c)).toBeGreaterThan(fit.deviance);
  });
});
