// node rq-speed.mjs old new : time of rq (br)
import { resolve } from "node:path";
const [o, n] = await Promise.all(process.argv.slice(2, 4).map((p) => import(resolve(p))));
let u = 9; const R = () => (u = (u * 16807) % 2147483647) / 2147483647, N = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
for (const len of [100, 1000, 10000]) for (const p of [2, 6]) {
  const d = { y: [] }, names = [];
  for (let j = 1; j < p; j++) { names.push(`x${j}`); d[`x${j}`] = Array.from({ length: len }, () => N()); }
  d.y = d.x1.map((v) => v + N());
  const f = `y ~ ${names.join(" + ")}`, reps = len === 100 ? 100 : len === 1000 ? 10 : 2;
  const out = [o, n].map((m) => { m.rq(f, d, { maxit: 10000 }); const t = performance.now(); for (let i = 0; i < reps; i++) m.rq(f, d, { maxit: 10000 }); return (performance.now() - t) / reps; });
  console.log(`n ${len} p ${p}: ${out[0].toFixed(1)} ms -> ${out[1].toFixed(1)} ms`);
}
