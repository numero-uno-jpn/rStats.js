// A1 item 1: rStats.js's ets on the designed series of 03-ets-na-91.R, against forecast 9.1.0 and 9.0.2
import { readFileSync } from "node:fs";
import { ets, forecastEts } from "../../../src/timeseries/ets.js";
const [d91, d90] = readFileSync("experiments/w148/a1/03-ets-na-91.txt", "utf8").trim().split("\n").map((l) => JSON.parse(l));
const n = (v: unknown): number => (v === "NA" ? NaN : Number(v));
d91.fits.forEach((r: any, k: number) => {
  const o = d90.fits[k];
  const y: (number | null)[] = d91.base.slice(); if (r.where > 0) y[r.where - 1] = null;
  let mine: any;
  try {
    const opts: any = { model: r.model, damped: false };
    if (typeof r.alpha === "number") opts.alpha = r.alpha;
    const f = ets(y as number[], opts);
    mine = { loglik: f.loglik, par: f.par, mean: forecastEts(f, { h: 2 }).mean };
  } catch (e) { mine = { error: (e as Error).message }; }
  const fmt = (x: any) => x.error ? `ERR ${x.error}` : `ll ${Number(x.loglik).toFixed(6)} par ${[x.par].flat().map((v: any) => Number(v).toFixed(5)).join(",")} mean ${n([x.mean].flat()[0]).toFixed(5)} w ${JSON.stringify(x.warnings ?? [])}`;
  console.log(`NA@${r.where} ${r.model} a=${r.alpha}\n  9.1.0 ${fmt(r)}\n  9.0.2 ${fmt(o)}\n  rStats ${fmt(mine)}`);
});
