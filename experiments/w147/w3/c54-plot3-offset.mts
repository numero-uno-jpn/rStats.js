// W3 batch 4: plot-3, the offset kind (cases 33, 179, 264, 269): the inputs, options and R's records
import { cases } from "./fx.mts";
for (const i of [33, 179, 264, 269]) {
  const c = cases("fuzz1351-plot-emmip")[i]!;
  console.log(i, JSON.stringify({ model: c.input.model, formula: c.input.formula, sopts: c.input.sopts, opts: c.opts, axes: c.axes }));
  console.log("  data", JSON.stringify(c.input.data).slice(0, 900));
  console.log("  R", JSON.stringify(c.r).slice(0, 600));
}
