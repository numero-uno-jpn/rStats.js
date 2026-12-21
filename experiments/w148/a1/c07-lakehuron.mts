// A1 item 1: autoArima on LakeHuron against forecast 9.1.0's auto.arima (test/fixtures/autoArima.json, 9.1.0)
import { readFileSync } from "node:fs";
import { autoArima } from "../../../src/entries/timeseries.js";
const c = JSON.parse(readFileSync("test/fixtures/autoArima.json", "utf8")).lakehuron;
const x = (c.x as unknown[]).map(Number);
const fit = autoArima(x, { frequency: Number(c.frequency) });
console.log("R order", JSON.stringify(c.order), "aicc", c.aicc, "names", JSON.stringify(c.names));
console.log("rStats arma", JSON.stringify(fit.arma), "aicc", fit.aicc, "names", JSON.stringify(fit.coefNames));
console.log("R trace (", c.trace.length, "lines)"); for (const l of c.trace) console.log("  R ", l);
console.log("rStats trace"); for (const e of fit.trace) console.log("  rS", JSON.stringify(e));
