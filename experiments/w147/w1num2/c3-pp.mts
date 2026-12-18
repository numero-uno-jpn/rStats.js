// Item 3 (D1443): tseries's pp.test with one missing value at the end (03-end-missing.txt): which mixture of n gives
// R's statistic? The regression drops the row whose response is missing; Dx over the design rows (all observed)
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const txt = readFileSync("experiments/w147/w1num2/03-end-missing.txt", "utf8").split("#### series ").slice(1);
const nw = (e: number[], l: number, m: number): number => { let v = e.reduce((a, x) => a + x * x, 0) / m; for (let s = 1; s <= l; s++) { let c = 0; for (let t = s; t < e.length; t++) c += e[t]! * e[t - s]!; v += (2 * (1 - s / (l + 1)) * c) / m; } return v; };
for (const b of txt) {
  const x = b.split("\n")[1]!.slice(2).trim().split(/\s+/).map(Number); const n = x.length;
  const rS = Number(b.split("== pp.test missing 48 \n")[1]!.split("\n")[0]!.split(" ")[1]);
  const y = x.slice(); y[n - 1] = NaN;
  const l = Math.trunc(4 * (n / 100) ** 0.25);
  const rows: number[][] = [], resp: number[] = [];
  for (let t = 1; t < n; t++) if (!Number.isNaN(y[t]!)) { rows.push([t, y[t - 1]!]); resp.push(y[t]!); }
  const f = A.lm(rows, resp, {}); const rho = f.coefficients[2];
  const u = f.residuals as number[];
  let s00 = 0, s01 = 0, s02 = 0, s11 = 0, s12 = 0, s22 = 0;
  const dx = (T: number): number => { s00 = s01 = s02 = s11 = s12 = s22 = 0; for (let t = 1; t < T; t++) { const a = t, bb = y[t - 1]!; s00 += 1; s01 += a; s02 += bb; s11 += a * a; s12 += a * bb; s22 += bb * bb; } return s00 * (s11 * s22 - s12 * s12) - s01 * (s01 * s22 - s12 * s02) + s02 * (s01 * s12 - s11 * s02); };
  for (const [name, nn, Dx, m] of [["all n - 1, Dx all", n - 1, dx(n), n - 1], ["n - 2 everywhere", n - 2, dx(n - 1), n - 2], ["nn n-1, Dx used rows", n - 1, dx(n - 1), n - 1], ["nn n - 2, Dx all, m n - 1", n - 2, dx(n), n - 1], ["nn n - 1, Dx all, m n - 2", n - 1, dx(n), n - 2]] as const) {
    const su2 = u.reduce((a, v) => a + v * v, 0) / m; const lam = nw(u, l, m);
    const st = nn * (rho - 1) - (nn ** 6 / (24 * Dx)) * (lam - su2);
    console.log(name.padEnd(28), st, "R", rS, (st - rS).toExponential(1));
  }
}
