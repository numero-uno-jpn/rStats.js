// A1 item 1: rStats.js's log-likelihood at forecast 9.1.0's own estimates (etsAt) on the designed series of
// 03-ets-na-91.R, beside rStats.js's own fit: tells an optimiser's stop from another objective
import { readFileSync } from "node:fs";
import { ets, etsAt, type EtsParameters, type EtsSpec } from "../../../src/timeseries/ets.js";
const [d91] = readFileSync("experiments/w148/a1/03-ets-na-91.txt", "utf8").trim().split("\n").map((l) => JSON.parse(l));
for (const r of d91.fits as any[]) {
  if (r.error) continue;
  const y: number[] = d91.base.slice(); if (r.where > 0) y[r.where - 1] = NaN;
  const v = (r.par as string[]).map(Number); const nm = r.parNames as string[];
  const g = (k: string): number | undefined => { const i = nm.indexOf(k); return i >= 0 ? v[i] : undefined; };
  const par: Record<string, unknown> = { alpha: g("alpha") ?? r.alpha, l: g("l") };
  for (const k of ["beta", "phi", "b"]) if (g(k) !== undefined) par[k] = g(k);
  const m = r.model as string;
  const spec: EtsSpec = { error: m[0] as "A", trend: m[1] as "N", damped: false, season: "N", m: 1 };
  const at = etsAt(y, spec, par as unknown as EtsParameters, v.length);
  const opts: any = { model: m, damped: false }; if (typeof r.alpha === "number") opts.alpha = r.alpha;
  const own = ets(y, opts);
  console.log(`NA@${r.where} ${m} a=${r.alpha}: R ll ${Number(r.loglik).toFixed(6)} | rStats at R's par ${at.loglik.toFixed(6)} | rStats own ${own.loglik.toFixed(6)} par ${JSON.stringify(own.par)}`);
}
// the multiplicative fits with a missing value: R's log-likelihood minus rStats.js's at R's estimates, against
// -log(fitted) at the missing time (R's fitted value there)
for (const r of d91.fits as any[]) {
  if (r.error || r.model[0] !== "M" || r.where === 0) continue;
  const y: number[] = d91.base.slice(); y[r.where - 1] = NaN;
  const v = (r.par as string[]).map(Number); const nm = r.parNames as string[];
  const g = (k: string): number | undefined => { const i = nm.indexOf(k); return i >= 0 ? v[i] : undefined; };
  const at = etsAt(y, { error: "M", trend: "N", damped: false, season: "N", m: 1 }, { alpha: g("alpha") ?? r.alpha, l: g("l") } as unknown as EtsParameters, v.length);
  const yhat = Number(r.fitted[r.where - 1]);
  console.log(`MNN NA@${r.where} a=${r.alpha}: R - rStats ${(Number(r.loglik) - at.loglik).toFixed(9)}  -log(fitted at the NA) ${(-Math.log(yhat)).toFixed(9)}`);
}
