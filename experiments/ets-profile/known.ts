// The example ets#400005385 and a few others: the search of 1.51.1 against the trial (log-likelihoods, milliseconds)
import { fitModel, type EtsSpec } from "../../src/timeseries/ets.ts";
import { FINE, DENSE, profileFit } from "./profile.ts";
const y = [3,5,3,4,4,4,5,2,2,4,4,4,4,5,2,2,1,2,5,3,4,5,5,5,4,5,1,1,1,3,5,5,5,5,5,3,1,3,1,1,3,5,5,5,5,5,4,2,1,4,1,4,5,5,5,4,3,3,3,2,2,5,3,4,4,4,5,2,2,4,4,4,4,5,3,3,2,2,5,3,5,5,5,5,3,5,1,1,1,3,5,5,5,5,5,3,3,5,1,1,2,3,5,5,5,5,5,3,1,3,1,1,3,5,5,5,5,5,4,2,1,4,1,4,5,5,5,4,4,4,2,2,2,5,3,5,4,4,3,2,4,4];
const nile = [1120,1160,963,1210,1160,1160,813,1230,1370,1140,995,935,1110,994,1020,960,1180,799,958,1140,1100,1210,1150,1250,1260,1220,1030,1100,774,840,874,694,940,833,701,916,692,1020,1050,969];
const cases: [string, number[], EtsSpec][] = [];
for (const error of ["A", "M"] as const) for (const trend of ["N", "A"] as const) for (const damped of trend === "A" ? [false, true] : [false]) {
  cases.push(["400005385", y, { error, trend, damped, season: "A", m: 12 }], ["Nile", nile, { error, trend, damped, season: "N", m: 1 }]);
}
for (const [name, d, spec] of cases) {
  const t0 = performance.now(), a = fitModel(d, spec), t1 = performance.now(), b = profileFit(d, spec, FINE), t2 = performance.now(), c = profileFit(d, spec, DENSE), t3 = performance.now();
  const L = (v?: number): string => (v === undefined ? "none" : (-v / 2).toFixed(5));
  console.log(name, spec.error + spec.trend + (spec.damped ? "d" : "") + spec.season, "now", L(a?.filter.lik), (t1 - t0).toFixed(0), "| trial", L(b?.lik), (t2 - t1).toFixed(0), `evals ${b?.evals} newton ${b?.newton} alpha ${b?.par.alpha.toFixed(4)}`, "| dense", L(c?.lik), (t3 - t2).toFixed(0));
}
