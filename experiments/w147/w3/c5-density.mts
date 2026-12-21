// rStats.js on 05-density-fromto.R's calls, the same lines
import { density } from "../../../src/index.js";
const xs: Record<string, number[]> = { zero: [0], two: [0, 1], below: [0, -2.5], above: [0, 2.5], far: [0, 9], farbelow: [0, -9], mixed: [-2, 0, 0, 2, 4, 6, 100] };
const g = (v: number) => (Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(17))));
for (const nm of Object.keys(xs)) for (const ft of [[0, 0], [0.25, 0.25], [0, 1e-9], [0, 0.5]]) for (const n of [1, 2, 3]) {
  const d = density(xs[nm]!, { bw: 0.5, from: ft[0], to: ft[1], n });
  console.log(`${nm} from=${g(ft[0]!)} to=${g(ft[1]!)} n=${n} | ${d.y.map(g).join(" ")} `);
}
const xd = 4 / 511;
for (const off of [-1.3, -0.3, 0.3, 1.3]) {
  const lab = (off > 0 ? "+" : "") + off;
  console.log(`edge up${lab} | ${density([0, 2 + off * xd], { bw: 0.5, from: 0, to: 0, n: 1 }).y.map(g).join(" ")} `);
  console.log(`edge lo${lab} | ${density([0, -2 + off * xd], { bw: 0.5, from: 0, to: 0, n: 1 }).y.map(g).join(" ")} `);
}
