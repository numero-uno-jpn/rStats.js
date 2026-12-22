// A1 item 2 (plot-2; c68 of W3 with the warnings printed): the clm cases whose values differ: rStats.js's yvar with the case's options and with offset 0
// beside R's (is R - ours(offset 0) one constant per case: the offset taking the place of the mode's own offsets?)
import { clm } from "../../../src/entries/regression.js";
import { emmipData } from "../../../src/entries/plot.js";
import { quantile } from "../../../src/entries/descriptive.js";
import { cases, nums, camelOptions } from "../../w147/w3/fx.mts";
import { setWarningHandler } from "../../../src/index.js";
const cs = cases("fuzz1351-plot-emmip");
const ids = (process.argv[2] ?? "").split(",").filter(Boolean).map(Number);
const strs = (v: unknown): string[] => [v].flat().map(String);
const g = (v: number[]): string => v.map((x) => (Number.isFinite(x) ? x.toPrecision(7) : String(x))).join(" ");
for (const i of ids) { const W: string[] = []; const prevH = setWarningHandler((w: unknown) => { W.push(String(w)); });
  const c = cs[i]!; const d = (c.input as any).data;
  const frame: any = { ord: strs(d.ord), A: strs(d.A), B: strs(d.B), x: nums(d.x) };
  const fit = clm("ord ~ A + B + x", frame, { levels: { ord: ["lo", "mid", "hi"] } } as never);
  const o: any = camelOptions(c.opts);
  if (o.at !== undefined) o.at = { x: nums(o.at.x) };
  if (o.covReduce === "q25") o.covReduce = (x: number[]) => quantile(x, 0.25) as number;
  if (o.covKeep !== undefined) o.covKeep = nums(o.covKeep)[0];
  if (o.nuisance !== undefined) o.nuisance = strs(o.nuisance);
  if (o.rescale !== undefined) o.rescale = nums(o.rescale);
  for (const k of ["level", "offset", "df", "sigma"]) if (o[k] !== undefined) o[k] = nums(o[k])[0];
  const sopts = Object.fromEntries(Object.entries(((c.input as any).sopts ?? {}) as Record<string, unknown>).map(([k, v]) => [k.replace(/\.(\w)/g, (_, a) => a.toUpperCase()), strs(v)]));
  const run = (oo: any): number[] | string => { try { return emmipData(fit as never, (c.input as any).formula, { ...oo, ...sopts }).layers.lines.map((r: any) => r.yvar as number); } catch (e) { return (e as Error).message; } };
  const ours = run(o), ours0 = run({ ...o, offset: 0 });
  const r = nums((c.r.value as any)?.yvar);
  console.log(`#${i}`, JSON.stringify({ mode: c.opts.mode, offset: c.opts.offset, regrid: c.opts.regrid, type: c.opts.type, rescale: c.opts.rescale }), "coef", g(Object.values((fit as any).coefficients ?? {}) as number[]).slice(0, 80));
  console.log("  R     ", g(r));
  console.log("  ours  ", typeof ours === "string" ? ours : g(ours));
  setWarningHandler(prevH); console.log("  warnings", JSON.stringify(W)); console.log("  ours0 ", typeof ours0 === "string" ? ours0 : g(ours0), typeof ours0 === "string" ? "" : " R-ours0: " + g(r.map((v, j) => v - (ours0[j] as number))));
}
