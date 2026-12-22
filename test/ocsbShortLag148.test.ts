// 1.48.0 (B10d): ocsbTest's lag selection on short series as forecast 9.1.0 (m = 4, maxlag 3, n = 10 to 22):
// the candidates are compared on the common sample, and a candidate with no residual degrees of freedom has the
// criterion -Inf and is chosen (lag 0 on 10 values, 1 on 11, 2 on 12, and on 13 the lag 3 whose fit stops). Expected
// values from experiments/w148/b10d/01-ocsb-aic-short.R (rstats-oracle-amd64:4.6.2-w147b).
import { describe, expect, it } from "vitest";
import { ocsbTest } from "../src/timeseries/stl.js";

const full = Array.from({ length: 48 }, (_, i) => 10 + i * 0.1 + [0, 5, 2, -3][i % 4]! + ((i * 37) % 11) / 10);
// [n, statistic, lag]; null where R stops with "Model did not reach a solution"
const R: Record<"AIC" | "BIC" | "AICc", [number, number | null, number | null][]> = {
  AIC: [
    [10, -0.212706207640288, 0],
    [11, -1.10228177151963, 1],
    [12, -0.0263157894736809, 2],
    [13, null, null],
    [14, 0.399341377640944, 2],
    [15, 0.671282946841363, 2],
    [16, -0.0315856663389638, 2],
    [17, -0.288331012921175, 3],
    [18, -0.452665660840509, 3],
    [19, -0.543812693693315, 3],
    [20, -0.857257430401877, 3],
    [21, -0.773189142087249, 3],
    [22, -0.86870239133915, 3],
  ],
  BIC: [
    [10, -0.212706207640288, 0],
    [11, -1.10228177151963, 1],
    [12, -0.0263157894736809, 2],
    [13, null, null],
    [14, 0.399341377640944, 2],
    [15, 0.671282946841363, 2],
    [16, -0.0315856663389638, 2],
    [17, -0.288331012921175, 3],
    [18, -0.452665660840509, 3],
    [19, -0.543812693693315, 3],
    [20, -0.586166892749691, 2],
    [21, -0.513528866002559, 2],
    [22, -0.565553667677152, 2],
  ],
  AICc: [
    [10, -0.212706207640288, 0],
    [11, -1.10228177151963, 1],
    [12, -0.0263157894736809, 2],
    [13, null, null],
    [14, 0.384138387052893, 3],
    [15, 0.365471526506721, 0],
    [16, -0.131808618033584, 0],
    [17, 0.0370014723735178, 0],
    [18, -0.0814344172943687, 0],
    [19, -0.433633148266185, 2],
    [20, -0.586166892749691, 2],
    [21, -0.513528866002559, 2],
    [22, -0.565553667677152, 2],
  ],
};

describe("ocsbTest: lag selection on short series (forecast 9.1.0)", () => {
  for (const method of ["AIC", "BIC", "AICc"] as const) {
    it(method, () => {
      for (const [n, stat, lag] of R[method]) {
        const f = () => ocsbTest(full.slice(0, n), { frequency: 4, lagMethod: method, maxlag: 3 });
        if (stat === null) { expect(f, `n = ${n}`).toThrow(/did not reach a solution/); continue; }
        const r = f();
        expect(r.lagOrder, `n = ${n}`).toBe(lag);
        expect(r.statistic, `n = ${n}`).toBeCloseTo(stat, 9);
      }
    });
  }
  it("9 values (m + 5) are too few for the lags", () => {
    expect(() => ocsbTest(full.slice(0, 9), { frequency: 4, lagMethod: "AIC", maxlag: 3 })).toThrow(/too few/);
  });
});
