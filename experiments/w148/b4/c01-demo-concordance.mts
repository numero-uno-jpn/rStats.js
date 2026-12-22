// The demo example "concordance" (demo/examples.json) evaluated with the sources, against R's values (demo/r-results.json)
import { readFileSync } from "node:fs";
import * as rs from "../../../src/index.ts";
const ex = JSON.parse(readFileSync(new URL("../../../demo/examples.json", import.meta.url), "utf8")).examples.find((x) => x.id === "concordance");
const r = JSON.parse(readFileSync(new URL("../../../demo/r-results.json", import.meta.url), "utf8")).results.concordance.map(Number);
const { concordance, coxph } = rs;
const v = eval(ex.js);
console.log(v.map((x, i) => `${x} ${r[i]} ${Math.abs(x - r[i]) / Math.max(1, Math.abs(r[i]))}`).join("\n"));
