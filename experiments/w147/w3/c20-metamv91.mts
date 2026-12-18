// W3 batch 2, UNRESOLVED-metamv-7: case 91 (GEN, tau2 = 2 fixed, constant estimates): rStats.js's rho and log-likelihood,
// and the log-likelihood with rho fixed near 1
import { cases, nums } from "./fx.mts";
import { rmaMv } from "../../../src/entries/tests.js";
const c = cases("fuzz1351-tests-metamv")[91]!;
const data = Object.fromEntries(Object.entries(c.input.data as Record<string, string[]>).map(([k, v]) => [k, ["study", "inner", "species", "esid"].includes(k) ? v : nums(v)]));
const base = { struct: "GEN", sparse: true, level: 0.5, intercept: true, tau2: 2, random: "~ xg | study", mods: "~ xm", data };
const f = rmaMv(nums(c.input.yi), nums(c.input.vi), base as never);
console.log("free rho", f.rho, "ll", f["fit.stats"].REML.ll, "se", f.se, f.warnings);
for (const rho of [0.99, 0.9999, 0.999999, 1 - 1e-9, 1 - 1e-12, 0.99999999999999623, 1]) {
  try {
    const g = rmaMv(nums(c.input.yi), nums(c.input.vi), { ...base, rho } as never);
    console.log("rho", rho, "ll", g["fit.stats"].REML.ll, "se", g.se);
  } catch (e) { console.log("rho", rho, "error", (e as Error).message); }
}
