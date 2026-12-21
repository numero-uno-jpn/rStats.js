// W3 batch 2, UNRESOLVED-Csurv-1: case 274 of fuzz1351-tests-Csurv
import { cases } from "./fx.mts";
const c = cases("fuzz1351-tests-Csurv")[274]!;
console.log(JSON.stringify({ input: c.input, opts: c.opts }).slice(0, 3000));
console.log("R:", JSON.stringify(c.r).slice(0, 800));
