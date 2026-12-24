// node wilcox-compare.mjs old new : bits of wilcoxTest, wilcoxTOST and ansariTest with intervals, by size of the data
import { resolve } from "node:path";
const [o, n] = await Promise.all(process.argv.slice(2, 4).map((p) => import(resolve(p))));
o.setWarningHandler(() => {}); n.setWarningHandler(() => {});
let u = 9; const R = () => (u = (u * 16807) % 2147483647) / 2147483647, N = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const run = (m, f) => { try { return JSON.stringify(f(m), (_, t) => typeof t === "number" ? String(t) : t); } catch (e) { return `error: ${e.message}`; } };
const stat = {};
for (let set = 0; set < 1200; set++) {
  const len = [6, 10, 20, 60][set % 4], sd = [0.005, 0.02, 0.3, 1, 5, 100, 1e4][set % 7], digits = [0, 1, 3, 12][set % 5 % 4];
  const draw = (mu) => Array.from({ length: len }, () => Number((mu * sd + sd * N()).toFixed(Math.max(0, digits - Math.round(Math.log10(sd))))));
  const x = draw(0), y = draw(0.7), opt = { confInt: true, exact: set % 3 === 0 ? undefined : false, correct: set % 2 === 0, alternative: ["two.sided", "less", "greater"][set % 9 % 3] };
  const calls = { two: (m) => m.wilcoxTest(x, y, opt), one: (m) => m.wilcoxTest(x, opt), paired: (m) => m.wilcoxTest(x, y, { ...opt, paired: true }),
    tost: (m) => m.wilcoxTOST(x, y, { eqb: sd }), ansari: (m) => m.ansariTest(x.map((v) => v + 3 * sd), y.map((v) => v + 3 * sd), { confInt: true, exact: false }) };
  for (const [name, f] of Object.entries(calls)) {
    const s = (stat[`sd ${sd}`] ??= { calls: 0, same: 0 }); s.calls++; if (run(o, f) === run(n, f)) s.same++;
  }
}
console.log(JSON.stringify(stat));
