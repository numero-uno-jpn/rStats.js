// W3 batch 2, UNRESOLVED-roc-5: cases 185 and 222 (the paired design, paired = FALSE, an NA in predictor1): pROC's
// curves of the two predictors apart (N1 = 15, N2 = 16) with its pooled proportion (m1 + m2) / (2 N1) (D1067)
import { cases, nums, camelOptions } from "./fx.mts";
import { roc } from "../../../src/entries/tests.js";
import { venkatramanUnpaired } from "./scratch/venk-debug.ts";
import { setSeed } from "../../../src/entries/distributions.js";
const cs = cases("fuzz1351-tests-roc");
for (const i of [185, 222]) {
  const c = cs[i]!;
  const o = camelOptions(c.opts) as Record<string, unknown>;
  const y = nums(c.input.response);
  const lv = o.levels as number[] | undefined;
  const mk = (p: number[]) => roc(y, p, { ...(o.direction ? { direction: o.direction } : {}), ...(lv ? { levels: lv } : {}) } as never);
  const r1 = mk(nums(c.input.predictor1)), r2 = mk(nums(c.input.predictor2));
  const v1 = [...r1.controls, ...r1.cases], v2 = [...r2.controls, ...r2.cases];
  for (const [nm, mp] of [["pROC (m1+m2)/(2 N1)", (r1.cases.length + r2.cases.length) / (2 * v1.length)], ["pooled", (r1.cases.length + r2.cases.length) / (v1.length + v2.length)]] as const) {
    setSeed(nums(c.input.seed)[0]!);
    const e = venkatramanUnpaired(v1, v1.map((_, j) => j >= r1.controls.length), v2, v2.map((_, j) => j >= r2.controls.length), o.bootN as number, mp);
    console.log(i, "N", v1.length, v2.length, nm, "E", e.statistic, "p", e.exceed / (o.bootN as number));
  }
}
// the curves of rocTest (complete cases of both predictors), its pooled proportion: the permutations whose E ties E
import { observations } from "../../../src/htest/rocTest.js";
for (const i of [185, 222]) {
  const c = cs[i]!;
  const o = camelOptions(c.opts) as Record<string, unknown>;
  const y = nums(c.input.response), p1 = nums(c.input.predictor1), p2 = nums(c.input.predictor2);
  const keep = y.map((_, j) => !Number.isNaN(p1[j]!) && !Number.isNaN(p2[j]!));
  const lv = o.levels as number[] | undefined;
  const mk = (p: number[]) => roc(y.filter((_, j) => keep[j]), p.filter((_, j) => keep[j]), { ...(o.direction && o.direction !== "auto" ? { direction: o.direction } : {}), ...(lv ? { levels: lv } : {}) } as never);
  const r1 = mk(p1), r2 = mk(p2);
  const o1 = observations(r1), o2 = observations(r2);
  setSeed(nums(c.input.seed)[0]!);
  const e = venkatramanUnpaired(o1.values, o1.isCase, o2.values, o2.isCase, o.bootN as number, (r1.cases.length + r2.cases.length) / (o1.values.length + o2.values.length));
  console.log(i, "complete cases: E", e.statistic, "p", e.exceed / (o.bootN as number));
}
