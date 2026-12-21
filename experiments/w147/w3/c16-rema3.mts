// W3 batch 2, UNRESOLVED-meta-4: the rma cases without intercept in fuzz1351-tests-meta: R's tau2 against rStats.js's
import { cases, nums } from "./fx.mts";
import { rma } from "../../../src/entries/tests.js";
const cs = cases("fuzz1351-tests-meta");
cs.forEach((c, i) => {
  if (c.fn !== "rma" || c.opts.intercept !== false || c.r.error !== undefined) return;
  const o: Record<string, unknown> = { ...c.opts };
  if (Array.isArray(o.mods)) o.mods = nums(o.mods as never);
  delete o.control;
  let t: number | string;
  try { t = rma(nums(c.input.yi), nums(c.input.vi), o as never).tau2; } catch (e) { t = (e as Error).message; }
  const r = Number((c.r.value as Record<string, string[]>).tau2?.[0]);
  console.log(i, String(o.method ?? "REML"), "mods", Array.isArray(o.mods) ? "vector" : typeof o.mods, "R", r, "js", t, JSON.stringify(c.axes));
});
