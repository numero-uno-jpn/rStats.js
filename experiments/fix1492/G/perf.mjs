// 1e6 calls of pnorm and dnorm, best of 7, in one process per bundle: node perf.mjs <bundle>
import { pathToFileURL } from "node:url";
const m = await import(pathToFileURL(process.argv[2]).href);
const o = { mean: 1 };
const loops = { "pnorm(x)": (n) => { let s = 0; for (let i = 0; i < n; i++) s += m.pnorm(i * 1e-6); return s; }, "pnorm(x,{mean})": (n) => { let s = 0; for (let i = 0; i < n; i++) s += m.pnorm(i * 1e-6, o); return s; }, "dnorm(x)": (n) => { let s = 0; for (let i = 0; i < n; i++) s += m.dnorm(i * 1e-6); return s; } };
for (const [k, f] of Object.entries(loops)) { let best = 1e9, s = 0; for (let r = 0; r < 7; r++) { const t = performance.now(); s += f(1e6); best = Math.min(best, performance.now() - t); } console.log(k, best.toFixed(1), "ms", s > 0); }
