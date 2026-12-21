// glm1421-edge3.ts: the deviance of negative.binomial #545 (fuzz1351-regression-glmnb) at R's fitted values and at
// rStats.js's, by rStats.js's family (its deviance contributions) and by the textbook formula
// 2 w (y log(y / mu) - (y + theta) log((y + theta) / (mu + theta))) in doubles, row by row.
import { readFileSync } from "node:fs";
import { glm, setWarningHandler } from "../src/index.js";
import { makeFamily } from "../src/models/glmFamily.js";

setWarningHandler(() => undefined);
const nums = (v: unknown): number[] => [v].flat(Infinity).map(Number);
const c = JSON.parse(readFileSync("experiments/fuzz1351-regression-glmnb.json", "utf8")).cases[545];
const d = c.input.data;
const y = nums(d.y), w = nums(c.opts.weights), theta = nums(c.opts.theta)[0]!;
const fam = makeFamily({ family: "negative.binomial", theta } as never);
const naive = (mu: number[]) => y.map((v, i) => 2 * w[i]! * (v * Math.log(v / mu[i]!) - (v + theta) * Math.log((v + theta) / (mu[i]! + theta))));
const ours = (mu: number[]) => y.map((v, i) => fam.devContribution(v, mu[i]!, w[i]!));
const muR = nums(c.r.value.fitted);
const f = glm(c.input.formula, { y, x: nums(d.x), g: [d.g].flat() as string[], lo: nums(d.lo) } as never, {
  family: { family: "negative.binomial", theta } as never, epsilon: 1e-12, maxit: 200, weights: w,
});
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
for (const [name, mu] of [["R's fitted", muR], ["rStats.js's fitted", f.fittedValues]] as const) {
  console.log(`${name}: family ${sum(ours(mu)).toPrecision(17)} [${ours(mu).map((v) => v.toPrecision(6)).join(", ")}]`);
  console.log(`${name}: naive  ${sum(naive(mu)).toPrecision(17)} [${naive(mu).map((v) => v.toPrecision(6)).join(", ")}]`);
}
console.log(`R's deviance ${c.r.value.deviance}; rStats.js's ${f.deviance}`);
