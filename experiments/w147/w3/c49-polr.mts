// W3 batch 3: reg-5 (confint.polr, R's profile limit NA): the case, rStats.js's limits in standard errors
import { cases, nums } from "./fx.mts";
import { polr, polrConfint, polrVcov } from "../../../src/entries/regression.js";
const cs = cases("fuzz1351-regression-ordinal");
const strs = (v: unknown): (string | null)[] => [v].flat().map((x) => (x === "NA" || x === null ? null : String(x)));
cs.forEach((c, i) => {
  if (c.fn !== "confint.polr" || !(process.argv[2] ?? "1501,1607").split(",").map(Number).includes(i)) return;
  const r = c.r.value as any; if (!r || !nums(r.values).some(Number.isNaN)) return;
  const inp = c.input as any;
  const d: any = { y: strs(inp.y), x1: nums(inp.x1), x2: nums(inp.x2), g: strs(inp.g) };
  for (const k of ["x3", "w", "o"]) if (inp[k] !== undefined) d[k] = nums(inp[k]);
  const f = polr(`y ~ ${inp.x3 === undefined ? "x1 + g" : "x1 + g + x3"}`, d) as any;
  const o: any = {}; if (c.opts.level !== undefined) o.level = nums(c.opts.level)[0]; if (c.opts.method !== undefined) o.method = c.opts.method;
  const ci = polrConfint(f, o) as any;
  console.log(i, JSON.stringify(c.opts), JSON.stringify(c.axes));
  console.log("  data", JSON.stringify(d), "weights", JSON.stringify(c.opts.weights), "opts", JSON.stringify(c.opts));
  console.log("  coef", f.coefficients, "R", JSON.stringify(r.values), "rows", JSON.stringify(r.rows));
  const v = (polrVcov ? polrVcov(f) : f.vcov) as any;
  console.log("  JS ci", JSON.stringify(ci.values), JSON.stringify(ci.rows), "vcov diag", JSON.stringify((v.values ?? v).map((row: number[], k: number) => row[k])));
});
