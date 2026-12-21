// W3 batch 3: writes the data of isoMDS cases (109, 113, 129) as R matrices for 34c-isomds-early.R
import { cases, nums } from "./fx.mts";
const cs = cases("fuzz1351-multivariate-mds");
for (const i of [109, 113, 129]) {
  const c = cs[i]!; const inp = c.input as any; const nrow = nums(inp.nrow)[0]!; const x = nums(inp.x);
  console.log(`x${i} <- matrix(c(${x.map((v) => (Number.isNaN(v) ? "NA" : v.toPrecision(17))).join(", ")}), nrow = ${nrow}, byrow = TRUE) # ${JSON.stringify(c.opts)}`);
}
