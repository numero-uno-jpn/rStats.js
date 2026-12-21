// W3 batch 3: mv-1 (isoMDS cases 146, 176): the input, R's record and rStats.js's trace
import { cases, nums } from "./fx.mts";
import { dist, isoMDS } from "../../../src/entries/multivariate.js";
const cs = cases("fuzz1351-multivariate-mds");
for (const i of (process.argv[2] ?? "146,176").split(",").map(Number)) {
  const c = cs[i]!; const inp = c.input as any;
  const nrow = nums(inp.nrow)[0]!; const x = nums(inp.x);
  const m = Array.from({ length: nrow }, (_, r) => x.slice(r * (x.length / nrow), (r + 1) * (x.length / nrow)));
  console.log(i, JSON.stringify(c.opts), JSON.stringify(c.axes), "nrow", nrow);
  console.log("  x <- matrix(c(" + m.flat().map((v) => v.toPrecision(17)).join(", ") + "), nrow = " + nrow + ", byrow = TRUE)");
  console.log("  R stress", JSON.stringify((c.r.value as any)?.stress));
  const f = isoMDS(dist(m), { ...(c.opts as any) });
  console.log("  JS stress", f.stress, "trace", JSON.stringify(f.trace));
}
