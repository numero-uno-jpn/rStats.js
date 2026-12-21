// glmConfint.test's separated poisson data: the profile of the intercept below the estimate (z at doublings)
import { glm, glmSummary } from "../../../../src/index.js";
const x = [1, 2, 3, 4, 5, 6], y = [0, 0, 0, 0, 0, 3];
const full = glm(x.map((v) => [v]), y, { family: { family: "poisson" } as any, epsilon: 1e-14, maxit: 200 }) as any;
const s = glmSummary(full) as any;
console.log("coef", full.coefficients, "se", s.stdError, "dev", full.deviance, "conv", full.converged);
for (let e = 0; e <= 30; e++) {
  const b = full.coefficients[0] - 2 ** e * s.stdError[0];
  try {
    const f = glm(x.map((v) => [v]), y, { family: { family: "poisson" } as any, offset: x.map(() => b), intercept: false, epsilon: 1e-14, maxit: 400 } as any) as any;
    console.log("e", e, "b", b.toExponential(4), "D(b)", f.deviance, "z", -Math.sqrt(Math.max(0, f.deviance - full.deviance)), "conv", f.converged, "coef", f.coefficients);
  } catch (err) { console.log("e", e, "ERR", (err as Error).message.slice(0, 50)); }
}
