// Item 5 (D1429): ksmooth with a missing y (R's NA propagation) or x (left out) against 05-ksmooth.txt
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const s = readFileSync("experiments/w147/w1num2/05-ksmooth.txt", "utf8");
const pts = s.split("\n")[0]!.split(/\s+/).slice(1).filter(Boolean).map(Number);
const x0 = [1, 2.5, 3, 4.2, 5, 6.1, 7, 8.3, 9, 10.4, 11, 12.6], y0 = [3.1, 2.4, 4.0, 3.3, 5.2, 4.8, 6.1, 5.5, 7.2, 6.6, 8.1, 7.7];
for (const b of s.split("\n== ").slice(1)) {
  const L = b.split("\n"); const head = L[0]!.trim(); const m = head.match(/^(.*) (box|normal) (\d+)$/)!;
  const g = (k: string): number[] => L.find((l) => l.startsWith(k + " "))!.slice(k.length + 1).trim().split(/\s+/).map((v) => (v === "NA" ? NaN : Number(v)));
  const x = x0.slice(), y = y0.slice();
  for (const mm of m[1]!.matchAll(/(x|y)\[(\d+)\]/g)) (mm[1] === "x" ? x : y)[Number(mm[2]) - 1] = NaN;
  if (m[1]!.includes("and y[9]")) y[8] = NaN;
  const r = A.ksmooth(x, y, { kernel: m[2], bandwidth: Number(m[3]), xPoints: pts }).y as number[];
  const want = head.startsWith("y") ? g("y") : g("complete");
  const bad = want.map((v, i) => (Number.isNaN(v) !== Number.isNaN(r[i]!) || (!Number.isNaN(v) && Math.abs(v - r[i]!) > 1e-12) ? pts[i] : null)).filter((v) => v !== null);
  console.log(head.padEnd(28), head.startsWith("y") ? "vs R" : "vs complete", bad.length ? "DIFF at " + bad.join(",") : "equal");
}
