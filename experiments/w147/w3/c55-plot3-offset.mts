// W3 batch 4: plot-3, the offset kind (cases 33, 179, 264, 269): rStats.js's emmip values beside R's, and the two
// readings of R's (the offset added again on the regridded scale: + offset for "response", times e^offset for "log")
import { glm, lm } from "../../../src/entries/tests.js";
import { lmer } from "../../../src/entries/mixed.js";
import { emmipData } from "../../../src/entries/plot.js";
import { cases, nums, camelOptions } from "./fx.mts";

const FACTORS = new Set(["A", "B", "S", "ord"]);
const frame = (cols: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(cols).map(([k, v]) => [k, FACTORS.has(k) ? [v].flat() : nums(v)]));
const MODELS: Record<string, { f: string; family?: string; mixed?: boolean }> = {
  default: { f: "y ~ A * B + x" },
  log: { f: "log(y) ~ A * B + x" }, logit: { f: "yb ~ A + B + x", family: "binomial" },
  poisson: { f: "cnt ~ A * B + x", family: "poisson" }, lmer: { f: "log(y) ~ A * B + x + (1 | S)", mixed: true },
};
const strs = (v: unknown): string[] => [v].flat().map(String);
for (const i of (process.argv[2] ?? "33,179,264,269").split(",").map(Number)) {
  const c = cases("fuzz1351-plot-emmip")[i]!;
  const m = MODELS[c.input.model as string]!;
  const d = frame(c.input.data) as never;
  const fit = m.mixed ? lmer(m.f, d, { REML: true }) : m.family === undefined ? lm(m.f, d) : glm(m.f, d, { family: m.family as never });
  const o: Record<string, unknown> = camelOptions(c.opts);
  if (o.at !== undefined) o.at = { x: nums((o.at as { x: unknown }).x) };
  for (const k of ["level", "offset", "df", "sigma"]) if (o[k] !== undefined) o[k] = nums(o[k])[0];
  if (o.covKeep !== undefined) o.covKeep = nums(o.covKeep)[0];
  if (o.nuisance !== undefined) o.nuisance = strs(o.nuisance);
  const sopts = Object.fromEntries(Object.entries((c.input.sopts ?? {}) as Record<string, unknown>).map(([k, v]) => [k.replace(/\.(\w)/g, (_, a) => a.toUpperCase()), strs(v)]));
  const run = (oo: Record<string, unknown>): number[] => {
    try {
      return emmipData(fit as never, c.input.formula as string, { ...oo, ...sopts } as never).layers.lines.map((r) => r.yvar as number);
    } catch (e) { console.log(i, "ours error", (e as Error).message); return []; }
  };
  const ours = run(o), ours0 = run({ ...o, offset: 0 });
  const r = nums((c.r.value as { yvar?: unknown })?.yvar);
  const off = nums(c.opts.offset)[0]!;
  console.log(i, c.input.model, "regrid", c.opts.regrid, "offset", off, "type", c.opts.type ?? "-", "bias", c.opts["bias.adjust"] ?? "-");
  console.log("  ours      ", ours.map((v) => v.toPrecision(8)).join(" "));
  console.log("  R         ", r.map((v) => v.toPrecision(8)).join(" "));
  console.log("  ours+off  ", ours.map((v) => (v + off).toPrecision(8)).join(" "));
  console.log("  ours*e^off", ours.map((v) => (v * Math.exp(off)).toPrecision(8)).join(" "));
  console.log("  ours0     ", ours0.map((v) => v.toPrecision(8)).join(" "));
  console.log("  ours0+off ", ours0.map((v) => (v + off).toPrecision(8)).join(" "));
  console.log("  ours0*e^o ", ours0.map((v) => (v * Math.exp(off)).toPrecision(8)).join(" "));
}
