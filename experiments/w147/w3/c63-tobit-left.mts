// W3 batch 4, reg-3 / reg-4: rStats.js's tobit on the cases left (#259, #287, #632, #886, #998, #1041) as given, without
// contr.sum (which R's tobit ignores, NEW-reg-67), and with R's default toler.chol, beside R's records
import { cases, nums } from "./fx.mts";
import { tobit } from "../../../src/entries/regression.js";
const strs = (v: unknown): string[] => [v].flat().map((x) => String(x));
const cs = cases("fuzz1351-regression-tobit");
for (const i of (process.argv[2] ?? "259,287,632,886,998,1041").split(",").map(Number)) {
  const c = cs[i]!; const d = (c.input as any).data; const raw = c.opts as any;
  const frame: any = { y: nums(d.y), x: nums(d.x), x2: nums(d.x2), g: strs(d.g), w: nums(d.w) };
  const o: any = {};
  if (raw.weights !== undefined) o.weights = typeof raw.weights === "string" ? raw.weights : nums(raw.weights);
  if (raw.contrasts !== undefined) o.contrasts = { g: "contr.sum" };
  for (const k of ["left", "right", "parms"]) if (raw[k] !== undefined) o[k] = nums(raw[k])[0];
  if (raw.dist !== undefined) o.dist = raw.dist;
  if (raw.control !== undefined) { const k = raw.control; o.control = {}; if (k.maxiter !== undefined) o.control.maxiter = nums(k.maxiter)[0]; if (k["rel.tolerance"] !== undefined) o.control.relTolerance = nums(k["rel.tolerance"])[0]; if (k["toler.chol"] !== undefined) o.control.tolerChol = nums(k["toler.chol"])[0]; }
  const r = c.r.value as any;
  console.log(`#${i}`, (c.input as any).formula, JSON.stringify(raw), "axes", (c.axes ?? []).join(","), "rows", frame.y.length);
  console.log("  R           coef", r ? nums(r.coefficients).map((v) => v.toPrecision(8)).join(" ") : c.r.error, r ? `names ${strs(r.names).join(",")} scale ${nums(r.scale).map((v) => v.toPrecision(8))} ll ${nums(r.loglik).map((v) => v.toPrecision(10))}` : "", JSON.stringify(c.r.warnings));
  const variants: [string, any][] = [["as given", o], ["no contr", { ...o, contrasts: undefined }], ["no contr, chol default", { ...o, contrasts: undefined, control: { ...o.control, tolerChol: undefined } }]];
  for (const [lab, oo] of variants) {
    try { const f: any = tobit((c.input as any).formula, frame, oo); console.log(`  ${lab.padEnd(22)}`, "coef", f.coefficients.map((v: number) => v.toPrecision(8)).join(" "), "names", f.coefNames.join(","), "scale", f.scale.map((v: number) => v.toPrecision(8)), "ll", f.loglik.map((v: number) => v.toPrecision(10)), "iter", f.iter, JSON.stringify(f.warnings)); }
    catch (e) { console.log(`  ${lab}`, "ERROR", (e as Error).message); }
  }
}
