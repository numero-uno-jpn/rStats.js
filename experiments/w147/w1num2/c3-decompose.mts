// Item 3 (D1443): decompose, thetaf and ppTest with missing values at the ends against 03-end-missing.txt
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const num = (s: string): number => (s === "NA" ? NaN : Number(s));
const worst = (a: number[], b: number[]): string => { let w = 0; a.forEach((v, i) => { const o = b[i]!; if (Number.isNaN(v) !== Number.isNaN(o)) w = Infinity; else if (!Number.isNaN(v)) w = Math.max(w, Math.abs(v - o) / Math.max(1, Math.abs(v))); }); return w.toExponential(1); };
for (const s of readFileSync("experiments/w147/w1num2/03-end-missing.txt", "utf8").split("#### series ").slice(1)) {
  const x = s.split("\n")[1]!.slice(2).trim().split(/\s+/).map(Number);
  for (const b of s.split(/^== /m).slice(1)) {
    const lines = b.split("\n"); const head = lines[0]!.trim();
    const get = (k: string): number[] | undefined => lines.find((l) => l.startsWith(k + " "))?.slice(k.length + 1).trim().split(/\s+/).map(num);
    const err = lines.find((l) => l.startsWith("ERROR"));
    const m = head.match(/missing ([\d,]+)/); if (!m) continue;
    const y = x.slice(); for (const p of m[1]!.split(",")) y[Number(p) - 1] = NaN;
    let out = "";
    try {
      if (head.startsWith("decompose")) {
        const d = A.decompose(y, { frequency: 12, type: head.includes("multiplicative") ? "multiplicative" : "additive" });
        out = err ? `R ${err} ours value` : `figure ${worst(get("figure")!, d.figure)} trend ${worst(get("trend")!, d.trend)} seasonal ${worst(get("seasonal")!, d.seasonal)} random ${worst(get("random")!, d.random)}`;
      } else if (head.startsWith("thetaf ts12")) continue;
      else if (head.startsWith("thetaf")) { const t = A.thetaf(y, { h: 3 }); out = err ? `R ${err} ours ${t.mean}` : `mean ${worst(get("mean")!, t.mean)} warnings ${JSON.stringify(t.warnings)}`; }
      else if (head.startsWith("pp.test")) { const p = A.ppTest(y); out = err ? `R ${err} ours ${p.statistic}` : `statistic ${worst(get("statistic")!.slice(0, 1), [p.statistic])} p ${(p.pValue - num(lines.find((l) => l.startsWith("statistic"))!.split(" p ")[1]!.split(" ")[0]!)).toExponential(1)}`; }
    } catch (e) { out = (err ? "both error: " : "OURS ERROR ") + (e as Error).message + (err ? ` | ${err}` : ""); }
    console.log(head.padEnd(40), out);
  }
}
