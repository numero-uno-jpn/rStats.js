// W3 batch 3: reg-3 and reg-4 after the stopping rule: rStats.js with and without contr.sum beside R's record
import { cases, nums } from "./fx.mts";
import { tobit } from "../../../src/entries/regression.js";
const cs = cases("fuzz1351-regression-tobit");
for (const i of (process.argv[2] ?? "259,632,801,886,998,1041").split(",").map(Number)) {
  const c = cs[i]!; const d = (c.input as any).data; const o = c.opts as any;
  const frame: any = { y: nums(d.y), x: nums(d.x), x2: nums(d.x2), g: [d.g].flat().map(String), w: nums(d.w) };
  const ctl = o.control ?? {};
  const control: any = {};
  if (ctl.maxiter !== undefined) control.maxiter = nums(ctl.maxiter)[0];
  if (ctl["rel.tolerance"] !== undefined) control.relTolerance = nums(ctl["rel.tolerance"])[0];
  if (ctl["toler.chol"] !== undefined) control.tolerChol = nums(ctl["toler.chol"])[0];
  const base: any = { dist: o.dist, control, ...(o.weights === undefined ? {} : { weights: typeof o.weights === "string" ? "w" : nums(o.weights) }) };
  for (const k of ["left", "right"]) if (o[k] !== undefined) base[k] = nums(o[k])[0];
  const r = c.r.value as any;
  console.log(i, (c.input as any).formula, JSON.stringify(o).slice(0, 160));
  console.log("  R  ", JSON.stringify(r.names), (r.coefficients as string[]).map((v) => (+v).toPrecision(8)).join(" "), "scale", (+r.scale[0]).toPrecision(8), "ll", r.loglik.map((v: string) => (+v).toPrecision(10)).join(" "));
  for (const contr of [true, false]) {
    if (contr && o.contrasts === undefined) continue;
    try {
      const f = tobit((c.input as any).formula, frame, { ...base, ...(contr ? { contrasts: { g: "contr.sum" } } : {}) }) as any;
      console.log("  JS", contr ? "sum" : "trt", JSON.stringify(f.coefNames), f.coefficients.map((v: number) => v.toPrecision(8)).join(" "), "scale", f.scale[0].toPrecision(8), "ll", f.loglik.map((v: number) => v.toPrecision(10)).join(" "), "iter", f.iter);
    } catch (e) { console.log("  JS ERR", (e as Error).message); }
  }
}
