import { cases, nums } from "../fx.mts";
import { tobit } from "../../../../src/entries/regression.js";
const c = cases("fuzz1351-regression-tobit")[998]!; const d = (c.input as any).data;
const frame: any = { y: nums(d.y), x: nums(d.x), x2: nums(d.x2), g: [d.g].flat().map(String), w: nums(d.w) };
for (const rt of [0.5, 0.1, 0.01, 1e-3]) {
  const f = tobit("y ~ x + g", frame, { weights: "w", left: 2, dist: "extreme", control: { relTolerance: rt } } as any) as any;
  console.log("998 w rel.tolerance", rt, "coef", f.coefficients.map((v: number) => v.toPrecision(8)).join(" "), "scale", f.scale[0].toPrecision(8), "loglik", f.loglik.map((v: number) => v.toPrecision(8)).join(" "), "iter", f.iter);
}
console.log("R record", JSON.stringify(c.r.value).slice(0, 400));
for (const mi of [1, 2, 3]) {
  const f = tobit("y ~ x + g", frame, { weights: "w", left: 2, dist: "extreme", control: { relTolerance: 0.5, maxiter: mi } } as any) as any;
  console.log("998 w rel.tolerance 0.5 maxiter", mi, "coef", f.coefficients.map((v: number) => v.toPrecision(8)).join(" "), "scale", f.scale[0].toPrecision(8), "loglik", f.loglik.map((v: number) => v.toPrecision(8)).join(" "), "iter", f.iter);
}
