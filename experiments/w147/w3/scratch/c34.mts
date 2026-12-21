import { cases, nums } from "../fx.mts";
import { density, bwNrd0 } from "../../../../src/index.js";
const c = cases("fuzz1351-tests-roc")[34]!;
const ctl = nums(c.input.controls), cas = nums(c.input.cases);
for (const x of [ctl, cas]) {
  try { const d = density(x, { kernel: "epanechnikov", adjust: 2 } as never); console.log("bw", d.bw, "y[0..3]", d.y.slice(250, 253), "x range", d.x[0], d.x[d.x.length - 1]); } catch (e) { console.log((e as Error).message); }
}
