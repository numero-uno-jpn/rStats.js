// rmaMv: the highest maximum with three variance components, against a bound of the likelihood over the whole parameter
// space (experiments/rmamv-certified: branch and bound, exact to 1e-3). 1.51.1 stopped at -15.652 and -26.989.
import { expect, it } from "vitest";
import { rmaMv } from "../src/entries/tests.js";

const cases = [
  { a: ["g0", "g1", "g2", "g2", "g2", "g3", "g3", "g3", "g4", "g4"], b: ["b0", "b0", "b1", "b2", "b1", "b3", "b1", "b3", "b2", "b2"],
    y: [0.0709, -0.3815, -0.7125, -0.2531, -0.5236, -0.145, -4.4161, -1.2142, 0.4862, 0.6713],
    v: [0.01946, 0.04243, 0.1268, 0.277, 0.04613, 0.04645, 0.1013, 0.08857, 0.06729, 0.2128], least: -15.625 },
  { a: ["g0", "g0", "g0", "g1", "g1", "g1", "g1", "g2", "g2", "g3", "g4", "g4", "g4", "g4", "g5", "g5"], b: ["b3", "b2", "b2", "b1", "b3", "b0", "b3", "b1", "b1", "b1", "b1", "b0", "b3", "b3", "b2", "b2"],
    y: [6.1324000000000005, 1.4476, 1.5768, 0.5744, -0.2697, 0.7402, 0.733, 0.4795, -0.348, -0.6124, 0.1648, 0.8492, 0.2976, 0.8826, 1.3956, 1.8975],
    v: [0.0529, 0.07742, 0.0618, 0.02605, 0.1849, 0.02658, 0.04991, 0.02604, 0.02496, 0.01694, 0.05087, 0.04471, 0.05267, 0.1042, 0.1124, 0.04357], least: -26.292 }
];
it.each(cases)("reaches the certified maximum of three components, two of them large", ({ a, b, y, v, least }) => {
  const fit = rmaMv(y, v, { random: ["~ 1 | a", "~ 1 | b", "~ 1 | w"], data: { a, b, w: a.map((_, i) => `r${i}`) } });
  expect(fit["fit.stats"].REML.ll).toBeGreaterThan(least);
  // (the certified value and its margin of 1e-3)
  expect(fit["fit.stats"].REML.ll).toBeLessThan(least + 0.003);
});
