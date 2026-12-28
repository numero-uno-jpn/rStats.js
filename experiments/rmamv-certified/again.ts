// The kept three-component fits of measure.ts once more with src/: node again.mjs <seed> <seconds> <components>, 1.51.1 (OLD) against src
import { rmaMv } from "../../src/entries/tests.js";
import { rmaMv as old } from "OLD";
const [seed, seconds, d] = process.argv.slice(2).map(Number) as [number, number, number];
let state = seed * 7919 + 13; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const end = performance.now() + seconds * 1000; let n = 0, up = 0, down = 0, same = 0, big = 0, t = [0, 0];
while (performance.now() < end) {
  const k = 8 + Math.floor(u() * 25), f = Array.from({ length: d - 1 }, () => { const g = 3 + Math.floor(u() * 5); return Array.from({ length: k }, () => `l${Math.floor(u() * g)}`); }), eff = f.map((c) => { const e: Record<string, number> = {}, s = [0, 0.3, 0.8][Math.floor(u() * 3)]!; return c.map((l) => (e[l] ??= s * z())); });
  if (f.some((c) => new Set(c).size < 2)) continue;
  const v = Array.from({ length: k }, () => 0.05 * Math.exp((u() < 0.3 ? 2.5 : 0.8) * z())), y = v.map((e, i) => eff.reduce((s, c) => s + c[i]!, 0) + Math.sqrt(e) * z() + (u() < 0.3 ? 0.3 * z() : 0)); if (u() < 0.6) y[0]! += 4;
  const o = { random: [...f.map((_, j) => `~ 1 | f${j}`), "~ 1 | w"], data: { ...Object.fromEntries(f.map((c, j) => [`f${j}`, c])), w: y.map((_, i) => `r${i}`) } } as never;
  const t0 = performance.now(), a = old(y, v, o), t1 = performance.now(), b = rmaMv(y, v, o), t2 = performance.now();
  const g = b["fit.stats"].REML.ll - a["fit.stats"].REML.ll; n++; t[0]! += t1 - t0; t[1]! += t2 - t1; if (g > 1e-6) up++; if (g > 0.1) big++; if (g < -1e-6) down++; if (JSON.stringify(a.sigma2) === JSON.stringify(b.sigma2)) same++;
}
console.log(`${d} components, seed ${seed}: fits ${n}, higher ${up} (by > .1: ${big}), lower ${down}, the same bits ${same}, ms ${(t[0]! / n).toFixed(1)} -> ${(t[1]! / n).toFixed(1)}`);
