// W3 batch 3: reg-4: rStats.js's tobit on cases 998, 1041 at maxiter 1..4 (rel.tolerance 1e-12), with and without the
// weights, beside 36-tobit-iter.R; and the R code of the data
import { cases, nums } from "./fx.mts";
import { tobit } from "../../../src/entries/regression.js";
const cs = cases("fuzz1351-regression-tobit");
const strs = (v: unknown): string[] => [v].flat().map((x) => String(x));
for (const i of [998, 1041]) {
  const c = cs[i]!; const d = (c.input as any).data; const o = c.opts as any;
  const frame: any = { y: nums(d.y), x: nums(d.x), x2: nums(d.x2), g: strs(d.g), w: nums(d.w) };
  if (d.z !== undefined) frame.z = nums(d.z);
  const w = typeof o.weights === "string" ? frame.w : nums(o.weights);
  if (process.argv[2] === "R") {
    console.log(`d${i} <- data.frame(y = c(${frame.y.join(", ")}), x = c(${frame.x.join(", ")}), x2 = c(${frame.x2.join(", ")}), g = c(${frame.g.map((s: string) => JSON.stringify(s)).join(", ")}), w = c(${w.join(", ")}))${frame.z ? "" : ""} # ${(c.input as any).formula} ${JSON.stringify(o)}`);
    continue;
  }
  for (const weighted of [true, false]) for (const maxiter of [1, 2, 3, 4, 30]) {
    try {
      const f = tobit((c.input as any).formula, frame, { ...(weighted ? { weights: w } : {}), left: nums(o.left)[0], ...(o.right === undefined ? {} : { right: nums(o.right)[0] }), dist: o.dist, control: { maxiter, relTolerance: 1e-12 } } as any) as any;
      console.log(i, weighted ? "w" : "-", maxiter, "coef", f.coefficients.map((v: number) => v.toPrecision(8)).join(" "), "scale", f.scale.map((v: number) => v.toPrecision(8)).join(" "), "loglik", f.loglik.map((v: number) => v.toPrecision(8)).join(" "));
    } catch (e) { console.log(i, weighted, maxiter, "ERR", (e as Error).message); }
  }
}
