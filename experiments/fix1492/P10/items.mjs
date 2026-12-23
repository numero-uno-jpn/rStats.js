// The calls of the review's findings TS1 to TS7, TS9 to TS12. TS=<bundle> node items.mjs
import { L, G, U, seed, f6, tryIt, direct } from "./util.mjs";
const se = (f) => f.varCoef.map((r, i) => Math.sqrt(r[i])), out = (k, f) => console.log(k, f6(tryIt(f)?.err ?? tryIt(f)));
seed(6); let l = 0;
const y1 = Array.from({ length: 60 }, (_, t) => { l += 0.3 * G() + 0.1; return +(l + 5 * Math.sin((t * Math.PI) / 6) + G()).toFixed(2); });
const gap = y1.map((v, t) => (t % 12 === 5 ? NaN : v)), air = { order: [0, 1, 1], seasonal: [0, 1, 1], frequency: 12 };
for (const k of [0, 2000, 45000]) out(`TS1 +${k} (sigma2, width)`, () => { const f = L.forecastArima(gap.map((v) => v + k), air), c = L.forecastFromArima(f, { h: 1 }); return [f.sigma2, c.upper[0][1] - c.lower[0][1]]; });
const date = [45002, 45031, 45065, 45092, 45122, 45154, 45183, 45210, 45245, 45270, 45303, 45331, 45365, 45391, 45421, 45452, 45482, 45511, 45543, 45570, 45603, 45636, 45661, 45691, 45722, 45751, 45780, 45814, 45843, 45873, 45905, 45932, 45962, 45993, 46021, 46050, 46080, 46114, 46145, 46173, 46201, 46231, 46260, 46292, 46321, 46352, 46384, 46412, 46440, 46473, 46506, 46533];
const y2 = [50.58, 49.09, 48.39, 50.95, 50.18, 50.86, 50.3, 50.33, 50.86, 52.21, 48.41, 49.89, 52.2, 49.51, 48.98, 49.36, 51.56, 49.39, 48.76, 50.27, 49.12, 50, 50.2, 49.48, 49.22, 48.28, 47.4, 48.83, 48.81, 51.07, 49.1, 49.07, 49.4, 48.94, 48.37, 50.11, 49.21, 50.28, 49.83, 50.9, 48.88, 50.96, 49.86, 50.68, 50.86, 51.78, 51.71, 49.49, 49.62, 51.58, 51.43, 51.48];
for (const c of [0, 45000]) out(`TS2 date - ${c} (sigma2, MLE, loglik)`, () => { const f = L.forecastArima(y2, { ...air, frequency: 4, xreg: [date.map((v) => v - c)] }); return [f.sigma2, f.sigma2Mle, f.loglik]; });
const s = [10, 12, 15, 20, 25, 30, 33, 32, 27, 20, 14, 11], m = Array.from({ length: 36 }, (_, t) => s[t % 12] + 2 * Math.floor(t / 12));
for (const [k, z] of [["one missing", m.map((v, t) => (t === 17 ? NaN : v))], ["complete", m]]) out(`TS3 ${k} (drift, sigma2, forecasts; true 16 18 21)`, () => { const f = L.autoArima(z, { frequency: 12 }); return [f.coef, f.sigma2, L.forecastFromArima(f, { h: 3 }).mean]; });
const y4 = [49.57, 49.92, 48.98, 50.79, NaN, 50.35, 51.45, 51.62, 50.94, 49.24, NaN, 51.15, 51.53, 51.47, NaN, 51.06, 50.89, 51.69, 54.48, 53.62, 53.77];
const o4 = { order: [1, 0, 0], seasonal: { order: [0, 1, 0], period: 4 } }, st = y4.map((_, t) => +(t >= 18)), q = y4.map((_, t) => (t - 10) ** 2);
seed(1); { const nz = y4.map(() => G()); for (const [k, X] of [["step+noise", [st, nz]], ["q+step+noise", [q, st, nz]]]) out(`TS4 ${k}`, () => { const f = L.arima(y4, { ...o4, xreg: X }); return [f.coef, se(f), f.loglik, f.warnings.length]; }); }
let nan = 0, below = 0;
for (let k = 1; k <= 60; k++) { seed(k); const nz = y4.map(() => G()), f = L.arima(y4, { ...o4, xreg: [q, st, nz] }), g = L.arima(y4, { ...o4, xreg: [st, nz] }); if (!f.warnings.length && se(f).some(Number.isNaN)) nan++; if (f.nobs === g.nobs && f.loglik < g.loglik - 1e-3) below++; }
console.log("TS4 of 60: NaN SE without a warning", nan, "below the nested model", below);
let lost = 0;
for (let k = 1; k <= 60; k++) {
  seed(k); const d = Array.from({ length: 40 }, (_, t) => 45000 + 7 * t + Math.floor(3 * U())), z = d.map(() => G()); let e = 0;
  const y = d.map((v, i) => { e = 0.5 * e + G(); return +(10 + 0.02 * (v - 45000) + 0.8 * z[i] + e).toFixed(2); }), o = { order: [1, 0, 0], method: "ML", fixed: [NaN, NaN, 0.02, NaN] };
  if (L.arima(y, { ...o, xreg: [d.map((v) => v - 45000), z] }).loglik - L.arima(y, { ...o, xreg: [d, z] }).loglik > 1e-3) lost++;
}
console.log("TS5 fits below the maximum of 60:", lost);
seed(5); l = 0; let b = 0;
const y6 = Array.from({ length: 36 }, (_, t) => { b = 0.5 * b + G(); l += b * 0.5; return l + 3 * Math.sin((t * Math.PI) / 2) + G(); });
for (const k of [0, 5000, 20000, 30000]) out(`TS6 +${k} (loglik, sigma2, SE at 4)`, () => { const f = L.arima(y6.map((v) => v + k), { order: [1, 2, 0], seasonal: { order: [0, 1, 0], period: 4 } }); return [f.loglik, f.sigma2, L.predictArima(f, 4).se[3]]; });
seed(1); const x7 = Array.from({ length: 36 }, (_, t) => 7 * t + Math.floor(5 * U())); l = 0; const y7 = x7.map(() => +(l += G()).toFixed(2));
for (const c of [0, 45000]) out(`TS7 date + ${c} (slope, SE)`, () => { const f = L.arima(y7, { order: [1, 2, 1], seasonal: { order: [0, 1, 0], period: 4 }, xreg: [x7.map((v) => v + c)] }); return [f.coef[2], se(f)[2]]; });
const w = [5, 7, 6, 8, 9, 7, 8, 10, 9, 11, 10, 12];
out("TS9 forecast 0.5 %, 50 %, forecastEts 0.5 %", () => [...[0.005, 0.5].map((p) => L.forecast(w, { h: 1, level: [p] }).upper), L.forecastEts(L.ets(w), { h: 1, level: [0.005] }).upper]);
out("TS10 arima0 at frequency 4.35, 4 (loglik)", () => [4.35, 4].map((frequency) => L.arima0(y7, { order: [0, 1, 1], seasonal: [0, 1, 1], frequency }).loglik));
for (const n of [12]) { seed(3); let v = 0; const z = Array.from({ length: n }, () => (v += G())); for (const k of [0, 990, 1010, 5000, 1e6]) out(`TS11 (0,1,0) +${k} sigma2`, () => L.forecastArima(z.map((a) => a + k), { order: [0, 1, 0] }).sigma2); }
out("TS12", () => L.autoArima(y7, { xreg: [y7.map((_, i) => +(i > 9)), y7.map((_, i) => +(i <= 9))] }).coef);
