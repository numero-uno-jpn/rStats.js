// W3 batch 4, reg-4: rStats.js's tobit on case 998 (weights) at the rel.tolerance / maxiter of 36-tobit-iter.R's last
// lines, beside R's: the null and full log-likelihoods, the iterations and the coefficients
import { cases, nums } from "./fx.mts";
import { tobit } from "../../../src/entries/regression.js";
const c = cases("fuzz1351-regression-tobit")[998]!; const d = (c.input as any).data; const o = c.opts as any;
const frame: any = { y: nums(d.y), x: nums(d.x), x2: nums(d.x2), g: [d.g].flat().map(String), w: nums(d.w) };
const w = typeof o.weights === "string" ? frame.w : nums(o.weights);
const R: Record<string, string> = {
  "0.5/30": "1e+08 154332.54 -1.086313 -2.4587754 scale 1.1136401 loglik -99.653623 -80.892973 iter 3",
  "0.1/30": "1e+08 163632.43 -1.1020012 -2.4306888 scale 1.2492665 loglik -99.653623 -80.071371 iter 4",
  "0.01/30": "1e+08 162340.43 -1.1283442 -2.426049 scale 1.2674701 loglik -88.915678 -80.051151 iter 4",
  "0.001/30": "1e+08 162340.43 -1.1283442 -2.426049 scale 1.2674701 loglik -88.915678 -80.051151 iter 4",
  "0.5/1": "1e+08 585614.25 0.023084114 -1.5508904 scale 1.1446061 loglik -99.653623 -98.744108 iter 1",
  "0.5/2": "1e+08 154332.54 -1.086313 -2.4587754 scale 1.1136401 loglik -99.653623 -92.767509 iter 2",
  "0.5/3": "1e+08 154332.54 -1.086313 -2.4587754 scale 1.1136401 loglik -99.653623 -80.892973 iter 3",
};
const g = (v: number[]): string => v.map((x) => x.toPrecision(8)).join(" ");
for (const key of Object.keys(R)) {
  const [rt, mi] = key.split("/").map(Number);
  const f = tobit((c.input as any).formula, frame, { weights: w, left: nums(o.left)[0], dist: o.dist, control: { maxiter: mi, relTolerance: rt } } as any) as any;
  console.log(key.padEnd(9), "ours", g(f.coefficients), "scale", g(f.scale), "loglik", g(f.loglik), "iter", f.iter);
  console.log(" ".repeat(9), "R   ", R[key]);
}
