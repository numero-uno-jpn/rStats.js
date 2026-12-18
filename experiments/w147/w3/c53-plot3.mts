// W3 batch 3: plot-3 case 264 (offset 2, regrid log): the input and R's record
import { cases } from "./fx.mts";
const c = cases("fuzz1351-plot-emmip")[264]!;
console.log(JSON.stringify({ input: c.input, opts: c.opts, axes: c.axes }).slice(0, 1500));
console.log(JSON.stringify(c.r).slice(0, 800));
