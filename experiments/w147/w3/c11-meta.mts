// W3 batch 2: the meta cases of UNRESOLVED-meta-2, -3, -4 (rma#18, rma.glmm#395, 440, 580)
import { cases } from "./fx.mts";
const cs = cases("fuzz1351-tests-meta");
const want: Record<string, number[]> = { rma: [18], "rma.glmm": [395, 440, 580] };
cs.forEach((c, i) => {
  if (!want[c.fn]?.includes(i)) return;
  console.log(c.fn, i, JSON.stringify({ input: c.input, opts: c.opts, axes: c.axes }));
  console.log("  R:", JSON.stringify(c.r).slice(0, 1500));
});
