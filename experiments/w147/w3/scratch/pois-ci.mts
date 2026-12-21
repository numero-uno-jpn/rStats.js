import { glm, glmConfint } from "../../../../src/index.js";
const c = glmConfint(glm("y ~ x", { y: [0, 0, 0, 0, 0, 3], x: [1, 2, 3, 4, 5, 6] }, { family: "poisson" }) as any);
console.log(c.lower, c.upper);
