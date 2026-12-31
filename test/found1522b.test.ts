import { describe, expect, it } from "vitest";
import { glmNb } from "../src/entries/regression.js";
import { glmer } from "../src/entries/mixed.js";
import { coords, roc } from "../src/entries/tests.js";

// Found by the differential fuzzing for 1.52.2 (nucbox, watch1522j)

describe("glmNb on separated data", () => {
  // glmNb#7000010612: "inner loop 1; cannot correct step size" in this order of the rows, a fit in another
  const d = {
    x1: [327, 207, 270, 229, 180, 278, 388, 323, 172, 298, 10248, 263, 122, 208, 312],
    g: ["mid", "low", "low", "low", "low", "low", "control", "control", "high", "high", "high", "high", "high", "high", "high"],
    y: [0, 3, 1, 0, 2, 2, 0, 0, 2, 0, 0, 3, 9, 2, 1],
  };
  it("returns the Poisson limit in either order of the rows", () => {
    const back = { x1: [...d.x1].reverse(), g: [...d.g].reverse(), y: [...d.y].reverse() };
    for (const data of [d, back]) {
      const fit = glmNb("y ~ log(x1) + g", data);
      expect(fit.theta).toBe(Infinity);
      expect(Math.abs(fit.deviance - 9.1132876)).toBeLessThan(0.01);
      expect(fit.warnings.some((w) => w.includes("separated"))).toBe(true);
    }
  });
});

describe("coords: the weights of the best threshold are decimals", () => {
  // examples#7000463374: with the weights (1, 0.4), r = 1.5, two thresholds have the distance 0.3625 (pROC: both)
  const y = [1, 1, 0, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 0];
  const a = [0.29, -0.39, 0.41, 0.76, 0.09, -0.27, 1.51, -1.59, -1.43, -0.11, 2.13, 0.76, 1.08, 1.79, 2.67, -1.43, 2.55, -1.06, 0.09, -1.43, -0.36, 0.46, -0.75, 1.27, 1.38, 2.13, 0.22, -0.2, -1.28, -0.36, -0.48, 2.34, 0.63, 0.41, -0.39, 1, 0.22, 1.08, 2.8, -1.43];
  it("keeps every tied threshold", () => {
    const best = coords(roc(y, a), "best", { bestMethod: "closest.topleft", bestWeights: [1, 0.4] });
    expect(best.threshold.map((t) => +t.toFixed(3))).toEqual([0.35, -0.315]);
  });
});

describe("glmer on separated data: the lowest point reached", () => {
  // glmer#7000005337: theta was -2.3e-8 (0 in 1.52.1)
  const d = {
    x1: [36.4, 36.5, 36.6, 36.5, 36.4, 37, 37.4, 38.1, 37.5, 37.2, 36.3, 36.5, 36.6, 37.3, 36.4, 36.7, 37.1, 36.7, 37.3, 37.5, 37.7, 37.2, 37.3, 37.2, 37.1, 37.5, 37, 36.5, 36.9, 37.6, 37, 36.8, 36.4, 38, 36.8, 36.6, 36.6, 36.2, 37.9, 37.1],
    g: ["A", "A", "A", "B", "D", "C", "B", "C", "C", "C", "D", "C", "D", "C", "B", "A", "C", "C", "D", "D", "B", "A", "D", "B", "B", "C", "B", "C", "A", "D", "B", "B", "B", "B", "A", "A", "A", "D", "C", "B"],
    id: ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"],
    y: [0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0],
  };
  it("has an element of theta beside the boundary on it", () => {
    const fit = glmer("y ~ x1 + g + x1:g + (1 | id)", d, { family: "binomial", nAGQ: 7 });
    expect(fit.theta).toEqual([0]);
    expect(Math.abs(fit.logLik + 19.4293185)).toBeLessThan(1e-6);
  });
});
