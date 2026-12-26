import { summary } from "./lib.mjs"; import { quickVariance } from "./sq.mjs"; import { kinds, g } from "../sum-prototype/data.mjs";
const K = { integers: kinds.integers, "mean 50 sd 3": kinds.normal, "1 decimal": kinds["1 decimal"], "mean 0": () => g() };
const [, , k, n] = process.argv, x = Array.from({ length: +n }, K[k]), reps = +n < 1e4 ? 100 : 1, b = {}; let s = 0;
const plain = (x) => { let m = 0; for (let i = 0; i < x.length; i++) m += x[i]; m /= x.length; let q = 0; for (let i = 0; i < x.length; i++) { const d = x[i] - m; q += d * d; } return q / (x.length - 1); };
const F = { now: (x) => summary.variance(x), cut: quickVariance, plain };
for (let round = 0; round < 3; round++) for (const f in F) { const T = performance.now(); while (performance.now() - T < 250) { const t = performance.now(); for (let j = 0; j < reps; j++) s += F[f](x); b[f] = Math.min(b[f] ?? 1e9, (performance.now() - t) / reps * 1000); } }
console.log(k.padEnd(13), n.padStart(6), Object.entries(b).map(([f, v]) => `${f} ${v.toFixed(v < 100 ? 2 : 0)}`).join(" | "), `x${(b.now / b.cut).toFixed(1)}`, s > 0 ? "" : "?");
