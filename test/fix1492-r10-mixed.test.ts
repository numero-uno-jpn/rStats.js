import { expect, it } from "vitest";
import { confintGlmer } from "../src/models/mixedConfint.js";
import { glmer } from "../src/models/glmer.js";
import { lmer } from "../src/models/lmer.js";
import { survreg } from "../src/models/survreg.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import gamma25 from "./fixtures/fix1492-r10-gamma25.json" with { type: "json" };
import gamma83 from "./fixtures/fix1492-r10-gamma83.json" with { type: "json" };
import d from "./fixtures/fix1492-r10-mixed.json" with { type: "json" };

it("confintGlmer, Gamma with the inverse link: the limits of the standard deviation where the starting means fail", () => {
  // (the limits of 1.49.1, where the deviance of an own Laplace approximation is 3.84146 above the minimum; it does not fit the second)
  const at = (data: DataFrame) => confintGlmer(glmer("y ~ x + (1 | g)", data, { family: "Gamma" }));
  const a = at(gamma83);
  expect([a.lower[0], a.upper[0]].map((v) => +v!.toFixed(5))).toEqual([0.5617, 1.73493]);
  const b = at(gamma25);
  expect([...b.lower, ...b.upper].filter((_, i) => b.names[i % b.names.length] !== ".sigma").every(Number.isFinite)).toBe(true);
});
it("lmer: the end of a way on which the criterion falls for ever is no estimate, in any order of the rows or unit", () => {
  const rows = d.lmer as DataFrame, reversed = Object.fromEntries(Object.entries(d.lmer).map(([k, v]) => [k, [...v].reverse()])) as DataFrame;
  for (const [data, unit] of [[rows, 1], [reversed, 1], [{ ...d.lmer, x: d.lmer.x.map((v) => v * 50) } as DataFrame, 50]] as const) {
    const f = lmer("y ~ x + (x | g) + (x | h)", data, { REML: false });
    expect(f.logLik).toBeCloseTo(-13.939061, 5);
    expect(f.sigma).toBeCloseTo(0.226455, 4);
    expect(f.fixef[1]! * unit).toBeCloseTo(lmer("y ~ x + (x | g) + (x | h)", rows, { REML: false }).fixef[1]!, 5);
  }
});
it("survreg: a fit that ends below the null model, or without end, has the warning", () => {
  // (the only event-free stratum: the likelihood rises without end)
  const a = survreg("Surv(t, e) ~ x*b + strata(g)", d.survreg as DataFrame), b = survreg("Surv(t, e) ~ x + z + strata(g)", d.survreg2 as DataFrame, { dist: "lognormal", weights: "w" });
  for (const f of [a, b]) {
    expect(f.loglik[1]!).toBeGreaterThan(f.loglik[0]! - 1e-3);
    expect(f.coefficients.every(Number.isFinite)).toBe(true);
  }
  expect(b.warnings.join()).toContain("did not converge");
});
