// The time of every case of rCode (test/helpers/rcode/) in rStats.js: node cases.mjs <out.json> [area ...]; the same cases in R: cases.R.
// The best of several runs, after one to warm up; the data and the results the call takes are made within the time, as in R.
import { writeFileSync } from "node:fs";
import * as causal from "../../src/entries/causal.js";
import * as descriptive from "../../src/entries/descriptive.js";
import * as distributions from "../../src/entries/distributions.js";
import * as emmeans from "../../src/entries/emmeans.js";
import * as io from "../../src/entries/io.js";
import * as linalg from "../../src/entries/linalg.js";
import * as mixed from "../../src/entries/mixed.js";
import * as multivariate from "../../src/entries/multivariate.js";
import * as numerics from "../../src/entries/numerics.js";
import * as regression from "../../src/entries/regression.js";
import * as smoothing from "../../src/entries/smoothing.js";
import * as special from "../../src/entries/special.js";
import * as tests from "../../src/entries/tests.js";
import * as timeseries from "../../src/entries/timeseries.js";
import { AREAS, resolved } from "../../test/helpers/rcode/index.js";
const library = Object.assign({}, causal, descriptive, distributions, emmeans, io, linalg, mixed, multivariate, numerics, regression, smoothing, special, tests, timeseries) as unknown as Record<string, (...a: unknown[]) => unknown>;
library.setWarningHandler?.(() => {});
const [out, ...areas] = process.argv.slice(2), rows: unknown[] = [];
for (const area of AREAS) if (areas.length === 0 || areas.includes(area.name)) for (const c of area.cases) {
  const once = (): number => { const t = performance.now(), args = resolved(c, library); if (c.seed !== undefined) library.setSeed!(c.seed); library[c.fn]!(...args); return performance.now() - t; };
  try { const first = once(); let best = Infinity, spent = 0; for (let i = 0; i < 40 && spent < 60 && (i < 2 || first < 2000); i++) { const t = once(); spent += t; best = Math.min(best, t); } rows.push({ area: area.name, id: c.id, fn: c.fn, ms: best, first }); }
  catch (e) { rows.push({ area: area.name, id: c.id, fn: c.fn, error: String(e).slice(0, 100) }); }
}
writeFileSync(out!, JSON.stringify(rows)); console.log(rows.length, "cases");
