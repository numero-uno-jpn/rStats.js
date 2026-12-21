import { density, bwNrd } from "../../../../src/descriptive/density.js";
const g = (a: number[]) => a.map((v) => v.toPrecision(10)).join(" ");
const ctl = [100000000, 100000000, 100000000, 100000000, -1.9073486328125001e+294, -1.9073486328125001e+294, 100000000, 2.3675918579101561e+296];
const cas = [100000000, 1.9073486328125001e+294, 3.8146972656250002e+294, 100000000, 1.9073486328125001e+294, 1.9073486328125001e+294, 1.9073486328125001e+294, 1.9073486328125001e+294, 1.9073486328125001e+294, 100000000];
const all = [...ctl, ...cas];
const bw = bwNrd(all);
console.log("bw", bw);
const lo = Math.min(...all), hi = Math.max(...all);
for (const x of [ctl, cas]) console.log("y", g(density(x, { bw, adjust: 2, n: 20, from: lo - 6 * bw, to: hi + 6 * bw, kernel: "epanechnikov" }).y));
