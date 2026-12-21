// silhouette, ckmeans, classIntervals, naiveBayes and naiveBayesPredict of /multivariate (1.38.0) on covering arrays of
// their options, input axes and extra factors (experiments/fuzz1351-multivariate-cluster.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-multivariate-cluster.json). The calls and the known differences are in
// test/helpers/cluster138.ts. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { CALLS, KNOWN } from "./helpers/cluster138.js";
import { checkFuzz, type FuzzCase } from "./helpers/fuzz.js";

const EXP = "fuzz1351-multivariate-cluster";

describe(EXP, () => {
  it("every case agrees with R or is a known difference", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});

export type { FuzzCase };
