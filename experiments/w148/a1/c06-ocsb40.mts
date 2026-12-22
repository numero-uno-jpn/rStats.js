// A1 item 1: rStats.js's ocsbTest and nsdiffs on stl.json's nsdiffs case 40 (06-ocsb-case40.R)
import { readFileSync } from "node:fs";
import { nsdiffs, ocsbTest } from "../../../src/entries/timeseries.js";
const d = JSON.parse(readFileSync("/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/a1/case40.json", "utf8"));
const y = (d.y as unknown[]).map(Number);
const show = (f: () => unknown): string => { try { return JSON.stringify(f()); } catch (e) { return `ERROR ${(e as Error).message}`; } };
console.log("nsdiffs ocsb", show(() => nsdiffs(y, { frequency: 4, test: "ocsb" })));
console.log("ocsb default", show(() => { const o = ocsbTest(y, { frequency: 4 }); return [o.statistic, o.critical, o.lagOrder]; }));
for (const ml of [1, 2, 3]) console.log(`ocsb AIC maxlag ${ml}`, show(() => { const o = ocsbTest(y, { frequency: 4, lagMethod: "AIC", maxlag: ml }); return [o.statistic, o.critical, o.lagOrder]; }));
