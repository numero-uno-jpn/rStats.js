// A1 item 7 (D0135): the off-diagonal residual sum of squares (minres's objective) of psych's fa fit
// (13-omega-minres.txt, from fa's own residual matrix) against that of rStats.js's first-order minres loadings (omega's
// orthog), on the four Heywood cases: is psych's point above the minimum?
import { readFileSync } from "node:fs";
import { omega } from "../../../src/entries/tests.js";
const R = JSON.parse(readFileSync("experiments/w148/a1/13-omega-minres.txt", "utf8"));
const H = JSON.parse(readFileSync("/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/a1/heywood.json", "utf8")).cases;
for (const r of R) {
  const c = H.find((h: any) => h.index === r.index);
  const o = omega(null, { covmat: c.R, nfactors: c.nfactors } as never);
  const L = o.orthog; const p = L.length;
  let ss = 0;
  for (let i = 0; i < p; i++) for (let j = i + 1; j < p; j++) { let m = 0; for (let k = 0; k < L[0]!.length; k++) m += L[i]![k]! * L[j]![k]!; ss += (c.R[i][j] - m) ** 2; }
  const u = L.map((row) => 1 - row.reduce((a, v) => a + v * v, 0));
  console.log(`#${r.index}: psych off-diagonal SS ${Number(r.offSS).toPrecision(8)} | rStats.js ${ss.toPrecision(8)} (psych ${((Number(r.offSS) / ss - 1) * 100).toFixed(2)}% above) | min u2 psych ${Math.min(...r.u2.map(Number)).toFixed(5)} rStats.js ${Math.min(...u).toFixed(5)}`);
}
