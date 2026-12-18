import { readFileSync } from "node:fs";
import { survreg } from "../../../../src/index.js";
const d = JSON.parse(readFileSync("test/fixtures/survreg.json", "utf8"));
for (const i of [21]) {
  const c = d.cases[i]; const a = c.args; const num = (v: any) => (v === undefined ? undefined : [v].flat().map(Number));
  const x = a.x === undefined ? [] : a.x.values ? a.x : a.x;
  const f = survreg(num(a.time)!, num(a.event), (Array.isArray(a.x) ? a.x.map((r: any) => [r].flat().map(Number)) : []) as any, { control: { relTolerance: Number(a["rel.tolerance"]) } } as any) as any;
  console.log(i, "iter", f.iter, "R", c.expected.iter, "coef", f.coefficients.map((v: number) => v.toPrecision(15)), "R", c.expected.coefficients, "ll", f.loglik, "R", c.expected.loglik);
}
