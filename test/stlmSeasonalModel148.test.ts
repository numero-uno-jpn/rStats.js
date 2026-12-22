// 1.48.0 (B10d): stlm with a seasonal third letter of etsModel makes the model non-seasonal with forecast 9.1.0's
// warning (experiments/w148/b10d/03b-stlm-seasonal-model-values.R, UKgas[1:40], m = 4), and a model string that is not
// three characters is ets()'s error (03-ets-model-string.R).
import { describe, expect, it } from "vitest";
import { stlm } from "../src/entries/timeseries.js";
import { ets } from "../src/timeseries/ets.js";

const y = [160.1, 129.7, 84.8, 120.1, 160.1, 124.9, 84.8, 116.9, 169.7, 140.9, 89.7, 123.3, 187.3, 144.1, 92.9, 120.1, 176.1, 147.3, 89.7, 123.3,
  185.7, 155.3, 99.3, 131.3, 200.1, 161.7, 102.5, 136.1, 204.9, 176.1, 112.1, 140.9, 227.3, 195.3, 115.3, 142.5, 244.9, 214.5, 118.5, 153.7];
const WARN = "The ETS model must be non-seasonal, ignoring the specified seasonal component.";
describe("stlm: a seasonal etsModel (forecast 9.1.0)", () => {
  for (const [em, method, loglik, warned] of [["AAA", "ETS(A,A,N)", -153.159995741988, true], ["ZZZ", "ETS(M,A,N)", -150.209011500551, true],
    ["MNA", "ETS(M,N,N)", -154.191840716894, true], ["ZZN", "ETS(M,A,N)", -150.209011500551, false]] as const) {
    it(em, () => {
      const f = stlm(y, { frequency: 4, etsModel: em });
      expect((f.model as { method: string }).method).toBe(method);
      // (rStats.js's optimiser finds a log-likelihood at least as high as R's, also for ZZN, which the change does not touch)
      expect((f.model as { loglik: number }).loglik).toBeGreaterThanOrEqual(loglik - 1e-6);
      expect(f.warnings.includes(WARN)).toBe(warned);
    });
  }
  it("a model string of another length is ets()'s error", () => {
    const msg = "`model` must be a three-character string or the output of a previous call to `ets()`.";
    expect(() => ets(y, { frequency: 4, model: "AA" })).toThrow(msg);
    expect(() => stlm(y, { frequency: 4, etsModel: "MAdN" })).toThrow(msg);
  });
});
