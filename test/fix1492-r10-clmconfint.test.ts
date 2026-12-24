import { expect, it } from "vitest";
import { clm, clmConfint } from "../src/models/clm.js";
import d from "./fixtures/fix1492-r10-clm.json" with { type: "json" };

it("clmConfint: a likelihood above that of the fit is not one that has levelled off", () => {
  // (the fit is at a lower maximum; the statistic by the highest likelihood found is 4.24 at 40 and 6.47 at -100, so
  // that both limits are finite; they were infinite)
  const c = clmConfint(clm("y ~ x + g", d, { scale: "~ g", weights: "w" }), { parm: "gb" });
  expect(c.values[0]![0]).toBeGreaterThan(-100);
  expect(c.values[0]![0]).toBeLessThan(-3.7);
  expect(c.values[0]![1]).toBeGreaterThan(3.2);
  expect(c.values[0]![1]).toBeLessThan(40);
});
