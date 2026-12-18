// W3 batch 3: mv-1: does a start perturbed at the rounding level (cmdscale's times 1 + 2^-50) move rStats.js's isoMDS
// result beyond the comparison's 1e-8 (cases where R's isoMDS and R's optim on the same stress part)?
import { cases, nums } from "./fx.mts";
import { cmdscale, dist, isoMDS } from "../../../src/entries/multivariate.js";
const cs = cases("fuzz1351-multivariate-mds");
for (const i of (process.argv[2] ?? "113,129,176,146,109").split(",").map(Number)) {
  const c = cs[i]!; const inp = c.input as any; const nrow = nums(inp.nrow)[0]!; const x = nums(inp.x);
  const m = Array.from({ length: nrow }, (_, r) => x.slice(r * (x.length / nrow), (r + 1) * (x.length / nrow)));
  const d = dist(m); const o = c.opts as any;
  const base = isoMDS(d, o);
  const y0 = cmdscale(d, { k: o.k ?? 2 }).points.values;
  for (const e of [-50, -45, -40]) {
    const pert = isoMDS(d, { ...o, y: y0.map((r) => r.map((v) => v * (1 + 2 ** e))) });
    console.log(i, "e", e, "base", base.stress, "perturbed", pert.stress, "rel", Math.abs(pert.stress - base.stress) / base.stress, "R", (c.r.value as any).stress[0]);
  }
}
