// 1.49.2, block Q10 (experiments/review4/round4/loessarima.md, LA3): d + D of 3 or more beside a strong AR part. The
// residuals are the innovations of the likelihood that gives sigma2 and logLik: their sum of squares is nobs sigma2
// (the definition of the concentrated sigma2), and forecastArima's sigma2 is it over nobs less the coefficients.
import { describe, expect, it } from "vitest";
import { arima, forecastArima, predictArima } from "../src/entries/timeseries.js";

/** A series whose differences (1 - B)^d (1 - B^s)^D are an AR process with these coefficients */
const integrated = (seed: number, ar: readonly number[], d: number, D: number, s: number, m = 50): number[] => {
  let k = (seed * 7919 + 12345) % 2147483647;
  const u = (): number => (k = (k * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) u();
  const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  let y: number[] = [];
  for (let t = 0; t < m + 300; t++) y.push(z() + ar.reduce((a, b, i) => a + (t > i ? b * y[t - i - 1]! : 0), 0));
  y = y.slice(300);
  for (const lag of [...new Array<number>(d).fill(1), ...new Array<number>(D).fill(s)]) {
    const x = Array.from({ length: lag }, z);
    y.forEach((v) => x.push(v + x[x.length - lag]!));
    y = x;
  }
  return y;
};
const squares = (v: readonly number[]): number => v.reduce((a, e) => (Number.isNaN(e) ? a : a + e * e), 0);

for (const [seed, d, D, s, level] of [[1, 2, 2, 4, 0], [2, 2, 2, 4, 0], [2, 2, 2, 4, 100], [2, 2, 1, 4, 0], [3, 1, 2, 4, 0]] as const) {
  const y = integrated(seed, [1.94, -0.942], d, D, s).map((v) => v + level), n = y.length;
  const o = { order: [2, d, 0] as [number, number, number], method: "ML" as const };
  describe(`arima, (2,${d},0)(0,${D},0)${s}, series ${seed} + ${level}`, () => {
    for (const [name, x] of [["complete", y], ["with gaps", y.map((v, t) => (t % 11 === 7 || (t > 25 && t < 29) ? NaN : v))]] as const) {
      const fit = arima(x, { ...o, seasonal: { order: [0, D, 0], period: s } });
      it(`${name}: the sum of squared residuals is nobs sigma2`, () => {
        // before (complete): 6.8 times it for series 2, 2.1 for series 1
        expect(squares(fit.residuals) / (fit.nobs * fit.sigma2)).toBeCloseTo(1, 2);
        expect(fit.residuals.map(Number.isNaN)).toEqual(x.map(Number.isNaN));
      });
      it(`${name}: forecastArima's sigma2`, () => {
        const f = forecastArima(x, { ...o, seasonal: [0, D, 0], frequency: s });
        expect(f.sigma2 / ((fit.sigma2 * fit.nobs) / (fit.nobs - 2))).toBeCloseTo(1, 2);
      });
      it(`${name}: a residual is the error of the forecast from the values before it, over its standard error`, () => {
        for (const t of [n - 1, n - 12, 40].filter((t) => !Number.isNaN(x[t]!))) {
          const before = arima(x.slice(0, t), { ...o, seasonal: { order: [0, D, 0], period: s }, fixed: fit.coef, transformPars: false });
          const { pred, se } = predictArima(before, 1, { sigma2: 1 });
          expect((x[t]! - pred[0]!) / se[0]!).toBeCloseTo(fit.residuals[t]!, 3);
        }
      });
    }
  });
}
