// B10d item 2: rStats.js's ets AAN with alpha fixed at 0.3 against forecast 9.1.0's loglik (experiments/w148/a1/03-ets-na-91.txt)
import { readFileSync } from "node:fs";
import { ets } from "../../../src/timeseries/ets.js";
const [d91] = readFileSync("experiments/w148/a1/03-ets-na-91.txt", "utf8").trim().split("\n").map((l) => JSON.parse(l));
for (const r of d91.fits as any[]) {
  if (r.error || r.model !== "AAN" || r.alpha !== 0.3) continue;
  const y: number[] = d91.base.slice(); if (r.where > 0) y[r.where - 1] = NaN;
  const own = ets(y, { model: "AAN", damped: false, alpha: 0.3 });
  console.log(`NA@${r.where}: R ${Number(r.loglik).toFixed(6)} own ${own.loglik.toFixed(6)} beta ${own.par.beta}`);
}
