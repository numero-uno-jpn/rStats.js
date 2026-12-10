// glm1421-edge2.ts: rStats.js's glm on a negative.binomial case of fuzz1351-regression-glmnb (as its test fits it,
// epsilon 1e-12, maxit 200), with the iterations traced when glm.ts carries the temporary trace (globalThis.GLM_TRACE).
//   node <bundle> <case index> [epsilon] [maxit]
import { readFileSync } from "node:fs";
import { glm, setWarningHandler } from "../src/index.js";

setWarningHandler(() => undefined);
// (TRACE, GLM_NOB and GLM_C switched the temporary trace and the variants B off and C on in a build of glm.ts of the
// experiment, glm1421-log.md section 2; the committed glm.ts reads none of them)
&
const rNumber = (v: unknown): number => (v === "NA" || v === "NaN" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const nums = (v: unknown): number[] => (v === null || v === undefined ? [] : [v].flat(Infinity).map(rNumber));
const [id, eps, mx] = process.argv.slice(2);
const c = JSON.parse(readFileSync("experiments/fuzz1351-regression-glmnb.json", "utf8")).cases[Number(id)];
const d = c.input.data;
const frame = { y: nums(d.y), x: nums(d.x), x2: nums(d.x2), x3: nums(d.x3), g: [d.g].flat() as string[], w: nums(d.w), lo: nums(d.lo) };
const raw = c.opts;
const link = raw.power !== undefined ? { power: nums(raw.power)[0]! } : raw.link;
(globalThis as Record<string, unknown>).GLM_TRACE = true;
const f = glm(c.input.formula, frame as never, {
  family: { family: "negative.binomial", theta: nums(raw.theta)[0]!, ...(link === undefined ? {} : { link }) } as never,
  epsilon: eps === undefined ? 1e-12 : Number(eps), maxit: mx === undefined ? 200 : Number(mx),
  ...(raw.weights === undefined ? {} : { weights: nums(raw.weights) }),
});
console.log(`dev=${f.deviance.toPrecision(17)} conv=${f.converged} iter=${f.iter} R=${nums(c.r.value?.deviance)[0]} coef=${f.coefficients.join(",")} warn=${f.warnings.join("|")}`);
