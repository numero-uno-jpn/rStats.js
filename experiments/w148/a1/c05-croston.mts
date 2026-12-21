// A1 item 1: croston against forecast 9.1.0 (test/fixtures/forecastSimple.json, made on 4.6.2-w147b)
import { readFileSync } from "node:fs";
import { croston } from "../../../src/timeseries/forecastSimple.js";
const c = JSON.parse(readFileSync("test/fixtures/forecastSimple.json", "utf8")).croston;
const arr = (v: unknown): number[] => [v].flat().map((x) => (x === null ? NaN : Number(x)));
const y = arr(c.y);
console.log("y", y.join(" "));
console.log("R fitted     ", arr(c.croston.fitted).slice(0, 8).join(" "));
console.log("rStats fitted", croston(y).fitted.slice(0, 8).join(" "));
for (const [type, alpha, e] of [["croston", 0.1, c.croston.mean], ["sba", 0.1, c.sba], ["sbj", 0.2, c.sbj]] as const) {
  console.log(type, "R", arr(e)[0], "rStats", croston(y, { h: 4, type, alpha }).mean[0]);
}
