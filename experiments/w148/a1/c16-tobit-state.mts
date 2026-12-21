// A1 item 7: tobit drops its inner survreg fit's numericState (the covariance in scaled coordinates); do its
// predictions (se.fit) and dfbeta residuals keep their accuracy when a covariate is near 1e+-300? The same fit with the
// covariate scaled by 2^k: the linear predictor's standard errors do not depend on k (exact powers of two)
import { tobit } from "../../../src/models/tobit.js";
import { survregPredict, survregResiduals } from "../../../src/models/survreg.js";
const n = 40; const x = Array.from({ length: n }, (_, i) => (i % 7) - 3 + i / 50); const z = Array.from({ length: n }, (_, i) => ((i * 5) % 11) / 3);
const y = x.map((v, i) => Math.max(0, 1 + 0.8 * v - 0.5 * z[i]! + Math.sin(i * 1.7)));
for (const k of [0, -900, 900, -1000, 1000]) {
  const xs = x.map((v) => v * 2 ** k);
  const fit = tobit("y ~ xs + z", { y, xs, z } as never);
  let pr: any, res: any, srv: any;
  try { pr = survregPredict(fit as never, { seFit: true } as never); } catch (e) { pr = { error: (e as Error).message }; }
  try { res = survregResiduals(fit as never, { type: "dfbeta" } as never); } catch (e) { res = { error: (e as Error).message }; }
  const se = pr.error ?? [pr.seFit ?? pr.se_fit ?? pr.se].flat().slice(0, 3);
  const dfb = res.error ?? (res as number[][])[0]!.slice(0, 3).map((v: number, j: number) => (j === 1 ? v * 2 ** k : v));
  console.log(`k ${k}: coef ${fit.coefficients.map((v: number, j: number) => (j === 1 ? v * 2 ** k : v).toPrecision(12)).join(" ")} | se.fit ${JSON.stringify(se)} | dfbeta[0] (x unscaled) ${JSON.stringify(dfb)}`);
}
// the response times 2^40 too (tobit divides it by 2^e inside): se.fit / 2^40 and dfbeta of the intercept / 2^40
for (const k of [0, -900, 900]) {
  const xs = x.map((v) => v * 2 ** k); const yy = y.map((v) => v * 2 ** 40);
  const fit = tobit("yy ~ xs + z", { yy, xs, z } as never);
  const pr: any = survregPredict(fit as never, { seFit: true } as never);
  console.log(`y times 2^40, k ${k}: se.fit / 2^40 ${JSON.stringify([pr.seFit].flat().slice(0, 3).map((v: number) => v / 2 ** 40))}`);
}
