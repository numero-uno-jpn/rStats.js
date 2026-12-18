// Item 2 (D1444): are R's na.interp values in the differing fixture cases the linear interpolation (the fallback)?
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const j = JSON.parse(readFileSync("test/fixtures/fuzz1351/na.json", "utf8"));
const cases = j.experiments["fuzz1351-na-ts"].cases;
const nums = (v: unknown): number[] => [v].flat().map((s) => (s === "NA" || s === "NaN" ? NaN : Number(s)));
const lin = (x: number[]): number[] => {
  const idx = x.map((v, i) => (Number.isNaN(v) ? -1 : i)).filter((i) => i >= 0);
  return x.map((v, i) => {
    if (!Number.isNaN(v)) return v;
    if (i < idx[0]!) return x[idx[0]!]!; if (i > idx[idx.length - 1]!) return x[idx[idx.length - 1]!]!;
    let k = 0; while (idx[k + 1]! < i) k++; const a = idx[k]!, b = idx[k + 1]!;
    return x[a]! + ((x[b]! - x[a]!) * (i - a)) / (b - a);
  });
};
for (const c of cases.filter((c: any) => c.fn === "na.interp")) {
  const x = nums(c.input.x); const r = nums(c.r.value.v); const ours = A.naInterp(x, { frequency: 12 }); const l = lin(x);
  const miss = x.map((v, i) => (Number.isNaN(v) ? i : -1)).filter((i) => i >= 0);
  const obs = x.filter((v) => !Number.isNaN(v)); const mx = Math.max(...obs), mn = Math.min(...obs), rg = mx - mn;
  console.log(c.factors.naPlace, JSON.stringify(miss), "R", miss.map((i) => r[i]!.toFixed(6)).join(","), "ours", miss.map((i) => ours[i]!.toFixed(6)).join(","), "lin", miss.map((i) => l[i]!.toFixed(6)).join(","), "range", mn.toFixed(3), mx.toFixed(3), "x", JSON.stringify(x.map((v) => +v.toFixed(3))));
}
