// W3 batch 2, UNRESOLVED-surv-*: the cases
import { cases } from "./fx.mts";
const cs = cases("fuzz1351-tests-surv");
const want = (process.argv[2] ?? "424").split(",").map(Number);
cs.forEach((c, i) => {
  if (!want.includes(i)) return;
  console.log(c.fn, i, JSON.stringify({ input: c.input, opts: c.opts, axes: c.axes }).slice(0, 3000));
  console.log("  R:", JSON.stringify(c.r).slice(0, 1500));
});
