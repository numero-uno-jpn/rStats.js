// W3 batch 3: Cmeta-1 (metareg on the scaleHuge cases: rStats.js beside R)
import { cases, nums } from "./fx.mts";
import { metagen, metareg } from "../../../src/index.js";
const cs = cases("fuzz1351-tests-Cmeta");
const only = process.argv[2] === undefined ? null : process.argv[2].split(",").map(Number);
cs.forEach((c, i) => {
  if (c.fn !== "metareg" || !c.axes?.includes("scaleHuge")) return;
  if (only !== null && !only.includes(i)) return;
  const inp = c.input as any, o = c.opts as any;
  let out: string;
  try {
    const m = metagen(nums(inp.TE), nums(inp.seTE), o.methodTau === undefined ? {} : { methodTau: o.methodTau });
    const r = metareg(m, (inp.mods as unknown[]).map(nums));
    out = JSON.stringify({ tau2: r.tau2, se_tau2: r["se.tau2"], QE: r.QE, QM: r.QM, beta: r.beta.rows.map((x) => x[0]), se: r.se, w: r.warnings });
  } catch (e) { out = "ERR " + (e as Error).message; }
  const rr = c.r as any;
  console.log(i, c.axes?.join(","), "\n  R :", rr.error ?? JSON.stringify({ tau2: rr.value.tau2, se_tau2: rr.value["se.tau2"], QE: rr.value.QE, QM: rr.value.QM, beta: rr.value.beta, se: rr.value.se }), "\n  JS:", out);
});
