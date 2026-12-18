// W3 batch 3: Cnet-1 (netmeta case 130): the input and R's record
import { cases } from "./fx.mts";
const c = cases("fuzz1351-tests-Cnet")[130]!;
console.log(JSON.stringify({ input: c.input, opts: c.opts, axes: c.axes }));
console.log(JSON.stringify(c.r).slice(0, 3000));
