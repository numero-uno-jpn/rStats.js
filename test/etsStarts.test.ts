// ets: the starting values of the smoothing parameters reach the higher of two tops of the likelihood, and a fixed
// value close to its limit leaves a start (claude-code-work's Issue 34; experiments/ets-starts/log.ja.md).
import { describe, expect, it } from "vitest";
import { ets } from "../src/timeseries/ets.js";

const cyclic = [86.1, 93.653, 96.121, 95.582, 94.04, 91.048, 85.272, 77.219, 70.143, 68.548, 74.59, 85.112,
  93.659, 96.391, 95.077, 94.132, 95.776, 97.897, 96.032, 88.221, 78.233, 72.768, 75.307, 83.698,
  93.115, 100.03, 103.979, 106.553, 108.304, 106.9, 99.665, 87.822, 76.961, 73.341, 79.631, 92.722];

describe("ets: the starts of the search", () => {
  it.each([["AAN", -117.3483], ["MAN", -121.908]])("%s of a cyclic series reaches the top at a large beta", (model, loglik) => {
    const free = ets(cyclic, { model, damped: false });
    expect(free.loglik).toBeCloseTo(loglik, 3);
    // no fixed beta does better than the free one
    for (const beta of [1e-4, 0.1, 0.5, 0.9, 0.95, 0.9999]) expect(ets(cyclic, { model, damped: false, beta }).loglik).toBeLessThanOrEqual(free.loglik + 1e-6);
  });

  it("chooses the model with the trend, as R", () => {
    // R 4.5.2, forecast 9.0.2: ETS(A,A,N), AICc 247.43
    const f = ets(cyclic, { model: "ZZN", damped: false });
    expect(f.method).toBe("ETS(A,A,N)");
    expect(f.aicc).toBeLessThan(247.43);
  });

  it("fits with beta, gamma or alpha fixed close to the limit", () => {
    // R: -118.70 with beta 0.95, -117.68 with 0.99
    expect(ets(cyclic, { model: "AAN", damped: false, beta: 0.95 }).loglik).toBeGreaterThan(-118.7);
    expect(ets(cyclic, { model: "AAN", damped: false, beta: 0.99 }).loglik).toBeGreaterThan(-117.68);
    const g = ets(cyclic, { model: "ANA", frequency: 12, gamma: 0.95 });
    expect(g.par.gamma).toBe(0.95);
    expect(g.par.alpha).toBeLessThanOrEqual(0.05 + 1e-12);
    const a = ets(cyclic, { model: "AAA", damped: false, frequency: 12, alpha: 0.97 });
    expect(a.par.alpha).toBe(0.97);
    expect(a.par.gamma!).toBeLessThanOrEqual(0.03 + 1e-12);
  });

  it("the fit does not depend on the scale", () => {
    const f = ets(cyclic, { model: "AAN", damped: false }), g = ets(cyclic.map((v) => v * 1024), { model: "AAN", damped: false });
    expect(g.par.beta!).toBeCloseTo(f.par.beta!, 6);
    expect(g.loglik + cyclic.length * Math.log(1024)).toBeCloseTo(f.loglik, 6);
  });
});
