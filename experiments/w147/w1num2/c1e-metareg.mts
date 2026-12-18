// Item 1: which metareg cases of fuzz1351-tests-Cmeta with a missing TE differ from R now (the KNOWN D1335's cases)
import { readFileSync } from "node:fs";
import { metagen, metareg } from "../../../src/index.js";
import { compareCall } from "../../../test/helpers/degenerate.js";
import { camelOptions } from "../../../test/helpers/fuzz.js";
const j = JSON.parse(readFileSync("test/fixtures/fuzz1351/tests.json", "utf8"));
const nums = (v: unknown): number[] => [v].flat().map((s) => (s === "NA" || s === "NaN" ? NaN : Number(s)));
const cs = j.experiments["fuzz1351-tests-Cmeta"].cases;
cs.forEach((c: any, i: number) => {
  if (c.fn !== "metareg" || (process.env.ALL ? false : !nums(c.input.TE).some(Number.isNaN))) return;
  const o = camelOptions(c.opts);
  const bad = compareCall(c.r, () => {
    const r: any = metareg(metagen(nums(c.input.TE), nums(c.input.seTE), o.methodTau === undefined ? {} : { methodTau: o.methodTau }), c.input.mods.map(nums));
    return { tau2: r.tau2, "se.tau2": r["se.tau2"], QE: r.QE, QEp: r.QEp, QM: r.QM, QMp: r.QMp, k: r.k, p: r.p, beta: r.beta.rows.map((x: number[]) => x[0]!), se: r.se, zval: r.zval, pval: r.pval, "ci.lb": r["ci.lb"], "ci.ub": r["ci.ub"], warnings: r.warnings };
  }, { tol: 1e-6 });
  if (bad.length) console.log(i, JSON.stringify(c.axes), JSON.stringify(c.opts), bad.slice(0, 3).join(" ; "));
});
