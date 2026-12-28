// node versions-again.mjs <in.json> <out.json>: ets of this version on the series of versions.ts, whose values of 1.51.1 stay
import { readFileSync, writeFileSync } from "node:fs";
import { ets } from "../../src/timeseries/ets.ts";
const rows = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as any[];
for (const e of rows) {
  const d = e.model.endsWith("d"), model = e.model.replace("d", ""), t = performance.now(); let r = null;
  try { r = ets(e.y, { frequency: e.m, model, ...(model !== "ZZZ" && model[1] === "A" ? { damped: d } : {}) }); } catch { /* none */ }
  e.ms[1] = performance.now() - t; e.dense = e.trial; e.trial = r === null ? null : model === "ZZZ" ? -r.aicc / 2 : r.loglik; e.par[1] = r?.par;
}
writeFileSync(process.argv[3]!, JSON.stringify(rows));
