// glmnb142-edge7.ts: the functions on a glmNb fit under the scale of a covariate and of the weights: glmConfint (profile
// likelihood), glmAnova, drop1, glmPredict, emmeans, glmNbAnova. Log: experiments/glmnb142-log.md, section 4.
import { readFileSync } from "node:fs";
import { drop1, glmAnova, glmConfint, glmPredict, glmSummary } from "../src/entries/tests.js";
import { glmNb, glmNbAnova } from "../src/entries/regression.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";
const d = JSON.parse(readFileSync("test/fixtures/glmnb142.json", "utf8")).data.d as Record<string, any[]>;
const rel = (a: number, b: number) => (a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(b), 1e-300));
const F = "Days ~ Sex + Age + z";
const b = glmNb(F, d, { weights: "w" });
const zi = b.model.columnNames.indexOf("z");
const cb = glmConfint(b), ab: any = glmAnova(b, { test: "Chisq" }), db: any = drop1(b, d, { test: "Chisq" });
const eb: any = emmSummary(emmeans(b, "~ Age", { type: "response" }));
const b0 = glmNb("Days ~ Sex + Age", d, { weights: "w" });
const nb = glmNbAnova(b0, b);
const pb = glmPredict(b, { newdata: { Sex: ["F", "M"], Age: ["F1", "F3"], z: [0.5, 2] }, type: "response" });
function show(label: string, f: () => Record<string, number>): void {
  try { console.log(label, JSON.stringify(Object.fromEntries(Object.entries(f()).map(([k, v]) => [k, Number(v.toExponential(1))])))); } catch (e) { console.log(label, "ERROR", (e as Error).message.slice(0, 200)); }
}
for (const s of [1e-200, 1e-100, 1e100, 1e200]) {
  show(`z*${s}`, () => {
    const data = { ...d, z: d.z!.map((v) => v * s) };
    const f = glmNb(F, data, { weights: "w" });
    const c = glmConfint(f), a: any = glmAnova(f, { test: "Chisq" }), dr: any = drop1(f, data, { test: "Chisq" });
    const e: any = emmSummary(emmeans(f, "~ Age", { type: "response" }));
    const p = glmPredict(f, { newdata: { Sex: ["F", "M"], Age: ["F1", "F3"], z: [0.5 * s, 2 * s] }, type: "response" });
    return {
      ciLower: rel(c.lower[zi]! * s, cb.lower[zi]!), ciUpper: rel(c.upper[zi]! * s, cb.upper[zi]!), ciOther: rel(c.lower[1]!, cb.lower[1]!),
      anova: Math.max(...a.table.flat().map((v: number, k: number) => (Number.isNaN(v) ? 0 : rel(v, ab.table.flat()[k])))),
      drop1: Math.max(...dr.pValue.map((v: number, k: number) => (Number.isNaN(v) ? 0 : rel(v, db.pValue[k])))),
      emm: Math.max(...["response", "SE", "asymp.LCL", "asymp.UCL"].flatMap((k) => e.data[k].map((v: number, i: number) => rel(v, eb.data[k][i])))),
      predict: Math.max(...p.fit.map((v, i) => rel(v, pb.fit[i]!)), ...p.seFit.map((v, i) => rel(v, pb.seFit[i]!))),
    };
  });
  show(`w*${s}`, () => {
    const data = { ...d, w: d.w!.map((v) => v * s) };
    const f = glmNb(F, data, { weights: "w" });
    const c = glmConfint(f), a: any = glmAnova(f, { test: "Chisq" });
    const g = glmNbAnova(glmNb("Days ~ Sex + Age", data, { weights: "w" }), f);
    const se = glmSummary(f).stdError, seb = glmSummary(b).stdError;
    return { se: Math.max(...se.map((v, j) => rel(v * Math.sqrt(s), seb[j]!))), ciFinite: Number(c.lower.every(Number.isFinite) && c.upper.every(Number.isFinite)), ciWidth: (c.upper[1]! - c.lower[1]!) * Math.sqrt(s) / (cb.upper[1]! - cb.lower[1]!), devScaled: rel(a.table[1][1] / s, ab.table[1][1]), lr: rel(g.rows[1]!.lrStatistic / s, nb.rows[1]!.lrStatistic), p: g.rows[1]!.pValue };
  });
}
