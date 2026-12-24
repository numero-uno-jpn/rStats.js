import { expect, it } from "vitest";
import { confintGlmer } from "../src/models/mixedConfint.js";
import { glmer } from "../src/models/glmer.js";

it("confintGlmer, a level of the factor without failures (standard errors 2e7): the limit is where the profile crosses the level", () => {
  const data = {"sc": [1, 7, 2, 4, 1, 0, 4, 1, 1, 3, 1, 2, 5, 4], "fc": [0, 1, 4, 1, 0, 1, 3, 1, 0, 3, 0, 2, 2, 0], "A": ["a1", "a2", "a3", "a2", "a2", "a3", "a3", "a2", "a2", "a2", "a1", "a3", "a2", "a1"], "S": ["s01", "s01", "s02", "s02", "s02", "s02", "s02", "s03", "s03", "s03", "s04", "s04", "s04", "s04"]};
  const f = glmer("cbind(sc, fc) ~ A + (1 | S)", data, { family: "binomial", nAGQ: 5 });
  const ci = confintGlmer(f, { parm: "(Intercept)" });
  // the profiled deviance is 10.125197 at 0.9745 and 10.124210 at 0.9748, the level 6.282990 + 3.841459 (it was 0.9743)
  expect(ci.lower[0]!).toBeCloseTo(0.974727, 5);
}, 300_000);
