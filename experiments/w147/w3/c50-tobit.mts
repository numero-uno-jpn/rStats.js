// W3 batch 3: reg-4 (tobit, rel.tolerance >= 0.5 with weights): the cases and R's record
import { cases } from "./fx.mts";
const cs = cases("fuzz1351-regression-tobit");
for (const i of (process.argv[2] ?? "886").split(",").map(Number)) {
  const c = cs[i]!;
  console.log(i, JSON.stringify({ input: c.input, opts: c.opts, axes: c.axes }).slice(0, 2500));
  console.log("  R", JSON.stringify(c.r).slice(0, 1500));
}
