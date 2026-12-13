import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { lm } from "../src/index.js";

describe("synthetic Air Quality known regression", () => {
  it("recovers the designed OLS coefficients from the checked-in CSV", () => {
    const csv = readFileSync(
      fileURLToPath(new URL("../datasets/synthetic/air-quality-timeseries/data.csv", import.meta.url)),
      "utf8",
    ).trim().split(/\r?\n/);
    const header = csv[0]!.split(",");
    const col = (name: string) => header.indexOf(name);
    const rows = csv.slice(1).map((line) => line.split(","));
    const y = rows.map((r) => Number(r[col("CO(GT)")]));
    const x = rows.map((r) => [Number(r[col("T")]), Number(r[col("RH")])]);
    const fit = lm(x, y);

    const observed = fit.coefficients;
    const expected = [2.0, 0.035, 0.012];
    console.log("Synthetic Air Quality rStats.js OLS:", {
      coefficients: observed,
      standardErrors: fit.coefTable.stdError,
      tValues: fit.coefTable.tValue,
      pValues: fit.coefTable.pValue,
      sigma: fit.sigma,
      rSquared: fit.rSquared,
      fStatistic: fit.fStatistic,
      fPValue: fit.fPValue,
      dfResidual: fit.dfResidual,
    });

    expect(rows).toHaveLength(9358);
    expect(header).toHaveLength(15);
    expect(fit.rank).toBe(3);
    expect(fit.dfResidual).toBe(9355);
    for (let i = 0; i < expected.length; i++) {
      expect(observed[i]).toBeCloseTo(expected[i]!, 6);
    }
    expect(fit.sigma).toBeCloseTo(0.25, 3);
    expect(fit.rSquared).toBeGreaterThan(0.45);
    expect(fit.fStatistic?.numdf).toBe(2);
    expect(fit.fStatistic?.dendf).toBe(9355);
    expect(fit.fPValue).toBeLessThan(1e-100);
  });
});
