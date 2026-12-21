// W3 batch 4, plot-3: rStats.js on the designs of 39-emm-offset-cases.R (D: nuisance B with A * B, regrid response;
// #179 as recorded and with x times 2^-977)
import { lm } from "../../../src/entries/tests.js";
import { emmipData } from "../../../src/entries/plot.js";
import { cases, nums } from "./fx.mts";
const show = (lab: string, f: () => unknown): void => {
  try {
    const p = f() as { layers: { lines: Record<string, unknown>[] }; meta: { warnings?: string[] } };
    console.log(lab, p.layers.lines.map((r) => `${r.A} ${(r.yvar as number).toPrecision(8)} (${(r.SE as number).toPrecision(6)})`).join("; "), JSON.stringify(p.meta.warnings ?? []));
  } catch (e) { console.log(lab, "ERROR", (e as Error).message); }
};
const d = { A: Array.from({ length: 12 }, (_, i) => ["a1", "a2", "a3"][i % 3]!), B: Array.from({ length: 12 }, (_, i) => (i % 6 < 3 ? "b1" : "b2")),
  x: Array.from({ length: 12 }, (_, i) => (i + 1) / 2), y: [2.1, 3.5, 1.8, 2.9, 4.2, 2.2, 3.1, 5.0, 2.6, 3.3, 4.8, 2.7] };
const fd = lm("log(y) ~ A * B + x", d as never);
for (const [lab, o] of [["D nuisance proportional off 0.5", { nuisance: ["B"], wtNuis: "proportional", offset: 0.5 }], ["D nuisance proportional off 0", { nuisance: ["B"], wtNuis: "proportional", offset: 0 }],
  ["D nuisance equal off 0", { nuisance: ["B"], wtNuis: "equal", offset: 0 }], ["D no nuisance off 0", { offset: 0 }], ["D no nuisance off 0.5", { offset: 0.5 }]] as const)
  show(lab, () => emmipData(fd as never, "~ A", { regrid: "response", at: { x: [3, 7] }, ...o } as never));
const c = cases("fuzz1351-plot-emmip")[179]!;
const raw = { y: nums(c.input.data.y), A: [c.input.data.A].flat(), B: [c.input.data.B].flat(), x: nums(c.input.data.x) };
for (const [lab, k] of [["179 as recorded", 0], ["179 x times 2^-977", -977]] as const) {
  const f = lm("log(y) ~ A * B + x", { ...raw, x: raw.x.map((v) => v * 2 ** k) } as never);
  console.log(lab, "coef", JSON.stringify((f as unknown as { coefficients: unknown }).coefficients));
  for (const off of [0.5, 0]) {
    show(`${lab} nuisance B prop off ${off}`, () => emmipData(f as never, "~ A", { level: 0.99, wtNuis: "proportional", offset: off, lmerDf: "asymptotic", regrid: "response", weights: "equal", at: { x: [3 * 2 ** k, 7 * 2 ** k] }, nuisance: ["B"] } as never));
    show(`${lab} no nuisance off ${off}`, () => emmipData(f as never, "~ A", { level: 0.99, offset: off, regrid: "response", weights: "equal", at: { x: [3 * 2 ** k, 7 * 2 ** k] } } as never));
  }
}
