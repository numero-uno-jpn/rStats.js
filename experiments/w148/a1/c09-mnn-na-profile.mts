// A1 item 1: rStats.js's MNN log-likelihood with alpha 0.3 and a missing value at 2 as a function of the initial level
// (its own fit stops at l 20.036 with -54.20, while R's l 19.845 gives -50.74 on rStats.js's own likelihood: why?)
import { readFileSync } from "node:fs";
import { ets, etsAt, type EtsParameters } from "../../../src/timeseries/ets.js";
const fx = JSON.parse(readFileSync("test/fixtures/etsMissing.json", "utf8"));
const y: number[] = fx.base.slice(); y[1] = NaN;
const spec = { error: "M" as const, trend: "N" as const, damped: false, season: "N" as const, m: 1 };
for (const l of [19.0, 19.5, 19.845, 20.0, 20.036, 20.5, 21]) {
  const f = etsAt(y, spec, { alpha: 0.3, l } as unknown as EtsParameters, 2);
  console.log("l", l, "loglik", f.loglik.toFixed(6), "fitted[1]", f.fitted[1]!.toFixed(4));
}
const own = ets(y, { model: "MNN", damped: false, alpha: 0.3 });
console.log("own", JSON.stringify(own.par), own.loglik);
const y0: number[] = fx.base.slice();
const own0 = ets(y0, { model: "MNN", damped: false, alpha: 0.3 });
console.log("own without NA", JSON.stringify(own0.par), own0.loglik);
