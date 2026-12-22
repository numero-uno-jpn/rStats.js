import { wilcoxTest as w } from "../../../src/index.js";
const seq = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const rounded = (n: number, shift: number): number[] => seq(1, n).map((i) => Math.round(10 * Math.sin(i * 1.7) + shift) / 2);
for (const [n, ci] of [[1000, 1]] as const) {
  const t = Date.now();
  try { const r = n === 3000 ? w(rounded(n, 1), { exact: true }) : w(rounded(n, 1), rounded(n, 0), { exact: true, confInt: !!ci }); console.log(n, ci, "ok", r.pValue, Date.now() - t); } catch (e) { console.log(n, ci, "threw", String(e).slice(0, 60), Date.now() - t); }
}
