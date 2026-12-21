// Item 2 (D1444): naInterp on the series of 02d-nainterp-range.R (the range check, rank-deficient fills) against R
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const txt = readFileSync("experiments/w147/w1num2/02d-nainterp-range.txt", "utf8").split("\n== ").slice(0);
const num = (s: string): number => (s === "NA" ? NaN : Number(s));
for (const b of readFileSync("experiments/w147/w1num2/02d-nainterp-range.txt", "utf8").split(/^== /m).slice(1)) {
  const lines = b.split("\n"); const head = lines[0]!; if (head.startsWith("scale")) continue;
  const freq = Number(head.match(/ freq (\d+) out/)![1]);
  const get = (k: string): number[] | undefined => { const l = lines.find((s) => s.startsWith(k + " ")); return l?.slice(k.length + 1).trim().split(/\s+/).map(num); };
  const x = get("x")!; const r = get("na.interp"); const rErr = lines.find((s) => s.startsWith("ERROR"));
  const cmp = (a: number[] | undefined, o: () => number[]): string => {
    if (!a) return "R none";
    try { const ours = o(); let w = 0; a.forEach((v, i) => { w = Math.max(w, Math.abs(v - ours[i]!) / Math.max(1, Math.abs(v))); }); return w.toExponential(1); } catch (e) { return "ERR " + (e as Error).message; }
  };
  let s = `${head.padEnd(44)} na.interp ${rErr ? "R " + rErr : cmp(r, () => A.naInterp(x, { frequency: freq }))}`;
  if (rErr) { try { A.naInterp(x, { frequency: freq }); s += " ours ok"; } catch (e) { s += " ours " + (e as Error).message; } }
  const tc = get("tsclean"); if (tc) s += ` tsclean ${cmp(tc, () => A.tsclean(x, { frequency: freq }))}`;
  const nd = lines.find((l) => l.startsWith("nsdiffs")); if (nd) { let o: string; try { o = String(A.nsdiffs(x, { frequency: freq })); } catch (e) { o = "ERR " + (e as Error).message; } s += ` nsdiffs R ${nd.slice(8)} ours ${o}`; }
  console.log(s);
}
