// 1.47.0 W4: rStats.js's emtrends of a clm with a scale model (fuzz1351-gaps-emm case 361's data) in each mode, by A
// and by A * B, with the difference quotient of its own emmeans at x0 and x0 + h; against probe 13 (R).
import { readFileSync } from "node:fs";
import { clm } from "../../../src/entries/regression.js";
import { emmeans, emtrends, emmSummary } from "../../../src/entries/emmeans.js";
const e = JSON.parse(readFileSync("experiments/fuzz1351-gaps-emm.json", "utf8"));
const c = e.cases[Number(process.argv[2] ?? 361)];
const nums = (v: unknown) => [v].flat().map(Number);
const d: any = { ord: [c.input.data.ord].flat(), A: [c.input.data.A].flat(), B: [c.input.data.B].flat(), x: nums(c.input.data.x) };
const x0 = d.x.reduce((a: number, b: number) => a + b, 0) / d.x.length;
const h = 0.001 * (Math.max(...d.x) - Math.min(...d.x));
const fmt = (v: number[]) => v.map((x) => x.toPrecision(7)).join(" ");
for (const [lab, f] of [["scaled", clm("ord ~ A * x", d, { scale: "~ B" })], ["plain", clm("ord ~ A * x", d)]] as [string, any][]) {
  for (const mode of ["latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class"]) {
    for (const sp of ["A", "~ A * B"]) {
      try {
        const s: any = emmSummary(emtrends(f, sp, { var: "x", mode } as any) as any);
        const est = (g: any) => { const t: any = emmSummary(g); return t.data[t.columns[t.columns.indexOf("SE") - 1]] as number[]; };
        const e0 = est(emmeans(f, sp, { mode, at: { x: [x0] } } as any));
        const e1 = est(emmeans(f, sp, { mode, at: { x: [x0 + h] } } as any));
        console.log(`${lab.padEnd(6)} ${mode.padEnd(16)} ${sp.padEnd(7)} trend: ${fmt(s.data["x.trend"])}`);
        console.log(`${lab.padEnd(6)} ${mode.padEnd(16)} ${sp.padEnd(7)} SE:    ${fmt(s.data.SE)}`);
        console.log(`${lab.padEnd(6)} ${mode.padEnd(16)} ${sp.padEnd(7)} FD:    ${fmt(e1.map((v, i) => (v - e0[i]!) / h))}`);
        console.log(`${lab.padEnd(6)} ${mode.padEnd(16)} ${sp.padEnd(7)} mesg:  ${s.messages.join(" | ")}`);
      } catch (err) { console.log(`${lab} ${mode} ${sp} ERROR ${String(err)}`); }
    }
  }
}
