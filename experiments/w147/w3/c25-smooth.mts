// W3 batch 2, UNRESOLVED-roc-2: rStats.js's density smoothing of cases 34, 63, 65 at the indices of 25-smooth-density-scaled.R
import { cases, nums, camelOptions } from "./fx.mts";
import { roc, smoothRoc } from "../../../src/entries/tests.js";
const cs = cases("fuzz1351-tests-roc");
const g = (a: number[]) => a.map((v) => v.toPrecision(10)).join(" ");
for (const i of [34, 63, 65]) {
  const c = cs[i]!;
  const sm = smoothRoc(roc({ controls: nums(c.input.controls), cases: nums(c.input.cases) } as never), camelOptions(c.opts) as never) as unknown as { sensitivities: number[]; specificities: number[] };
  const n = sm.sensitivities.length;
  const j = [...new Set(Array.from({ length: 12 }, (_, q) => Math.round(1 + (q * (n - 1)) / 11) - 1))];
  console.log(`case ${i}: se`, g(j.map((q) => sm.sensitivities[q]!)), "\n  sp", g(j.map((q) => sm.specificities[q]!)));
}
