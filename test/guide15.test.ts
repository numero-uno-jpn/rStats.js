// The examples of the analysis guide's fifteenth chapter (docs/guide/15-sample-size.md and its Japanese version,
// 1.44.0) against R (test/fixtures/guide15.json from oracle/guide15.R): every number the chapter shows.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  coxEquality, coxNis, esH, mcnemarSampleSize, ph2simon, powerCT, powerPropTest, powerTTest, pwr2pTest, pwrRTest,
  selectionDesign, setWarningHandler, twoSampleMeanEquality, twoSampleMeanEquivalence, twoSampleMeanNis,
  twoSampleProportionEquality, twoSampleProportionNis, twoSampleSurvivalEquality, wpCorrelation, wpRmanova,
} from "../src/index.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const r = JSON.parse(readFileSync(new URL("./fixtures/guide15.json", import.meta.url), "utf8")) as Record<string, any>;
const close = (got: number, want: number, tol = 1e-10): void => {
  expect(Math.abs(got - want) / Math.max(1, Math.abs(want)), `${got} vs ${want}`).toBeLessThan(tol);
};
/** what the chapter prints: the value rounded as shown */
const shown = (v: number, digits: number): number => Number(v.toFixed(digits));

describe("analysis guide 15: sample size and power", () => {
  it("1. two means", () => {
    close(powerTTest({ delta: 0.5, sd: 1, power: 0.8 }).n!, r.powerT, 1e-8);
    close(powerTTest({ n: 50, delta: 0.5, sd: 1 }).power!, r.powerTPower);
    close(twoSampleMeanEquality(0.05, 0.2, 1, 1, 0.5), r.meanEq);
    close(twoSampleMeanEquality(0.05, 0.2, 1, 2, 0.5), r.meanEqK2);
    close(twoSampleMeanNis(0.05, 0.2, 1, 1, -0.3, 0), r.meanNis);
    close(twoSampleMeanEquivalence(0.05, 0.2, 1, 1, 0.3, 0), r.meanEqv);
    expect([shown(r.powerT, 2), shown(r.meanEq, 2), Math.ceil(r.powerT), Math.ceil(r.meanEq)]).toEqual([63.77, 62.79, 64, 63]);
    expect([shown(r.powerTPower, 4), shown(r.meanEqK2, 2), shown(r.meanEqK2 / 2, 2), shown(r.meanNis, 2), shown(r.meanEqv, 2)]).toEqual([0.6969, 94.19, 47.09, 137.39, 190.31]);
  });

  it("the warning on the null side", () => {
    const seen: string[] = [];
    setWarningHandler((message) => { seen.push(message); });
    try {
      // the true difference 0 against a superiority margin 0.3 (H0: 0 <= 0.3 holds): R's number, and the warning
      expect(twoSampleMeanNis(0.05, 0.2, 1, 1, 0.3, 0)).toBeCloseTo(r.meanNis, 10);
    } finally {
      setWarningHandler(null);
    }
    expect(seen).toEqual(["the true difference is on the null side: no sample size reaches the power"]);
  });

  it("2. two proportions", () => {
    close(powerPropTest({ p1: 0.65, p2: 0.85, power: 0.8 }).n!, r.propTest, 1e-8);
    close(pwr2pTest({ h: esH(0.65, 0.85), power: 0.8 }).n!, r.pwr2p, 1e-8);
    close(twoSampleProportionEquality(0.05, 0.2, 0.65, 0.85, 1), r.propEq);
    close(twoSampleProportionNis(0.05, 0.2, 0.85, 0.85, 1, 0, -0.1), r.propNis);
    expect([shown(r.propTest, 2), shown(r.pwr2p, 2), shown(r.propEq, 2), shown(r.propNis, 2)]).toEqual([72.39, 70.85, 69.66, 157.66]);
  });

  it("3. paired proportions", () => {
    close(mcnemarSampleSize(0.05, 0.2, 0.2 / 0.5, 0.7), r.mcnemar);
    expect(shown(r.mcnemar, 2)).toBe(58.63);
  });

  it("4. survival", () => {
    // gamma = 0: the closed form of uniform entry (R's TrialSize: NaN there; at 1e-6 within its rounding)
    close(twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 1, 0), r.survUniform, 1e-12);
    expect(r.survGammaZero).toBe("NaN");
    close(r.survTrialSize, r.survUniform, 1e-8);
    close(coxEquality(0.05, 0.2, Math.log(2), 0.5, 0.8), r.coxEq);
    close(coxNis(0.05, 0.2, 0, 0.5, 0.8, -0.2), r.coxNis);
    close(powerCT(150, 150, 0.5, 0.6, 0.7), r.powerCT);
    expect([shown(r.survUniform, 2), shown(r.coxEq, 2), shown(r.coxNis, 2), shown(r.powerCT, 4)]).toEqual([40.23, 81.68, 772.82, 0.6205]);
  });

  it("5. correlation and repeated measures", () => {
    // WebPower's solved n carries uniroot's tolerance; rStats.js solves to the last digits
    close(wpCorrelation({ r: 0.3, power: 0.8 }).n, r.wpCor, 1e-6);
    close(pwrRTest({ r: 0.3, power: 0.8 }).n!, r.pwrR, 1e-6);
    close(wpCorrelation({ n: 50, r: 0.3 }).power, r.wpCorPower);
    close(wpRmanova({ ng: 1, nm: 4, f: 0.25, nscor: 0.8, power: 0.8, type: 1 }).n, r.rmanova, 1e-4);
    expect([shown(r.wpCor, 2), shown(r.pwrR, 2), shown(r.wpCorPower, 4), shown(r.rmanova, 2)]).toEqual([83.95, 84.07, 0.5729, 205.02]);
  });

  it("6. phase II trials", () => {
    const s = ph2simon(0.2, 0.4, 0.05, 0.2);
    const row = (d: { r1: number; n1: number; r: number; n: number; enP0: number; petP0: number }) => [d.r1, d.n1, d.r, d.n, d.enP0, d.petP0];
    row(s.minimax).forEach((v, i) => close(v, r.simon.minimax[i]));
    row(s.optimal).forEach((v, i) => close(v, r.simon.optimal[i]));
    expect(shown(r.simon.optimal[4], 2)).toBe(20.58);
    const sel = selectionDesign({ p: 0.2, D: 0.15, k: 3 });
    expect(sel.n).toBe(r.selection.n);
    close(sel.probability, r.selection.probability, 1e-12);
    close(selectionDesign({ p: 0.2, D: 0.15, k: 3, n: 43 }).probability, r.selection.below, 1e-12);
    expect([sel.n, shown(r.selection.probability, 4), shown(r.selection.below, 4)]).toEqual([44, 0.9028, 0.8994]);
  });
});
