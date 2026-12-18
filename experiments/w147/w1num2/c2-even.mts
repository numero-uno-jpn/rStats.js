// Item 2: rStats.js's regression fill against R's (02e-even-fill.txt) for the even-length cases that still differ
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const num = (s: string): number => (s === "NA" ? NaN : Number(s));
for (const b of readFileSync("experiments/w147/w1num2/02e-even-fill.txt", "utf8").split(/^== /m).slice(1)) {
  const lines = b.split("\n"); const get = (k: string): number[] => lines.find((s) => s.startsWith(k + " "))!.slice(k.length + 1).trim().split(/\s+/).map(num);
  const x = get("x"), rf = get("fill"); const n = x.length; const m = lines[0]!.startsWith("quarterly") ? 4 : 12;
  const K = Math.min(5, Math.floor(m / 2)), deg = Math.min(6, Math.max(1, Math.floor(n / 10)));
  const four = A.fourier({ frequency: m, K, n }).columns; const tm = (n + 1) / 2, ts = n / 2;
  const rows = x.map((_, t) => [...four.map((c: number[]) => c[t]!), ...Array.from({ length: deg }, (_, d) => ((t + 1 - tm) / ts) ** (d + 1))]);
  const ok = x.map((v, i) => (Number.isNaN(v) ? -1 : i)).filter((i) => i >= 0);
  const f = A.lm(ok.map((i) => rows[i]), ok.map((i) => x[i]), {});
  const co = (j: number): number => (Number.isNaN(f.coefficients[j]) ? 0 : f.coefficients[j]);
  const miss = x.map((v, i) => (Number.isNaN(v) ? i : -1)).filter((i) => i >= 0);
  const fill = miss.map((i) => co(0) + rows[i]!.reduce((s: number, v: number, j: number) => s + v * co(j + 1), 0));
  console.log(lines[0], "fill diff", fill.map((v, q) => (v - rf[q]!).toExponential(1)).join(","), "aliased", f.coefficients.map((c: number, j: number) => (Number.isNaN(c) ? j : -1)).filter((j: number) => j >= 0).join(","));
}
