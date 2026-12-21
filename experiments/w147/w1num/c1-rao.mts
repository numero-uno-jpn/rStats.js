import { glm } from "../../../src/models/glm.ts";
import { glmConfint } from "../../../src/models/glmConfint.ts";
const y = [2,3,6,7,8,9,10,12,15]; const x = [1,2,3,4,5,6,7,8,9];
for (const s of [1, 1e-10, 1e100]) {
  for (const family of ["poisson", "quasipoisson"]) {
    const f = glm(x, y, { family, weights: x.map(() => s) } as any);
    const r = glmConfint(f, { test: "Rao" });
    const l = glmConfint(f);
    console.log(family, s, "Rao", r.lower, r.upper, "LRT", l.lower, l.upper);
  }
}
