// Item 2 (D1444): naInterp, tsclean and nsdiffs against the fixture's R values (fuzz1351-na-ts)
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const j = JSON.parse(readFileSync("test/fixtures/fuzz1351/na.json", "utf8"));
const cases = j.experiments["fuzz1351-na-ts"].cases;
const nums = (v: unknown): number[] => [v].flat().map((s) => (s === "NA" || s === "NaN" ? NaN : Number(s)));
for (const fn of ["na.interp", "tsclean", "nsdiffs"]) {
  for (const c of cases.filter((c: any) => c.fn === fn)) {
    const x = nums(c.input.x);
    let ours: number[];
    try { ours = [fn === "na.interp" ? A.naInterp(x, { frequency: 12 }) : fn === "tsclean" ? A.tsclean(x, { frequency: 12 }) : [A.nsdiffs(x, { frequency: 12 })]].flat(); } catch (e) { console.log(fn, c.factors.naPlace, "ERR", (e as Error).message); continue; }
    const r = c.r.error ? null : nums(c.r.value.v);
    if (!r) { console.log(fn, c.factors.naPlace, "R ERR", c.r.error); continue; }
    let worst = 0, at = -1;
    r.forEach((v, i) => { const d = Math.abs(v - ours[i]!) / Math.max(1, Math.abs(v)); if (d > worst) { worst = d; at = i; } });
    const miss = x.map((v, i) => (Number.isNaN(v) ? i : -1)).filter((i) => i >= 0);
    console.log(fn, c.factors.naPlace, c.factors.naKind, "missing", JSON.stringify(miss), "worst", worst.toExponential(2), "at", at, fn === "nsdiffs" ? `R ${r} ours ${ours}` : "");
  }
}
