// 1.47.0 W4: rStats.js's emtrends of polr and clmm fits in the ordinal modes and of clm with maxDegree 2, against
// probe 15 (R): the largest relative difference of the trends and SEs of each line
import { readFileSync } from "node:fs";
import { clm, polr } from "../../../src/entries/regression.js";
import { clmm } from "../../../src/entries/mixed.js";
import { emtrends, emmSummary } from "../../../src/entries/emmeans.js";
const e = JSON.parse(readFileSync("experiments/fuzz1351-gaps-emm.json", "utf8"));
const c = e.cases[331];
const nums = (v: unknown) => [v].flat().map(Number);
const d: any = { ord: [c.input.data.ord].flat(), A: [c.input.data.A].flat(), x: nums(c.input.data.x) };
d.S = d.x.map((_: number, i: number) => `s${(i % 6) + 1}`);
const R = new Map<string, number[]>();
for (const l of readFileSync("experiments/w147/w4/15-emtrends-polr-clmm.txt", "utf8").split("\n")) {
  const m = /^(\S+ \S+ (?:trend|SE)): (\[.*\])/.exec(l);
  if (m) R.set(m[1]!, JSON.parse(m[2]!.replaceAll("NaN", "null")));
}
const fits: Record<string, any> = { polr: polr("ord ~ A + x", d), clmm: clmm("ord ~ A + x + (1 | S)", d), clm: clm("ord ~ A * x", d) };
const rel = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i]!) / Math.max(Math.abs(b[i]!), 1e-3)));
for (const k of ["polr", "clmm"]) for (const mode of ["latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class"]) {
  const s: any = emmSummary(emtrends(fits[k], "A", { var: "x", mode } as any) as any);
  console.log(k, mode.padEnd(16), "trend", rel(s.data["x.trend"], R.get(`${k} ${mode} trend`)!).toExponential(2), "SE", rel(s.data.SE, R.get(`${k} ${mode} SE`)!).toExponential(2));
}
for (const mode of ["mean.class", "cum.prob"]) {
  const s: any = emmSummary(emtrends(fits.clm, "~ A | degree", { var: "x", mode, maxDegree: 2 } as any) as any);
  console.log("clm2", mode.padEnd(16), "trend", rel(s.data["x.trend"], R.get(`clm2 ${mode} trend`)!).toExponential(2), "SE", rel(s.data.SE, R.get(`clm2 ${mode} SE`)!).toExponential(2));
}
{
  const s: any = emmSummary(emtrends(fits.clm, "~ A | degree", { var: "x", mode: "mean.class", maxDegree: 2 } as any) as any);
  console.log("clm2 mean.class SE js", s.data.SE.map((v: number) => v.toPrecision(10)).join(" "));
  console.log("clm2 mean.class SE R ", R.get("clm2 mean.class SE")!.map((v) => v.toPrecision(10)).join(" "));
  const s1: any = emmSummary(emtrends(fits.clm, "A", { var: "x", mode: "mean.class" } as any) as any);
  console.log("clm1 mean.class SE js", s1.data.SE.map((v: number) => v.toPrecision(10)).join(" "), "trend", s1.data["x.trend"].map((v: number) => v.toPrecision(10)).join(" "));
}
