import * as F from "./sums.mjs"; import { kinds } from "./data.mjs";
const lib = await import(process.env.RSTATS_BUNDLE); const [, , kind, n] = process.argv;
const x = Array.from({ length: +n }, kinds[kind]); const f = { ...F, "mean()": lib.mean }; const best = {}; let sink = 0; const reps = +n < 1e4 ? 50 : 1;
for (let round = 0; round < 3; round++) for (const k of ["now", "each", "four", "digits", "plain", "mean()"]) { const T = performance.now(); while (performance.now() - T < 220) { const t = performance.now(); for (let j = 0; j < reps; j++) { const v = f[k](x); sink += v.hi ?? v; } best[k] = Math.min(best[k] ?? 1e9, (performance.now() - t) / reps * 1000); } }
console.log(kind.padEnd(14), String(n).padStart(6), Object.entries(best).map(([k, v]) => `${k} ${v.toFixed(k && v < 10 ? 2 : 0)}`).join(" | "), sink ? "" : " ");
