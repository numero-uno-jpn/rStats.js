// W3 batch 2, UNRESOLVED-roc-2 and roc-5: the cases
import { cases } from "./fx.mts";
const cs = cases("fuzz1351-tests-roc");
const want = (process.argv[2] ?? "34").split(",").map(Number);
cs.forEach((c, i) => {
  if (!want.includes(i)) return;
  console.log(c.fn, i, JSON.stringify({ input: c.input, opts: c.opts, axes: c.axes }).slice(0, 2500));
  console.log("  R:", JSON.stringify(c.r).slice(0, 1500));
});
