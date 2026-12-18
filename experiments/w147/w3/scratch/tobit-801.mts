import { cases, nums } from "../fx.mts";
import { tobit } from "../../../../src/entries/regression.js";
const c = cases("fuzz1351-regression-tobit")[801]!; const d = (c.input as any).data;
const frame: any = { y: nums(d.y), x: nums(d.x), x2: nums(d.x2), g: [d.g].flat().map(String), w: nums(d.w) };
for (const contr of [true, false]) {
  const f = tobit((c.input as any).formula, frame, { left: -1, right: 0, dist: "gaussian", ...(contr ? { contrasts: { g: "contr.sum" } } : {}), control: { relTolerance: 0, tolerChol: 0 } } as any) as any;
  console.log("contr.sum", contr, "loglik", f.loglik, "scale", f.scale, "iter", f.iter, "coef", f.coefficients);
}
const r = c.r.value as any; console.log("R loglik", r.loglik, "scale", r.scale, "coef", r.coefficients);
