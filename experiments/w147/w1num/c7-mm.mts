import { modelMatrix } from "../../../src/models/modelMatrix.ts";
import { lm } from "../../../src/models/lm.ts";
const n = 3000, L = 300;
const f: string[] = [], x: number[] = [], y: number[] = [];
let s = 12345;
const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
for (let i = 0; i < n; i++) { f.push("L" + String(i % L).padStart(3, "0")); x.push(r()); y.push(r() + (i % L) * 0.01); }
let t0 = performance.now();
const m = modelMatrix("~ f + x", { f, x });
console.log("modelMatrix", (performance.now() - t0).toFixed(0), "ms", m.colNames.length);
t0 = performance.now();
const fit = lm("y ~ f + x", { y, f, x });
console.log("lm", (performance.now() - t0).toFixed(0), "ms", fit.coefficients.length);
