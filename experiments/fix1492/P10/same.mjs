// Ordinary series (complete, near 0) against another build: OLD=<bundle> TS=<bundle> node same.mjs
import { randomCase, fitAt, tryIt, f6 } from "./util.mjs";
const O = await import(process.env.OLD); O.setWarningHandler?.(() => {});
let n = 0, same = 0; const moved = [];
for (let k = 0; k < 300; k++) {
  const c = randomCase(k); if (c.x.some(Number.isNaN) || c.fixed) continue; n++;
  const a = tryIt(() => fitAt(c, 0, 0)), b = tryIt(() => O.arima(c.x, { order: c.order, seasonal: { order: c.seasonal, period: c.s }, ...(c.regs.length ? { xreg: c.regs } : {}) }));
  const g = (f) => JSON.stringify([f.err, f.coef, f.loglik, f.sigma2, f.varCoef, f.residuals]);
  if (g(a) === g(b)) same++; else moved.push(`${k} ${c.order}|${c.seasonal}|${c.s} regs${c.regs.length} ${f6([a.err ?? a.loglik, b.err ?? b.loglik, a.sigma2, b.sigma2])}`);
}
console.log({ n, same }); moved.forEach((m) => console.log(m));
