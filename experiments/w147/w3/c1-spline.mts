// rStats.js's values of the 22 cases of 01-gen.py (as the test calls them), compared with R's "scaled" lines of
// 01-spline-scaled.txt (relative to the largest |value|)
import { readFileSync } from "node:fs";
import { spline, splinefun } from "../../../src/entries/numerics.js";
import { setWarningHandler } from "../../../src/index.js";
import { cases, nums } from "./fx.mjs";
setWarningHandler(() => undefined);
const cs = cases("fuzz1351-numerics-interp");
const txt = readFileSync("experiments/w147/w3/01-spline-scaled.txt", "utf8").split("\n").filter((l) => l.startsWith("scaled "));
const IDX = [129, 137, 143, 158, 161, 167, 169, 176, 190, 191, 195, 206, 209, 226, 232, 259, 277, 282, 292, 309, 321, 339];
function opts(o: Record<string, unknown>): any {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(Array.isArray(o) ? {} : o)) {
    if (k === "ties" && (v as { fun?: unknown } | null)?.fun === "sum") out[k] = (t: number[]) => t.reduce((a, b) => a + b, 0);
    else if (Array.isArray(v) && v.length === 1 && k !== "xout") out[k] = Number(v[0]);
    else if (Array.isArray(v)) out[k] = nums(v);
    else out[k] = v;
  }
  return out;
}
IDX.forEach((i, j) => {
  const c = cs[i]!;
  const r = txt[j]!.trim().split(/\s+/).slice(1).map(Number);
  let js: number[];
  if (c.fn === "spline") js = spline(nums(c.input.x), nums(c.input.y), opts(c.opts)).y;
  else js = splinefun(nums(c.input.x), nums(c.input.y), opts(c.opts))(nums(c.input.xq), Number(nums(c.input.deriv)[0]));
  const scale = Math.max(...r.filter(Number.isFinite).map(Math.abs));
  const dev = Math.max(...r.map((v, k) => (Number.isFinite(v) ? Math.abs(js[k]! - v) / scale : (Object.is(v, js[k]) || (Number.isNaN(v) && Number.isNaN(js[k]!)) ? 0 : Infinity))));
  console.log(i, c.fn, (c.opts as any).method ?? "fmm", "max rel dev", dev.toExponential(2));
});
