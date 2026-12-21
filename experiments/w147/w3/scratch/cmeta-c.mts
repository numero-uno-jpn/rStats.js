import { cases, nums } from "../fx.mts";
import { rma } from "../../../../src/index.js";
const cs = cases("fuzz1351-tests-Cmeta");
for (const i of [95, 84, 106, 116, 68]) {
  const inp = cs[i]!.input as any, o = cs[i]!.opts as any;
  const te0 = nums(inp.TE), se0 = nums(inp.seTE), mods0 = (inp.mods as unknown[]).map(nums);
  const idx = te0.map((v, j) => j).filter((j) => Number.isFinite(te0[j]!));
  const te = idx.map((j) => te0[j]!), se = idx.map((j) => se0[j]!), mods = idx.map((j) => mods0[j]!);
  for (const e of [0, 3, 100, 300, 460, 488, 500]) {
    const c = 2 ** e;
    try {
      const r = rma(te.map((t) => t / c), se.map((s) => (s / c) ** 2), { method: o.methodTau ?? "REML", mods });
      console.log(i, e, JSON.stringify({ tau2: r.tau2 * c * c, QE: r.QE, QM: r.QM, beta: r.beta.rows.map((x) => x[0]! * c), se: (r.se as number[]).map((s) => s * c), w: r.warnings }));
    } catch (err) { console.log(i, e, "ERR", (err as Error).message); }
  }
}
