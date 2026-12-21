// W3 batch 2, UNRESOLVED-metamv-6/7/8: the cases (input, options, R's values)
import { cases } from "./fx.mts";
const cs = cases("fuzz1351-tests-metamv");
const want = (process.argv[2] ?? "315").split(",").map(Number);
cs.forEach((c, i) => {
  if (!want.includes(i)) return;
  console.log(c.fn, i, JSON.stringify({ input: c.input, opts: c.opts, axes: c.axes, factors: c.factors }));
  console.log("  R:", JSON.stringify(c.r).slice(0, 3000));
});
