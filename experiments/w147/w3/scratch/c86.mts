import { cases } from "../fx.mts";
for (const i of [86, 97, 120]) { const c = cases("fuzz1351-tests-Ctdroc")[i]!; console.log(i, JSON.stringify(c.input), JSON.stringify(c.opts), JSON.stringify(c.r).slice(0, 700)); }
