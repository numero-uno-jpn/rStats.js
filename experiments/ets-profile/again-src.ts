// node again-src.mjs <in.json> <out.json>: fitModel of src (the new search) on the series of compare.ts, whose values of 1.51.1 stay
import { readFileSync, writeFileSync } from "node:fs";
import { fitModel } from "../../src/timeseries/ets.ts";
const rows = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as any[];
for (const e of rows) {
  const y = e.y.map((v: number | null) => v ?? NaN), t0 = performance.now(), b = fitModel(y, e.spec);
  e.ms[1] = performance.now() - t0; e.dense = Math.max(e.dense ?? -Infinity, e.trial ?? -Infinity); e.trial = b ? -b.filter.lik / 2 : null; e.par[1] = b?.par;
}
writeFileSync(process.argv[3]!, JSON.stringify(rows));
