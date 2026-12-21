// Item 3 (D1443): thetaf with missing values (03b-thetaf-alpha.txt): ets on the series with the NA kept, the drift's n
// the length or the observed count
import { readFileSync } from "node:fs";
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const num = (s: string): number => (s === "NA" ? NaN : Number(s));
for (const s of readFileSync("experiments/w147/w1num2/03b-thetaf-alpha.txt", "utf8").split("#### series ").slice(1)) {
  const x = s.split("\n")[1]!.slice(2).trim().split(/\s+/).map(Number);
  for (const b of s.split(/^== /m).slice(1)) {
    const lines = b.split("\n"); const miss = lines[0]!.replace("missing", "").trim().split(",").filter((v) => v !== "").map(Number);
    const meanL = lines.find((l) => l.startsWith("mean ")); if (!meanL) { console.log(lines[0], "R error"); continue; }
    const rm = meanL.slice(5).trim().split(/\s+/).map(num);
    const y = x.slice(); for (const p of miss) y[p - 1] = NaN;
    const fit = A.ets(y, { model: "ANN", optCrit: "mse" }); const alpha = fit.par.alpha;
    const fc = A.forecastEts(fit, { h: 3, level: [80, 95] });
    const obs = y.map((v, i) => (Number.isNaN(v) ? -1 : i)).filter((i) => i >= 0);
    const bb = A.lm(obs.map((t) => [t + 1]), obs.map((t) => y[t]), {}).coefficients[1];
    const out = [y.length, obs.length].map((n) => fc.mean.map((v: number, i: number) => v + (bb / 2) * (i + 1 - 1 + 1 / alpha - (1 - alpha) ** n / alpha)));
    console.log(lines[0]!.padEnd(14), "alpha", alpha.toFixed(4), "n=length d", out[0].map((v: number, i: number) => (v - rm[i]!).toExponential(1)).join(","), "n=observed d", out[1].map((v: number, i: number) => (v - rm[i]!).toExponential(1)).join(","));
  }
}
