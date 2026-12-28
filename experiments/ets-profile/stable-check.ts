// stable() against admissible() on random parameters
import { admissible } from "../../src/timeseries/ets.ts"; import { stable } from "./profile.ts";
const p = new Float64Array(30), q = new Float64Array(30); let bad = 0, yes = 0, holes = 0; const N = 60000;
for (let i = 0; i < N; i++) {
  const m = [1, 2, 4, 7, 12, 24][i % 6]!, B = Math.random() < 0.7, sB = m > 1, al = Math.random(), be = Math.random() * al, ga = Math.random() * (1 - al), ph = Math.random() < 0.5 ? 1 : 0.8 + 0.18 * Math.random();
  const spec: any = { error: "A", trend: B ? "A" : "N", season: sB ? "A" : "N", damped: ph < 1, m };
  const a = admissible(spec, al, B ? be : 0, sB ? ga : 0, ph), b = stable(m, B, sB, al, B ? be : 0, sB ? ga : 0, ph, p, q); if (a !== b) bad++; if (a) yes++;
  if (a && B && !stable(m, B, sB, al, be * Math.random(), sB ? ga : 0, ph, p, q)) holes++; // a smaller beta must be admissible too
}
console.log({ N, admissible: yes, different: bad, smallerBetaNotAdmissible: holes });
