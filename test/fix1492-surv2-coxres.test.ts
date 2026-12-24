import { describe, expect, it } from "vitest";
import { coxph, coxphResiduals } from "../src/index.js";

const time = [2, 3, 5, 6, 7, 9, 11, 12, 13, 15], status = [1, 1, 0, 1, 1, 0, 1, 1, 0, 1];
const a = [1, 0, 1, 0, 1, 1, 0, 0, 1, 0], b = [2, 5, 1, 4, 4, 2, 6, 3, 5, 1];

describe("coxph residuals with covariates near 1e+-200", () => {
  const flat = (fit: unknown, type: string, weighted?: boolean): number[][] =>
    coxphResiduals(fit as never, { type, ...(weighted === undefined ? {} : { weighted }) } as never) as unknown as number[][];
  const base = coxph(time, status, a.map((v, i) => [v, b[i]!]));
  for (const s of [1e200, 1e-200]) {
    const fit = coxph(time, status, a.map((v, i) => [v * s, b[i]!]));
    // a column in units 1/s times as large: dfbeta and scaledsch of its coefficient are 1/s times, dfbetas is unchanged
    for (const [type, factor, weighted] of [["dfbetas", 1, undefined], ["dfbeta", s, undefined], ["dfbeta", s, false], ["scaledsch", s, undefined]] as const) {
      it(`${type} (covariate times ${s}, weighted ${weighted})`, () => {
        const got = flat(fit, type, weighted);
        flat(base, type, weighted).forEach((row, i) => {
          expect((got[i]![0]! * factor) / row[0]!).toBeCloseTo(1, 8);
          expect(got[i]![1]! / row[1]!).toBeCloseTo(1, 8);
        });
      });
    }
  }
});

describe("weighted deviance residuals of coxph", () => {
  it("are sqrt(w) d also where w times the martingale residual is above 1", () => {
    const w = [3, 1, 2, 3, 1, 2, 1, 3, 1, 2];
    const fit = coxph("Surv(time, status) ~ a", { time, status, a, w }, { weights: "w" });
    const m = coxphResiduals(fit, { type: "martingale" }).map((r) => r[0]!), dev = coxphResiduals(fit, { type: "deviance", weighted: true }).map((r) => r[0]!);
    expect(m.some((v, i) => status[i] === 1 && v * w[i]! > 1)).toBe(true);
    m.forEach((v, i) => {
      const d = Math.sign(v) * Math.sqrt(-2 * (v + (status[i] === 1 ? Math.log(1 - v) : 0)));
      expect(dev[i]).toBeCloseTo(Math.sqrt(w[i]!) * d, 12);
    });
  });
});
