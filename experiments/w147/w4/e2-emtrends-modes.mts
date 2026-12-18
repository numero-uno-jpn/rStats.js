import { readFileSync } from "node:fs";
import { clm } from "../../../src/entries/regression.js";
import { emtrends, emmSummary } from "../../../src/entries/emmeans.js";
const e = JSON.parse(readFileSync("experiments/fuzz1351-gaps-emm.json", "utf8"));
const c = e.cases[331];
const nums = (v: unknown) => [v].flat().map(Number);
const d: any = { ord: [c.input.data.ord].flat(), A: [c.input.data.A].flat(), x: nums(c.input.data.x) };
const f: any = clm("ord ~ A * x", d);
for (const mode of [undefined, "latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class"]) {
  try { const s: any = emmSummary(emtrends(f, "A", { var: "x", ...(mode ? { mode } : {}) } as any) as any); console.log(mode, s.columns.join(","), JSON.stringify(s.data["x.trend"]).slice(0, 120), JSON.stringify(s.data.df).slice(0, 40)); } catch (err) { console.log(mode, String(err)); }
}
