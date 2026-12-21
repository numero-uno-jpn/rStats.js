// A1 item 5: the two candidates of "silent at an extreme scale" left in HANDOFF-until-1.42.1 (session 71's list):
// (a) glmConfint with a fixed-dispersion family and weights times 1e-10 / 1e100, (b) dnbinom(1e100, size 1e300, mu 1e100, log)
import { dnbinom } from "../../../src/distributions/negbinomial.js";
console.log("dnbinom log", dnbinom(1e100, 1e300, { mu: 1e100, log: true }));
import { glm } from "../../../src/models/glm.js";
import { glmConfint } from "../../../src/models/glmConfint.js";
const x = [1, 2, 3, 4, 5, 6, 7, 8], y = [2, 3, 6, 7, 8, 9, 10, 12];
const w = [1, 2, 1, 2, 1, 2, 1, 2];
for (const fam of ["poisson", "binomial"] as const) {
  const yy = fam === "binomial" ? y.map((v) => v / 13) : y;
  for (const s of [1, 1e-10, 1e-100, 1e100, 1e-300, 1e300]) {
    try {
      const fit = glm(x.map((v) => [v]), yy, { family: fam, weights: w.map((v) => v * s) });
      const ci = glmConfint(fit) as unknown as { lower: number[]; upper: number[] };
      console.log(fam, s, "coef", fit.coefficients.map((c) => c.toPrecision(8)).join(" "), "ci", JSON.stringify(ci.lower ?? ci), JSON.stringify(ci.upper ?? ""));
    } catch (e) { console.log(fam, s, "error", (e as Error).message); }
  }
}
