// Faults of review2 (models-mixed-2): simulateGlmer drew Gamma and gaussian responses without the prior weights (the
// model's variance of row i is sigma^2 v(mu_i) / w_i), and a row of weight 0 failed every per-row bootstrap replicate.
import { describe, expect, it } from "vitest";
import { glmer } from "../src/models/glmer.js";
import { lmer } from "../src/models/lmer.js";
import { simulateGlmer } from "../src/models/mixedSimulate.js";
import { bootMerLmer } from "../src/models/mixedBoot.js";
import { lmerPredict } from "../src/models/mixedPredict.js";

const n = 48;
const g = Array.from({ length: n }, (_, i) => `g${Math.floor(i / 6)}`);
const x = Array.from({ length: n }, (_, i) => i % 6);
const y = x.map((v, i) => 5 + 0.8 * v + Math.sin(3 * (Math.floor(i / 6) + 1)) + 0.7 * Math.sin(17 * i + 1));
const W = x.map((_, i) => (i < 24 ? 1 : 100));

describe("simulateGlmer: the dispersion of row i is sigma^2 / w_i", () => {
  for (const [family, link] of [["Gamma", "log"], ["gaussian", "log"]] as const) {
    it(family, () => {
      const fit = glmer("y ~ x + (1|g)", { x, y, g }, { family, link, weights: W });
      const sims = simulateGlmer(fit, { nsim: 4000, seed: 3, useU: true });
      for (const i of [0, 47]) {
        const col = sims.map((s) => (s as number[])[i]!);
        const mean = col.reduce((a, b) => a + b, 0) / col.length;
        const sd = Math.sqrt(col.reduce((a, b) => a + (b - mean) ** 2, 0) / (col.length - 1));
        const expected = (fit.sigma / Math.sqrt(W[i]!)) * (family === "Gamma" ? mean : 1);
        expect(sd / expected).toBeCloseTo(1, 1);
      }
    });
  }
});

describe("bootMerLmer with a row of weight 0", () => {
  it("a per-row statistic has the fit's length in every replicate", () => {
    const weights = x.map((_, i) => (i === 5 ? 0 : 1));
    const fit = lmer("y ~ x + (1|g)", { x, y, g }, { weights });
    const boot = bootMerLmer(fit, (m) => lmerPredict(m).fit, { nsim: 5, seed: 1 });
    expect(boot.failures).toBe(0);
    expect(boot.t[0]!.length).toBe(boot.t0.length);
  });
});
