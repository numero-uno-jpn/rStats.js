import { expect, it } from "vitest";
import { pAdjust } from "../src/htest/pAdjust.js";

it("pAdjust, null as the options: the default alone, an error before a further argument (review 7, O9)", () => {
  expect(pAdjust([0.01, 0.02], null as never)).toEqual(pAdjust([0.01, 0.02]));
  expect(() => (pAdjust as (...a: unknown[]) => unknown)([0.01, 0.02], null, "BH")).toThrow(TypeError);
});
