// The comparison of lmWeightit, glmWeightit and coxphWeightit with r1.json (R): the largest relative differences.
//   npx vite-node experiments/weightit-asympt/compare.ts   (or: npx tsx; R_OUT=r1-weightit220.json for WeightIt 2.2.0)
import { readFileSync } from "node:fs";
import { weightit, lmWeightit, glmWeightit, coxphWeightit, trimWeights } from "../../src/entries/causal.js";
const here = new URL(".", import.meta.url).pathname;
const [head, ...lines] = readFileSync(here + "data.csv", "utf8").trim().split("\n").map((l) => l.split(","));
const col = (k: string): any[] => lines.map((l) => (k === "sex" || k === "diabetes" ? l[head!.indexOf(k)] : Number(l[head!.indexOf(k)])));
const tr = col("treat"), cov = Object.fromEntries(["age", "sex", "bmi", "diabetes", "systolic"].map((k) => [k, col(k)]));
const x3 = tr.map((v, i) => [v, cov.age![i], cov.bmi![i]]);
const r = JSON.parse(readFileSync(here + (process.env.R_OUT ?? "r1.json"), "utf8"));
const rel = (a: number, b: number) => (a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b)));
const worst: Record<string, [number, string]> = {};
const months = col("months"), m5 = months.map((m) => Math.ceil(m / 5));
let count = 0;
for (const [id, v] of Object.entries<any>(r)) {
  const m = /^(glm|cbps|ipt|ebal|stab)_(?:(AT[ECTO])_)?([a-z]+)(3?)_(asympt|HC0)$/.exec(id);
  if (!m) continue;
  const [, method, est, model, three, vcov] = m;
  const w = weightit(tr, cov, method === "stab" ? { stabilize: true } : { method: method as any, estimand: est as any });
  const o = { weightit: w, vcov: vcov as any };
  const x = three ? x3 : tr;
  const fit = model === "gaussian" ? lmWeightit(x, col("pressure"), o)
    : model!.startsWith("cox") ? coxphWeightit(model === "cox" ? months : m5, col("died"), x, { ...o, ties: "breslow" })
      : glmWeightit(x, col("relapse"), { ...o, family: model as any });
  const t = v.value.table as number[][];
  const got: Record<string, [number[], number[]]> = { coef: [fit.coefficients, [v.value.coef].flat()], se: [fit.se, t.map((a) => a[1]!)],
    vcov: [fit.vcov.flat(), v.value.vcov.flat()], ci: [[...fit.lower, ...fit.upper], [...t.map((a) => a[4]!), ...t.map((a) => a[5]!)]] };
  count++;
  for (const [k, [a, b]] of Object.entries(got)) a.forEach((q, i) => {
    const d = rel(q, b[i]!), key = `${model!.startsWith("cox") ? "cox" : "glm/lm"} ${method} ${vcov} ${k}`;
    if (!(d <= (worst[key]?.[0] ?? -1))) worst[key] = [d, id];
  });
}
console.log(count, "cases");
for (const [k, [d, id]] of Object.entries(worst)) console.log(k.padEnd(28), d.toExponential(2), id);
