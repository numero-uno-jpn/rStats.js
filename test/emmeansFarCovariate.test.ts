// The standard errors of emmeans with a covariate far from 0 (1.52.1, given#2400032896): x less its shift is the same
// model with exact entries, so that its standard errors are the reference. From the entries of the inverse alone they
// were off by 0.2% at 1e6 + x, as R's are.
import { describe, expect, it } from "vitest";
import { contrast, emmeans, emmSummary, jointTests } from "../src/entries/emmeans.js";
import { glm, lm } from "../src/entries/tests.js";

const z = [0.68, 0.61, 0.8, 0.71, 0.66, 0.8, 0.7, 0.73, 0.87, 0.83, 0.81, 1.18, 0.75, 1.14, 0.91, 0.97, 0.83, 1.08, 0.79, 0.94, 0.62, 0.77, 1.02, 0.89];
const y = [116, 109, 116, 138, 113, 134, 126, 124, 115, 125, 126, 113, 117, 109, 106, 113, 136, 119, 115, 118, 111, 117, 121, 156];
const g = z.map((_, i) => "ABCD"[(i * 7 + (i >> 2)) % 4]!);
const h = z.map((_, i) => (i % 5 < 2 ? "u" : "v"));
const b = y.map((v, i) => ((v + i) % 3 === 0 ? 1 : 0));
// (at 1e6 the column of the interaction falls below the tolerance of the rank of lm, 1e-7 as in R)
const shift = 3e5;
const near = { y, g, h, b, x: z };
// (the values as they are after the addition: x - shift is exact)
const far = { ...near, x: z.map((v) => shift + v) };
near.x = far.x.map((v) => v - shift);
const at = far.x[7]!;

const expectClose = (a: readonly number[], e: readonly number[], tol: number): void => {
  expect(a).toHaveLength(e.length);
  a.forEach((v, i) => expect(Math.abs(v / e[i]! - 1)).toBeLessThan(tol));
};

describe("a covariate near 3e5 with a spread of 0.15", () => {
  const fits = {
    "lm, x * g": (d: typeof near) => lm("y ~ x * g + h", d),
    "lm, an aliased column": (d: typeof near) => lm("y ~ x + I(2 * x) + g", d),
    "glm": (d: typeof near) => glm("b ~ x + g", d, { family: "binomial" }),
  };
  for (const [name, fit] of Object.entries(fits)) {
    it(name, () => {
      const means = (d: typeof near, x: number) => emmeans(fit(d), "g", { at: { x: [x] } });
      const [a, e] = [means(far, at), means(near, at - shift)];
      expectClose(emmSummary(a).data.SE as number[], emmSummary(e).data.SE as number[], 1e-8);
      const [ca, ce] = [contrast(a, "trt.vs.ctrl"), contrast(e, "trt.vs.ctrl")];
      expectClose(emmSummary(ca).data.SE as number[], emmSummary(ce).data.SE as number[], 1e-8);
    });
  }
  it("jointTests", () => {
    const F = (d: typeof near): number[] => Array.from(jointTests(lm("y ~ x + g + h", d)).data["F.ratio"] as number[]);
    expectClose(F(far), F(near), 1e-6);
  });
});
