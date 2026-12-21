// Item 2 (D1444): rStats.js's steps of naInterp against 02-nainterp-steps.txt (the fill, stl's seasonal)
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const j = JSON.parse(readFileSync("test/fixtures/fuzz1351/na.json", "utf8"));
const cases = j.experiments["fuzz1351-na-ts"].cases.filter((c: any) => c.fn === "na.interp");
const nums = (v: unknown): number[] => [v].flat().map((s) => (s === "NA" || s === "NaN" ? NaN : Number(s)));
const rtxt = readFileSync("experiments/w147/w1num2/02-nainterp-steps.txt", "utf8").split("== series ").slice(1);
cases.forEach((c: any, k: number) => {
  const x = nums(c.input.x); const n = x.length; const m = 12;
  const miss = x.map((v, i) => (Number.isNaN(v) ? i : -1)).filter((i) => i >= 0);
  const block = rtxt[k]!; const line = (key: string): number[] => block.split("\n").find((l) => l.startsWith(key))!.slice(key.length).trim().split(/\s+/).map(Number);
  const rFill = line("fill"), rSeas = line("stl seasonal");
  // the fill as naInterp makes it
  const four = A.fourier({ frequency: m, K: 5, n }).columns;
  const tm = (n + 1) / 2, ts = n / 2;
  const rows = x.map((_, t) => [...four.map((col: number[]) => col[t]!), ...Array.from({ length: 4 }, (_, d) => ((t + 1 - tm) / ts) ** (d + 1))]);
  const ok = x.map((v, i) => (Number.isNaN(v) ? -1 : i)).filter((i) => i >= 0);
  const f = A.lm(ok.map((i) => rows[i]), ok.map((i) => x[i]), {});
  const pred = (r: number[]): number => f.coefficients[0] + r.reduce((s: number, v: number, jj: number) => s + v * f.coefficients[jj + 1], 0);
  const fill = x.map((v, i) => (Number.isNaN(v) ? pred(rows[i]!) : v));
  const s = A.stl(fill, { frequency: m, sWindow: 11, robust: true }).seasonal;
  const sR = A.stl(fill.map((v, i) => (miss.includes(i) ? rFill[miss.indexOf(i)]! : v)), { frequency: m, sWindow: 11, robust: true }).seasonal;
  console.log(k + 1, "fill d", miss.map((i, q) => (fill[i]! - rFill[q]!).toExponential(1)).join(","), "seas d", [0, ...miss].map((i, q) => (s[i] - rSeas[q]!).toExponential(1)).join(","), "seas(R fill) d", [0, ...miss].map((i, q) => (sR[i] - rSeas[q]!).toExponential(1)).join(","));
});
