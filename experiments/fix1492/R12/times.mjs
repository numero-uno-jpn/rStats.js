// the time of each case, this version against 1.49.1; a case 10 times slower and over 300 ms is timed again (the lower of 2)
import { JsEngine } from "../../src/engines.mjs"; import { makeCase } from "../../src/cases.mjs"; import { appendFileSync } from "node:fs";
const [,, out, secs, from, ...fns] = process.argv; const { resolve } = await import("node:path");
const N = new JsEngine(resolve(import.meta.dirname, "new.mjs"), 30000), R = new JsEngine(resolve(import.meta.dirname, "../../lib/released.mjs"), 30000);
const one = async (e, c) => { const r = await (e.run ?? e.one).call(e, c); const s = r?.steps ?? r; return Object.fromEntries(Object.entries(s ?? {}).map(([k, v]) => [k, v?.ms ?? (v?.error ? -1 : NaN)])); };
const sum = (o) => Object.values(o).reduce((a, b) => a + Math.max(0, b || 0), 0);
for (const fn of fns) {
  const t0 = performance.now(); let n = 0, a = 0, b = 0, worst = 0;
  for (let seed = Number(from); performance.now() - t0 < secs * 1000 / fns.length; seed++) {
    const c = makeCase(fn, seed); const w = async (e) => { const t = performance.now(); const s = await one(e, c); return { ms: performance.now() - t, s }; };
    const x = await w(N), y = await w(R); n++; a += x.ms; b += y.ms; worst = Math.max(worst, x.ms);
    if (x.ms > 300 && x.ms > 10 * y.ms) { const x2 = await w(N); if (x2.ms > 300 && x2.ms > 10 * y.ms) appendFileSync(out, `SLOW ${fn} ${seed} ${Math.round(Math.min(x.ms, x2.ms))} ${Math.round(y.ms)} ${JSON.stringify(x2.s)} ${JSON.stringify(y.s)}\n`); }
  }
  appendFileSync(out, `SUM ${fn} from ${from} n ${n} new ${Math.round(a)} old ${Math.round(b)} worst ${Math.round(worst)}\n`);
}
await N.stop(); await R.stop(); process.exit(0);
