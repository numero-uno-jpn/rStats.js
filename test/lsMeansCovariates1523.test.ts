// lsMeans holds every covariate at its mean. 1.52.3: one with two values (a 0/1 dummy) was averaged over the two values, as
// emmeans does; lmerTest's ls_means (experiments/fuzz-judge-1523/ls-means-covariates.R) uses the mean
import { describe, expect, it } from "vitest";
import { lmer } from "../src/models/lmer.js";
import { lsMeans } from "../src/models/lmerStep.js";

const d = {
  x: [3.2, 1, null, 1.1, 1.5, 8.6, 1.7, 3.3, 8, 2, 2.4, 4.5, 8.3, 7.8, 6.9, 5.6, 4.9, 3.6, 2.3, 4.8, 2.6, 6.4, 3.9, 3.8, 1.5, 4.9, 4.2, 1.1, 2, 4.2, 5, 3.6, 4.3, 2.6, 7.5, 6.1, 3.2, 1.8],
  z: [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
  w: [4.3, 4.3, 5, 4.6, 5.4, 5.1, 5, 4.8, 4.2, 4.8, 4, 3.9, 4.1, 5.7, 3.4, 4.1, 5.5, 4.8, 6.5, 4.4, 4.7, 3.4, 5, 5.9, 4.1, 5.9, 4.7, 2.8, 5.9, 5.7, 5.2, 5.8, 4.8, 4.2, 5.5, 5.2, 5.5, 4.8],
  y: [4.47, 0.88, 3.44, 0.67, 2.45, 9.41, 2.72, 3.3, 7.48, 4.67, 1.9, 2.48, 6.41, 6.28, 4.88, 3.06, 3.63, 1.85, 0.43, 4.96, 3.74, 5.64, 5.97, 4.87, 1.9, 5.94, 2.08, 1.46, 1.12, 4.55, 1.8, 2.54, 0.26, 1.83, 3.82, 5.1, 3.5, 3.04],
  id: Array.from({ length: 38 }, (_, i) => `s${Math.floor(i / 5) + 1}`),
  g: Array.from({ length: 38 }, (_, i) => "abcab"[i % 5]!),
};

describe("lsMeans at the means of the covariates (1.52.3)", () => {
  // the estimates, then the standard errors
  it.each<[string, boolean, number[]]>([
    ["z + g", false, [3.8764529081, 3.3831195747, 3.2306429434, 0.5719812627, 0.5719812627, 0.7355189343]],
    ["z + g", true, [0.4933333333, 0.6458099646, 0.1524766313, 0.7015994681, 0.8422431793, 0.8422431793]],
    ["z * g", false, [3.8904062713, 3.4047479150, 3.2003206487, 0.5681743223, 0.5681743223, 0.7186514355]],
    ["z * g", true, [0.4856583562, 0.6900856225, 0.2044272663, 0.6677800659, 0.8023470919, 0.8023470919]],
    ["x * w + g", false, [3.5839825155, 3.6027983372, 3.4874366587, 0.4784012532, 0.4749577148, 0.5742446844]],
    ["x * w + g", true, [-0.01881582173, 0.09654585675, 0.11536167849, 0.40830316900, 0.53336977937, 0.51511221156]],
  ])("y ~ %s, pairwise %s", (rhs, pairwise, r) => {
    const q = lsMeans(lmer(`y ~ ${rhs} + (1 | id)`, d), { pairwise });
    [...q.estimate, ...q.stdError].forEach((v, i) => expect(Math.abs(v / r[i]! - 1)).toBeLessThan(1e-6));
    expect(q.estimate.length * 2).toBe(r.length);
  });
});
