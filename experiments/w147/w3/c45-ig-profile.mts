// W3 batch 3, models-1 case 1875: rStats.js's profile of gb (inverse.gaussian, log link) far from the estimate:
// z(b) = sqrt((D(b) - D) / phi) with gb fixed at b (its column in the offset)
import { glm, glmSummary, glmConfint } from "../../../src/index.js";
const y = [482200000, 272500000, 372800000, 153800000, 28199999.999999996, 34200000, 59400000, 56399999.999999993, 145000000, 731100000, 119400000, 34900000, 147300000, 326500000, 42600000, 93100000, 941499999.99999988, 157000000, 201900000, 268700000, 105000000, 174200000, 118800000, 278700000, 121000000, 146200000, 302600000, 35400000, 169100000, 253100000, 83300000, 306100000, 26900000, 131000000, 244899999.99999997, 354400000, 23900000, 140800000, 94100000, 167900000].map((v) => v / (process.argv[2] === "scaled" ? 1e8 : 1));
const g = "bbbaabaaabaabaabbbaababaaabaaaaaabaabaab".split(""), h = "ppqqpqpppqpppqqqqqqpqpqqqpqqqqpqpqqqqppq".split("");
const gb = g.map((v) => (v === "b" ? 1 : 0)), hq = h.map((v) => (v === "q" ? 1 : 0));
const X = y.map((_, i) => [gb[i]!, hq[i]!, gb[i]! * hq[i]!]);
const fam = { family: { family: "inverse.gaussian", link: "log" } } as any;
const full = glm(X, y, { ...fam, epsilon: 1e-8 }) as any;
const s = glmSummary(full) as any;
console.log("coef", full.coefficients, "se", s.stdError, "dev", full.deviance, "phi", s.dispersion);
const ci = glmConfint(full, { level: 0.95 }) as any;
console.log("ci", JSON.stringify(ci.lower), JSON.stringify(ci.upper));
for (const k of [2, 5, 10, 20, 50, 100, 300, 1000, 1178, 1500, 3000]) {
  const b = full.coefficients[1] + k * s.stdError[1];
  try {
    const f = glm(y.map((_, i) => [hq[i]!, gb[i]! * hq[i]!]), y, { ...fam, offset: gb.map((v) => v * b), start: [full.coefficients[0], full.coefficients[2], full.coefficients[3]], epsilon: 1e-14, maxit: 200 }) as any;
    console.log("k", k, "D(b)", f.deviance, "z", Math.sqrt((f.deviance - full.deviance) / s.dispersion), "conv", f.converged);
  } catch (e) { console.log("k", k, "ERR", (e as Error).message.slice(0, 60)); }
}
