import { glm } from "../../../src/models/glm.ts";
import { glmConfint } from "../../../src/models/glmConfint.ts";
const y = [2,3,6,7,8,9,10,12,15]; const x = [1,2,3,4,5,6,7,8,9];
for (const s of [1, 1e-10, 1e100, 1e-300, 1e300]) {
  const f = glm(x, y, { family: "poisson", weights: x.map(() => s) } as any);
  const t0 = performance.now();
  const c = glmConfint(f);
  console.log(s, f.coefficients, f.deviance, f.converged, c.lower, c.upper, (performance.now()-t0).toFixed(0)+"ms");
}
