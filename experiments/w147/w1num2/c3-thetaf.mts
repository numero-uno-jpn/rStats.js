// Item 3 (D1443): thetaf with trailing missing values (03-end-missing.txt): the theta method on the series with the NA
// kept (ets skips it in its filter), the drift's n either the length or the observed count; or the trimmed series
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const num = (s: string): number => (s === "NA" ? NaN : Number(s));
for (const s of readFileSync("experiments/w147/w1num2/03-end-missing.txt", "utf8").split("#### series ").slice(1)) {
  const x = s.split("\n")[1]!.slice(2).trim().split(/\s+/).map(Number);
  for (const miss of [[48], [47, 48]]) {
    const b = s.split(`== thetaf missing ${miss.join(",")} \n`)[1]!.split("\n== ")[0]!; const lines = b.split("\n");
    const get = (k: string): number[] => lines.find((l) => l.startsWith(k + " "))!.slice(k.length + 1).trim().split(/\s+/).map(num);
    const y = x.slice(); for (const p of miss) y[p - 1] = NaN;
    const fit = A.ets(y, { model: "ANN", optCrit: "mse" }); const alpha = fit.par.alpha;
    const fc = A.forecastEts(fit, { h: 3, level: [80, 95] });
    const obs = y.map((v, i) => (Number.isNaN(v) ? -1 : i)).filter((i) => i >= 0);
    const bb = A.lm(obs.map((t) => [t + 1]), obs.map((t) => y[t]), {}).coefficients[1];
    for (const n of [y.length, obs.length]) {
      const add = [0, 1, 2].map((i) => (bb / 2) * (i + 1 - 1 + 1 / alpha - (1 - alpha) ** n / alpha));
      const mean = fc.mean.map((v: number, i: number) => v + add[i]!);
      const lower = fc.lower.map((row: number[], i: number) => row.map((v) => v + add[i]!));
      console.log(miss.join(","), "n", n, "mean d", mean.map((v: number, i: number) => (v - get("mean")[i]!).toExponential(1)).join(","), "lower d", lower.flat().map((v: number, i: number) => (v - get("lower")[[0, 3, 1, 4, 2, 5][i]!]!).toExponential(1)).join(","), "fitted d", fit.fitted.map((v: number, i: number) => v - get("fitted")[i]!).reduce((a: number, v: number) => Math.max(a, Math.abs(v)), 0).toExponential(1));
    }
    const t = A.thetaf(x.slice(0, obs.length), { h: 3 });
    console.log(miss.join(","), "trimmed mean d", t.mean.map((v: number, i: number) => (v - get("mean")[i]!).toExponential(1)).join(","), "lower d", t.lower.flat().map((v: number, i: number) => (v - get("lower")[[0, 3, 1, 4, 2, 5][i]!]!).toExponential(1)).join(","));
  }
}
