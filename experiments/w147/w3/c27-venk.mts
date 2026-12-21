// W3 batch 2, UNRESOLVED-roc-5: rStats.js's Venkatraman test of cases 185 and 222 as recorded and rescaled
import { cases, nums, camelOptions } from "./fx.mts";
import { rocTest } from "../../../src/entries/tests.js";
import { setSeed } from "../../../src/entries/distributions.js";
const cs = cases("fuzz1351-tests-roc");
for (const i of [185, 222]) {
  const c = cs[i]!;
  const o = camelOptions(c.opts) as Record<string, unknown>;
  const opts: Record<string, unknown> = { method: "venkatraman", paired: o.paired, bootN: o.bootN, ...(o.alternative ? { alternative: o.alternative } : {}), ...(o.direction ? { direction: o.direction } : {}), ...(o.levels ? { levels: o.levels } : {}) };
  for (const s of [1, 2 ** -998, 2 ** 990]) {
    setSeed(nums(c.input.seed)[0]!);
    try {
      const t = rocTest(nums(c.input.response), nums(c.input.predictor1).map((v) => v * s), nums(c.input.predictor2).map((v) => v * s), opts as never) as unknown as { statistic: number; pValue: number; "p.value"?: number };
      console.log(i, s, JSON.stringify(t).slice(0, 300));
    } catch (e) { console.log(i, s, (e as Error).message); }
  }
}
