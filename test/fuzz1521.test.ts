import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clm, clmSummary } from "../src/models/clm.js";
import { clmm, clmmSummary } from "../src/models/clmm.js";
import { glmnet } from "../src/models/glmnet.js";
import { structTS } from "../src/timeseries/structTS.js";

// Faults found by the differential fuzzing after 1.52.0; the values are R 4.6.2's
const fx = JSON.parse(readFileSync(new URL("./fixtures/fuzz-1521.json", import.meta.url), "utf8"));

describe("glmnet: where the path ends", () => {
  for (const c of fx.glmnet)
    it(`${c.case} (${c.family}): as many lambdas as R`, () => {
      const f = glmnet(c.x, c.y, { family: c.family, alpha: c.alpha, standardize: c.standardize });
      expect(f.lambda.length).toBe(c.length);
      expect(f.devRatio.at(-1)).toBeCloseTo(c.devRatioEnd, 6);
    });
});

describe("structTS: a line search through variances of 0", () => {
  it("goes on, as R does", () => {
    expect(structTS(fx.structTS.y, { type: "trend" }).loglik).toBeGreaterThan(fx.structTS.loglik - 1e-4);
  });
});

describe("clm and clmm: covariates with a far observation (10003 typed for 3)", () => {
  const { data, loglik, se } = fx.clm;
  it("clm gives R's standard errors", () => {
    const f = clm("y ~ x1 + x2", data);
    expect(f.convergence.code).toBe(0);
    expect(f.logLik).toBeCloseTo(loglik, 5);
    clmSummary(f).values.forEach((r, i) => expect(r[1]! / se[i]).toBeCloseTo(1, 6));
  });
  it("clmm with a variance of 0 gives those of clm", () => {
    const f = clmm("y ~ x1 + x2 + (1 | id)", data);
    expect(f.convergence.code).toBe(0);
    expect(f.varCorr[0]!.stdDev[0]).toBe(0);
    clmmSummary(f).values.forEach((r, i) => expect(r[1]! / se[i]).toBeCloseTo(1, 5));
  });
  it("in any units of the covariates", () => {
    const f = clmm("y ~ x1 + x2 + (1 | id)", { ...data, x1: data.x1.map((v: number) => v * 1000) });
    expect(clmmSummary(f).values[3]![1]! * 1000 / se[3]).toBeCloseTo(1, 5);
  });
});
