import { glm } from "../../../src/models/glm.ts";
const y = [2,3,6,7,8,9,10,12,15]; const x = [1,2,3,4,5,6,7,8,9];
const full = glm(x, y, { family: "poisson" } as any);
for (const b of [-20, -50, -100, -110, -116, -116.7, -117, -120, -200, -400, -800]) {
  try {
    const f = glm(x.map(v=>[v]), y, { family: "poisson", intercept: false, offset: x.map(()=>b) } as any);
    console.log(b, f.coefficients, f.deviance, f.converged, f.deviance - full.deviance, f.fittedValues.map(v=>v.toExponential(2)).join(" "), f.warnings);
  } catch (e) { console.log(b, "ERR", (e as Error).message); }
}
