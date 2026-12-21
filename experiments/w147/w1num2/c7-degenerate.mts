// Item 7: glmConfint on degenerate134-models's glm data (before/after the root check: run on each commit)
import * as R from "../../../src/api-reference.js";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A: any = R;
const X = [1, 2, 3, 4, 5, 6];
const D: Record<string, { y: number[]; x: number[]; family: string }> = {
  sep: { y: [0, 0, 0, 1, 1, 1], x: X, family: "binomial" },
  quasi: { y: [0, 0, 0, 1, 1, 1], x: [1, 2, 3, 3, 4, 5], family: "binomial" },
  all1: { y: [1, 1, 1, 1, 1, 1], x: X, family: "binomial" },
  pois0: { y: [0, 0, 0, 0, 0, 0], x: X, family: "poisson" },
  pois1: { y: [0, 0, 0, 0, 0, 3], x: X, family: "poisson" },
  gauss_perfect: { y: X.map((v) => 1 + 2 * v), x: X, family: "gaussian" },
  gamma_const: { y: [2, 2, 2, 2, 2, 2], x: X, family: "Gamma" },
  const_x: { y: [0, 1, 0, 1, 1, 0], x: [2, 2, 2, 2, 2, 2], family: "binomial" },
  n_eq_p: { y: [0, 1], x: [1, 2], family: "binomial" },
  pois_n_eq_p: { y: [2, 5], x: [1, 2], family: "poisson" },
};
for (const [nm, d] of Object.entries(D)) {
  const ci = A.glmConfint(A.glm("y ~ x", { y: d.y, x: d.x }, { family: d.family }));
  console.log(nm.padEnd(14), ci.lower.map(String).join(" "), "|", ci.upper.map(String).join(" "));
}
const ci = A.glmConfint(A.glm("y ~ g", { y: [3, 5, 4, 0, 0, 0], g: ["a", "a", "a", "b", "b", "b"] }, { family: "poisson" }));
console.log("pois_group0".padEnd(14), ci.lower.map(String).join(" "), "|", ci.upper.map(String).join(" "));
