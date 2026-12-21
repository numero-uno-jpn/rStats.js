// glm1421-edge1.ts: rStats.js's glm on chosen cases of a fuzz experiment of lm/glm (fuzz135-models by default), as
// test/fuzz135-models.test.ts fits them: deviance, convergence, iterations, the step warnings; with R's deviance where
// the case records it (glm). Bundled with esbuild and run under Node 24:
//   node <bundle> <experiment> <case index>...
import { readFileSync } from "node:fs";
import { glm, setWarningHandler, type GlmFamilySpec } from "../src/index.js";

setWarningHandler(() => undefined);
if (process.env.TRACE) (globalThis as Record<string, unknown>).GLM_TRACE = true;
// (TRACE, GLM_NOB and GLM_C switched the temporary trace and the variants B off and C on in a build of glm.ts of the
// experiment, glm1421-log.md section 2; the committed glm.ts reads none of them)
&
const rNumber = (v: unknown): number => (v === "NA" || v === "NaN" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const nums = (v: unknown): number[] => (v === null || v === undefined ? [] : [v].flat(Infinity).map(rNumber));
const [exp, ...ids] = process.argv.slice(2);
const cases = JSON.parse(readFileSync(`experiments/${exp}.json`, "utf8")).cases;
for (const id of ids.map(Number)) {
  const c = cases[id];
  const o = c.opts, input = c.input;
  const d: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input.data as Record<string, unknown>)) d[k] = k === "g" || k === "h" ? [v].flat() : nums(v);
  if (input.resp === "prop") { const s = d.s as number[], nt = d.nt as number[]; d.y = s.map((v, i) => v / nt[i]!); d.w = nt; }
  const family: GlmFamilySpec = { family: o.family };
  if (o.link !== undefined) family.link = o.link;
  if (o.variance !== undefined) family.variance = o.variance;
  if (o.family === "quasi" && o.link === undefined) family.link = "identity";
  try {
    const f = glm(input.formula, d as never, {
      family, ...(input.weights || input.resp === "prop" ? { weights: "w" } : {}), ...(input.offset ? { offset: "o" } : {}),
      ...(o.epsilon === undefined ? {} : { epsilon: o.epsilon }), ...(o.maxit === undefined ? {} : { maxit: o.maxit }),
    });
    const rd = c.fn === "glm" ? nums(c.r.value?.deviance)[0] : undefined;
    console.log(`${id} ${c.fn} ${o.family}/${o.link ?? "-"} dev=${f.deviance.toPrecision(17)} conv=${f.converged} iter=${f.iter}${rd === undefined ? "" : ` R=${rd.toPrecision(17)}`} warn=${f.warnings.filter((w) => /step|converge/.test(w)).join("|")}`);
  } catch (e) {
    console.log(`${id} ${c.fn} error ${(e as Error).message}`);
  }
}
