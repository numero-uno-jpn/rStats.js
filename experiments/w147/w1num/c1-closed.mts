import { glm } from "../../../src/models/glm.ts";
import { glmConfint } from "../../../src/models/glmConfint.ts";
for (const s of [1, 1e-10, 1e100, 1e300, 1e-300, 1048576, 1e7]) {
  const w = [s, s, s, s];
  const p = glmConfint(glm([[], [], [], []], [1, 2, 3, 4], { family: "poisson", weights: w } as any));
  const b = glmConfint(glm([[], [], [], []], [0, 1, 0, 1], { family: "binomial", weights: w } as any));
  const g = glmConfint(glm([1, 2, 3, 4, 5, 6], [1.2, 2.3, 2.9, 4.4, 5.1, 6.8], { family: "Gamma", weights: [s, s, s, s, s, s] } as any));
  const bx = glmConfint(glm([1, 2, 3, 4, 5, 6, 7, 8], [0, 0, 1, 0, 1, 1, 0, 1], { family: "binomial", weights: [s, s, s, s, s, s, s, s] } as any));
  console.log("pois", s, p.lower[0], p.upper[0]);
  console.log("binom", s, b.lower[0], b.upper[0]);
  console.log("Gamma", s, g.lower, g.upper);
  console.log("binomx", s, bx.lower, bx.upper);
}
