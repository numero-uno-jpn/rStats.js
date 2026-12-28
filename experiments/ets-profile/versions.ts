// ets of 1.51.1 against this version on random series: node versions.mjs <part> <seconds> <outlier|plain|zzz> <out.json>
//   esbuild versions.ts --bundle --format=esm --platform=node --alias:OLD=<worktree of 1.51.1>/src/timeseries/ets.ts
import { writeFileSync } from "node:fs";
import { ets as old } from "OLD";
import { ets } from "../../src/timeseries/ets.ts";
const part = +process.argv[2]!, limit = +process.argv[3]! * 1000, mode = process.argv[4]!;
let s = 70921 + part * 80021; for (let i = 0; i < 20; i++) s = (s * 48271) % 2147483647;
const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647, g = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const pick = <T,>(v: readonly T[]): T => v[Math.floor(u() * v.length)]!, rows: unknown[] = [], T0 = Date.now();
while (Date.now() - T0 < limit) {
  const m = mode === "zzz" ? pick([1, 4, 12]) : pick([1, 1, 1, 4, 4, 12]), kind = pick(["level", "trend", "walk"]), n = (m === 12 ? 30 : 14) + Math.floor(u() * (mode === "zzz" ? 80 : 26));
  let l = 100; const A = Array.from({ length: m }, () => 4 * g());
  const y = Array.from({ length: n }, (_, t) => { if (kind === "walk") l += 3 * g(); return +((kind === "trend" ? l + 1.5 * t : l) + (m > 1 ? A[t % m]! : 0) + 3 * g()).toFixed(2); });
  if (mode === "outlier") for (let q = u() < 0.8 ? 1 : 2; q > 0; q--) y[Math.floor(u() * n)]! *= pick([3, 10, 100]);
  if (!y.every((v) => v > 0)) continue;
  const model = mode === "zzz" ? "ZZZ" : (mode === "outlier" ? "M" : pick(["A", "M"])) + pick(["N", "A", "A"]) + (m > 1 ? "A" : "N"), damped = model[1] === "A" ? u() < 0.4 : undefined;
  const o = { frequency: m, model, ...(damped === undefined ? {} : { damped }) };
  const run = (f: typeof ets): [ReturnType<typeof ets> | null, number] => { const t = performance.now(); let r = null; try { r = f(y, o); } catch { /* none */ } return [r, performance.now() - t]; };
  const [a, ta] = run(old), [b, tb] = run(ets), v = (r: ReturnType<typeof ets> | null): number | null => (r === null ? null : mode === "zzz" ? -r.aicc / 2 : r.loglik);
  rows.push({ kind, m, n, model: model + (damped ? "d" : ""), now: v(a), trial: v(b), dense: null, ms: [ta, tb], err: "", y, par: [a?.par, b?.par], method: [a?.method, b?.method] });
}
writeFileSync(process.argv[5]!, JSON.stringify(rows));
