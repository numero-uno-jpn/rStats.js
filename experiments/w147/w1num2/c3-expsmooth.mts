// Item 3: the thetaf cases of fuzz1351-timeseries-expsmooth on constant series (the KNOWN D0814 became stale)
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const j = JSON.parse(readFileSync("test/fixtures/fuzz1351/timeseries.json", "utf8"));
const nums = (v: unknown): number[] => [v].flat().map((s) => (s === "NA" || s === "NaN" ? NaN : Number(s)));
const cs = j.experiments["fuzz1351-timeseries-expsmooth"].cases;
cs.forEach((c: any, i: number) => {
  if (c.fn !== "thetaf") return;
  const y = nums(c.input.y); const obs = y.filter((v) => !Number.isNaN(v));
  if (!(obs.every((v) => v === obs[0]))) return;
  let o: string; try { o = JSON.stringify(A.thetaf(y, Object.fromEntries(Object.entries(c.opts).map(([k, v]) => [k, v]))).mean.slice(0, 3)); } catch (e) { o = "ERR " + (e as Error).message; }
  console.log(i, JSON.stringify(c.axes), JSON.stringify(c.opts), "R", c.r.error ?? JSON.stringify(c.r.value?.mean)?.slice(0, 80), "| ours", o.slice(0, 120));
});
